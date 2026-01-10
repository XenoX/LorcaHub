import { useState, useEffect, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CardWithCollectionInfo } from '@/types/collection.types';
import { collectionService } from '@/services/collectionService';
import { useLanguage } from '@/i18n/LanguageContext';
import { RarityIcon } from '@/components/cards/RarityIcon';
import { Link2 } from 'lucide-react';
import type { Card } from '@/types/card.types';

interface ChapterCardItemProps {
  cardInfo: CardWithCollectionInfo;
  readOnly?: boolean;
  onCardClick?: (card: Card) => void;
  showReprintIndicator?: boolean;
}

// Color to border color mapping
const COLOR_BORDERS: Record<string, string> = {
  'Amber': 'border-amber-500',
  'Amethyst': 'border-purple-500',
  'Emerald': 'border-emerald-500',
  'Ruby': 'border-red-500',
  'Sapphire': 'border-blue-500',
  'Steel': 'border-gray-400',
};

export function ChapterCardItem({ cardInfo, readOnly = false, onCardClick, showReprintIndicator = false }: ChapterCardItemProps) {
  const { card, quantity: initialQuantity, foilQuantity: initialFoilQuantity, ownedViaReprint } = cardInfo;
  const { language, t } = useLanguage();
  const queryClient = useQueryClient();

  const [quantity, setQuantity] = useState(initialQuantity);
  const [foilQuantity, setFoilQuantity] = useState(initialFoilQuantity);
  const [showPreview, setShowPreview] = useState(false);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const debounceTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync local state with props when they change (e.g., after batch update)
  useEffect(() => {
    setQuantity(initialQuantity);
    setFoilQuantity(initialFoilQuantity);
  }, [initialQuantity, initialFoilQuantity]);

  const updateMutation = useMutation({
    mutationFn: async ({ newQuantity, newFoilQuantity }: { newQuantity: number; newFoilQuantity: number }) => {
      return collectionService.updateCardQuantity(card.id, newQuantity, newFoilQuantity);
    },
    onSuccess: () => {
      // Don't invalidate chapterCards - local state is sufficient and avoids 1.5MB refetch
      queryClient.invalidateQueries({ queryKey: ['collectionStats'] });
      queryClient.invalidateQueries({ queryKey: ['specialCards'] });
      // Invalidate decks to refresh collection percentage
      queryClient.invalidateQueries({ queryKey: ['decks'] });
    },
  });

  // Debounced update effect (only if not read-only)
  useEffect(() => {
    if (readOnly) return;

    // Clear previous timeout
    if (debounceTimeout.current) {
      clearTimeout(debounceTimeout.current);
    }

    // Only trigger update if quantities have changed from initial values
    if (quantity !== initialQuantity || foilQuantity !== initialFoilQuantity) {
      debounceTimeout.current = setTimeout(() => {
        updateMutation.mutate({ newQuantity: quantity, newFoilQuantity: foilQuantity });
      }, 1000);
    }

    // Cleanup timeout on unmount
    return () => {
      if (debounceTimeout.current) {
        clearTimeout(debounceTimeout.current);
      }
    };
  }, [quantity, foilQuantity, readOnly]);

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

  const translation = card.translations.find(t => t.language === language) || card.translations[0];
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

  // Build border classes based on card colors
  let borderClasses = 'border';
  if (card.colors.length === 0) {
    borderClasses += ' border-gray-700';
  } else if (card.colors.length === 1) {
    borderClasses += ` ${COLOR_BORDERS[card.colors[0]] || 'border-gray-700'}`;
  } else if (card.colors.length === 2) {
    // For bi-color cards, use left and right borders with different colors
    const color1 = card.colors[0];
    const color2 = card.colors[1];
    const borderLeft = COLOR_BORDERS[color1] || 'border-gray-700';
    const borderRight = COLOR_BORDERS[color2] || 'border-gray-700';

    // Map border color classes to their directional equivalents
    const leftBorderMap: Record<string, string> = {
      'border-amber-500': 'border-l-amber-500',
      'border-purple-500': 'border-l-purple-500',
      'border-emerald-500': 'border-l-emerald-500',
      'border-red-500': 'border-l-red-500',
      'border-blue-500': 'border-l-blue-500',
      'border-gray-400': 'border-l-gray-400',
    };

    const rightBorderMap: Record<string, string> = {
      'border-amber-500': 'border-r-amber-500',
      'border-purple-500': 'border-r-purple-500',
      'border-emerald-500': 'border-r-emerald-500',
      'border-red-500': 'border-r-red-500',
      'border-blue-500': 'border-r-blue-500',
      'border-gray-400': 'border-r-gray-400',
    };

    const topBorderMap: Record<string, string> = {
      'border-amber-500': 'border-t-amber-500',
      'border-purple-500': 'border-t-purple-500',
      'border-emerald-500': 'border-t-emerald-500',
      'border-red-500': 'border-t-red-500',
      'border-blue-500': 'border-t-blue-500',
      'border-gray-400': 'border-t-gray-400',
    };

    const bottomBorderMap: Record<string, string> = {
      'border-amber-500': 'border-b-amber-500',
      'border-purple-500': 'border-b-purple-500',
      'border-emerald-500': 'border-b-emerald-500',
      'border-red-500': 'border-b-red-500',
      'border-blue-500': 'border-b-blue-500',
      'border-gray-400': 'border-b-gray-400',
    };

    borderClasses = `border-t ${topBorderMap[borderLeft] || 'border-t-gray-700'} border-b ${bottomBorderMap[borderRight] || 'border-b-gray-700'} border-l-2 ${leftBorderMap[borderLeft] || 'border-l-gray-700'} border-r-2 ${rightBorderMap[borderRight] || 'border-r-gray-700'}`;
  }

  return (
    <>
      <div className={`bg-gray-800 hover:bg-gray-750 transition ${borderClasses}`}>
        <div className="flex items-stretch gap-2 px-2 py-1">
          {/* Rarity icon */}
          <div className="flex items-center flex-shrink-0">
            <RarityIcon rarity={card.rarity} size="sm" className="!w-4 !h-4" />
          </div>

          {/* Number */}
          <div className="flex items-center flex-shrink-0">
            <span className="text-xs font-bold text-gray-400">{formatCardNumber()}.</span>
          </div>

          {/* Card name */}
          <div
            className="flex items-center flex-1 min-w-0 overflow-hidden whitespace-nowrap text-ellipsis cursor-pointer"
            title={fullName}
            onClick={() => onCardClick?.(card)}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            onMouseMove={handleMouseMove}
          >
            <div>
              <span className="text-xs font-semibold text-white">{cardName}</span>
              {cardVersion && cardVersion.trim() !== '' && (
                <span className="text-[10px] font-normal text-gray-400"> - {cardVersion}</span>
              )}
            </div>
          </div>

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
                className="w-6 bg-gray-700 hover:bg-gray-600 rounded flex items-center justify-center transition text-sm"
                disabled={quantity === 0}
              >
                −
              </button>
              <div className="flex items-center w-4 justify-center">
                <span className="text-xs font-bold text-white text-center">{quantity}</span>
              </div>
              <button
                onClick={() => handleQuantityChange(quantity + 1)}
                className="w-6 bg-gray-700 hover:bg-gray-600 rounded flex items-center justify-center transition text-sm"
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
                className="w-6 bg-gradient-to-r from-purple-500/30 via-blue-500/30 to-emerald-500/30 hover:from-purple-500/40 hover:via-blue-500/40 hover:to-emerald-500/40 rounded flex items-center justify-center transition text-sm text-white"
                disabled={foilQuantity === 0}
              >
                −
              </button>
              <div className="flex items-center w-4 justify-center">
                <span className="text-xs font-bold text-white text-center">{foilQuantity}</span>
              </div>
              <button
                onClick={() => handleFoilQuantityChange(foilQuantity + 1)}
                className="w-6 bg-gradient-to-r from-purple-500/30 via-blue-500/30 to-emerald-500/30 hover:from-purple-500/40 hover:via-blue-500/40 hover:to-emerald-500/40 rounded flex items-center justify-center transition text-sm text-white"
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
