import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import type { ShowcaseCard } from './HeroCardFan';
import { fallbackToOriginalImage } from '../../utils/cardThumbnail';

interface CardCarouselProps {
  title?: string;
  className?: string;
  cards: ShowcaseCard[];
  isLoading: boolean;
}

export function CardCarousel({ title, className = '', cards: initialCards, isLoading }: CardCarouselProps) {
  const [isPaused, setIsPaused] = useState(false);
  const [cards, setCards] = useState<ShowcaseCard[]>(initialCards);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCards(initialCards);
  }, [initialCards]);

  // Filter out cards that fail to load
  const handleImageError = (cardId: string) => {
    setCards(prev => prev.filter(c => c.id !== cardId));
  };

  // Double the cards for seamless infinite scroll
  const displayCards = [...cards, ...cards];

  // Show skeleton placeholder during loading to prevent CLS
  if (isLoading) {
    return (
      <section className={`relative overflow-hidden py-8 ${className}`}>
        {title && (
          <div className="text-center mb-6">
            <h2 className="text-2xl md:text-3xl font-bold text-white">
              {title}
            </h2>
          </div>
        )}
        <div className="flex gap-6 py-4 overflow-hidden">
          {Array.from({ length: 10 }).map((_, i) => (
            <div
              key={i}
              className="flex-shrink-0 w-32 h-[178px] rounded-xl bg-gray-800 animate-pulse"
            />
          ))}
        </div>
      </section>
    );
  }

  if (cards.length === 0) {
    return null;
  }

  return (
    <section className={`relative overflow-hidden py-8 ${className}`}>
      {/* Section title */}
      {title && (
        <div className="text-center mb-6">
          <h2 className="text-2xl md:text-3xl font-bold text-white">
            {title}
          </h2>
        </div>
      )}

      {/* Carousel container */}
      <div
        ref={containerRef}
        className="relative"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        {/* Gradient overlays for fade effect */}
        <div
          className="absolute left-0 top-0 bottom-0 w-32 z-10 pointer-events-none"
          style={{
            background: 'linear-gradient(90deg, rgb(17, 24, 39), transparent)',
          }}
        />
        <div
          className="absolute right-0 top-0 bottom-0 w-32 z-10 pointer-events-none"
          style={{
            background: 'linear-gradient(270deg, rgb(17, 24, 39), transparent)',
          }}
        />

        {/* Scrolling cards container */}
        <div
          className="flex gap-6 py-4"
          style={{
            animationName: 'carousel-scroll',
            animationDuration: `${cards.length * 5}s`,
            animationTimingFunction: 'linear',
            animationIterationCount: 'infinite',
            animationPlayState: isPaused ? 'paused' : 'running',
            width: `${displayCards.length * 152}px`,
          }}
        >
          {displayCards.map((card, index) => (
            <Link
              key={`${card.id}-${index}`}
              to={`/cards/${card.id}`}
              className="flex-shrink-0 w-32 group"
            >
              <div className="relative rounded-xl overflow-hidden transition-transform duration-300 group-hover:scale-105 shadow-lg shadow-black/40 aspect-[5/7] bg-gray-800">
                <img
                  src={card.imageUrl}
                  alt={card.name}
                  width={128}
                  height={179}
                  className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity duration-300"
                  loading="lazy"
                  decoding="async"
                  onError={(e) => {
                    if (!fallbackToOriginalImage(e)) handleImageError(card.id);
                  }}
                />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
