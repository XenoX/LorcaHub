import { useState, useEffect } from 'react';
import html2canvas from 'html2canvas';
import QRCode from 'qrcode';
import type { DeckWithCards, DeckCollectionStats } from '../../types/deck.types';
import { getProxiedImageUrl } from '../../utils/imageProxy';
import { translations } from '../../i18n/translations';
import type { Language } from '../../i18n/translations';
import inkwellIcon from '../../assets/icons/inkwell.svg';
import inkcostIcon from '../../assets/icons/inkcost.svg';
import amberIcon from '../../assets/icons/colors/amber.svg';
import amethystIcon from '../../assets/icons/colors/amethyst.svg';
import emeraldIcon from '../../assets/icons/colors/emerald.svg';
import rubyIcon from '../../assets/icons/colors/ruby.svg';
import sapphireIcon from '../../assets/icons/colors/sapphire.svg';
import steelIcon from '../../assets/icons/colors/steel.svg';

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

  // Color icon mapping
  const COLOR_ICONS: Record<string, string> = {
    Amber: amberIcon,
    Amethyst: amethystIcon,
    Emerald: emeraldIcon,
    Ruby: rubyIcon,
    Sapphire: sapphireIcon,
    Steel: steelIcon,
  };

  // Color to CSS color mapping for gradients
  const COLOR_MAP: Record<string, string> = {
    Amber: '#FBBF24',
    Amethyst: '#A855F7',
    Emerald: '#10B981',
    Ruby: '#EF4444',
    Sapphire: '#3B82F6',
    Steel: '#6B7280',
  };

  // Generate header background gradient based on deck colors
  const getHeaderBackgroundStyle = () => {
    if (deck.colors.length === 0) {
      return {
        background: 'linear-gradient(135deg, #374151, #1F2937)',
      };
    }

    if (deck.colors.length === 1) {
      const color = COLOR_MAP[deck.colors[0]] || '#6B7280';
      return {
        background: `linear-gradient(135deg, ${color}60, ${color}20, #1F2937)`,
      };
    }

    // Multiple colors: create gradient
    const colors = deck.colors.map(c => `${COLOR_MAP[c] || '#6B7280'}50`);
    return {
      background: `linear-gradient(135deg, ${colors.join(', ')}, #1F2937)`,
    };
  };

  // Generate QR code on mount
  useEffect(() => {
    const deckUrl = `${window.location.origin}/decks/${deck.id}`;
    QRCode.toDataURL(deckUrl, {
      width: 120,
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
        background: '#1F2937',
        useCORS: true,
        allowTaint: true,
        logging: false,
      });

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
        <div className={`grid gap-3`} style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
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
                className="rounded-lg"
                style={hasGradient ? {
                  background: `linear-gradient(135deg, ${color1}, ${color2})`,
                  padding: '2px'
                } : undefined}
              >
                <div
                  className="flex items-start gap-3 px-3 py-2 rounded-lg"
                  style={{
                    backgroundColor: '#1F2937',
                    border: borderColor ? `2px solid ${borderColor}` : undefined
                  }}
                >
                {/* Ink cost */}
                <div className="flex-shrink-0 relative">
                  <img
                    src={deckCard.card.inkwell ? inkwellIcon : inkcostIcon}
                    alt="Cost"
                    className="w-14 h-14"
                    style={deckCard.card.inkwell ? { transform: 'translateY(13px)' } : undefined}
                  />
                  <span className="absolute inset-0 flex items-center justify-center text-base font-bold text-white" style={{ marginTop: '-13px' }}>
                    {deckCard.card.cost}
                  </span>
                </div>

                {/* Card name */}
                <div className="flex-1 min-w-0">
                  <p className="text-white text-base font-medium">
                    {cardName}
                  </p>
                  {translation?.version && (
                    <p className="text-gray-400 text-sm">
                      {translation.version}
                    </p>
                  )}
                </div>

                {/* Quantity display */}
                <span className={`font-bold text-lg ${quantity > 4 ? 'text-orange-500' : 'text-white'}`}>
                  {quantity}
                </span>
                </div>
              </div>
            );
          })}
        </div>
      );
    } else if (viewMode === 'badge') {
      // Badge view - use columns parameter
      return (
        <div className={`grid gap-4`} style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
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
                <div className="relative w-full overflow-hidden rounded-lg shadow-lg" style={{ paddingTop: cropCards ? '88%' : '140%' }}>
                  <img
                    src={imageUrl}
                    alt={cardName}
                    className="absolute top-0 left-0 w-full"
                    style={cropCards ? {
                      height: '159%',
                      objectFit: 'cover',
                      objectPosition: 'top'
                    } : undefined}
                  />
                </div>
                <div className={`absolute top-2 right-2 ${getBadgeColor(quantity)} text-white rounded-full w-12 h-12 shadow-lg`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span className="font-bold text-xl" style={{ transform: 'translateY(-35%)' }}>
                    {quantity}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      );
    } else {
      // Stack view (default) - use columns parameter
      return (
        <div className={`grid gap-4`} style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
          {cards.map((deckCard) => {
            const translation = deckCard.card.translations.find(t => t.language === language) || deckCard.card.translations[0];
            const originalImageUrl = translation?.imageUrl || deckCard.card.imageUrl;
            const imageUrl = getProxiedImageUrl(originalImageUrl, true);
            const cardName = translation?.fullName || translation?.name || 'Card';
            const stackOffset = 15;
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
                    className="absolute top-0 left-0 w-full overflow-hidden rounded-lg shadow-lg"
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
                        objectPosition: 'top'
                      } : undefined}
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
      {/* Hidden preview element for export */}
      <div id="deck-export-preview" className="fixed -left-[9999px] top-0 w-[1200px] bg-gray-800 p-8">
        <div className="mb-6 p-6 rounded-lg" style={getHeaderBackgroundStyle()}>
          <div className="flex items-center justify-between gap-8">
            {/* Left side: Title and infos */}
            <div className="flex-1">
              <div className="flex items-center gap-4 mb-3">
                <h1 className="text-4xl font-bold text-white">{deck.name}</h1>
                {deck.colors.length > 0 && (
                  <div className="flex items-center gap-2" style={{ marginTop: '32px' }}>
                    {deck.colors.map((color) => (
                      <img
                        key={color}
                        src={COLOR_ICONS[color]}
                        alt={color}
                        className="w-10 h-10"
                      />
                    ))}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-4 text-gray-200 text-lg">
                <span>{deck.format}</span>
                <span>•</span>
                {deck.user?.username && (
                  <>
                    <span>{deck.user.username}</span>
                    <span>•</span>
                  </>
                )}
                <span>{mainDeckCards.reduce((sum, dc) => sum + dc.quantity, 0)} cards</span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <img src={inkcostIcon} alt="Non-inkable" className="w-5 h-5" style={{ marginTop: '14px' }} />
                  {mainDeckCards.filter(dc => !dc.card.inkwell).reduce((sum, dc) => sum + dc.quantity, 0)}
                </span>
              </div>
            </div>

            {/* Right side: QR Code */}
            {qrCodeDataUrl && (
              <img
                src={qrCodeDataUrl}
                alt="QR Code to deck"
                className="w-32 h-32 rounded flex-shrink-0"
              />
            )}
          </div>
        </div>

        {/* Cards display based on view mode */}
        {renderCards(sortedCards)}

        {/* Sideboard section */}
        {sortedSideboard.length > 0 && (
          <div className="mt-8">
            {/* Sideboard separator */}
            <div className="flex items-center gap-2 mb-4">
              <div className="flex-1 h-px bg-purple-600"></div>
              <div className="flex items-center gap-2">
                <span className="text-base font-semibold text-purple-400 uppercase">{t.decks.sideboard}</span>
                <span className="text-sm text-purple-400">
                  ({sortedSideboard.reduce((sum, dc) => sum + dc.quantity, 0)} / 15)
                </span>
              </div>
              <div className="flex-1 h-px bg-purple-600"></div>
            </div>
            {/* Sideboard cards */}
            {renderCards(sortedSideboard)}
          </div>
        )}

        {/* Footer */}
        <div className="mt-8 text-center text-gray-400 text-sm">
          LorcaHub - {new Date().toLocaleDateString()}
        </div>
      </div>

      {/* Export button - render nothing visible, just provide the function */}
      <button onClick={handleExport} style={{ display: 'none' }} id="deck-export-trigger" />
    </>
  );
}
