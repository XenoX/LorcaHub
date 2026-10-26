import { useState, useEffect } from 'react';
import html2canvas from 'html2canvas';
import QRCode from 'qrcode';
import type { DeckWithCards, DeckCollectionStats } from '../../types/deck.types';
import { getProxiedImageUrl } from '../../utils/imageProxy';
import { translations } from '../../i18n/translations';
import type { Language } from '../../i18n/translations';
import inkwellIcon from '../../assets/icons/inkwell.svg';
import inkcostIcon from '../../assets/icons/inkcost.svg';
import { sortColors } from '../cards/ColorIcon';
import { useIsMobile } from '../../hooks/useIsMobile';

// Canvas dimensions - reduced on mobile to prevent crashes
const CANVAS_WIDTH_DESKTOP = 2400;
const CANVAS_WIDTH_MOBILE = 1200;

// Render the export at a higher resolution than the layout so card text stays readable
// (source card images are ~1468px wide, while a card in the layout is only ~250-400px wide)
const EXPORT_SCALE_DESKTOP = 2;
const EXPORT_SCALE_MOBILE = 1.5;
// Max canvas area in pixels; iOS Safari fails above ~16.7M pixels
const MAX_CANVAS_AREA_DESKTOP = 64_000_000;
const MAX_CANVAS_AREA_MOBILE = 16_000_000;

export type ExportViewMode = 'stack' | 'badge' | 'list';
export type ExportSortMode = 'type' | 'cost' | 'name' | 'custom';

interface DeckImageExporterProps {
  deck: DeckWithCards;
  language: string;
  viewMode?: ExportViewMode;
  sortMode?: ExportSortMode;
  columns?: number;
  onExportComplete?: () => void;
  collectionStats?: DeckCollectionStats;
  exportOnlyMissing?: boolean;
  includeSideboard?: boolean;
  cropCards?: boolean;
}

