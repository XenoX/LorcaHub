import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CardWithCollectionInfo } from '@/types/collection.types';
import { collectionService } from '@/services/collectionService';
import { patchAllCollectionCardsCache, isSingleChapterQuery } from '@/utils/collectionQueryCache';
import { useLanguage } from '@/i18n/LanguageContext';
import { useCurrency } from '@/contexts/CurrencyContext';
import { CardType, type Card } from '@/types/card.types';
import { getCardThumbnailUrl, fallbackToOriginalImage } from '../../utils/cardThumbnail';

interface ChapterCardImageItemProps {
  cardInfo: CardWithCollectionInfo;
  readOnly?: boolean;
  onCardClick?: (card: Card) => void;
  // Show a set code badge on the image (used when cards from several sets are mixed)
  showSetCode?: boolean;
}

// Color to hex mapping for gradient borders
const COLOR_HEX: Record<string, string> = {
  'Amber': '#FFB800',
  'Amethyst': '#9B59B6',
  'Emerald': '#27AE60',
  'Ruby': '#E74C3C',
  'Sapphire': '#3498DB',
  'Steel': '#95A5A6',
};

export function ChapterCardImageItem({ cardInfo, readOnly = false, onCardClick, showSetCode = false }: ChapterCardImageItemProps) {
  const { card, quantity: initialQuantity, foilQuantity: initialFoilQuantity } = cardInfo;
  const { cardLanguage, t } = useLanguage();
  const { formatPrice } = useCurrency();
  const queryClient = useQueryClient();

  const [quantity, setQuantity] = useState(initialQuantity);
  const [foilQuantity, setFoilQuantity] = useState(initialFoilQuantity);
  const [imageLoaded, setImageLoaded] = useState(false);
  const debounceTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 3D tilt + foil effect state
  const cardRef = useRef<HTMLDivElement>(null);
  const [pointerPos, setPointerPos] = useState({ x: 50, y: 50 });
  const [isHovering, setIsHovering] = useState(false);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setPointerPos({
      x: Math.round((x / rect.width) * 100),
      y: Math.round((y / rect.height) * 100),
    });
  }, []);

  const handleMouseEnter = useCallback(() => setIsHovering(true), []);
  const handleMouseLeave = useCallback(() => {
    setIsHovering(false);
    setPointerPos({ x: 50, y: 50 });
  }, []);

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

  // Debounced update effect
  useEffect(() => {
    if (readOnly) return;

    if (debounceTimeout.current) {
      clearTimeout(debounceTimeout.current);
      debounceTimeout.current = null;
    }

    if (quantity !== initialQuantity || foilQuantity !== initialFoilQuantity) {
      debounceTimeout.current = setTimeout(() => {
        updateMutation.mutate({ newQuantity: quantity, newFoilQuantity: foilQuantity });
        debounceTimeout.current = null;
      }, 1000);
    }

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

  const handleQuantityChange = (newQuantity: number, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (readOnly || newQuantity < 0) return;
    setQuantity(newQuantity);
  };

  const handleFoilQuantityChange = (newFoilQuantity: number, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (readOnly || newFoilQuantity < 0) return;
    setFoilQuantity(newFoilQuantity);
  };

  const translation = card.translations.find(tr => tr.language === cardLanguage) || card.translations[0];
  const cardName = translation?.name || '';
  const cardVersion = translation?.version || '';
  const cardImageUrl = translation?.imageUrl || card.imageUrl;

  // Non-character cards have no version subtitle; show the card type instead so the
  // name/version/price block keeps the same height as character cards (no layout shift).
  // Song subtypes are localized (Song/Chanson/Lied/Canzone), so always check the
  // English translation regardless of the current card display language.
  const enTranslation = card.translations.find(tr => tr.language === 'en');
  const isSong = card.type === CardType.ACTION && (enTranslation?.subtypes?.some(s => s.toLowerCase() === 'song') ?? false);
  const cardTypeLabel = isSong ? t.cardType.SONG : t.cardType[card.type];

  // Determine which counters to show
  const showNonFoilCounter = card.hasNonFoil;
  const showFoilCounter = card.hasFoil;

  // Check if card is owned
  const isOwned = quantity > 0 || foilQuantity > 0;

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

  const handlePriceInteraction = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (canToggleFoil) setShowFoilPrice(prev => !prev);
  }, [canToggleFoil]);

  return (
    <div
      ref={cardRef}
      className={`bg-gray-800 rounded-xl overflow-hidden cursor-pointer ${
        !isOwned ? 'opacity-70' : ''
      }`}
      onClick={() => onCardClick?.(card)}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Card Image */}
      <div className="relative aspect-[5/7]">
        {!imageLoaded && (
          <div className="absolute inset-0 bg-gray-700 animate-pulse" />
        )}
        <img
          src={getCardThumbnailUrl(cardImageUrl)}
          alt={cardName}
          onError={fallbackToOriginalImage}
          className={`w-full h-full object-cover transition-opacity duration-300 ${
            imageLoaded ? 'opacity-100' : 'opacity-0'
          }`}
          loading="lazy"
          onLoad={() => setImageLoaded(true)}
        />
        {/* Foil shine — holographic rainbow layer */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: `repeating-linear-gradient(
              ${pointerPos.x * 3 - 100}deg,
              hsla(0, 100%, 60%, 0.5) 0%,
              hsla(40, 100%, 60%, 0.5) 8%,
              hsla(60, 100%, 60%, 0.5) 16%,
              hsla(120, 100%, 60%, 0.5) 28%,
              hsla(180, 100%, 60%, 0.5) 40%,
              hsla(220, 100%, 60%, 0.5) 52%,
              hsla(270, 100%, 60%, 0.5) 64%,
              hsla(320, 100%, 60%, 0.5) 78%,
              hsla(360, 100%, 60%, 0.5) 90%,
              hsla(0, 100%, 60%, 0.5) 100%
            )`,
            backgroundSize: '200% 200%',
            backgroundPosition: `${pointerPos.x}% ${pointerPos.y}%`,
            mixBlendMode: 'color-dodge',
            filter: 'brightness(0.65) contrast(2.1) saturate(0.55)',
            opacity: isHovering ? 0.6 : 0,
            transition: 'opacity 0.4s ease',
          }}
        />
        {/* Foil glare — radial light that follows cursor */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: `radial-gradient(
              farthest-corner circle at ${pointerPos.x}% ${pointerPos.y}%,
              rgba(255, 255, 255, 0.65) 10%,
              rgba(255, 255, 255, 0.2) 30%,
              rgba(0, 0, 0, 0.4) 70%
            )`,
            mixBlendMode: 'overlay',
            opacity: isHovering ? 0.5 : 0,
            transition: 'opacity 0.4s ease',
          }}
        />
        {showSetCode && (
          <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-gray-900/80 text-[10px] font-bold text-gray-200 pointer-events-none">
            {card.setCode}·{card.number}{card.variant ? (card.variant.length === 1 ? card.variant : `/${card.variant.toUpperCase()}`) : ''}
          </span>
        )}
      </div>

      {/* Card Name and Version */}
      <div className="px-2 pt-1.5 text-center">
        <div
          className="text-xs font-semibold truncate"
          style={
            card.colors.length >= 2
              ? {
                  backgroundImage: `linear-gradient(135deg, ${card.colors.map(c => COLOR_HEX[c] || '#FFFFFF').join(', ')})`,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }
              : { color: card.colors.length === 1 ? COLOR_HEX[card.colors[0]] || '#FFFFFF' : '#FFFFFF' }
          }
        >{cardName}</div>
        {cardVersion && cardVersion.trim() !== '' ? (
          <div className="text-[10px] text-gray-400 truncate">{cardVersion}</div>
        ) : card.type !== CardType.CHARACTER ? (
          <div className="text-[10px] text-gray-400 truncate">{cardTypeLabel}</div>
        ) : null}
        {cardTotalPrice > 0 ? (
          <div className="text-[10px] text-amber-400 font-medium">{formatPrice(cardTotalPrice)}</div>
        ) : defaultPrice > 0 ? (
          <div
            className={`text-[10px] font-medium ${canToggleFoil ? 'cursor-pointer' : ''} ${
              (showFoilPrice && canToggleFoil) || (!card.hasNonFoil && card.hasFoil)
                ? 'text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-blue-400 to-emerald-400'
                : 'text-gray-500'
            }`}
            onClick={canToggleFoil ? handlePriceInteraction : undefined}
            onMouseEnter={() => canToggleFoil && setShowFoilPrice(true)}
            onMouseLeave={() => setShowFoilPrice(false)}
          >
            {formatPrice(showFoilPrice && canToggleFoil ? unitFoilPrice : defaultPrice)}
          </div>
        ) : null}
      </div>

      {/* Quantity Controls */}
      <div className="p-0.5 flex items-center justify-center gap-1">
        {/* Normal quantity */}
        {showNonFoilCounter && (
          readOnly ? (
            <span className="text-xs font-bold text-white">{quantity}</span>
          ) : (
            <div className="flex items-center gap-0.5">
              <button
                onClick={(e) => handleQuantityChange(quantity - 1, e)}
                className="w-7 h-7 bg-gray-700 hover:bg-gray-600 rounded flex items-center justify-center transition text-base text-white"
                disabled={quantity === 0}
                tabIndex={-1}
              >
                −
              </button>
              <input
                type="text"
                inputMode="numeric"
                value={quantity}
                onClick={(e) => e.stopPropagation()}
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
                onClick={(e) => handleQuantityChange(quantity + 1, e)}
                className="w-7 h-7 bg-gray-700 hover:bg-gray-600 rounded flex items-center justify-center transition text-base text-white"
                tabIndex={-1}
              >
                +
              </button>
            </div>
          )
        )}

        {/* Foil quantity */}
        {showFoilCounter && (
          readOnly ? (
            <span className="text-xs font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-blue-400 to-emerald-400">
              {foilQuantity}
            </span>
          ) : (
            <div className="flex items-center gap-0.5">
              <button
                onClick={(e) => handleFoilQuantityChange(foilQuantity - 1, e)}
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
                onClick={(e) => e.stopPropagation()}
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
                onClick={(e) => handleFoilQuantityChange(foilQuantity + 1, e)}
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
  );
}
