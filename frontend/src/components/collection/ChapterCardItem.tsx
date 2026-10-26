import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CardWithCollectionInfo } from '@/types/collection.types';
import { collectionService } from '@/services/collectionService';
import { patchAllCollectionCardsCache, isSingleChapterQuery } from '@/utils/collectionQueryCache';
import { useLanguage } from '@/i18n/LanguageContext';
import { useCurrency } from '@/contexts/CurrencyContext';
import { RarityIcon } from '@/components/cards/RarityIcon';
import { Link2 } from 'lucide-react';
import type { Card } from '@/types/card.types';

interface ChapterCardItemProps {
  cardInfo: CardWithCollectionInfo;
  readOnly?: boolean;
  onCardClick?: (card: Card) => void;
  showReprintIndicator?: boolean;
  // Prefix the card number with its set code (used when cards from several sets are mixed)
  showSetCode?: boolean;
}

// Color to text color mapping
const COLOR_TEXT: Record<string, string> = {
  'Amber': 'text-amber-500',
  'Amethyst': 'text-purple-500',
  'Emerald': 'text-emerald-500',
  'Ruby': 'text-red-500',
  'Sapphire': 'text-blue-500',
  'Steel': 'text-gray-400',
};

// Color to hex mapping for gradients
const COLOR_HEX: Record<string, string> = {
  'Amber': '#FFB800',
  'Amethyst': '#9B59B6',
  'Emerald': '#27AE60',
  'Ruby': '#E74C3C',
  'Sapphire': '#3498DB',
  'Steel': '#95A5A6',
};

