import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { cardService } from '../../services/cardService';
import { useLanguage } from '../../i18n/LanguageContext';
import { getLocalizedImageUrl } from '../../utils/cardImageUtils';
import { SortOrder } from '../../types/card.types';

interface CarouselCard {
  id: string;
  imageUrl: string;
  name: string;
}

interface CardCarouselProps {
  title?: string;
  className?: string;
}

export function CardCarousel({ title, className = '' }: CardCarouselProps) {
  const [isPaused, setIsPaused] = useState(false);
  const [cards, setCards] = useState<CarouselCard[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const { language } = useLanguage();

  // Fetch the 20 latest cards (sorted by set in descending order = latest first)
  useEffect(() => {
    const fetchLatestCards = async () => {
      try {
        const response = await cardService.searchCards({
          limit: 20,
          sortBy: 'set',
          sortOrder: SortOrder.DESC,
          language,
        });

        const carouselCards = response.cards.map(card => {
          // Get the localized name from translations
          const translation = card.translations?.find(t => t.language === language)
            || card.translations?.[0];

          return {
            id: card.id,
            imageUrl: getLocalizedImageUrl(card, language),
            name: translation?.fullName || `Card ${card.number}`,
          };
        });

        setCards(carouselCards);
      } catch (error) {
        console.error('Failed to fetch latest cards:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchLatestCards();
  }, [language]);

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
                  onError={() => handleImageError(card.id)}
                />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
