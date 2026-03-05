import { useState, useEffect } from 'react';
import html2canvas from 'html2canvas';
import type { DeckWithCards, DeckCollectionStats } from '../../types/deck.types';
import { useLanguage } from '../../i18n/LanguageContext';
import { LoadingSpinner } from '../common/LoadingSpinner';
import {
  exportDeckAsText,
  generateInkTableUrl,
  generateLorcanitoUrl,
  generateDuelsInkUrl,
  copyToClipboard,
  exportDeckAsJSON,
  downloadJSON,
} from '../../utils/deckExport';
import {
  validateCoreFormat,
  generateRegistrationSheet,
  downloadRegistrationSheet,
  type CoreValidationError,
} from '../../utils/registrationSheet';
import { ProxyModal } from '../cards/ProxyModal';
import { ProxyProvider, type ProxyCard } from '../../contexts/ProxyContext';
import type { ExportViewMode, ExportSortMode } from './DeckImageExporter';

interface DeckShareExportModalProps {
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

type CategoryType = 'menu' | 'share' | 'image' | 'text' | 'pdf';

export function DeckShareExportModal({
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
}: DeckShareExportModalProps) {
  const { t, language } = useLanguage();

  // Category state
  const [activeCategory, setActiveCategory] = useState<CategoryType>('menu');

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
  const [isCopyingImage, setIsCopyingImage] = useState(false);
  const [imageCopied, setImageCopied] = useState(false);

  // Proxy modal state
  const [isProxyModalOpen, setIsProxyModalOpen] = useState(false);

  // Share states
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);

  // Check if Web Share API is available
  useEffect(() => {
    setCanShare(!!navigator.share);
  }, []);

  // Reset to menu when modal opens
  useEffect(() => {
    if (isOpen) {
      setActiveCategory('menu');
    }
  }, [isOpen]);

