import { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { useLanguage } from '@/i18n/LanguageContext';
import { UserCardCollection } from '@/types/collection.types';
import { CollectionListImageExporter, CollectionListImageExporterRef } from './CollectionListImageExporter';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  url: string;
  title: string;
  shareMessage?: string;
  accentColor?: 'purple' | 'pink' | 'green';
  cards?: UserCardCollection[];
  listType?: 'wishlist' | 'trade';
}

// Maximum cards allowed for image export
const MAX_CARDS_FOR_IMAGE = 80;

// Calculate columns based on number of cards (between 4 and 7)
function calculateColumns(cardCount: number): number {
  if (cardCount <= 16) return 4;
  if (cardCount <= 30) return 5;
  if (cardCount <= 54) return 6;
  return 7;
}

export function ShareModal({ isOpen, onClose, url, title, shareMessage, accentColor = 'purple', cards, listType }: ShareModalProps) {
  const { t, language } = useLanguage();
  const [copied, setCopied] = useState(false);
  const [copiedImage, setCopiedImage] = useState(false);
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string | null>(null);
  const [isQrZoomed, setIsQrZoomed] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isCopying, setIsCopying] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isGeneratingPreview, setIsGeneratingPreview] = useState(false);
  const exporterRef = useRef<CollectionListImageExporterRef>(null);

  // Limit cards and calculate columns
  const hasExceededLimit = cards && cards.length > MAX_CARDS_FOR_IMAGE;
  const limitedCards = cards ? cards.slice(0, MAX_CARDS_FOR_IMAGE) : [];
  const columns = calculateColumns(limitedCards.length);

  const colorClasses = {
    purple: {
      border: 'border-purple-600',
      bg: 'bg-purple-600',
      bgHover: 'hover:bg-purple-700',
      infoBg: 'bg-purple-900 bg-opacity-30 border-purple-600',
      infoText: 'text-purple-200',
      ring: 'focus:ring-purple-500',
    },
    pink: {
      border: 'border-pink-600',
      bg: 'bg-pink-600',
      bgHover: 'hover:bg-pink-700',
      infoBg: 'bg-pink-900 bg-opacity-30 border-pink-600',
      infoText: 'text-pink-200',
      ring: 'focus:ring-pink-500',
    },
    green: {
      border: 'border-green-600',
      bg: 'bg-green-600',
      bgHover: 'hover:bg-green-700',
      infoBg: 'bg-green-900 bg-opacity-30 border-green-600',
      infoText: 'text-green-200',
      ring: 'focus:ring-green-500',
    },
  };

  const colors = colorClasses[accentColor];

  useEffect(() => {
    if (isOpen && url) {
      QRCode.toDataURL(url, {
        width: 160,
        margin: 2,
        color: {
          dark: '#FFFFFF',
          light: '#1F2937',
        },
      }).then(setQrCodeDataUrl).catch(console.error);
    }
  }, [isOpen, url]);

  // Generate preview when modal opens with cards
  useEffect(() => {
    if (isOpen && limitedCards.length > 0 && listType && exporterRef.current) {
      setIsGeneratingPreview(true);
      // Small delay to ensure the exporter is rendered
      const timer = setTimeout(async () => {
        const preview = await exporterRef.current?.generatePreview();
        setPreviewUrl(preview ?? null);
        setIsGeneratingPreview(false);
      }, 100);
      return () => clearTimeout(timer);
    } else {
      setPreviewUrl(null);
    }
  }, [isOpen, limitedCards.length, listType]);

  if (!isOpen) return null;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  const handleShareTwitter = () => {
    const text = shareMessage || t.collection?.shareTwitterMessage || 'Check out my Lorcana collection!';
    const shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
    window.open(shareUrl, '_blank', 'width=550,height=420');
  };

  const handleShareFacebook = () => {
    const shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
    window.open(shareUrl, '_blank', 'width=550,height=420');
  };

  const handleShareReddit = () => {
    const redditTitle = title;
    const shareUrl = `https://www.reddit.com/submit?url=${encodeURIComponent(url)}&title=${encodeURIComponent(redditTitle)}`;
    window.open(shareUrl, '_blank', 'width=850,height=600');
  };

  const handleShareDiscord = async () => {
    const message = `${shareMessage || t.collection?.shareDiscordMessage || 'Check out this!'}\n${url}`;
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  const handleExportImage = async () => {
    if (!exporterRef.current) return;
    setIsExporting(true);
    try {
      await exporterRef.current.exportImage();
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopyImage = async () => {
    if (!exporterRef.current) return;
    setIsCopying(true);
    try {
      const success = await exporterRef.current.copyToClipboard();
      if (success) {
        setCopiedImage(true);
        setTimeout(() => setCopiedImage(false), 2000);
      }
    } finally {
      setIsCopying(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className={`bg-gray-800 rounded-lg p-6 max-w-2xl w-full mx-4 border-2 ${colors.border}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-white">
            {title}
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

        {/* URL with QR code */}
        <div className="mb-6 flex flex-col sm:flex-row gap-4">
          {/* QR Code */}
          {qrCodeDataUrl && (
            <div className="flex justify-center sm:justify-start flex-shrink-0">
              <button
                onClick={() => setIsQrZoomed(true)}
                className={`focus:outline-none ${colors.ring} rounded-lg transition hover:opacity-80`}
              >
                <img
                  src={qrCodeDataUrl}
                  alt="QR Code"
                  className="w-28 h-28 rounded-lg cursor-zoom-in"
                />
              </button>
            </div>
          )}

          {/* URL and copy button */}
          <div className="flex-1 flex flex-col justify-center">
            <label className="block text-sm font-medium text-gray-300 mb-2">
              {t.collection?.shareLinkLabel || 'Link'}
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={url}
                readOnly
                className="flex-1 px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none text-sm"
              />
              <button
                onClick={handleCopyLink}
                className={`p-2 sm:px-4 sm:py-2 rounded-lg font-semibold transition flex items-center gap-2 ${
                  copied
                    ? 'bg-green-600 text-white'
                    : `${colors.bg} ${colors.bgHover} text-white`
                }`}
              >
                {copied ? (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span className="hidden sm:inline">{t.collection?.copied || 'Copied!'}</span>
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                    <span className="hidden sm:inline">{t.collection?.copy || 'Copy'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* QR Code Zoom Modal */}
        {isQrZoomed && qrCodeDataUrl && (
          <div
            className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-[60]"
            onClick={() => setIsQrZoomed(false)}
          >
            <img
              src={qrCodeDataUrl}
              alt="QR Code"
              className="w-64 h-64 rounded-lg cursor-zoom-out"
            />
          </div>
        )}

        {/* Info message */}
        <div className={`mb-6 ${colors.infoBg} border rounded-lg p-4`}>
          <p className={`text-sm ${colors.infoText}`}>
            {t.collection?.shareInfo ||
              'Anyone with this link will be able to view this page (read-only).'}
          </p>
        </div>

        {/* Social media sharing buttons */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-300 mb-2">
            {t.collection?.socialMedia || 'Share on Social Media'}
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

        {/* Image preview and actions - only if cards are provided */}
        {limitedCards.length > 0 && listType && (
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-300 mb-2">
              {t.collection?.imagePreview || 'Image Preview'}
            </label>

            {/* Warning if too many cards */}
            {hasExceededLimit && (
              <div className="mb-3 bg-yellow-900/30 border border-yellow-600 rounded-lg p-3">
                <p className="text-sm text-yellow-200">
                  {(t.collection?.tooManyCardsWarning || 'Too many unique cards to generate an image. Only the first {max} cards are shown.')
                    .replace('{max}', String(MAX_CARDS_FOR_IMAGE))
                    .replace('{total}', String(cards?.length || 0))}
                </p>
              </div>
            )}

            {/* Preview */}
            <div className="mb-3 bg-gray-900 rounded-lg p-2 max-h-64 overflow-auto">
              {isGeneratingPreview ? (
                <div className="flex items-center justify-center py-8">
                  <svg className="w-8 h-8 animate-spin text-gray-400" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                </div>
              ) : previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Preview"
                  className="w-full rounded"
                />
              ) : (
                <div className="flex items-center justify-center py-8 text-gray-500">
                  {t.collection?.noPreview || 'Preview not available'}
                </div>
              )}
            </div>

            {/* Buttons */}
            <div className="grid grid-cols-2 gap-3">
              {/* Copy to clipboard */}
              <button
                onClick={handleCopyImage}
                disabled={isCopying || isGeneratingPreview}
                className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed ${
                  copiedImage
                    ? 'bg-green-600 text-white'
                    : `${colors.bg} ${colors.bgHover} text-white`
                }`}
              >
                {isCopying ? (
                  <>
                    <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  </>
                ) : copiedImage ? (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    {t.collection?.copied || 'Copied!'}
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                    {t.collection?.copyImage || 'Copy image'}
                  </>
                )}
              </button>

              {/* Download */}
              <button
                onClick={handleExportImage}
                disabled={isExporting || isGeneratingPreview}
                className={`flex items-center justify-center gap-2 px-4 py-3 ${colors.bg} ${colors.bgHover} text-white rounded-lg font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {isExporting ? (
                  <>
                    <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    {t.collection?.download || 'Download'}
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Close button */}
        <button
          onClick={onClose}
          className="w-full px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition"
        >
          {t.collection?.close || 'Close'}
        </button>
      </div>

      {/* Image exporter (hidden, used for generating images) */}
      {limitedCards.length > 0 && listType && (
        <CollectionListImageExporter
          ref={exporterRef}
          cards={limitedCards}
          language={language}
          listType={listType}
          title={listType === 'wishlist'
            ? (t.collection?.wishlistExportTitle || 'Cartes que je recherche')
            : (t.collection?.tradeExportTitle || 'Cartes à échanger / vendre')
          }
          columns={columns}
        />
      )}
    </div>
  );
}
