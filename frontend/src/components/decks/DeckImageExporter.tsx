import { useState, useEffect } from 'react';
import html2canvas from 'html2canvas';
import QRCode from 'qrcode';
import type { DeckWithCards, DeckCollectionStats } from '../../types/deck.types';
import { getProxiedImageUrl } from '../../utils/imageProxy';
import { translations } from '../../i18n/translations';
import type { Language } from '../../i18n/translations';
import inkwellIcon from '../../assets/icons/inkwell.svg';
import inkcostIcon from '../../assets/icons/inkcost.svg';
import { CardStackIcon } from '../cards/CardStackIcon';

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

    // Adjust font size based on character count
    let fontSize = 96;
    let svgHeight = 120;
    let textY = 90;
    if (titleText.length > 40) {
      fontSize = 48;
      svgHeight = 70;
      textY = 50;
    } else if (titleText.length > 25) {
      fontSize = 64;
      svgHeight = 90;
      textY = 65;
    } else if (titleText.length > 15) {
      fontSize = 80;
      svgHeight = 105;
      textY = 78;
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

    // Multiple colors: use SVG with gradient
    const gradientId = `title-gradient-${deck.id}`;
    const color1 = COLOR_MAP[deck.colors[0]] || '#6B7280';
    const color2 = COLOR_MAP[deck.colors[1]] || '#6B7280';

    return (
      <svg width={estimatedWidth} height={svgHeight} style={{ overflow: 'visible' }}>
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={color1} />
            <stop offset="100%" stopColor={color2} />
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

  // Generate background gradient for the entire image based on deck colors
  const getImageBackgroundStyle = () => {
    if (deck.colors.length === 0) {
      return {
        background: 'linear-gradient(135deg, #374151, #1F2937)',
      };
    }

    if (deck.colors.length === 1) {
      const color = COLOR_MAP[deck.colors[0]] || '#6B7280';
      return {
        background: `linear-gradient(135deg, ${color}40, ${color}20, #1F2937)`,
      };
    }

    // Multiple colors: create gradient
    const color1 = COLOR_MAP[deck.colors[0]] || '#6B7280';
    const color2 = COLOR_MAP[deck.colors[1]] || '#6B7280';
    return {
      background: `linear-gradient(135deg, ${color1}40, ${color2}40, #1F2937)`,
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

      const canvas = await html2canvas(exportElement, {
        backgroundColor: null, // Let the element's background show through
        useCORS: true,
        allowTaint: true,
        logging: false,
        scale: 1, // Preview is already 2400px wide for high quality
      } as any);

      // Map view mode to filename
      const viewModeNames: Record<ExportViewMode, string> = {
        stack: 'empilee',
        badge: 'badge',
        list: 'liste',
      };

      // Convert to blob and download
      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `${deck.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_${viewModeNames[viewMode]}_deck.png`;
          link.click();
          URL.revokeObjectURL(url);
          onExportComplete?.();
        }
      });
    } catch (error) {
      console.error('Error exporting deck image:', error);
    }
  };

  // Separate main deck and sideboard cards
  const mainDeckCards = deck.deckCards.filter(dc => !dc.isSideboard);
  const sideboardCards = deck.deckCards.filter(dc => dc.isSideboard);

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

            const getBadgeColor = (qty: number) => {
              if (qty === 1) return 'bg-blue-600';
              if (qty === 2) return 'bg-purple-600';
              if (qty === 3) return 'bg-violet-600';
              if (qty >= 4) return 'bg-amber-600';
              return 'bg-purple-600';
            };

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
                <div className={`absolute top-4 right-4 ${getBadgeColor(quantity)} text-white rounded-full w-20 h-20 shadow-lg`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span className="font-bold text-5xl" style={{ transform: 'translateY(-35%)' }}>
                    {quantity}
                  </span>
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
      const containerWidth = 2400 - 96; // 2400px - padding (p-12 = 48px * 2)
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
      {/* Hidden preview element for export - large size for high quality capture */}
      <div id="deck-export-preview" className="fixed -left-[9999px] top-0 w-[2400px] relative">
        {/* Background gradient layer */}
        <div className="absolute inset-0" style={getImageBackgroundStyle()}></div>
        {/* Content layer */}
        <div className="relative p-12">
        <div className="mb-8 p-8 rounded-xl" style={getHeaderBackgroundStyle()}>
          <div className="flex items-center justify-between gap-12">
            {/* Left side: Title and infos */}
            <div className="flex-1">
              <div className="flex items-center gap-8 mb-6">
                {renderGradientTitle()}
              </div>
              <div className="flex items-center gap-8 text-gray-200 text-4xl">
                <span>{deck.format}</span>
                <span>•</span>
                {deck.user?.username && (
                  <>
                    <span>{deck.user.username}</span>
                    <span>•</span>
                  </>
                )}
                <span className="flex items-center gap-3">
                  <span style={{ paddingTop: '35px' }}>
                    <CardStackIcon className="w-12 h-12" />
                  </span>
                  {mainDeckCards.reduce((sum, dc) => sum + dc.quantity, 0)}
                </span>
                <span>•</span>
                <span className="flex items-center gap-3">
                  <img src={inkcostIcon} alt="Non-inkable" className="w-12 h-12" style={{ marginTop: '30px' }} />
                  {mainDeckCards.filter(dc => !dc.card.inkwell).reduce((sum, dc) => sum + dc.quantity, 0)}
                </span>
              </div>
            </div>

            {/* Right side: QR Code */}
            {qrCodeDataUrl && (
              <img
                src={qrCodeDataUrl}
                alt="QR Code to deck"
                className="w-64 h-64 rounded-xl flex-shrink-0"
              />
            )}
          </div>
        </div>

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
        <div className="mt-12 text-center text-gray-400 text-lg">
          LorcaHub - {new Date().toLocaleDateString()}
        </div>
        </div>
      </div>

      {/* Export button - render nothing visible, just provide the function */}
      <button onClick={handleExport} style={{ display: 'none' }} id="deck-export-trigger" />
    </>
  );
}
