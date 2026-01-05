import { useState, useEffect } from 'react';
import html2canvas from 'html2canvas';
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
import {
  validateCoreFormat,
  generateRegistrationSheet,
  downloadRegistrationSheet,
  type CoreValidationError,
} from '../../utils/registrationSheet';
import { generateProxyPDF } from '../../utils/pdfGenerator';
import type { ExportViewMode, ExportSortMode } from './DeckImageExporter';

interface ExportDeckModalProps {
  isOpen: boolean;
  onClose: () => void;
  deck: DeckWithCards;
  exportViewMode: ExportViewMode;
  onExportViewModeChange: (mode: ExportViewMode) => void;
  exportSortMode: ExportSortMode;
  onExportSortModeChange: (mode: ExportSortMode) => void;
  exportColumns?: number;
  onExportColumnsChange?: (columns: number) => void;
  collectionStats?: DeckCollectionStats;
  exportOnlyMissing?: boolean;
  onExportOnlyMissingChange?: (value: boolean) => void;
  exportIncludeSideboard?: boolean;
  onExportIncludeSideboardChange?: (value: boolean) => void;
  exportCropCards?: boolean;
  onExportCropCardsChange?: (value: boolean) => void;
}

type TabType = 'share' | 'file' | 'tournament';

const ExportDeckModal = ({
  isOpen,
  onClose,
  deck,
  exportViewMode,
  onExportViewModeChange,
  exportSortMode,
  onExportSortModeChange,
  exportColumns = 6,
  onExportColumnsChange,
  collectionStats,
  exportOnlyMissing = false,
  onExportOnlyMissingChange,
  exportIncludeSideboard = true,
  onExportIncludeSideboardChange,
  exportCropCards = false,
  onExportCropCardsChange,
}: ExportDeckModalProps) => {
  const { t } = useLanguage();

  // Tab state
  const [activeTab, setActiveTab] = useState<TabType>('share');

  // Feedback states
  const [copiedMessage, setCopiedMessage] = useState<string | null>(null);
  const [messageType, setMessageType] = useState<'success' | 'error'>('success');

  // Language selection states
  const [showLanguageChoice, setShowLanguageChoice] = useState(false);
  const [showRegistrationLanguageChoice, setShowRegistrationLanguageChoice] = useState(false);

  // Export states
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

  // Format validation for tournament
  const [coreValidationErrors, setCoreValidationErrors] = useState<CoreValidationError[]>([]);

  // Image preview states
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [previewBlob, setPreviewBlob] = useState<Blob | null>(null);
  const [isGeneratingPreview, setIsGeneratingPreview] = useState(false);

  // Proxy export states
  const [isGeneratingProxy, setIsGeneratingProxy] = useState(false);

  // Generate preview image when modal opens or settings change
  useEffect(() => {
    if (!isOpen || activeTab !== 'file') {
      return;
    }

    const generatePreview = async () => {
      setIsGeneratingPreview(true);
      try {
        const exportElement = document.getElementById('deck-export-preview');
        if (!exportElement) {
          setIsGeneratingPreview(false);
          return;
        }

        // Wait for all images to load
        const images = exportElement.querySelectorAll('img');
        const imageLoadPromises = Array.from(images).map((img) => {
          if (img.complete) {
            return Promise.resolve();
          }
          return new Promise((resolve) => {
            img.onload = () => resolve(undefined);
            img.onerror = () => resolve(undefined);
            setTimeout(() => resolve(undefined), 10000);
          });
        });

        await Promise.all(imageLoadPromises);
        await new Promise(resolve => setTimeout(resolve, 500));

        const canvas = await html2canvas(exportElement, {
          backgroundColor: '#1F2937',
          useCORS: true,
          allowTaint: true,
          logging: false,
        } as any);

        canvas.toBlob((blob) => {
          if (blob) {
            const url = URL.createObjectURL(blob);
            setPreviewImageUrl(url);
            setPreviewBlob(blob);
          }
          setIsGeneratingPreview(false);
        });
      } catch (error) {
        console.error('Error generating preview:', error);
        setIsGeneratingPreview(false);
      }
    };

    generatePreview();

    // Cleanup function
    return () => {
      setPreviewImageUrl((prevUrl) => {
        if (prevUrl) {
          URL.revokeObjectURL(prevUrl);
        }
        return null;
      });
      setPreviewBlob(null);
    };
  }, [isOpen, activeTab, exportViewMode, exportSortMode, exportColumns, exportOnlyMissing, exportIncludeSideboard, exportCropCards]);

  if (!isOpen) return null;

  const showMessage = (message: string, type: 'success' | 'error' = 'success') => {
    setCopiedMessage(message);
    setMessageType(type);
    setTimeout(() => setCopiedMessage(null), 3000);
  };

  // Handler functions
  const handleCopyToClipboard = async () => {
    setShowLanguageChoice(true);
  };

  const copyTextToClipboard = async (lang: string) => {
    try {
      const text = exportDeckAsText(deck, lang);
      await copyToClipboard(text);
      showMessage(t.decks.exportCopied);
      setShowLanguageChoice(false);
    } catch (error) {
      console.error('Error copying to clipboard:', error);
      showMessage(t.decks.exportError, 'error');
      setShowLanguageChoice(false);
    }
  };

  const handleExportImage = () => {
    try {
      if (previewBlob) {
        // Use the already generated preview blob
        const url = URL.createObjectURL(previewBlob);
        const link = document.createElement('a');
        link.href = url;

        // Map view mode to filename
        const viewModeNames: Record<ExportViewMode, string> = {
          stack: 'empilee',
          badge: 'badge',
          list: 'liste',
        };

        link.download = `${deck.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_${viewModeNames[exportViewMode]}_deck.png`;
        link.click();
        URL.revokeObjectURL(url);
        showMessage(t.decks.exportImageSuccess);
      } else {
        // Fallback to old method if no preview available
        triggerDeckImageExport();
        showMessage(t.decks.exportImageSuccess);
      }
    } catch (error) {
      console.error('Error exporting image:', error);
      showMessage(t.decks.exportError, 'error');
    }
  };

  const handleViewModeChange = (mode: ExportViewMode) => {
    onExportViewModeChange(mode);
    localStorage.setItem('deckExportViewMode', mode);

    // Clamp columns based on view mode
    if (onExportColumnsChange) {
      const isBadgeOrStack = mode === 'badge' || mode === 'stack';
      const minCols = isBadgeOrStack ? 4 : 3;
      const maxCols = isBadgeOrStack ? 8 : 6;
      const clampedColumns = Math.min(maxCols, Math.max(minCols, exportColumns));
      if (clampedColumns !== exportColumns) {
        onExportColumnsChange(clampedColumns);
      }
    }
  };

  const handleSortModeChange = (mode: ExportSortMode) => {
    onExportSortModeChange(mode);
    localStorage.setItem('deckExportSortMode', mode);
  };

  const handleInkTable = () => {
    try {
      const url = generateInkTableUrl(deck);
      window.open(url, '_blank');
      showMessage(t.decks.exportInkTableSuccess);
    } catch (error) {
      console.error('Error generating Ink Table URL:', error);
      showMessage(t.decks.exportError, 'error');
    }
  };

  const handleLorcanito = () => {
    try {
      const url = generateLorcanitoUrl(deck);
      window.open(url, '_blank');
      showMessage(t.decks.exportLorcanitoSuccess);
    } catch (error) {
      console.error('Error generating Lorcanito URL:', error);
      showMessage(t.decks.exportError, 'error');
    }
  };

  const handleExportJSON = () => {
    try {
      const json = exportDeckAsJSON(deck);
      downloadJSON(json, `${deck.name}.json`);
      showMessage(t.decks.exportJSONSuccess);
    } catch (error) {
      console.error('Error exporting JSON:', error);
      showMessage(t.decks.exportError, 'error');
    }
  };

  const handleExportMissingCardsProxy = async () => {
    if (!collectionStats) return;

    try {
      setIsGeneratingProxy(true);

      // Get missing cards from collectionStats
      const missingCards = collectionStats.cards
        .map(cardInfo => {
          // Find the corresponding deck card
          const deckCard = deck.deckCards.find(dc => dc.cardId === cardInfo.cardId && !dc.isSideboard);
          if (!deckCard) return null;

          // Calculate missing quantity (owned includes both regular and foil)
          const totalOwned = cardInfo.quantityOwned + cardInfo.foilQuantityOwned;
          const needed = cardInfo.quantityInDeck;
          const missing = Math.max(0, needed - totalOwned);

          if (missing === 0) return null;

          return {
            card: deckCard.card,
            quantity: missing
          };
        })
        .filter((item): item is { card: any; quantity: number } => item !== null);

      if (missingCards.length === 0) {
        showMessage('Aucune carte manquante !', 'success');
        setIsGeneratingProxy(false);
        return;
      }

      // Generate PDF
      const pdfBytes = await generateProxyPDF(missingCards);

      // Download PDF
      const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${deck.name}_proxy_cartes_manquantes.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      showMessage('PDF des proxy généré avec succès !');
    } catch (error) {
      console.error('Error generating proxy PDF:', error);
      showMessage('Erreur lors de la génération du PDF', 'error');
    } finally {
      setIsGeneratingProxy(false);
    }
  };

  const handleExportRegistrationSheet = () => {
    const validation = validateCoreFormat(deck);

    if (!validation.isValid) {
      setCoreValidationErrors(validation.errors);
      return;
    }

    setShowRegistrationLanguageChoice(true);
  };

  const generateRegistrationSheetWithLanguage = async (lang: string) => {
    try {
      setIsGeneratingPDF(true);
      const pdfBytes = await generateRegistrationSheet(deck, lang);
      downloadRegistrationSheet(pdfBytes, deck.name);
      showMessage(t.decks.exportRegistrationSuccess);
      setShowRegistrationLanguageChoice(false);
    } catch (error) {
      console.error('Error generating registration sheet:', error);
      showMessage(t.decks.exportError, 'error');
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const tabs: { id: TabType; label: string }[] = [
    { id: 'share', label: t.decks.exportTabShare },
    { id: 'file', label: t.decks.exportTabFile },
    { id: 'tournament', label: t.decks.exportTabTournament },
  ];

  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-0 md:p-4"
      onClick={onClose}
    >
      <div
        className="bg-gray-900 rounded-none md:rounded-2xl w-full max-w-3xl h-full md:h-auto md:max-h-[90vh] flex flex-col shadow-2xl border-0 md:border border-gray-700"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gray-800 p-4 md:p-6 md:rounded-t-2xl border-b border-gray-700">
          <div className="flex justify-between items-start mb-4">
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-white mb-1">
                {t.decks.exportDeck}
              </h2>
              <p className="text-gray-400 text-sm">
                {deck.name} • {deck.deckCards.filter(dc => !dc.isSideboard).reduce((sum, dc) => sum + dc.quantity, 0)} {t.decks.cards}
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg p-2 transition-colors"
              aria-label={t.common.close}
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Tab Navigation */}
          <div className="flex gap-1 bg-gray-900 p-1 rounded-lg">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 px-6 py-3 rounded-md font-semibold transition-all ${
                  activeTab === tab.id
                    ? 'bg-purple-600 text-white shadow-lg scale-105'
                    : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Feedback Message */}
        {copiedMessage && (
          <div
            className={`mx-6 mt-4 p-3 rounded-lg ${
              messageType === 'success' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
            }`}
          >
            {copiedMessage}
          </div>
        )}

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-3 md:p-6">
          {activeTab === 'share' && (
            <div className="space-y-4">
              {/* Copy to Clipboard */}
              <div className="md:bg-gray-800 rounded-xl p-0 md:p-5 md:border border-gray-700 hover:border-purple-500/50 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-white mb-2">
                      {t.decks.exportCopyToClipboard}
                    </h3>
                    <p className="text-gray-400 text-sm mb-4">
                      {t.decks.exportCopyToClipboardDesc}
                    </p>

                    {showLanguageChoice ? (
                      <div className="space-y-3">
                        <p className="text-sm text-gray-300">{t.decks.selectLanguage}</p>
                        <div className="grid grid-cols-2 gap-2">
                          {['fr', 'en', 'de', 'it'].map((lang) => (
                            <button
                              key={lang}
                              onClick={() => copyTextToClipboard(lang)}
                              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors font-medium"
                            >
                              {t.languages[lang as keyof typeof t.languages]}
                            </button>
                          ))}
                        </div>
                        <button
                          onClick={() => setShowLanguageChoice(false)}
                          className="w-full px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
                        >
                          {t.common.cancel}
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={handleCopyToClipboard}
                        className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors font-medium"
                      >
                        {t.decks.copy}
                      </button>
                    )}
                  </div>
                  <div className="ml-4 text-purple-400">
                    <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Ink Table */}
              <div className="md:bg-gray-800 rounded-xl p-0 md:p-5 md:border border-gray-700 hover:border-purple-500/50 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-white mb-2">
                      {t.decks.exportInkTable}
                    </h3>
                    <p className="text-gray-400 text-sm mb-4">
                      {t.decks.exportInkTableDesc}
                    </p>
                    <button
                      onClick={handleInkTable}
                      className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors font-medium"
                    >
                      {t.decks.openInkTable}
                    </button>
                  </div>
                  <div className="ml-4 text-purple-400">
                    <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Lorcanito */}
              <div className="md:bg-gray-800 rounded-xl p-0 md:p-5 md:border border-gray-700 hover:border-purple-500/50 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-white mb-2">
                      {t.decks.exportLorcanito}
                    </h3>
                    <p className="text-gray-400 text-sm mb-4">
                      {t.decks.exportLorcanitoDesc}
                    </p>
                    <button
                      onClick={handleLorcanito}
                      className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors font-medium"
                    >
                      {t.decks.openLorcanito}
                    </button>
                  </div>
                  <div className="ml-4 text-purple-400">
                    <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'file' && (
            <div className="space-y-4">
              {/* Export missing cards as proxy - only show if collection stats available and there are missing cards */}
              {collectionStats && (collectionStats.totalRequired - collectionStats.totalOwned) > 0 && (
                <div className="bg-gradient-to-br from-amber-900/30 to-orange-900/30 rounded-xl p-5 border border-amber-700/50 hover:border-amber-500/50 transition-colors">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="text-lg font-semibold text-amber-100">
                          Cartes manquantes en Proxy
                        </h3>
                        <span className="px-2 py-0.5 bg-amber-600 text-white text-xs font-bold rounded">
                          {collectionStats.totalRequired - collectionStats.totalOwned} carte{(collectionStats.totalRequired - collectionStats.totalOwned) > 1 ? 's' : ''}
                        </span>
                      </div>
                      <p className="text-amber-200/80 text-sm mb-3">
                        Générez un PDF avec les cartes manquantes au format proxy (3x3 cartes par page A4).
                        Parfait pour imprimer et jouer en attendant de compléter votre collection !
                      </p>
                      <button
                        onClick={handleExportMissingCardsProxy}
                        disabled={isGeneratingProxy}
                        className="px-6 py-2 bg-amber-600 hover:bg-amber-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg transition-colors font-medium flex items-center gap-2"
                      >
                        {isGeneratingProxy ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                            Génération en cours...
                          </>
                        ) : (
                          <>
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                            </svg>
                            Générer le PDF des proxy
                          </>
                        )}
                      </button>
                    </div>
                    <div className="ml-4 text-amber-400">
                      <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                  </div>
                </div>
              )}

              {/* Export Image */}
              <div className="md:bg-gray-800 rounded-xl p-0 md:p-5 md:border border-gray-700 hover:border-purple-500/50 transition-colors">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-white mb-2">
                      {t.decks.exportImage}
                    </h3>
                    <p className="text-gray-400 text-sm">
                      {t.decks.exportImageDesc}
                    </p>
                  </div>
                  <div className="ml-4 text-purple-400">
                    <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                </div>

                <div className="space-y-4">
                  {/* View Mode */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      {t.decks.viewMode}
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['stack', 'badge', 'list'] as ExportViewMode[]).map((mode) => (
                        <button
                          key={mode}
                          onClick={() => handleViewModeChange(mode)}
                          className={`px-4 py-2 rounded-lg transition-colors font-medium ${
                            exportViewMode === mode
                              ? 'bg-purple-600 text-white'
                              : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                          }`}
                        >
                          {String(t.decks[`viewMode${mode.charAt(0).toUpperCase() + mode.slice(1)}` as keyof typeof t.decks])}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Sort Mode */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      {t.decks.sortMode}
                    </label>
                    <div className="grid grid-cols-4 gap-2">
                      {(['type', 'cost', 'name', 'custom'] as ExportSortMode[]).map((mode) => (
                        <button
                          key={mode}
                          onClick={() => handleSortModeChange(mode)}
                          className={`px-4 py-2 rounded-lg transition-colors font-medium ${
                            exportSortMode === mode
                              ? 'bg-purple-600 text-white'
                              : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                          }`}
                        >
                          {String(t.decks[`sortMode${mode.charAt(0).toUpperCase() + mode.slice(1)}` as keyof typeof t.decks])}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Columns selector */}
                  {onExportColumnsChange && (
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        {t.decks.chooseColumns || 'Nombre de colonnes'} : {exportColumns}
                      </label>
                      {(() => {
                        const isBadgeOrStack = exportViewMode === 'badge' || exportViewMode === 'stack';
                        const minCols = isBadgeOrStack ? 4 : 3;
                        const maxCols = isBadgeOrStack ? 8 : 6;
                        return (
                          <>
                            <input
                              type="range"
                              min={minCols}
                              max={maxCols}
                              value={Math.min(maxCols, Math.max(minCols, exportColumns))}
                              onChange={(e) => onExportColumnsChange(Number(e.target.value))}
                              className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-purple-600"
                            />
                            <div className="flex justify-between text-xs text-gray-400 mt-1">
                              <span>{minCols}</span>
                              <span>{maxCols}</span>
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  )}

                  {/* Export Options */}
                  {collectionStats && onExportOnlyMissingChange && (
                    <label className="flex items-center gap-2 text-gray-300">
                      <input
                        type="checkbox"
                        checked={exportOnlyMissing}
                        onChange={(e) => onExportOnlyMissingChange(e.target.checked)}
                        className="w-4 h-4 text-purple-600 bg-gray-700 border-gray-600 rounded focus:ring-purple-500"
                      />
                      <span className="text-sm">{t.decks.exportOnlyMissing}</span>
                    </label>
                  )}

                  {onExportIncludeSideboardChange && deck.deckCards.some(dc => dc.isSideboard) && (
                    <label className="flex items-center gap-2 text-gray-300">
                      <input
                        type="checkbox"
                        checked={exportIncludeSideboard}
                        onChange={(e) => onExportIncludeSideboardChange(e.target.checked)}
                        className="w-4 h-4 text-purple-600 bg-gray-700 border-gray-600 rounded focus:ring-purple-500"
                      />
                      <span className="text-sm">{t.decks.exportIncludeSideboard}</span>
                    </label>
                  )}

                  {onExportCropCardsChange && (exportViewMode === 'stack' || exportViewMode === 'badge') && (
                    <label className="flex items-center gap-2 text-gray-300">
                      <input
                        type="checkbox"
                        checked={exportCropCards}
                        onChange={(e) => onExportCropCardsChange(e.target.checked)}
                        className="w-4 h-4 text-purple-600 bg-gray-700 border-gray-600 rounded focus:ring-purple-500"
                      />
                      <span className="text-sm">{t.decks.exportCropCards || 'Rogner les cartes (65% haut)'}</span>
                    </label>
                  )}

                  {/* Image preview */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Aperçu
                    </label>
                    <div className="bg-gray-900 rounded-lg p-4 border border-gray-700">
                      {isGeneratingPreview ? (
                        <div className="flex items-center justify-center py-12">
                          <div className="text-center">
                            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500 mb-2"></div>
                            <p className="text-gray-400 text-sm">Génération de l'aperçu...</p>
                          </div>
                        </div>
                      ) : previewImageUrl ? (
                        <img
                          src={previewImageUrl}
                          alt="Deck preview"
                          className="w-full rounded-lg"
                        />
                      ) : (
                        <div className="flex items-center justify-center py-12">
                          <p className="text-gray-400 text-sm">Aperçu non disponible</p>
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={handleExportImage}
                    className="w-full px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors font-medium"
                  >
                    {t.decks.exportImageButton}
                  </button>
                </div>
              </div>

              {/* Export JSON */}
              <div className="md:bg-gray-800 rounded-xl p-0 md:p-5 md:border border-gray-700 hover:border-purple-500/50 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-white mb-2">
                      {t.decks.exportJSON}
                    </h3>
                    <p className="text-gray-400 text-sm mb-4">
                      {t.decks.exportJSONDesc}
                    </p>
                    <button
                      onClick={handleExportJSON}
                      className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors font-medium"
                    >
                      {t.decks.downloadJSON}
                    </button>
                  </div>
                  <div className="ml-4 text-purple-400">
                    <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'tournament' && (
            <div className="space-y-4">
              {/* Registration Sheet */}
              <div className="md:bg-gray-800 rounded-xl p-0 md:p-5 md:border border-gray-700 hover:border-purple-500/50 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-white mb-2">
                      {t.decks.exportRegistration}
                    </h3>
                    <p className="text-gray-400 text-sm mb-4">
                      {t.decks.exportRegistrationDesc}
                    </p>

                    {coreValidationErrors.length > 0 && (
                      <div className="mb-4 p-4 bg-red-500/20 border border-red-500/50 rounded-lg">
                        <h4 className="text-red-400 font-semibold mb-2">
                          {t.decks.validationErrors || 'Validation errors'}
                        </h4>
                        <ul className="list-disc list-inside space-y-1 text-sm text-red-300">
                          {coreValidationErrors.map((error, index) => {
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

                            return <li key={index}>{message}</li>;
                          })}
                        </ul>
                        <button
                          onClick={() => setCoreValidationErrors([])}
                          className="mt-3 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors text-sm"
                        >
                          {t.common.close}
                        </button>
                      </div>
                    )}

                    {showRegistrationLanguageChoice ? (
                      <div className="space-y-3">
                        <p className="text-sm text-gray-300">{t.decks.selectLanguage}</p>
                        <div className="grid grid-cols-2 gap-2">
                          {['fr', 'en', 'de', 'it'].map((lang) => (
                            <button
                              key={lang}
                              onClick={() => generateRegistrationSheetWithLanguage(lang)}
                              disabled={isGeneratingPDF}
                              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg transition-colors font-medium"
                            >
                              {isGeneratingPDF ? t.decks.generating : t.languages[lang as keyof typeof t.languages]}
                            </button>
                          ))}
                        </div>
                        <button
                          onClick={() => setShowRegistrationLanguageChoice(false)}
                          disabled={isGeneratingPDF}
                          className="w-full px-4 py-2 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                        >
                          {t.common.cancel}
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={handleExportRegistrationSheet}
                        className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors font-medium"
                      >
                        {t.decks.generateRegistration}
                      </button>
                    )}
                  </div>
                  <div className="ml-4 text-purple-400">
                    <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Tournament Info */}
              <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4">
                <div className="flex items-start gap-3">
                  <svg className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-sm text-blue-300">
                    {t.decks.tournamentInfo}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer with close button */}
        <div className="p-4 border-t border-gray-700 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors font-medium"
          >
            {t.common.close}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ExportDeckModal;