  // Generate preview image when on image category
  useEffect(() => {
    if (!isOpen || activeCategory !== 'image') {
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
          scale: 1, // Force scale 1 for consistent output regardless of device pixel ratio (Retina)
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
  }, [isOpen, activeCategory, exportViewMode, exportSortMode, exportColumns, exportOnlyMissing, exportIncludeSideboard, exportCropCards]);

  if (!isOpen) return null;

  const deckUrl = `${window.location.origin}/decks/${deck.id}`;

  const showMessage = (message: string, type: 'success' | 'error' = 'success') => {
    setCopiedMessage(message);
    setMessageType(type);
    setTimeout(() => setCopiedMessage(null), 3000);
  };

  // ===== SHARE HANDLERS =====
  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(deckUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  const handleShareTwitter = () => {
    const text = t.decks.share.twitterMessage.replace('{name}', deck.name);
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(deckUrl)}`;
    window.open(url, '_blank', 'width=550,height=420');
  };

  const handleShareFacebook = () => {
    const url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(deckUrl)}`;
    window.open(url, '_blank', 'width=550,height=420');
  };

  const handleShareReddit = () => {
    const title = `${deck.name} - LorcaHub`;
    const url = `https://www.reddit.com/submit?url=${encodeURIComponent(deckUrl)}&title=${encodeURIComponent(title)}`;
    window.open(url, '_blank', 'width=850,height=600');
  };

  const handleShareDiscord = async () => {
    const message = `${t.decks.share.discordMessage.replace('{name}', deck.name)}\n${deckUrl}`;
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  const handleNativeShare = async () => {
    try {
      if (previewImageUrl && navigator.canShare) {
        const response = await fetch(previewImageUrl);
        const blob = await response.blob();
        const file = new File([blob], `${deck.name}.png`, { type: 'image/png' });

        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: deck.name,
            text: `${t.decks.share.twitterMessage.replace('{name}', deck.name)}`,
            url: deckUrl,
            files: [file],
          });
          return;
        }
      }

      await navigator.share({
        title: deck.name,
        text: `${t.decks.share.twitterMessage.replace('{name}', deck.name)}`,
        url: deckUrl,
      });
    } catch (error) {
      console.error('Native share failed:', error);
    }
  };

  // ===== IMAGE HANDLERS =====
  const handleViewModeChange = (mode: ExportViewMode) => {
    onExportViewModeChange(mode);
    localStorage.setItem('deckExportViewMode', mode);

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

  const handleCopyImageToClipboard = async () => {
    setIsCopyingImage(true);
    setImageCopied(false);
    try {
      const exportElement = document.getElementById('deck-export-preview');
      if (!exportElement) {
        setIsCopyingImage(false);
        return;
      }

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
        scale: 1, // Force scale 1 for consistent output regardless of device pixel ratio (Retina)
      } as any);

      canvas.toBlob(async (blob) => {
        if (blob) {
          try {
            await navigator.clipboard.write([
              new ClipboardItem({ 'image/png': blob })
            ]);
            setImageCopied(true);
            setTimeout(() => setImageCopied(false), 3000);
          } catch (err) {
            console.error('Failed to copy image to clipboard:', err);
          }
        }
        setIsCopyingImage(false);
      }, 'image/png');
    } catch (error) {
      console.error('Error copying image to clipboard:', error);
      setIsCopyingImage(false);
    }
  };

  const handleDownloadImage = () => {
    try {
      if (previewBlob) {
        const viewModeNames: Record<ExportViewMode, string> = {
          stack: 'empilee',
          badge: 'badge',
          list: 'liste',
        };
        const filename = `${deck.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_${viewModeNames[exportViewMode]}_deck.jpg`;

        // Convert PNG preview blob to JPEG for smaller file size
        const img = new Image();
        const previewUrl = URL.createObjectURL(previewBlob);
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#1F2937';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0);
          }
          URL.revokeObjectURL(previewUrl);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
          const byteString = atob(dataUrl.split(',')[1]);
          const arrayBuffer = new ArrayBuffer(byteString.length);
          const uint8Array = new Uint8Array(arrayBuffer);
          for (let i = 0; i < byteString.length; i++) {
            uint8Array[i] = byteString.charCodeAt(i);
          }
          const jpegBlob = new Blob([uint8Array], { type: 'image/jpeg' });
          const url = URL.createObjectURL(jpegBlob);
          const link = document.createElement('a');
          link.href = url;
          link.download = filename;
          link.click();
          URL.revokeObjectURL(url);
          showMessage(t.decks.exportImageSuccess);
        };
        img.onerror = () => {
          URL.revokeObjectURL(previewUrl);
          showMessage(t.decks.exportError, 'error');
        };
        img.src = previewUrl;
      }
    } catch (error) {
      console.error('Error downloading image:', error);
      showMessage(t.decks.exportError, 'error');
    }
  };

  // ===== TEXT HANDLERS =====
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

  const handleDuelsInk = () => {
    try {
      const url = generateDuelsInkUrl(deck);
      window.open(url, '_blank');
      showMessage(t.decks.exportDuelsInkSuccess);
    } catch (error) {
      console.error('Error generating duels.ink URL:', error);
      showMessage(t.decks.exportError, 'error');
    }
  };

  const handleExportJSON = () => {
    try {
      const json = exportDeckAsJSON(deck, language);
      downloadJSON(json, `${deck.name}.json`);
      showMessage(t.decks.exportJSONSuccess);
    } catch (error) {
      console.error('Error exporting JSON:', error);
      showMessage(t.decks.exportError, 'error');
    }
  };

  // ===== PDF HANDLERS =====
  // Prepare proxy cards data for ProxyModal
  const getAllProxyCards = (): ProxyCard[] => {
    return deck.deckCards
      .filter(dc => !dc.isSideboard)
      .map(dc => ({
        cardId: dc.cardId,
        quantity: dc.quantity,
      }));
  };

  const getMissingProxyCards = (): ProxyCard[] => {
    if (!collectionStats) return [];

    return collectionStats.cards
      .map(cardInfo => {
        const deckCard = deck.deckCards.find(dc => dc.cardId === cardInfo.cardId && !dc.isSideboard);
        if (!deckCard) return null;

        const totalOwned = cardInfo.quantityOwned + cardInfo.foilQuantityOwned;
        const needed = cardInfo.quantityInDeck;
        const missing = Math.max(0, needed - totalOwned);

        if (missing === 0) return null;

        return {
          cardId: cardInfo.cardId,
          quantity: missing,
        };
      })
      .filter((item): item is ProxyCard => item !== null);
  };

  const handleOpenProxyModal = () => {
    setIsProxyModalOpen(true);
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

  // Calculate missing cards count
  const missingCardsCount = collectionStats
    ? (collectionStats.totalRequired - collectionStats.totalOwned)
    : 0;

  // ===== CATEGORY CARDS =====
  const categories = [
    {
      id: 'share' as const,
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
        </svg>
      ),
      label: t.decks.shareExport?.categoryShare || 'Partager',
      description: t.decks.shareExport?.categoryShareDesc || 'Lien et reseaux sociaux',
      borderColor: 'border-blue-500',
      hoverBorderColor: 'hover:border-blue-400',
      iconColor: 'text-blue-500',
    },
    {
      id: 'image' as const,
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      ),
      label: t.decks.shareExport?.categoryImage || 'Image',
      description: t.decks.shareExport?.categoryImageDesc || 'Export visuel du deck',
      borderColor: 'border-purple-500',
      hoverBorderColor: 'hover:border-purple-400',
      iconColor: 'text-purple-500',
    },
    {
      id: 'text' as const,
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      ),
      label: t.decks.shareExport?.categoryText || 'Texte',
      description: t.decks.shareExport?.categoryTextDesc || 'Liste, JSON, liens externes',
      borderColor: 'border-emerald-500',
      hoverBorderColor: 'hover:border-emerald-400',
      iconColor: 'text-emerald-500',
    },
    {
      id: 'pdf' as const,
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
        </svg>
      ),
      label: t.decks.shareExport?.categoryPdf || 'PDF',
      description: t.decks.shareExport?.categoryPdfDesc || 'Proxy et fiche tournoi',
      borderColor: 'border-amber-500',
      hoverBorderColor: 'hover:border-amber-400',
      iconColor: 'text-amber-500',
    },
  ];

  // ===== RENDER =====
  return (
    <>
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
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <div className="flex items-center gap-3">
                {activeCategory !== 'menu' && (
                  <button
                    onClick={() => setActiveCategory('menu')}
                    className="text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg p-2 transition-colors"
                  >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>
                )}
                <div>
                  <h2 className="text-2xl font-bold text-white">
                    {activeCategory === 'menu'
                      ? (t.decks.shareExport?.title || 'Partager & Exporter')
                      : categories.find(c => c.id === activeCategory)?.label}
                  </h2>
                  <p className="text-gray-400 text-sm">
                    {deck.name} - {deck.deckCards.filter(dc => !dc.isSideboard).reduce((sum, dc) => sum + dc.quantity, 0)} {t.decks.cards}
                  </p>
                </div>
              </div>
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

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6">
          {/* ===== MENU (category selection) ===== */}
          {activeCategory === 'menu' && (
            <div className="grid grid-cols-2 gap-4">
              {categories.map((category) => (
                <button
                  key={category.id}
                  onClick={() => setActiveCategory(category.id)}
                  className={`p-6 rounded-xl bg-gray-800 border-2 ${category.borderColor} ${category.hoverBorderColor} hover:bg-gray-750 transition-all duration-200 text-left group`}
                >
                  <div className={`${category.iconColor} mb-3 transition-colors`}>
                    {category.icon}
                  </div>
                  <h3 className="text-lg font-bold text-white mb-1">{category.label}</h3>
                  <p className="text-gray-400 text-sm">{category.description}</p>
                </button>
              ))}
            </div>
          )}

          {/* ===== SHARE CATEGORY ===== */}
          {activeCategory === 'share' && (
            <div className="space-y-6">
              {/* Deck URL with copy button */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  {t.decks.share.linkLabel}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={deckUrl}
                    readOnly
                    className="flex-1 px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none"
                  />
                  <button
                    onClick={handleCopyLink}
                    className={`px-4 py-2 rounded-lg font-semibold transition flex items-center gap-2 ${
                      copied
                        ? 'bg-green-600 text-white'
                        : 'bg-purple-600 hover:bg-purple-700 text-white'
                    }`}
                  >
                    {copied ? (
                      <>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        {t.decks.share.copied}
                      </>
                    ) : (
                      <>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                        {t.decks.share.copy}
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Native share button (mobile only) */}
              {canShare && (
                <div>
                  <button
                    onClick={handleNativeShare}
                    className="w-full px-4 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-lg font-semibold transition flex items-center justify-center gap-2"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                    </svg>
                    <span>{t.decks.share.nativeShare || 'Partager'}</span>
                  </button>
                </div>
              )}

              {/* Social media sharing buttons */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  {t.decks.share.socialMedia}
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {/* X (Twitter) */}
                  <button
                    onClick={handleShareTwitter}
                    className="flex items-center justify-center gap-2 px-4 py-3 bg-black hover:bg-gray-900 text-white rounded-lg font-semibold transition"
                  >
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                    </svg>
                    X
                  </button>

                  {/* Facebook */}
                  <button
                    onClick={handleShareFacebook}
                    className="flex items-center justify-center gap-2 px-4 py-3 bg-[#4267B2] hover:bg-[#365899] text-white rounded-lg font-semibold transition"
                  >
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                    </svg>
                    Facebook
                  </button>

                  {/* Reddit */}
                  <button
                    onClick={handleShareReddit}
                    className="flex items-center justify-center gap-2 px-4 py-3 bg-[#FF4500] hover:bg-[#e03d00] text-white rounded-lg font-semibold transition"
                  >
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z" />
                    </svg>
                    Reddit
                  </button>

                  {/* Discord */}
                  <button
                    onClick={handleShareDiscord}
                    className="flex items-center justify-center gap-2 px-4 py-3 bg-[#5865F2] hover:bg-[#4752c4] text-white rounded-lg font-semibold transition"
                  >
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
                    </svg>
                    Discord
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ===== IMAGE CATEGORY ===== */}
          {activeCategory === 'image' && (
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
              {deck.deckCards.some(dc => dc.isSideboard) && onExportIncludeSideboardChange && (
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
                  {t.decks.shareExport?.preview || 'Apercu'}
                </label>
                <div className="bg-gray-900 rounded-lg p-4 border border-gray-700">
                  {isGeneratingPreview ? (
                    <div className="flex items-center justify-center py-12">
                      <LoadingSpinner text={t.decks.shareExport?.generatingPreview || 'Generation de l\'apercu...'} size="sm" />
                    </div>
                  ) : previewImageUrl ? (
                    <img
                      src={previewImageUrl}
                      alt="Deck preview"
                      className="w-full rounded-lg"
                    />
                  ) : (
                    <div className="flex items-center justify-center py-12">
                      <p className="text-gray-400 text-sm">{t.decks.shareExport?.previewUnavailable || 'Apercu non disponible'}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Action buttons */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={handleCopyImageToClipboard}
                  disabled={isGeneratingPreview || isCopyingImage}
                  className={`px-4 py-3 rounded-lg font-semibold transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed ${
                    imageCopied
                      ? 'bg-green-600 text-white'
                      : 'bg-amber-600 hover:bg-amber-700 text-white'
                  }`}
                >
                  {isCopyingImage ? (
                    <>
                      <div className="inline-block animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                      <span>{t.decks.share.copyingImage || 'Copie en cours...'}</span>
                    </>
                  ) : imageCopied ? (
                    <>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      <span>{t.decks.shareExport?.imageCopied || 'Image copiee !'}</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                      <span>{t.decks.shareExport?.copyToClipboard || 'Copier'}</span>
                    </>
                  )}
                </button>

                <button
                  onClick={handleDownloadImage}
                  disabled={isGeneratingPreview || !previewBlob}
                  className="px-4 py-3 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-semibold transition flex items-center justify-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  <span>{t.decks.shareExport?.downloadImage || 'Telecharger'}</span>
                </button>
              </div>
            </div>
          )}

          {/* ===== TEXT CATEGORY ===== */}
          {activeCategory === 'text' && (
            <div className="space-y-4">
              {/* Copy to Clipboard */}
              <div className="bg-gray-800 rounded-xl p-5 border border-gray-700 hover:border-purple-500/50 transition-colors">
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

              {/* Export JSON */}
              <div className="bg-gray-800 rounded-xl p-5 border border-gray-700 hover:border-purple-500/50 transition-colors">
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

              {/* duels.ink */}
              <div className="bg-gradient-to-br from-blue-900/30 to-purple-900/30 rounded-xl p-5 border border-blue-500/50 hover:border-blue-400/70 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-white mb-2">
                      {t.decks.exportDuelsInk}
                    </h3>
                    <p className="text-gray-400 text-sm mb-4">
                      {t.decks.exportDuelsInkDesc}
                    </p>
                    <button
                      onClick={handleDuelsInk}
                      className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors font-medium"
                    >
                      {t.decks.openDuelsInk}
                    </button>
                  </div>
                  <div className="ml-4 text-purple-400">
                    <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Ink Table */}
              <div className="bg-gray-800 rounded-xl p-5 border border-gray-700 hover:border-purple-500/50 transition-all opacity-60 hover:opacity-100">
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
              <div className="bg-gray-800 rounded-xl p-5 border border-gray-700 hover:border-purple-500/50 transition-all opacity-60 hover:opacity-100">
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

          {/* ===== PDF CATEGORY ===== */}
          {activeCategory === 'pdf' && (
            <div className="space-y-4">
              {/* Print Proxies - always visible */}
              <div className="bg-gradient-to-br from-purple-900/30 to-pink-900/30 rounded-xl p-5 border border-purple-700/50 hover:border-purple-500/50 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="text-lg font-semibold text-purple-100">
                        {t.decks.shareExport?.proxyTitle || 'Imprimer des Proxies'}
                      </h3>
                    </div>
                    <p className="text-purple-200/80 text-sm mb-3">
                      {t.decks.shareExport?.proxyDesc || 'Générez un PDF de proxy pour vos cartes (tout le deck ou manquantes)'}
                    </p>
                    <button
                      onClick={handleOpenProxyModal}
                      className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors font-medium flex items-center gap-2"
                    >
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                      </svg>
                      {t.decks.shareExport?.openProxyModal || 'Imprimer des Proxies'}
                    </button>
                  </div>
                  <div className="ml-4 text-purple-400">
                    <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Registration Sheet */}
              <div className="bg-gray-800 rounded-xl p-5 border border-gray-700 hover:border-purple-500/50 transition-colors">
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

    {/* Proxy Modal - rendered outside the backdrop to avoid event propagation issues */}
    <ProxyProvider>
      <ProxyModal
        isOpen={isProxyModalOpen}
        onClose={() => setIsProxyModalOpen(false)}
        deckMode={{
          deckName: deck.name,
          allCards: getAllProxyCards(),
          missingCards: getMissingProxyCards(),
          hasMissingCards: missingCardsCount > 0,
        }}
      />
    </ProxyProvider>
    </>
  );
}
