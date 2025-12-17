import { useState, useEffect } from 'react';
import html2canvas from 'html2canvas';
import type { DeckWithCards, DeckCollectionStats } from '../../types/deck.types';
import { useLanguage } from '../../i18n/LanguageContext';
import type { ExportViewMode, ExportSortMode } from './DeckImageExporter';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  deck: DeckWithCards;
  onDownloadImage: () => void;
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

type TabType = 'link' | 'image';

export function ShareModal({ isOpen, onClose, deck, exportViewMode, onExportViewModeChange, exportSortMode, onExportSortModeChange, exportColumns = 6, onExportColumnsChange, collectionStats, exportOnlyMissing = false, onExportOnlyMissingChange, exportIncludeSideboard = false, onExportIncludeSideboardChange, exportCropCards = false, onExportCropCardsChange }: ShareModalProps) {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<TabType>('link');
  const [copied, setCopied] = useState(false);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [isGeneratingPreview, setIsGeneratingPreview] = useState(false);
  const [isCopyingImage, setIsCopyingImage] = useState(false);
  const [imageCopied, setImageCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);

  // Check if Web Share API is available
  useEffect(() => {
    setCanShare(!!navigator.share);
  }, []);

  // Generate preview image when modal opens
  useEffect(() => {
    if (!isOpen || activeTab !== 'image') {
      return;
    }

    // Generate preview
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
          backgroundColor: null,
          useCORS: true,
          allowTaint: true,
          logging: false,
        } as any);

        canvas.toBlob((blob) => {
          if (blob) {
            const url = URL.createObjectURL(blob);
            setPreviewImageUrl(url);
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
    };
  }, [isOpen, activeTab, exportViewMode, exportSortMode, exportColumns, exportOnlyMissing, exportIncludeSideboard, exportCropCards]);

  if (!isOpen) return null;

  const deckUrl = `${window.location.origin}/decks/${deck.id}`;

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
      // Try to share with image if available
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

      // Fallback to sharing just the link
      await navigator.share({
        title: deck.name,
        text: `${t.decks.share.twitterMessage.replace('{name}', deck.name)}`,
        url: deckUrl,
      });
    } catch (error) {
      // User cancelled or sharing failed
      console.error('Native share failed:', error);
    }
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
        backgroundColor: null,
        useCORS: true,
        allowTaint: true,
        logging: false,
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

  const handleViewModeChange = (mode: ExportViewMode) => {
    onExportViewModeChange(mode);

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

  const tabs: { id: TabType; label: string; icon: JSX.Element }[] = [
    {
      id: 'link',
      label: 'Lien & Réseaux sociaux',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
        </svg>
      ),
    },
    {
      id: 'image',
      label: 'Image',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      ),
    },
  ];

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-0 md:p-4"
      onClick={onClose}
    >
      <div
        className="bg-gray-900 rounded-none md:rounded-2xl max-w-4xl w-full h-full md:h-auto md:max-h-[90vh] flex flex-col shadow-2xl border-0 md:border border-gray-700"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gray-800 p-4 md:p-6 md:rounded-t-2xl border-b border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold text-white">{t.decks.share.title}</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg p-2 transition-colors"
              aria-label="Close"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
                className={`flex-1 px-6 py-3 rounded-md font-semibold transition-all flex items-center justify-center gap-2 ${
                  activeTab === tab.id
                    ? 'bg-purple-600 text-white shadow-lg scale-105'
                    : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-3 md:p-6">
          {activeTab === 'link' && (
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

          {activeTab === 'image' && (
            <div className="space-y-6">
              {/* View mode selector */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  {t.decks.chooseViewMode || 'Vue de l\'export'}
                </label>
                <div className="flex items-center gap-2">
                  {/* Stack view button */}
                  <button
                    onClick={() => handleViewModeChange('stack')}
                    className={`flex-1 p-3 rounded transition flex flex-col items-center gap-2 ${
                      exportViewMode === 'stack'
                        ? 'bg-purple-600 text-white'
                        : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
                    }`}
                    title={t.decks.viewModeStack || 'Vue empilée'}
                  >
                    <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                      <rect x="4" y="3" width="16" height="2.5" rx="0.5" />
                      <rect x="4" y="7" width="16" height="2.5" rx="0.5" />
                      <rect x="4" y="11" width="16" height="10" rx="1" />
                    </svg>
                    <span className="text-xs font-medium">{t.decks.viewModeStack || 'Empilée'}</span>
                  </button>
                  {/* Badge view button */}
                  <button
                    onClick={() => handleViewModeChange('badge')}
                    className={`flex-1 p-3 rounded transition flex flex-col items-center gap-2 ${
                      exportViewMode === 'badge'
                        ? 'bg-purple-600 text-white'
                        : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
                    }`}
                    title={t.decks.viewModeBadge || 'Vue avec badge'}
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                    </svg>
                    <span className="text-xs font-medium">{t.decks.viewModeBadge || 'Badge'}</span>
                  </button>
                  {/* List view button */}
                  <button
                    onClick={() => handleViewModeChange('list')}
                    className={`flex-1 p-3 rounded transition flex flex-col items-center gap-2 ${
                      exportViewMode === 'list'
                        ? 'bg-purple-600 text-white'
                        : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
                    }`}
                    title={t.decks.viewModeList || 'Vue liste'}
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                    </svg>
                    <span className="text-xs font-medium">{t.decks.viewModeList || 'Liste'}</span>
                  </button>
                </div>
              </div>

              {/* Sort mode selector */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  {t.decks.chooseSortMode || 'Tri des cartes'}
                </label>
                <div className="flex items-center gap-2">
                  {/* Sort by type button */}
                  <button
              onClick={() => onExportSortModeChange('type')}
              className={`flex-1 p-3 rounded transition flex flex-col items-center gap-2 ${
                exportSortMode === 'type'
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
              }`}
              title={t.decks.sortModeType || 'Par type'}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
              <span className="text-xs font-medium">{t.decks.sortModeType || 'Par type'}</span>
            </button>
            {/* Sort by cost button */}
            <button
              onClick={() => onExportSortModeChange('cost')}
              className={`flex-1 p-3 rounded transition flex flex-col items-center gap-2 ${
                exportSortMode === 'cost'
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
              }`}
              title={t.decks.sortModeCost || 'Par coût'}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 11l5-5m0 0l5 5m-5-5v12" />
              </svg>
              <span className="text-xs font-medium">{t.decks.sortModeCost || 'Par coût'}</span>
            </button>
            {/* Sort by name button */}
            <button
              onClick={() => onExportSortModeChange('name')}
              className={`flex-1 p-3 rounded transition flex flex-col items-center gap-2 ${
                exportSortMode === 'name'
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
              }`}
              title={t.decks.sortModeName || 'Par nom'}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
              </svg>
              <span className="text-xs font-medium">{t.decks.sortModeName || 'Par nom'}</span>
            </button>
            {/* Sort by custom button */}
            <button
              onClick={() => onExportSortModeChange('custom')}
              className={`flex-1 p-3 rounded transition flex flex-col items-center gap-2 ${
                exportSortMode === 'custom'
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
              }`}
              title={t.decks.sortByCustom || 'Personnalisé'}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
              </svg>
              <span className="text-xs font-medium">{t.decks.sortByCustom || 'Personnalisé'}</span>
            </button>
          </div>
        </div>

        {/* Columns selector */}
        {onExportColumnsChange && (
          <div className="mb-6">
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

        {/* Export only missing cards option - only show if user has collection stats and is between 1-99% */}
        {collectionStats && onExportOnlyMissingChange && collectionStats.percentage > 0 && collectionStats.percentage < 100 && (
          <div className="mb-6">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={exportOnlyMissing}
                onChange={(e) => onExportOnlyMissingChange(e.target.checked)}
                className="w-5 h-5 text-purple-600 bg-gray-700 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
              />
              <div>
                <span className="text-sm font-medium text-gray-300">
                  {t.decks.share.exportOnlyMissing || 'Exporter uniquement les cartes manquantes'}
                </span>
                <p className="text-xs text-gray-400 mt-0.5">
                  {t.decks.share.exportOnlyMissingHint || 'Parfait pour partager votre liste de recherche sur les réseaux sociaux'}
                </p>
              </div>
            </label>
          </div>
        )}

        {/* Include sideboard option - show if deck has sideboard cards */}
        {deck.deckCards.some(dc => dc.isSideboard) && onExportIncludeSideboardChange && (
          <div className="mb-6 p-0 md:p-4 md:bg-gray-700 rounded-lg">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={exportIncludeSideboard}
                onChange={(e) => onExportIncludeSideboardChange(e.target.checked)}
                className="w-5 h-5 text-purple-600 bg-gray-600 border-gray-500 rounded focus:ring-purple-500 focus:ring-2"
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

        {/* Crop cards option - show only for stack and badge view modes */}
        {onExportCropCardsChange && (exportViewMode === 'stack' || exportViewMode === 'badge') && (
          <div className="mb-6 p-0 md:p-4 md:bg-gray-700 rounded-lg">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={exportCropCards}
                onChange={(e) => onExportCropCardsChange(e.target.checked)}
                className="w-5 h-5 text-purple-600 bg-gray-600 border-gray-500 rounded focus:ring-purple-500 focus:ring-2"
              />
              <div>
                <span className="text-sm font-medium text-gray-200">
                  {t.decks.exportCropCards || 'Rogner les cartes (afficher seulement le haut)'}
                </span>
              </div>
            </label>
          </div>
        )}

        {/* Deck image preview */}
        <div className="mb-6">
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

              {/* Copy deck image to clipboard button */}
              <div>
                <button
                  onClick={handleCopyImageToClipboard}
                  disabled={isGeneratingPreview || isCopyingImage}
                  className={`w-full px-4 py-3 rounded-lg font-semibold transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed ${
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
                      <span>{t.decks.share.imageCopied || 'Image copiée !'}</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                      <span>{t.decks.share.copyImageToClipboard || 'Copier l\'image dans le presse-papier'}</span>
                    </>
                  )}
                </button>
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
}