export function ChapterCardItem({ cardInfo, readOnly = false, onCardClick, showReprintIndicator = false, showSetCode = false }: ChapterCardItemProps) {
  const { card, quantity: initialQuantity, foilQuantity: initialFoilQuantity, ownedViaReprint } = cardInfo;
  const { cardLanguage, t } = useLanguage();
  const { formatPrice } = useCurrency();
  const queryClient = useQueryClient();

  const [quantity, setQuantity] = useState(initialQuantity);
  const [foilQuantity, setFoilQuantity] = useState(initialFoilQuantity);
  const [showPreview, setShowPreview] = useState(false);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const debounceTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Refs to track latest values for unmount flush
  const quantityRef = useRef(quantity);
  const foilQuantityRef = useRef(foilQuantity);
  const initialQuantityRef = useRef(initialQuantity);
  const initialFoilQuantityRef = useRef(initialFoilQuantity);
  quantityRef.current = quantity;
  foilQuantityRef.current = foilQuantity;
  initialQuantityRef.current = initialQuantity;
  initialFoilQuantityRef.current = initialFoilQuantity;

  // Sync local state with props when they change (e.g., after batch update)
  useEffect(() => {
    setQuantity(initialQuantity);
    setFoilQuantity(initialFoilQuantity);
  }, [initialQuantity, initialFoilQuantity]);

  const updateMutation = useMutation({
    mutationFn: async ({ newQuantity, newFoilQuantity }: { newQuantity: number; newFoilQuantity: number }) => {
      return collectionService.updateCardQuantity(card.id, newQuantity, newFoilQuantity);
    },
    onSuccess: (_, { newQuantity, newFoilQuantity }) => {
      patchAllCollectionCardsCache(queryClient, card.id, newQuantity, newFoilQuantity);
      queryClient.invalidateQueries({ queryKey: ['chapterCards'], predicate: isSingleChapterQuery });
      queryClient.invalidateQueries({ queryKey: ['collectionStats'] });
      queryClient.invalidateQueries({ queryKey: ['specialCards'] });
      queryClient.invalidateQueries({ queryKey: ['decks'] });
    },
  });

  // Debounced update effect (only if not read-only)
  useEffect(() => {
    if (readOnly) return;

    // Clear previous timeout
    if (debounceTimeout.current) {
      clearTimeout(debounceTimeout.current);
      debounceTimeout.current = null;
    }

    // Only trigger update if quantities have changed from initial values
    if (quantity !== initialQuantity || foilQuantity !== initialFoilQuantity) {
      debounceTimeout.current = setTimeout(() => {
        updateMutation.mutate({ newQuantity: quantity, newFoilQuantity: foilQuantity });
        debounceTimeout.current = null;
      }, 1000);
    }

    // Cleanup timeout on deps change
    return () => {
      if (debounceTimeout.current) {
        clearTimeout(debounceTimeout.current);
        debounceTimeout.current = null;
      }
    };
  }, [quantity, foilQuantity, readOnly, initialQuantity, initialFoilQuantity]);

  // Flush pending changes on unmount (e.g., navigating away before debounce fires)
  useEffect(() => {
    return () => {
      if (quantityRef.current !== initialQuantityRef.current || foilQuantityRef.current !== initialFoilQuantityRef.current) {
        const newQuantity = quantityRef.current;
        const newFoilQuantity = foilQuantityRef.current;
        collectionService.updateCardQuantity(card.id, newQuantity, newFoilQuantity)
          .then(() => patchAllCollectionCardsCache(queryClient, card.id, newQuantity, newFoilQuantity))
          .catch(() => {});
      }
    };
  }, [card.id]);

  const handleQuantityChange = (newQuantity: number) => {
    if (readOnly || newQuantity < 0) return;
    setQuantity(newQuantity);
  };

  const handleFoilQuantityChange = (newFoilQuantity: number) => {
    if (readOnly || newFoilQuantity < 0) return;
    setFoilQuantity(newFoilQuantity);
  };

  const handleMouseEnter = () => {
    setShowPreview(true);
  };

  const handleMouseLeave = () => {
    setShowPreview(false);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    setMousePosition({ x: e.clientX, y: e.clientY });
  };

  const translation = card.translations.find(t => t.language === cardLanguage) || card.translations[0];
  const cardName = translation?.name || '';
  const cardVersion = translation?.version || '';
  const fullName = cardVersion ? `${cardName} - ${cardVersion}` : cardName;

  // Get card image URL in current language
  const cardImageUrl = translation?.imageUrl || card.imageUrl;

  // Format card number with variant
  // - No variant: "4"
  // - Single letter: "4a", "4b" (no slash, lowercase)
  // - Multi-character: "4/P3", "4/D23" (with slash, uppercase)
  const formatCardNumber = () => {
    if (!card.variant) {
      return `${card.number}`;
    } else if (card.variant.length === 1) {
      // Single letter: variant="a" → "4a"
      return `${card.number}${card.variant}`;
    } else {
      // Multi-character: variant="p3" → "4/P3", variant="d23" → "4/D23"
      return `${card.number}/${card.variant.toUpperCase()}`;
    }
  };

  // Determine which counters to show based on hasNonFoil and hasFoil
  const showNonFoilCounter = card.hasNonFoil;
  const showFoilCounter = card.hasFoil;

  // Build name color based on card colors
  const getNameStyle = (): { className?: string; style?: React.CSSProperties } => {
    if (card.colors.length === 0) {
      return { className: 'text-white' };
    } else if (card.colors.length === 1) {
      return { className: COLOR_TEXT[card.colors[0]] || 'text-white' };
    } else {
      // Gradient for bi-color cards
      const color1 = COLOR_HEX[card.colors[0]] || '#FFFFFF';
      const color2 = COLOR_HEX[card.colors[1]] || '#FFFFFF';
      return {
        className: 'bg-clip-text text-transparent',
        style: { backgroundImage: `linear-gradient(90deg, ${color1}, ${color2})` }
      };
    }
  };

  const nameStyle = getNameStyle();

  // Calculate card total price (owned normal + owned foil)
  const cardTotalPrice = useMemo(() => {
    const prices = card.cardMarketPrices?.find(p => p.language === cardLanguage) || card.cardMarketPrices?.[0];
    if (!prices) return 0;
    const normalPrice = Number(prices.trend ?? prices.low ?? 0);
    const foilPrice = Number(prices.trendFoil ?? prices.lowFoil ?? 0);
    return (quantity * normalPrice) + (foilQuantity * foilPrice);
  }, [card.cardMarketPrices, cardLanguage, quantity, foilQuantity]);

  // Unit prices for display when card is not owned
  const { unitPrice, unitFoilPrice } = useMemo(() => {
    const prices = card.cardMarketPrices?.find(p => p.language === cardLanguage) || card.cardMarketPrices?.[0];
    if (!prices) return { unitPrice: 0, unitFoilPrice: 0 };
    return {
      unitPrice: card.hasNonFoil ? Number(prices.trend ?? prices.low ?? 0) : 0,
      unitFoilPrice: card.hasFoil ? Number(prices.trendFoil ?? prices.lowFoil ?? 0) : 0,
    };
  }, [card.cardMarketPrices, cardLanguage, card.hasNonFoil, card.hasFoil]);

  // For foil-only cards, the default displayed price is the foil price
  const defaultPrice = unitPrice > 0 ? unitPrice : unitFoilPrice;
  const canToggleFoil = unitPrice > 0 && unitFoilPrice > 0;

  const [showFoilPrice, setShowFoilPrice] = useState(false);

  const handlePriceInteraction = useCallback(() => {
    if (canToggleFoil) setShowFoilPrice(prev => !prev);
  }, [canToggleFoil]);

  return (
    <>
      <div className="bg-gray-800 hover:bg-gray-750 transition border border-gray-700">
        <div className="flex items-center gap-2 p-1">
          {/* Rarity icon */}
          <div className="flex items-center flex-shrink-0">
            <RarityIcon rarity={card.rarity} size="sm" className="!w-4 !h-4" />
          </div>

          {/* Number */}
          <div className="flex items-center flex-shrink-0">
            <span className="text-xs font-bold text-gray-400">{showSetCode && <span className="text-gray-500">{card.setCode}·</span>}{formatCardNumber()}.</span>
          </div>

          {/* Card name */}
          <div
            className="flex items-center flex-1 min-w-0 overflow-hidden cursor-pointer"
            title={fullName}
            onClick={() => onCardClick?.(card)}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            onMouseMove={handleMouseMove}
          >
            <div className="min-w-0">
              <div
                className={`text-xs font-semibold truncate ${nameStyle.className || ''}`}
                style={nameStyle.style}
              >
                {cardName}
              </div>
              {cardVersion && cardVersion.trim() !== '' && (
                <div className="text-[10px] font-normal text-gray-400 truncate">{cardVersion}</div>
              )}
            </div>
          </div>

        {/* Price */}
        {cardTotalPrice > 0 ? (
          <div className="flex-shrink-0">
            <span className="text-[10px] text-amber-400 font-medium">{formatPrice(cardTotalPrice)}</span>
          </div>
        ) : defaultPrice > 0 ? (
          <div
            className={`flex-shrink-0 ${canToggleFoil ? 'cursor-pointer' : ''}`}
            onClick={(e) => { e.stopPropagation(); handlePriceInteraction(); }}
            onMouseEnter={() => canToggleFoil && setShowFoilPrice(true)}
            onMouseLeave={() => setShowFoilPrice(false)}
          >
            <span className={`text-[10px] font-medium ${
              (showFoilPrice && canToggleFoil) || (!card.hasNonFoil && card.hasFoil)
                ? 'text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-blue-400 to-emerald-400'
                : 'text-gray-500'
            }`}>
              {formatPrice(showFoilPrice && canToggleFoil ? unitFoilPrice : defaultPrice)}
            </span>
          </div>
        ) : null}

        {/* Owned via reprint indicator */}
        {showReprintIndicator && (ownedViaReprint ?? 0) > 0 && (
          <div
            className="flex items-center gap-0.5 flex-shrink-0 text-cyan-400 cursor-help"
            title={t.collection?.ownedViaReprintHint?.replace('{count}', String(ownedViaReprint)) || `${ownedViaReprint} owned via other chapters`}
          >
            <Link2 className="w-3 h-3" />
            <span className="text-xs font-bold">{ownedViaReprint}</span>
          </div>
        )}

        {/* Normal quantity counter (only if card has non-foil version) */}
        {showNonFoilCounter && (
          readOnly ? (
            <div className={`flex items-center gap-1 flex-shrink-0 ${!showFoilCounter ? 'ml-auto' : ''}`}>
              <span className="text-xs font-bold text-white text-center px-2">{quantity}</span>
            </div>
          ) : (
            <div className={`flex items-stretch gap-1 flex-shrink-0 ${!showFoilCounter ? 'ml-auto' : ''}`}>
              <button
                onClick={() => handleQuantityChange(quantity - 1)}
                className="w-7 h-7 bg-gray-700 hover:bg-gray-600 rounded flex items-center justify-center transition text-base"
                disabled={quantity === 0}
                tabIndex={-1}
              >
                −
              </button>
              <input
                type="text"
                inputMode="numeric"
                value={quantity}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (!isNaN(val) && val >= 0) handleQuantityChange(val);
                  else if (e.target.value === '') handleQuantityChange(0);
                }}
                onFocus={(e) => e.target.select()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.currentTarget.blur();
                }}
                className="w-8 text-sm font-bold text-white text-center bg-transparent border border-transparent rounded focus:border-gray-500 focus:outline-none focus:bg-gray-700 transition-all"
                data-quantity-input="normal"
              />
              <button
                onClick={() => handleQuantityChange(quantity + 1)}
                className="w-7 h-7 bg-gray-700 hover:bg-gray-600 rounded flex items-center justify-center transition text-base"
                tabIndex={-1}
              >
                +
              </button>
            </div>
          )
        )}

        {/* Foil quantity counter (only if card has foil version) */}
        {showFoilCounter && (
          readOnly ? (
            <div className={`flex items-center gap-1 flex-shrink-0 ${!showNonFoilCounter ? 'ml-auto' : ''}`}>
              <span className="text-xs font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-blue-400 to-emerald-400 text-center px-2">
                {foilQuantity}
              </span>
            </div>
          ) : (
            <div className={`flex items-stretch gap-1 flex-shrink-0 ${!showNonFoilCounter ? 'ml-auto' : ''}`}>
              <button
                onClick={() => handleFoilQuantityChange(foilQuantity - 1)}
                className="w-7 h-7 bg-gradient-to-r from-purple-500/30 via-blue-500/30 to-emerald-500/30 hover:from-purple-500/40 hover:via-blue-500/40 hover:to-emerald-500/40 rounded flex items-center justify-center transition text-base text-white"
                disabled={foilQuantity === 0}
                tabIndex={-1}
              >
                −
              </button>
              <input
                type="text"
                inputMode="numeric"
                value={foilQuantity}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (!isNaN(val) && val >= 0) handleFoilQuantityChange(val);
                  else if (e.target.value === '') handleFoilQuantityChange(0);
                }}
                onFocus={(e) => e.target.select()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.currentTarget.blur();
                }}
                className="w-8 text-sm font-bold text-white text-center bg-transparent border border-transparent rounded focus:border-purple-500 focus:outline-none focus:bg-gray-700 transition-all"
                data-quantity-input="foil"
              />
              <button
                onClick={() => handleFoilQuantityChange(foilQuantity + 1)}
                className="w-7 h-7 bg-gradient-to-r from-purple-500/30 via-blue-500/30 to-emerald-500/30 hover:from-purple-500/40 hover:via-blue-500/40 hover:to-emerald-500/40 rounded flex items-center justify-center transition text-base text-white"
                tabIndex={-1}
              >
                +
              </button>
            </div>
          )
        )}
        </div>
      </div>

      {/* Card preview that follows cursor */}
      {showPreview && (
        <div
          className="fixed pointer-events-none z-50"
          style={{
            left: `${mousePosition.x + 20}px`,
            top: `${mousePosition.y - 150}px`,
          }}
        >
          <img
            src={cardImageUrl}
            alt={fullName}
            className="w-64 rounded-lg shadow-2xl border-2 border-gray-700"
          />
        </div>
      )}
    </>
  );
}
