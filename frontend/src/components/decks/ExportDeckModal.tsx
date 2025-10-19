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
import type { ExportViewMode } from './DeckImageExporter';

interface ExportDeckModalProps {
  isOpen: boolean;
  onClose: () => void;
  deck: DeckWithCards;
  exportViewMode: ExportViewMode;
  onExportViewModeChange: (mode: ExportViewMode) => void;
  collectionStats?: DeckCollectionStats;
  exportOnlyMissing?: boolean;
  onExportOnlyMissingChange?: (value: boolean) => void;
}

export function ExportDeckModal({ isOpen, onClose, deck, exportViewMode, onExportViewModeChange, collectionStats, exportOnlyMissing = false, onExportOnlyMissingChange }: ExportDeckModalProps) {
  const { t, language } = useLanguage();
  const [copiedMessage, setCopiedMessage] = useState<string | null>(null);
  const [showLanguageChoice, setShowLanguageChoice] = useState(false);
  const [showViewModeChoice, setShowViewModeChoice] = useState(false);

  if (!isOpen) return null;

  const handleCopyToClipboard = async () => {
    // If current language is not English, show language choice
    if (language !== 'en') {
      setShowLanguageChoice(true);
    } else {
      // If already in English, copy directly in English
      await copyTextToClipboard('en');
    }
  };

  const copyTextToClipboard = async (lang: string) => {
    const text = exportDeckAsText(deck, lang, collectionStats, exportOnlyMissing);
    const success = await copyToClipboard(text);

    if (success) {
      setCopiedMessage(t.decks.copiedToClipboard || 'Copié dans le presse-papier !');
      setTimeout(() => setCopiedMessage(null), 3000);
    } else {
      setCopiedMessage(t.decks.copyFailed || 'Échec de la copie');
      setTimeout(() => setCopiedMessage(null), 3000);
    }

    setShowLanguageChoice(false);
  };

  const handleExportImage = () => {
    // Show view mode choice
    setShowViewModeChoice(true);
  };

  const handleViewModeSelected = (mode: ExportViewMode) => {
    onExportViewModeChange(mode);
    // Save to localStorage
    localStorage.setItem('deckExportViewMode', mode);
    setShowViewModeChoice(false);
    // Wait for React to re-render with the new viewMode before triggering export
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
            {deck.deckCards.reduce((sum, dc) => sum + dc.quantity, 0)} {t.decks.cards || 'cartes'}
          </p>
        </div>

        {/* Success message */}
        {copiedMessage && (
          <div className="mb-4 p-3 bg-green-900/50 border border-green-700 rounded text-green-400 text-sm">
            {copiedMessage}
          </div>
        )}

        {/* Language choice for clipboard export */}
        {showLanguageChoice && (
          <div className="mb-4 p-4 bg-gray-700 border border-purple-500 rounded-lg">
            <p className="text-white font-semibold mb-3">
              {language === 'fr' && 'Choisissez la langue pour l\'export :'}
              {language === 'de' && 'Wählen Sie die Sprache für den Export:'}
              {language === 'it' && 'Scegli la lingua per l\'esportazione:'}
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => copyTextToClipboard('en')}
                className="flex-1 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition font-semibold"
              >
                English
                <span className="block text-xs text-purple-200 mt-1">
                  {language === 'fr' && '(Compatibilité avec les autres sites)'}
                  {language === 'de' && '(Kompatibilität mit anderen Seiten)'}
                  {language === 'it' && '(Compatibilità con altri siti)'}
                </span>
              </button>
              <button
                onClick={() => copyTextToClipboard(language)}
                className="flex-1 px-4 py-2 bg-gray-600 hover:bg-gray-500 text-white rounded-lg transition font-semibold"
              >
                {language === 'fr' && 'Français'}
                {language === 'de' && 'Deutsch'}
                {language === 'it' && 'Italiano'}
                <span className="block text-xs text-gray-300 mt-1">
                  {language === 'fr' && '(Votre langue)'}
                  {language === 'de' && '(Ihre Sprache)'}
                  {language === 'it' && '(La tua lingua)'}
                </span>
              </button>
            </div>
            <button
              onClick={() => setShowLanguageChoice(false)}
              className="w-full mt-3 px-4 py-2 text-gray-400 hover:text-white transition text-sm"
            >
              {language === 'fr' && 'Annuler'}
              {language === 'de' && 'Abbrechen'}
              {language === 'it' && 'Annulla'}
            </button>
          </div>
        )}

        {/* View mode choice for image export */}
        {showViewModeChoice && (
          <div className="mb-4 p-4 bg-gray-700 border border-blue-500 rounded-lg">
            <p className="text-white font-semibold mb-3">
              {t.decks.chooseViewMode || 'Choisissez le mode de vue :'}
            </p>
            <div className="grid grid-cols-3 gap-3">
              {/* Stack view */}
              <button
                onClick={() => handleViewModeSelected('stack')}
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
                onClick={() => handleViewModeSelected('badge')}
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
                onClick={() => handleViewModeSelected('list')}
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
            <button
              onClick={() => setShowViewModeChoice(false)}
              className="w-full mt-3 px-4 py-2 text-gray-400 hover:text-white transition text-sm"
            >
              {t.common.cancel || 'Annuler'}
            </button>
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

          {/* Export as image */}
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