export function DeckImageExporter({ deck, language, viewMode = 'stack', sortMode = 'cost', columns = 6, onExportComplete, collectionStats, exportOnlyMissing = false, includeSideboard = false, cropCards = false }: DeckImageExporterProps) {
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');
  const t = translations[language as Language] || translations.fr;
  const isMobile = useIsMobile(768);

  // Use reduced resolution on mobile to prevent memory crashes
  const canvasWidth = isMobile ? CANVAS_WIDTH_MOBILE : CANVAS_WIDTH_DESKTOP;
  const padding = isMobile ? 24 : 48; // p-6 on mobile, p-12 on desktop

  // Scale factor for mobile (0.5 = half size)
  const scale = isMobile ? 0.5 : 1;

  // Color to CSS color mapping for gradients
  const COLOR_MAP: Record<string, string> = {
    Amber: '#FBBF24',
    Amethyst: '#A855F7',
    Emerald: '#10B981',
    Ruby: '#EF4444',
    Sapphire: '#3B82F6',
    Steel: '#6B7280',
  };

  // Generate SVG gradient title for deck (html2canvas doesn't support background-clip: text)
  const renderGradientTitle = () => {
    const titleText = deck.name;

    // Reduce font size only for very long names (> 50 characters)
    let fontSize = 96 * scale;
    let svgHeight = 120 * scale;
    let textY = 90 * scale;
    if (titleText.length > 50) {
      fontSize = 72 * scale;
      svgHeight = 100 * scale;
      textY = 75 * scale;
    }

    // Estimate width based on character count (approx 0.65 * fontSize per character)
    const charWidthRatio = 0.65;
    const estimatedWidth = Math.max(titleText.length * fontSize * charWidthRatio, 200);

    if (deck.colors.length === 0) {
      return (
        <svg width={estimatedWidth} height={svgHeight} style={{ overflow: 'visible' }}>
          <text
            x="0"
            y={textY}
            fill="#FFFFFF"
            style={{
              fontSize: `${fontSize}px`,
              fontWeight: 'bold',
              fontFamily: 'system-ui, -apple-system, sans-serif',
            }}
          >
            {titleText}
          </text>
        </svg>
      );
    }

    if (deck.colors.length === 1) {
      const color = COLOR_MAP[deck.colors[0]] || '#FFFFFF';
      return (
        <svg width={estimatedWidth} height={svgHeight} style={{ overflow: 'visible' }}>
          <text
            x="0"
            y={textY}
            fill={color}
            style={{
              fontSize: `${fontSize}px`,
              fontWeight: 'bold',
              fontFamily: 'system-ui, -apple-system, sans-serif',
            }}
          >
            {titleText}
          </text>
        </svg>
      );
    }

    // Multiple colors: use SVG with gradient using all deck colors
    const gradientId = `title-gradient-${deck.id}`;
    const colors = sortColors(deck.colors).map(c => COLOR_MAP[c] || '#6B7280');

    return (
      <svg width={estimatedWidth} height={svgHeight} style={{ overflow: 'visible' }}>
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
            {colors.map((color, index) => (
              <stop
                key={index}
                offset={`${(index / (colors.length - 1)) * 100}%`}
                stopColor={color}
              />
            ))}
          </linearGradient>
        </defs>
        <text
          x="0"
          y={textY}
          fill={`url(#${gradientId})`}
          style={{
            fontSize: `${fontSize}px`,
            fontWeight: 'bold',
            fontFamily: 'system-ui, -apple-system, sans-serif',
          }}
        >
          {titleText}
        </text>
      </svg>
    );
  };

  // Solid color for header background
  const getHeaderBackgroundStyle = () => {
    return {
      background: '#111827',
    };
  };

  // Helper to blend a color with dark background (simulates alpha on #1F2937)
  const blendWithBackground = (hexColor: string, alpha: number): string => {
    const bg = { r: 31, g: 41, b: 55 }; // #1F2937
    const r = parseInt(hexColor.slice(1, 3), 16);
    const g = parseInt(hexColor.slice(3, 5), 16);
    const b = parseInt(hexColor.slice(5, 7), 16);
    const blendedR = Math.round(r * alpha + bg.r * (1 - alpha));
    const blendedG = Math.round(g * alpha + bg.g * (1 - alpha));
    const blendedB = Math.round(b * alpha + bg.b * (1 - alpha));
    return `#${blendedR.toString(16).padStart(2, '0')}${blendedG.toString(16).padStart(2, '0')}${blendedB.toString(16).padStart(2, '0')}`;
  };

  // Generate background gradient for the entire image based on deck colors (opaque colors for JPEG)
  const getImageBackgroundStyle = () => {
    if (deck.colors.length === 0) {
      return {
        background: 'linear-gradient(135deg, #374151, #1F2937)',
      };
    }

    if (deck.colors.length === 1) {
      const color = COLOR_MAP[deck.colors[0]] || '#6B7280';
      const color40 = blendWithBackground(color, 0.25); // 40 hex = ~25%
      const color20 = blendWithBackground(color, 0.125); // 20 hex = ~12.5%
      return {
        background: `linear-gradient(135deg, ${color40}, ${color20}, #1F2937)`,
      };
    }

    // Multiple colors: create gradient using all deck colors (opaque)
    const colorStops = sortColors(deck.colors).map(c => blendWithBackground(COLOR_MAP[c] || '#6B7280', 0.25)).join(', ');
    return {
      background: `linear-gradient(135deg, ${colorStops}, #1F2937)`,
    };
  };

  // Generate QR code on mount
  useEffect(() => {
    const deckUrl = `${window.location.origin}/decks/${deck.id}`;
    QRCode.toDataURL(deckUrl, {
      width: 256,
      margin: 1,
      color: {
        dark: '#FFFFFF',
        light: '#1F2937',
      },
    })
      .then((url) => {
        setQrCodeDataUrl(url);
      })
      .catch((err) => {
        console.error('Error generating QR code:', err);
      });
  }, [deck.id]);

  const handleExport = async () => {
    const exportElement = document.getElementById('deck-export-preview');
    if (!exportElement) return;

    try {
      // Wait for all images to load
      const images = exportElement.querySelectorAll('img');
      const imageLoadPromises = Array.from(images).map((img) => {
        if (img.complete) {
          return Promise.resolve();
        }
        return new Promise((resolve, reject) => {
          img.onload = () => resolve(undefined);
          img.onerror = () => reject(new Error(`Failed to load image: ${img.src}`));
          // Add timeout to prevent infinite waiting
          setTimeout(() => resolve(undefined), 10000);
        });
      });

      // Wait for all images to load (with timeout)
      await Promise.all(imageLoadPromises);

      // Small delay to ensure rendering is complete
      await new Promise(resolve => setTimeout(resolve, 500));

      // Higher render scale for sharper card text, capped so very long decks don't exceed canvas limits
      const targetScale = isMobile ? EXPORT_SCALE_MOBILE : EXPORT_SCALE_DESKTOP;
      const maxArea = isMobile ? MAX_CANVAS_AREA_MOBILE : MAX_CANVAS_AREA_DESKTOP;
      const layoutArea = exportElement.offsetWidth * exportElement.offsetHeight;
      const renderScale = layoutArea > 0 ? Math.min(targetScale, Math.sqrt(maxArea / layoutArea)) : targetScale;

      const canvas = await html2canvas(exportElement, {
        backgroundColor: '#1F2937', // Solid background for JPEG compatibility (no transparency)
        useCORS: true,
        allowTaint: true,
        logging: false,
        scale: renderScale, // Fixed scale (not the device pixel ratio) for consistent output across devices
      } as any);

      // Create a new canvas with opaque background to ensure JPEG export works
      const opaqueCanvas = document.createElement('canvas');
      opaqueCanvas.width = canvas.width;
      opaqueCanvas.height = canvas.height;
      const ctx = opaqueCanvas.getContext('2d');
      if (ctx) {
        // Fill with solid background color first
        ctx.fillStyle = '#1F2937';
        ctx.fillRect(0, 0, opaqueCanvas.width, opaqueCanvas.height);
        // Draw the original canvas on top
        ctx.drawImage(canvas, 0, 0);
      }

      // Map view mode to filename
      const viewModeNames: Record<ExportViewMode, string> = {
        stack: 'empilee',
        badge: 'badge',
        list: 'liste',
      };

      // Convert to JPEG using toDataURL (more reliable than toBlob on Safari/iOS)
      // 0.92 keeps text crisp while keeping the file size reasonable at the higher resolution
      const dataUrl = (ctx ? opaqueCanvas : canvas).toDataURL('image/jpeg', 0.92);

      // Convert data URL to blob
      const byteString = atob(dataUrl.split(',')[1]);
      const mimeType = 'image/jpeg';
      const arrayBuffer = new ArrayBuffer(byteString.length);
      const uint8Array = new Uint8Array(arrayBuffer);
      for (let i = 0; i < byteString.length; i++) {
        uint8Array[i] = byteString.charCodeAt(i);
      }
      const blob = new Blob([uint8Array], { type: mimeType });

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${deck.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_${viewModeNames[viewMode]}_deck.jpg`;
      link.click();
      URL.revokeObjectURL(url);
      onExportComplete?.();
    } catch (error) {
      console.error('Error exporting deck image:', error);
    }
  };

  // Separate main deck and sideboard cards
  const mainDeckCards = deck.deckCards.filter(dc => !dc.isSideboard);
  const sideboardCards = deck.deckCards.filter(dc => dc.isSideboard);

  // Calculate cost curve data (costs 1-8, with 8+ grouped)
  const costCurve = mainDeckCards.reduce((acc, dc) => {
    const cost = Math.min(dc.card.cost, 8); // Group 8+ together
    acc[cost] = (acc[cost] || 0) + dc.quantity;
    return acc;
  }, {} as Record<number, number>);

  // Get max count for scaling the bars
  const maxCostCount = Math.max(...Object.values(costCurve), 1);

  // Calculate type counts
  const typeCounts = mainDeckCards.reduce((acc, dc) => {
    const type = dc.card.type;
    acc[type] = (acc[type] || 0) + dc.quantity;
    return acc;
  }, {} as Record<string, number>);

  // Helper function to apply missing cards filter
  const applyMissingFilter = (cards: typeof deck.deckCards) => {
    if (!exportOnlyMissing || !collectionStats) {
      return cards;
    }

    const collectionMap = new Map(
      collectionStats.cards.map((c) => [c.cardId, c])
    );

    return cards.map((deckCard) => {
      const cardCollectionInfo = collectionMap.get(deckCard.cardId);
      if (!cardCollectionInfo) {
        return deckCard;
      }

      const totalOwned = cardCollectionInfo.quantityOwned + cardCollectionInfo.foilQuantityOwned;
      const required = cardCollectionInfo.quantityInDeck;
      const missingQuantity = Math.max(0, required - totalOwned);

      if (missingQuantity > 0) {
        return {
          ...deckCard,
          quantity: missingQuantity,
        };
      }

      return null;
    }).filter((card): card is NonNullable<typeof card> => card !== null);
  };

  // Apply filters to both main deck and sideboard
  let cardsToExport = applyMissingFilter(mainDeckCards);
  let sideboardToExport = includeSideboard ? applyMissingFilter(sideboardCards) : [];

  // Card type order for sorting
  const TYPE_ORDER: Record<string, number> = {
    'CHARACTER': 1,
    'ACTION': 2,
    'ITEM': 3,
    'LOCATION': 4,
  };

  // Helper function to sort cards based on sort mode
  const sortCards = (cards: typeof cardsToExport) => {
    return cards.slice().sort((a, b) => {
      if (sortMode === 'type') {
        // 1. By type
        const aTypeOrder = TYPE_ORDER[a.card.type] || 999;
        const bTypeOrder = TYPE_ORDER[b.card.type] || 999;
        if (aTypeOrder !== bTypeOrder) {
          return aTypeOrder - bTypeOrder;
        }
        // 2. Then by cost
        if (a.card.cost !== b.card.cost) {
          return a.card.cost - b.card.cost;
        }
        // 3. Then by name
        const aTranslation = a.card.translations.find(t => t.language === language) || a.card.translations[0];
        const bTranslation = b.card.translations.find(t => t.language === language) || b.card.translations[0];
        const aFullName = aTranslation?.fullName || '';
        const bFullName = bTranslation?.fullName || '';
        return aFullName.localeCompare(bFullName);
      } else if (sortMode === 'cost') {
        // 1. By cost (ascending)
        if (a.card.cost !== b.card.cost) {
          return a.card.cost - b.card.cost;
        }
        // 2. By fullName alphabetically
        const aTranslation = a.card.translations.find(t => t.language === language) || a.card.translations[0];
        const bTranslation = b.card.translations.find(t => t.language === language) || b.card.translations[0];
        const aFullName = aTranslation?.fullName || '';
        const bFullName = bTranslation?.fullName || '';
        return aFullName.localeCompare(bFullName);
      } else if (sortMode === 'custom') {
        // Sort by custom position (if available), fallback to cost
        // If both have positions, sort by position
        if (a.position != null && b.position != null) {
          return a.position - b.position;
        }
        // If only one has position, prioritize it
        if (a.position != null) return -1;
        if (b.position != null) return 1;
        // Fallback to cost sort
        if (a.card.cost !== b.card.cost) {
          return a.card.cost - b.card.cost;
        }
        const aTranslation = a.card.translations.find(t => t.language === language) || a.card.translations[0];
        const bTranslation = b.card.translations.find(t => t.language === language) || b.card.translations[0];
        const aFullName = aTranslation?.fullName || '';
        const bFullName = bTranslation?.fullName || '';
        return aFullName.localeCompare(bFullName);
      } else {
        // sortMode === 'name'
        // By fullName alphabetically
        const aTranslation = a.card.translations.find(t => t.language === language) || a.card.translations[0];
        const bTranslation = b.card.translations.find(t => t.language === language) || b.card.translations[0];
        const aFullName = aTranslation?.fullName || '';
        const bFullName = bTranslation?.fullName || '';
        return aFullName.localeCompare(bFullName);
      }
    });
  };

  // Sort both main deck and sideboard
  const sortedCards = sortCards(cardsToExport);
  const sortedSideboard = sortCards(sideboardToExport);

  // Helper to render cards based on view mode
  const renderCards = (cards: typeof sortedCards) => {
    if (viewMode === 'list') {
      // List view - use columns parameter
      return (
        <div className={`grid gap-6`} style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
          {cards.map((deckCard) => {
            const translation = deckCard.card.translations.find(t => t.language === language) || deckCard.card.translations[0];
            const cardName = translation?.name || 'Card';
            const quantity = deckCard.quantity;

            // Calculate card border style based on colors
            const COLOR_MAP: Record<string, string> = {
              Amber: '#FBBF24',
              Amethyst: '#A855F7',
              Emerald: '#10B981',
              Ruby: '#EF4444',
              Sapphire: '#3B82F6',
              Steel: '#6B7280',
            };

            const getBorderColor = (colors: string[]) => {
              if (colors.length === 0) return '#4B5563';
              if (colors.length === 1) return COLOR_MAP[colors[0]] || '#4B5563';
              return null; // Gradient case
            };

            const borderColor = getBorderColor(deckCard.card.colors);
            const hasGradient = deckCard.card.colors.length === 2;
            const color1 = hasGradient ? COLOR_MAP[deckCard.card.colors[0]] || '#4B5563' : null;
            const color2 = hasGradient ? COLOR_MAP[deckCard.card.colors[1]] || '#4B5563' : null;

            return (
              <div
                key={deckCard.cardId}
                className="rounded-xl"
                style={hasGradient ? {
                  background: `linear-gradient(135deg, ${color1}, ${color2})`,
                  padding: '3px'
                } : undefined}
              >
                <div
                  className="flex items-start gap-5 px-5 py-3 rounded-xl"
                  style={{
                    backgroundColor: '#1F2937',
                    border: borderColor ? `3px solid ${borderColor}` : undefined
                  }}
                >
                {/* Ink cost */}
                <div className="flex-shrink-0 relative">
                  <img
                    src={deckCard.card.inkwell ? inkwellIcon : inkcostIcon}
                    alt="Cost"
                    className="w-20 h-20"
                    style={deckCard.card.inkwell ? { transform: 'translateY(18px)' } : undefined}
                  />
                  <span className="absolute inset-0 flex items-center justify-center text-xl font-bold text-white" style={{ marginTop: '-18px' }}>
                    {deckCard.card.cost}
                  </span>
                </div>

                {/* Card name */}
                <div className="flex-1 min-w-0">
                  <p className="text-white text-xl font-medium">
                    {cardName}
                  </p>
                  {translation?.version && (
                    <p className="text-gray-400 text-lg">
                      {translation.version}
                    </p>
                  )}
                </div>

                {/* Quantity display */}
                <span className={`font-bold text-2xl ${quantity > 4 ? 'text-orange-500' : 'text-white'}`}>
                  {quantity}
                </span>
                </div>
              </div>
            );
          })}
        </div>
      );
    } else if (viewMode === 'badge') {
      // Badge view - use columns parameter (min 4, max 8)
      const clampedColumns = Math.min(8, Math.max(4, columns));
      return (
        <div className={`grid gap-6`} style={{ gridTemplateColumns: `repeat(${clampedColumns}, minmax(0, 1fr))` }}>
          {cards.map((deckCard) => {
            const translation = deckCard.card.translations.find(t => t.language === language) || deckCard.card.translations[0];
            const originalImageUrl = translation?.imageUrl || deckCard.card.imageUrl;
            const imageUrl = getProxiedImageUrl(originalImageUrl, true);
            const cardName = translation?.fullName || translation?.name || 'Card';
            const quantity = deckCard.quantity;

            return (
              <div key={deckCard.cardId} className="relative">
                <div className="relative w-full overflow-hidden rounded-xl shadow-lg" style={{ paddingTop: cropCards ? '88%' : '140%' }}>
                  <img
                    src={imageUrl}
                    alt={cardName}
                    className="absolute top-0 left-0 w-full"
                    style={cropCards ? {
                      height: '159%',
                      objectFit: 'cover',
                      objectPosition: 'top',
                      imageRendering: 'auto',
                    } : {
                      imageRendering: 'auto',
                    }}
                  />
                </div>
                {/* Black rectangle badge with white quantity */}
                <div
                  className="absolute shadow-lg flex items-center"
                  style={{
                    top: `${-20 * scale}px`,
                    right: `${-8 * scale}px`,
                    backgroundColor: '#0a0a0a',
                    borderRadius: `${12 * scale}px`,
                    padding: `${2 * scale}px ${24 * scale}px ${44 * scale}px`,
                  }}
                >
                  <span className="text-white font-bold" style={{ fontSize: `${64 * scale}px`, lineHeight: 1 }}>{quantity}</span>
                </div>
              </div>
            );
          })}
        </div>
      );
    } else {
      // Stack view (default) - use columns parameter (min 4, max 8)
      const clampedColumns = Math.min(8, Math.max(4, columns));
      // Calculate stack offset as percentage of card width (approx 6% of card width)
      const containerWidth = canvasWidth - (padding * 2);
      const cardWidth = containerWidth / clampedColumns;
      const stackOffset = Math.round(cardWidth * 0.10); // 10% of card width

      return (
        <div className={`grid gap-6`} style={{ gridTemplateColumns: `repeat(${clampedColumns}, minmax(0, 1fr))` }}>
          {cards.map((deckCard) => {
            const translation = deckCard.card.translations.find(t => t.language === language) || deckCard.card.translations[0];
            const originalImageUrl = translation?.imageUrl || deckCard.card.imageUrl;
            const imageUrl = getProxiedImageUrl(originalImageUrl, true);
            const cardName = translation?.fullName || translation?.name || 'Card';
            const totalStackHeight = stackOffset * (deckCard.quantity - 1);
            const cardHeight = cropCards ? 88 : 140;

            return (
              <div
                key={deckCard.cardId}
                className="relative w-full"
                style={{
                  paddingTop: `calc(${cardHeight}% + ${totalStackHeight}px)`,
                }}
              >
                {Array.from({ length: deckCard.quantity }).map((_, index) => (
                  <div
                    key={index}
                    className="absolute top-0 left-0 w-full overflow-hidden rounded-xl shadow-lg"
                    style={{
                      top: `${index * stackOffset}px`,
                      zIndex: index + 1,
                      paddingTop: cropCards ? '88%' : '140%',
                    }}
                  >
                    <img
                      src={imageUrl}
                      alt={`${cardName} ${index + 1}`}
                      className="absolute top-0 left-0 w-full"
                      style={cropCards ? {
                        height: '159%',
                        objectFit: 'cover',
                        objectPosition: 'top',
                        imageRendering: 'auto',
                      } : {
                        imageRendering: 'auto',
                      }}
                    />
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      );
    }
  };

  return (
    <>
      {/* Hidden preview element for export - reduced size on mobile to prevent crashes */}
      <div id="deck-export-preview" className="fixed -left-[9999px] top-0 relative" style={{ width: `${canvasWidth}px` }}>
        {/* Background gradient layer */}
        <div className="absolute inset-0" style={getImageBackgroundStyle()}></div>
        {/* Content layer */}
        <div className="relative" style={{ padding: `${padding}px` }}>
        {!exportOnlyMissing && (
        <div className="mb-8 p-8 rounded-xl" style={getHeaderBackgroundStyle()}>
          {/* Row 1: Title and username */}
          <div className="flex items-center gap-4 mb-6">
            {renderGradientTitle()}
            {deck.user?.username && (
              <>
                <span className="text-gray-400" style={{ fontSize: `${48 * scale}px` }}>✦</span>
                <span className="text-gray-200 font-medium" style={{ fontSize: `${48 * scale}px` }}>{deck.user.username}</span>
              </>
            )}
          </div>

          {/* Row 2: Cost curve (left) | Stats (right) */}
          <div className="flex items-center justify-between">
            {/* Left section: Cost curve */}
            <div className="flex items-end" style={{ gap: `${12 * scale}px` }}>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((cost) => {
                const count = costCurve[cost] || 0;
                const barHeight = count > 0 ? Math.max((count / maxCostCount) * (80 * scale), 8 * scale) : 4 * scale;
                const colors = sortColors(deck.colors);
                const barColor = colors.length > 0 ? COLOR_MAP[colors[0]] : '#6B7280';
                return (
                  <div key={cost} className="flex flex-col items-center" style={{ gap: `${4 * scale}px` }}>
                    <div
                      style={{
                        width: `${40 * scale}px`,
                        height: `${barHeight}px`,
                        backgroundColor: count > 0 ? barColor : '#374151',
                        borderRadius: `${4 * scale}px`,
                        opacity: count > 0 ? 1 : 0.4,
                      }}
                    />
                    <span className="text-gray-400 font-medium" style={{ fontSize: `${20 * scale}px` }}>
                      {cost === 8 ? '8+' : cost}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Right section: All stats */}
            <div className="flex items-center" style={{ gap: `${32 * scale}px` }}>
              {/* Total cards */}
              <div className="flex flex-col items-center">
                <span className="text-white font-bold" style={{ fontSize: `${36 * scale}px` }}>
                  {mainDeckCards.reduce((sum, dc) => sum + dc.quantity, 0)}
                </span>
                <span className="text-gray-400" style={{ fontSize: `${24 * scale}px` }}>{t.decks.totalCards}</span>
              </div>

              {/* Uninkables */}
              <div className="flex flex-col items-center">
                <span className="text-white font-bold" style={{ fontSize: `${36 * scale}px` }}>
                  {mainDeckCards.filter(dc => !dc.card.inkwell).reduce((sum, dc) => sum + dc.quantity, 0)}
                </span>
                <span className="text-gray-400" style={{ fontSize: `${24 * scale}px` }}>{t.decks.nonInkableCards}</span>
              </div>

              {/* Characters */}
              {(typeCounts['CHARACTER'] || 0) > 0 && (
                <div className="flex flex-col items-center">
                  <span className="text-white font-bold" style={{ fontSize: `${36 * scale}px` }}>
                    {typeCounts['CHARACTER']}
                  </span>
                  <span className="text-gray-400" style={{ fontSize: `${24 * scale}px` }}>{t.decks.characters}</span>
                </div>
              )}

              {/* Actions */}
              {(typeCounts['ACTION'] || 0) > 0 && (
                <div className="flex flex-col items-center">
                  <span className="text-white font-bold" style={{ fontSize: `${36 * scale}px` }}>
                    {typeCounts['ACTION']}
                  </span>
                  <span className="text-gray-400" style={{ fontSize: `${24 * scale}px` }}>{t.decks.actions}</span>
                </div>
              )}

              {/* Items */}
              {(typeCounts['ITEM'] || 0) > 0 && (
                <div className="flex flex-col items-center">
                  <span className="text-white font-bold" style={{ fontSize: `${36 * scale}px` }}>
                    {typeCounts['ITEM']}
                  </span>
                  <span className="text-gray-400" style={{ fontSize: `${24 * scale}px` }}>{t.decks.items}</span>
                </div>
              )}

              {/* Locations */}
              {(typeCounts['LOCATION'] || 0) > 0 && (
                <div className="flex flex-col items-center">
                  <span className="text-white font-bold" style={{ fontSize: `${36 * scale}px` }}>
                    {typeCounts['LOCATION']}
                  </span>
                  <span className="text-gray-400" style={{ fontSize: `${24 * scale}px` }}>{t.decks.locations}</span>
                </div>
              )}
            </div>
          </div>
        </div>
        )}

        {/* Cards display based on view mode */}
        {renderCards(sortedCards)}

        {/* Sideboard section */}
        {sortedSideboard.length > 0 && (
          <div className="mt-12">
            {/* Sideboard separator */}
            <div className="flex items-center gap-4 mb-6">
              <div className="flex-1 h-0.5 bg-purple-600"></div>
              <div className="flex items-center gap-3">
                <span className="text-xl font-semibold text-purple-400 uppercase">{t.decks.sideboard}</span>
                <span className="text-lg text-purple-400">
                  ({sortedSideboard.reduce((sum, dc) => sum + dc.quantity, 0)} / 15)
                </span>
              </div>
              <div className="flex-1 h-0.5 bg-purple-600"></div>
            </div>
            {/* Sideboard cards */}
            {renderCards(sortedSideboard)}
          </div>
        )}

        {/* Footer */}
        {!exportOnlyMissing && (
        <div className="flex items-center justify-between" style={{ marginTop: `${48 * scale}px` }}>
          {/* Logo left */}
          <img
            src="/lorcahub_gold_logo.png"
            alt="LorcaHub"
            style={{ width: `${160 * scale}px`, height: `${160 * scale}px` }}
          />

          {/* Text center */}
          <span className="text-gray-400 font-medium" style={{ fontSize: `${36 * scale}px` }}>
            {`LorcaHub - ${new Date().toLocaleDateString(language === 'fr' ? 'fr-FR' : language === 'de' ? 'de-DE' : language === 'it' ? 'it-IT' : 'en-US', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })} ${new Date().toLocaleTimeString(language === 'fr' ? 'fr-FR' : language === 'de' ? 'de-DE' : language === 'it' ? 'it-IT' : 'en-US', {
              hour: '2-digit',
              minute: '2-digit',
            })}`}
          </span>

          {/* QR code right */}
          {qrCodeDataUrl ? (
            <img
              src={qrCodeDataUrl}
              alt="QR Code"
              style={{ width: `${160 * scale}px`, height: `${160 * scale}px`, borderRadius: `${8 * scale}px` }}
            />
          ) : (
            <div style={{ width: `${160 * scale}px` }} />
          )}
        </div>
        )}
        </div>
      </div>

      {/* Export button - render nothing visible, just provide the function */}
      <button onClick={handleExport} style={{ display: 'none' }} id="deck-export-trigger" />
    </>
  );
}
