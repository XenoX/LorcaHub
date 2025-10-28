import { useState } from 'react';
import type { DeckWithCards, DeckCollectionStats } from '../../types/deck.types';
import { useLanguage } from '../../i18n/LanguageContext';
import {
  exportDeckAsText,
  generateInkTableUrl,
  generateLorcanitoUrl,
  copyToClipboard,
} from '../../utils/deckExport';
import { triggerDeckImageExport } from '../../utils/deckImageExport';
import { exportDeckAsJSON, downloadJSON } from '../../utils/deckExport';
import { validateCoreFormat, generateRegistrationSheet, downloadRegistrationSheet, type CoreValidationError } from '../../utils/registrationSheet';
import type { ExportViewMode, ExportSortMode } from './DeckImageExporter';

interface ExportDeckModalProps {
  isOpen: boolean;
  onClose: () => void;
  deck: DeckWithCards;
  exportViewMode: ExportViewMode;
  onExportViewModeChange: (mode: ExportViewMode) => void;
  exportSortMode: ExportSortMode;
  onExportSortModeChange: (mode: ExportSortMode) => void;
  collectionStats?: DeckCollectionStats;
  exportOnlyMissing?: boolean;
  onExportOnlyMissingChange?: (value: boolean) => void;
  exportIncludeSideboard?: boolean;
  onExportIncludeSideboardChange?: (value: boolean) => void;
}

