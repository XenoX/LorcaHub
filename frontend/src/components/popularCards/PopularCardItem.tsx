import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import type { PopularCard, PopularCardWithCollection } from '../../types/card.types';
import { useLanguage } from '../../i18n/LanguageContext';
import { LongPressPreview } from '../gestures/LongPressPreview';
import { sortColors } from '../cards/ColorIcon';

interface PopularCardItemProps {
  card: PopularCard | PopularCardWithCollection;
  showCollection?: boolean;
}

// Type guard to check if card has collection info
function hasCollectionInfo(card: PopularCard | PopularCardWithCollection): card is PopularCardWithCollection {
  return 'owned' in card;
}

export function PopularCardItem({ card, showCollection = false }: PopularCardItemProps) {
  const { t } = useLanguage();
  const [imageLoaded, setImageLoaded] = useState(false);
  const [currentImageUrl, setCurrentImageUrl] = useState(card.imageUrl);

  // Reset image URL when card changes (e.g., language change)
  useEffect(() => {
    setCurrentImageUrl(card.imageUrl);
    setImageLoaded(false);
  }, [card.imageUrl]);

  // Callback ref to handle cached images immediately when component mounts
  const handleImgRef = useCallback((node: HTMLImageElement | null) => {
    if (node?.complete && node.naturalHeight > 0) {
      setImageLoaded(true);
    }
  }, []);

  // Handle image load error - fallback to secondary image
  const handleImageError = () => {
    if (card.fallbackImageUrl && currentImageUrl !== card.fallbackImageUrl) {
      setCurrentImageUrl(card.fallbackImageUrl);
      setImageLoaded(false);
    }
  };

  const getColorHex = (color: string): string => {
    const colorMap: Record<string, string> = {
      'Amber': '#FFB800',
      'Amethyst': '#9B59B6',
      'Emerald': '#27AE60',
      'Ruby': '#E74C3C',
      'Sapphire': '#3498DB',
      'Steel': '#95A5A6',
    };
    return colorMap[color] || '#FFB800';
  };

  const colors = card.colors && card.colors.length > 0 ? sortColors(card.colors) : ['Amber'];
  const isMultiColor = colors.length > 1;

  // Collection info
  const owned = hasCollectionInfo(card) ? card.owned + card.foilOwned : 0;
  const missing = 4 - owned;
  const isComplete = owned >= 4;

  // Preview content for long press
  const previewContent = (
    <img
      src={currentImageUrl}
      alt={card.fullName}
      className="max-w-[85vw] max-h-[75vh] rounded-xl shadow-2xl"
    />
  );

  const cardContent = (
    <div className="relative group">
      {/* Card Image */}
      <div
        className={`relative rounded-xl overflow-hidden transform transition-all duration-300 group-hover:scale-105 group-hover:shadow-2xl`}
        style={
          isMultiColor
            ? {
                background: `linear-gradient(135deg, ${colors.map(getColorHex).join(', ')})`,
                padding: '3px',
              }
            : {
                background: getColorHex(colors[0]),
                padding: '3px',
              }
        }
      >
        <div className="relative rounded-lg overflow-hidden bg-gray-800">
          {/* Loading placeholder */}
          {!imageLoaded && (
            <div className="absolute inset-0 bg-gradient-to-br from-gray-700 via-gray-600 to-gray-700 flex items-center justify-center z-10 animate-pulse">
              <div className="w-8 h-8 border-2 border-gray-500 border-t-transparent rounded-full animate-spin" />
            </div>
          )}

          <img
            ref={handleImgRef}
            src={currentImageUrl}
            alt={card.fullName}
            className={`w-full aspect-[5/7] object-cover transition-opacity duration-300 ${
              imageLoaded ? 'opacity-100' : 'opacity-0'
            }`}
            onLoad={() => setImageLoaded(true)}
            onError={handleImageError}
            loading="lazy"
          />

          {/* Popularity Badge */}
          <div className="absolute top-2 right-2 bg-black/70 backdrop-blur-sm rounded-lg px-2 py-1 text-xs font-bold">
            <span className="text-indigo-400">{card.percentage}%</span>
          </div>

          {/* Collection Badge (if logged in) */}
          {showCollection && hasCollectionInfo(card) && (
            <div className={`absolute bottom-2 right-2 rounded-lg px-2 py-1 text-xs font-bold flex items-center gap-1 ${
              isComplete
                ? 'bg-green-600/90'
                : missing > 0
                ? 'bg-orange-600/90'
                : 'bg-gray-600/90'
            }`}>
              {isComplete ? (
                <Check size={12} />
              ) : (
                <span>{owned}/4</span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Card Info */}
      <div className="mt-2 px-1">
        <p className="text-white text-sm font-medium truncate" title={card.fullName}>
          {card.fullName}
        </p>
        <p className="text-gray-400 text-xs">
          {card.deckCount === 1
            ? t.popularCards.usedInDecksSingular
            : t.popularCards.usedInDecks.replace('{count}', card.deckCount.toString())}
        </p>

        {/* Missing indicator */}
        {showCollection && hasCollectionInfo(card) && !isComplete && missing > 0 && (
          <p className="text-orange-400 text-xs font-medium mt-1">
            {t.popularCards.missing.replace('{count}', missing.toString())}
          </p>
        )}
      </div>
    </div>
  );

  return (
    <LongPressPreview previewContent={previewContent}>
      <Link to={`/cards/${card.cardId}`} className="block">
        {cardContent}
      </Link>
    </LongPressPreview>
  );
}
