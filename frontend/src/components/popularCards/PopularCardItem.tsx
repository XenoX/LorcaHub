import { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import type { PopularCard, PopularCardWithCollection } from '../../types/card.types';
import { useLanguage } from '../../i18n/LanguageContext';
import { LongPressPreview } from '../gestures/LongPressPreview';
import { getCardThumbnailUrl, fallbackToOriginalImage } from '../../utils/cardThumbnail';

interface PopularCardItemProps {
  card: PopularCard | PopularCardWithCollection;
  showCollection?: boolean;
  onClick?: (cardId: string) => void;
  /** Above-the-fold card: load eagerly with high priority (LCP) */
  priority?: boolean;
}

// Type guard to check if card has collection info
function hasCollectionInfo(card: PopularCard | PopularCardWithCollection): card is PopularCardWithCollection {
  return 'owned' in card;
}

export function PopularCardItem({ card, showCollection = false, onClick, priority = false }: PopularCardItemProps) {
  const { t } = useLanguage();
  const [imageLoaded, setImageLoaded] = useState(false);
  const [currentImageUrl, setCurrentImageUrl] = useState(card.imageUrl);

  // 3D tilt + foil effect state
  const cardRef = useRef<HTMLDivElement>(null);
  const [cardTransform, setCardTransform] = useState({ rotateX: 0, rotateY: 0 });
  const [pointerPos, setPointerPos] = useState({ x: 50, y: 50 });
  const [isHovering, setIsHovering] = useState(false);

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

  // Collection info
  const owned = hasCollectionInfo(card) ? card.owned + card.foilOwned : 0;
  const missing = 4 - owned;
  const isComplete = owned >= 4;

  // 3D tilt handlers
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;

    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotateX = ((y - centerY) / centerY) * -8;
    const rotateY = ((x - centerX) / centerX) * 8;

    const pxPercent = Math.round((x / rect.width) * 100);
    const pyPercent = Math.round((y / rect.height) * 100);

    setCardTransform({ rotateX, rotateY });
    setPointerPos({ x: pxPercent, y: pyPercent });
  };

  const handleMouseEnter = () => {
    setIsHovering(true);
  };

  const handleMouseLeave = () => {
    setIsHovering(false);
    setCardTransform({ rotateX: 0, rotateY: 0 });
    setPointerPos({ x: 50, y: 50 });
  };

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
        ref={cardRef}
        className="relative rounded-xl overflow-hidden"
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        style={{ perspective: '800px' }}
      >
        <div
          className="transition-transform duration-200 ease-out"
          style={{
            transform: `rotateX(${cardTransform.rotateX}deg) rotateY(${cardTransform.rotateY}deg)`,
            transformStyle: 'preserve-3d',
          }}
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
              src={getCardThumbnailUrl(currentImageUrl)}
              alt={card.fullName}
              className={`w-full aspect-[5/7] object-cover transition-opacity duration-300 ${
                imageLoaded ? 'opacity-100' : 'opacity-0'
              }`}
              onLoad={() => setImageLoaded(true)}
              onError={(e) => {
                if (!fallbackToOriginalImage(e)) handleImageError();
              }}
              loading={priority ? 'eager' : 'lazy'}
              {...(priority ? { fetchpriority: 'high' } : {})}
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

  const handleClick = (e: React.MouseEvent) => {
    if (onClick) {
      e.preventDefault();
      onClick(card.cardId);
    }
  };

  return (
    <LongPressPreview previewContent={previewContent}>
      <Link to={`/cards/${card.cardId}`} className="block" onClick={handleClick}>
        {cardContent}
      </Link>
    </LongPressPreview>
  );
}