export function ExportDeckModal({ isOpen, onClose, deck, exportViewMode, onExportViewModeChange, exportSortMode, onExportSortModeChange, collectionStats, exportOnlyMissing = false, onExportOnlyMissingChange, exportIncludeSideboard = false, onExportIncludeSideboardChange }: ExportDeckModalProps) {
  const { t } = useLanguage();
  const [copiedMessage, setCopiedMessage] = useState<string | null>(null);
  const [messageType, setMessageType] = useState<'success' | 'error'>('success');
  const [showLanguageChoice, setShowLanguageChoice] = useState(false);
  const [showViewModeChoice, setShowViewModeChoice] = useState(false);
  const [showRegistrationLanguageChoice, setShowRegistrationLanguageChoice] = useState(false);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

  if (!isOpen) return null;

  // Validate CORE format for registration sheet
  const coreValidation = validateCoreFormat(deck);

  // Helper function to translate validation errors
  const translateValidationError = (error: CoreValidationError): string => {
    let message: string;

    switch (error.code) {
      case 'FORMAT':
        message = t.decks.coreValidationFormatError;
        break;
      case 'MIN_CARDS':
        message = t.decks.coreValidationMinCardsError;
        break;
      case 'MAX_COLORS':
        message = t.decks.coreValidationMaxColorsError;
        break;
      case 'NON_CORE_CARDS':
        message = t.decks.coreValidationNonCoreCardsError;
        break;
      case 'MAX_COPIES':
        message = t.decks.coreValidationMaxCopiesError;
        break;
      default:
        message = error.code;
    }

    // Replace placeholders with actual values
    if (error.params) {
      Object.entries(error.params).forEach(([param, value]) => {
        message = message.replace(`{${param}}`, String(value));
      });
    }

    return message;
  };

  const handleCopyToClipboard = async () => {
    // Close other open choices
    setShowViewModeChoice(false);
    setShowRegistrationLanguageChoice(false);

    // Always show language choice
    setShowLanguageChoice(true);
  };

  const copyTextToClipboard = async (lang: string) => {
    const text = exportDeckAsText(deck, lang, collectionStats, exportOnlyMissing);
    const success = await copyToClipboard(text);

    if (success) {
      setMessageType('success');
      setCopiedMessage(t.decks.copiedToClipboard || 'Copié dans le presse-papier !');
      setTimeout(() => setCopiedMessage(null), 3000);
    } else {
      setMessageType('error');
      setCopiedMessage(t.decks.copyFailed || 'Échec de la copie');
      setTimeout(() => setCopiedMessage(null), 3000);
    }

    setShowLanguageChoice(false);
  };

  const handleExportImage = () => {
    // Close other open choices
    setShowLanguageChoice(false);
    setShowRegistrationLanguageChoice(false);

    // Show view mode choice
    setShowViewModeChoice(true);
  };

  const handleViewModeChange = (mode: ExportViewMode) => {
    onExportViewModeChange(mode);
    // Save to localStorage
    localStorage.setItem('deckExportViewMode', mode);
  };

  const handleSortModeChange = (mode: ExportSortMode) => {
    onExportSortModeChange(mode);
    // Save to localStorage
    localStorage.setItem('deckExportSortMode', mode);
  };

  const handleConfirmExport = () => {
    setShowViewModeChoice(false);
    // Wait for React to re-render before triggering export
    setTimeout(() => {
      triggerDeckImageExport();
      // Close the modal after triggering export
      setTimeout(() => onClose(), 300);
    }, 100);
  };

  const handleInkTable = () => {
    const url = generateInkTableUrl(deck);
    window.open(url, '_blank');
  };

  const handleLorcanito = () => {
    const url = generateLorcanitoUrl(deck);
    window.open(url, '_blank');
  };

  const handleExportJSON = () => {
    const jsonContent = exportDeckAsJSON(deck);
    const filename = `${deck.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_deck.json`;
    downloadJSON(jsonContent, filename);
  };

  const handleExportRegistrationSheet = () => {
    if (!coreValidation.isValid) {
      return; // Button should be disabled, but just in case
    }

    // Close other open choices
    setShowLanguageChoice(false);
    setShowViewModeChoice(false);

    // Show language choice for registration sheet
    setShowRegistrationLanguageChoice(true);
  };

  const generateRegistrationSheetWithLanguage = async (lang: string) => {
    try {
      setIsGeneratingPDF(true);
      setShowRegistrationLanguageChoice(false);
      const pdfBytes = await generateRegistrationSheet(deck, lang);
      downloadRegistrationSheet(pdfBytes, deck.name);
      setMessageType('success');
      setCopiedMessage(t.decks.registrationSheetSuccess || 'Registration sheet downloaded successfully!');
      setTimeout(() => setCopiedMessage(null), 3000);
    } catch (error) {
      console.error('Error generating registration sheet:', error);
      setMessageType('error');
      setCopiedMessage(t.decks.registrationSheetError || 'Error generating registration sheet');
      setTimeout(() => setCopiedMessage(null), 3000);
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={handleBackdropClick}
    >
      <div className="bg-gray-800 rounded-lg p-6 max-w-md w-full shadow-xl">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-white">
            {t.decks.exportDeck || 'Exporter le deck'}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Deck name */}
        <div className="mb-6 p-3 bg-gray-700 rounded">
          <p className="text-white font-semibold">{deck.name}</p>
          <p className="text-gray-400 text-sm">
            {(() => {
              const mainDeckCount = deck.deckCards.filter(dc => !dc.isSideboard).reduce((sum, dc) => sum + dc.quantity, 0);
              const sideboardCount = deck.deckCards.filter(dc => dc.isSideboard).reduce((sum, dc) => sum + dc.quantity, 0);

              if (sideboardCount > 0) {
                return `${mainDeckCount} ${t.decks.cards || 'cartes'} (${sideboardCount} ${t.decks.inSideboard || 'en réserve'})`;
              }
              return `${mainDeckCount} ${t.decks.cards || 'cartes'}`;
            })()}
          </p>
        </div>

        {/* Success/Error message */}
        {copiedMessage && (
          <div className={`mb-4 p-3 rounded text-sm ${
            messageType === 'success'
              ? 'bg-green-900/50 border border-green-700 text-green-400'
              : 'bg-red-900/50 border border-red-700 text-red-400'
          }`}>
            {copiedMessage}
          </div>
        )}

        {/* Export only missing cards option - only show if user has collection stats and is between 1-99% */}
        {collectionStats && onExportOnlyMissingChange && collectionStats.percentage > 0 && collectionStats.percentage < 100 && (
          <div className="mb-6 p-4 bg-gray-700 rounded-lg">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={exportOnlyMissing}
                onChange={(e) => onExportOnlyMissingChange(e.target.checked)}
                className="w-5 h-5 text-purple-600 bg-gray-600 border-gray-500 rounded focus:ring-purple-500 focus:ring-2"
              />
              <div>
                <span className="text-sm font-medium text-gray-200">
                  {t.decks.exportOnlyMissing || 'Exporter uniquement les cartes manquantes'}
                </span>
                <p className="text-xs text-gray-400 mt-0.5">
                  {t.decks.exportOnlyMissingHint || 'Parfait pour partager votre liste de recherche'}
                </p>
              </div>
            </label>
          </div>
        )}

        {/* Export options */}
        <div className="space-y-3">
          {/* Copy to clipboard */}
          <div>
            <button
              onClick={handleCopyToClipboard}
              className="w-full flex items-center gap-3 p-4 bg-gray-700 hover:bg-gray-600 rounded-lg transition text-left"
            >
              <svg className="w-6 h-6 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              <div>
                <p className="text-white font-semibold">
                  {t.decks.copyToClipboard || 'Copier dans le presse-papier'}
                </p>
                <p className="text-gray-400 text-sm">
                  {t.decks.copyToClipboardDesc || 'Liste de cartes (quantité + nom)'}
                </p>
              </div>
            </button>

            {/* Language choice for clipboard export - appears below the button */}
            {showLanguageChoice && (
              <div className="mt-2 ml-4 p-4 bg-gray-700/50 border-l-4 border-purple-500 rounded-r-lg">
                <p className="text-white font-semibold mb-3">
                  {t.decks.chooseLanguageForExport || 'Choisissez la langue pour l\'export :'}
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => copyTextToClipboard('fr')}
                    className="px-4 py-3 bg-gray-600 hover:bg-gray-500 text-white rounded-lg transition font-semibold"
                  >
                    🇫🇷 Français
                  </button>
                  <button
                    onClick={() => copyTextToClipboard('en')}
                    className="px-4 py-3 bg-gray-600 hover:bg-gray-500 text-white rounded-lg transition font-semibold"
                  >
                    🇬🇧 English
                  </button>
                  <button
                    onClick={() => copyTextToClipboard('de')}
                    className="px-4 py-3 bg-gray-600 hover:bg-gray-500 text-white rounded-lg transition font-semibold"
                  >
                    🇩🇪 Deutsch
                  </button>
                  <button
                    onClick={() => copyTextToClipboard('it')}
                    className="px-4 py-3 bg-gray-600 hover:bg-gray-500 text-white rounded-lg transition font-semibold"
                  >
                    🇮🇹 Italiano
                  </button>
                </div>
                <button
                  onClick={() => setShowLanguageChoice(false)}
                  className="w-full mt-3 px-4 py-2 text-gray-400 hover:text-white transition text-sm"
                >
                  {t.common.cancel || 'Annuler'}
                </button>
              </div>
            )}
          </div>

          {/* Export as image */}
          <div>
            <button
              onClick={handleExportImage}
              className="w-full flex items-center gap-3 p-4 bg-gray-700 hover:bg-gray-600 rounded-lg transition text-left"
            >
              <svg className="w-6 h-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <div>
                <p className="text-white font-semibold">
                  {t.decks.exportAsImage || 'Exporter en image'}
                </p>
                <p className="text-gray-400 text-sm">
                  {t.decks.exportAsImageDesc || 'Image partageable du deck'}
                </p>
              </div>
            </button>

            {/* View mode choice for image export - appears below the button */}
            {showViewModeChoice && (
              <div className="mt-2 ml-4 p-4 bg-gray-700/50 border-l-4 border-blue-500 rounded-r-lg">
                <p className="text-white font-semibold mb-3">
                  {t.decks.chooseViewMode || 'Choisissez le mode de vue :'}
                </p>
                <div className="grid grid-cols-3 gap-3">
                  {/* Stack view */}
                  <button
                    onClick={() => handleViewModeChange('stack')}
                    className={`p-4 rounded-lg transition flex flex-col items-center gap-2 ${
                      exportViewMode === 'stack'
                        ? 'bg-blue-600 text-white ring-2 ring-blue-400'
                        : 'bg-gray-600 text-gray-300 hover:bg-gray-500'
                    }`}
                  >
                    <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
                      <rect x="4" y="3" width="16" height="2.5" rx="0.5" />
                      <rect x="4" y="7" width="16" height="2.5" rx="0.5" />
                      <rect x="4" y="11" width="16" height="10" rx="1" />
                    </svg>
                    <span className="text-sm font-medium">
                      {t.decks.viewModeStack || 'Empilée'}
                    </span>
                  </button>
                  {/* Badge view */}
                  <button
                    onClick={() => handleViewModeChange('badge')}
                    className={`p-4 rounded-lg transition flex flex-col items-center gap-2 ${
                      exportViewMode === 'badge'
                        ? 'bg-blue-600 text-white ring-2 ring-blue-400'
                        : 'bg-gray-600 text-gray-300 hover:bg-gray-500'
                    }`}
                  >
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                    </svg>
                    <span className="text-sm font-medium">
                      {t.decks.viewModeBadge || 'Badge'}
                    </span>
                  </button>
                  {/* List view */}
                  <button
                    onClick={() => handleViewModeChange('list')}
                    className={`p-4 rounded-lg transition flex flex-col items-center gap-2 ${
                      exportViewMode === 'list'
                        ? 'bg-blue-600 text-white ring-2 ring-blue-400'
                        : 'bg-gray-600 text-gray-300 hover:bg-gray-500'
                    }`}
                  >
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                    </svg>
                    <span className="text-sm font-medium">
                      {t.decks.viewModeList || 'Liste'}
                    </span>
                  </button>
                </div>

                {/* Sort mode selector */}
                <div className="mt-4">
                  <p className="text-white font-semibold mb-3">
                    {t.decks.chooseSortMode || 'Choisissez le tri des cartes :'}
                  </p>
                  <div className="grid grid-cols-3 gap-3">
                    {/* Sort by type */}
                    <button
                      onClick={() => handleSortModeChange('type')}
                      className={`p-4 rounded-lg transition flex flex-col items-center gap-2 ${
                        exportSortMode === 'type'
                          ? 'bg-blue-600 text-white ring-2 ring-blue-400'
                          : 'bg-gray-600 text-gray-300 hover:bg-gray-500'
                      }`}
                    >
                      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                      </svg>
                      <span className="text-sm font-medium">
                        {t.decks.sortModeType || 'Par type'}
                      </span>
                    </button>
                    {/* Sort by cost */}
                    <button
                      onClick={() => handleSortModeChange('cost')}
                      className={`p-4 rounded-lg transition flex flex-col items-center gap-2 ${
                        exportSortMode === 'cost'
                          ? 'bg-blue-600 text-white ring-2 ring-blue-400'
                          : 'bg-gray-600 text-gray-300 hover:bg-gray-500'
                      }`}
                    >
                      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 11l5-5m0 0l5 5m-5-5v12" />
                      </svg>
                      <span className="text-sm font-medium">
                        {t.decks.sortModeCost || 'Par coût'}
                      </span>
                    </button>
                    {/* Sort by name */}
                    <button
                      onClick={() => handleSortModeChange('name')}
                      className={`p-4 rounded-lg transition flex flex-col items-center gap-2 ${
                        exportSortMode === 'name'
                          ? 'bg-blue-600 text-white ring-2 ring-blue-400'
                          : 'bg-gray-600 text-gray-300 hover:bg-gray-500'
                      }`}
                    >
                      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
                      </svg>
                      <span className="text-sm font-medium">
                        {t.decks.sortModeName || 'Par nom'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Include sideboard option */}
                {deck.deckCards.some(dc => dc.isSideboard) && onExportIncludeSideboardChange && (
                  <div className="mt-4 p-3 bg-gray-600 rounded-lg">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={exportIncludeSideboard}
                        onChange={(e) => onExportIncludeSideboardChange(e.target.checked)}
                        className="w-5 h-5 text-purple-600 bg-gray-700 border-gray-500 rounded focus:ring-purple-500 focus:ring-2"
                      />
                      <div>
                        <span className="text-sm font-medium text-gray-200">
                          {t.decks.exportIncludeSideboard || 'Inclure la réserve'}
                        </span>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {t.decks.exportIncludeSideboardHint || 'Afficher aussi les cartes dans la réserve'}
                        </p>
                      </div>
                    </label>
                  </div>
                )}

                <div className="flex gap-3 mt-4">
                  <button
                    onClick={() => setShowViewModeChoice(false)}
                    className="flex-1 px-4 py-2 text-gray-400 hover:text-white transition text-sm"
                  >
                    {t.common.cancel || 'Annuler'}
                  </button>
                  <button
                    onClick={handleConfirmExport}
                    className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition font-semibold"
                  >
                    {t.decks.exportButton || 'Exporter'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Export as JSON */}
          <button
            onClick={handleExportJSON}
            className="w-full flex items-center gap-3 p-4 bg-gray-700 hover:bg-gray-600 rounded-lg transition text-left"
          >
            <svg className="w-6 h-6 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
            <div>
              <p className="text-white font-semibold">
                {t.decks.exportAsJSON || 'Exporter en JSON'}
              </p>
              <p className="text-gray-400 text-sm">
                {t.decks.exportAsJSONDesc || 'Fichier JSON pour importer le deck'}
              </p>
            </div>
          </button>

          {/* Registration Sheet for Tournaments */}
          <div>
            <button
              onClick={handleExportRegistrationSheet}
              disabled={!coreValidation.isValid || isGeneratingPDF}
              className={`w-full flex items-center gap-3 p-4 rounded-lg transition text-left ${
                coreValidation.isValid && !isGeneratingPDF
                  ? 'bg-gray-700 hover:bg-gray-600'
                  : 'bg-gray-800 opacity-50 cursor-not-allowed'
              }`}
              title={!coreValidation.isValid ? coreValidation.errors.map(translateValidationError).join('\n') : ''}
            >
              <svg className="w-6 h-6 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <div className="flex-1">
                <p className="text-white font-semibold">
                  {t.decks.exportRegistrationSheet || 'Tournament Registration Sheet'}
                </p>
                <p className="text-gray-400 text-sm">
                  {coreValidation.isValid
                    ? (t.decks.exportRegistrationSheetDesc || 'Official CORE format tournament sheet')
                    : translateValidationError(coreValidation.errors[0])
                  }
                </p>
              </div>
              {!coreValidation.isValid && (
                <svg className="w-5 h-5 text-red-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              )}
              {isGeneratingPDF && (
                <svg className="animate-spin h-5 w-5 text-white flex-shrink-0" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              )}
            </button>

            {/* Language choice for registration sheet - appears below the button */}
            {showRegistrationLanguageChoice && (
              <div className="mt-2 ml-4 p-4 bg-gray-700/50 border-l-4 border-red-500 rounded-r-lg">
                <p className="text-white font-semibold mb-3">
                  {t.decks.chooseLanguageForRegistration || 'Choisissez la langue des noms de cartes :'}
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => generateRegistrationSheetWithLanguage('fr')}
                    className="px-4 py-3 bg-gray-600 hover:bg-gray-500 text-white rounded-lg transition font-semibold"
                  >
                    🇫🇷 Français
                  </button>
                  <button
                    onClick={() => generateRegistrationSheetWithLanguage('en')}
                    className="px-4 py-3 bg-gray-600 hover:bg-gray-500 text-white rounded-lg transition font-semibold"
                  >
                    🇬🇧 English
                  </button>
                  <button
                    onClick={() => generateRegistrationSheetWithLanguage('de')}
                    className="px-4 py-3 bg-gray-600 hover:bg-gray-500 text-white rounded-lg transition font-semibold"
                  >
                    🇩🇪 Deutsch
                  </button>
                  <button
                    onClick={() => generateRegistrationSheetWithLanguage('it')}
                    className="px-4 py-3 bg-gray-600 hover:bg-gray-500 text-white rounded-lg transition font-semibold"
                  >
                    🇮🇹 Italiano
                  </button>
                </div>
                <button
                  onClick={() => setShowRegistrationLanguageChoice(false)}
                  className="w-full mt-3 px-4 py-2 text-gray-400 hover:text-white transition text-sm"
                >
                  {t.common.cancel || 'Annuler'}
                </button>
              </div>
            )}
          </div>

          {/* Ink Table */}
          <button
            onClick={handleInkTable}
            className="w-full flex items-center gap-3 p-4 bg-gray-700 hover:bg-gray-600 rounded-lg transition text-left"
          >
            <svg className="w-6 h-6 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10l-2 1m0 0l-2-1m2 1v2.5M20 7l-2 1m2-1l-2-1m2 1v2.5M14 4l-2-1-2 1M4 7l2-1M4 7l2 1M4 7v2.5M12 21l-2-1m2 1l2-1m-2 1v-2.5M6 18l-2-1v-2.5M18 18l2-1v-2.5" />
            </svg>
            <div>
              <p className="text-white font-semibold">
                {t.decks.playOnInkTable || 'Jouer sur Ink Table'}
              </p>
              <p className="text-gray-400 text-sm">inktable.net</p>
            </div>
          </button>

          {/* Lorcanito */}
          <button
            onClick={handleLorcanito}
            className="w-full flex items-center gap-3 p-4 bg-gray-700 hover:bg-gray-600 rounded-lg transition text-left"
          >
            <svg className="w-6 h-6 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
            </svg>
            <div>
              <p className="text-white font-semibold">
                {t.decks.playOnLorcanito || 'Jouer sur Lorcanito'}
              </p>
              <p className="text-gray-400 text-sm">db.lorcanito.com</p>
            </div>
          </button>
        </div>

        {/* Close button */}
        <button
          onClick={onClose}
          className="mt-6 w-full px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition"
        >
          {t.common.close || 'Fermer'}
        </button>
      </div>
    </div>
  );
}
