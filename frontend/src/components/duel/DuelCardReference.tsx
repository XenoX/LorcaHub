import { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useQuery } from '@tanstack/react-query';
import { useLanguage } from '../../i18n/LanguageContext';
import { cardService } from '../../services/cardService';
import { getLocalizedImageUrl } from '../../utils/cardImageUtils';
import type { Card } from '../../types/card.types';

// Hook to detect touch device
function useIsTouchDevice() {
  return useMemo(() => {
    if (typeof window === 'undefined') return false;
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  }, []);
}

interface DuelCardReferenceProps {
  cardId: string;
  fallbackName?: string;
  cardNames?: Record<string, string>;
  imageUrl?: string;
  imageUrls?: Record<string, string>;
}

export function DuelCardReference({ cardId, fallbackName, cardNames, imageUrl, imageUrls }: DuelCardReferenceProps) {
  const { language } = useLanguage();
  const [hoveredCard, setHoveredCard] = useState<{ x: number; y: number } | null>(null);
  const [showTouchModal, setShowTouchModal] = useState(false);
  const isTouchDevice = useIsTouchDevice();

  // Only fetch card details if we don't already have name and image from props
  const needsFetch = !!cardId && !imageUrl && !(cardNames && cardNames[language]);
  const { data: card } = useQuery<Card>({
    queryKey: ['card', cardId, language],
    queryFn: async () => {
      try {
        return await cardService.getCardById(cardId, language);
      } catch (error) {
        console.error('Error fetching card:', error);
        throw error;
      }
    },
    staleTime: 1000 * 60 * 60, // 1 hour - card data rarely changes
    enabled: needsFetch,
  });

  // Get translated name: prefer fetched data, then cardNames prop, then fallbackName
  const cardName = useMemo(() => {
    if (card) {
      const translation = card.translations.find((t) => t.language === language) || card.translations[0];
      return translation?.fullName || translation?.name || fallbackName || 'Card';
    }
    // Use cardNames prop as fallback (localized names from action data)
    if (cardNames && cardNames[language]) {
      return cardNames[language];
    }
    return fallbackName || 'Card';
  }, [card, language, cardNames, fallbackName]);

  // Get the localized image URL - prefer fetched card data, fallback to props
  const localizedImageUrl = useMemo(() => {
    if (card) {
      const translation = card.translations.find((t) => t.language === language) || card.translations[0];
      return translation?.imageUrl || card.imageUrl;
    }
    if (!imageUrl) return undefined;
    return getLocalizedImageUrl({ imageUrl, imageUrls }, language);
  }, [card, imageUrl, imageUrls, language]);

  const handleMouseEnter = (e: React.MouseEvent) => {
    if (localizedImageUrl) {
      setHoveredCard({
        x: e.clientX,
        y: e.clientY,
      });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (hoveredCard) {
      setHoveredCard({
        x: e.clientX,
        y: e.clientY,
      });
    }
  };

  const handleMouseLeave = () => {
    setHoveredCard(null);
  };

  const handleTouchClick = (e: React.MouseEvent) => {
    if (isTouchDevice && localizedImageUrl) {
      e.preventDefault();
      e.stopPropagation();
      setShowTouchModal(true);
    }
  };

  if (!localizedImageUrl) {
    return <em className="text-gray-300">{cardName}</em>;
  }

  return (
    <>
      <em
        className="text-purple-400 cursor-help border-b border-purple-400 border-dotted hover:text-purple-300 transition not-italic"
        onMouseEnter={!isTouchDevice ? handleMouseEnter : undefined}
        onMouseMove={!isTouchDevice ? handleMouseMove : undefined}
        onMouseLeave={!isTouchDevice ? handleMouseLeave : undefined}
        onClick={handleTouchClick}
      >
        {cardName}
      </em>

      {/* Desktop hover preview */}
      {!isTouchDevice && hoveredCard && createPortal(
        (() => {
          // Check if cursor is on the right side of the screen
          const isOnRightSide = hoveredCard.x > window.innerWidth / 2;
          // Image width (w-64 = 256px) + offset
          const imageOffset = isOnRightSide ? -280 : 20;
          // Ensure the image doesn't go above the viewport
          const topPosition = Math.max(10, hoveredCard.y - 160);

          return (
            <div
              className="fixed z-[100] pointer-events-none"
              style={{
                left: `${hoveredCard.x + imageOffset}px`,
                top: `${topPosition}px`,
              }}
            >
              <img
                src={localizedImageUrl}
                alt={cardName}
                className="w-64 rounded-lg shadow-2xl border-2 border-purple-500"
              />
            </div>
          );
        })(),
        document.body
      )}

      {/* Touch device modal */}
      {isTouchDevice && showTouchModal && createPortal(
        <div
          className="fixed inset-0 bg-black/80 z-[10000] flex items-center justify-center"
          onClick={() => setShowTouchModal(false)}
        >
          <img
            src={localizedImageUrl}
            alt={cardName}
            className="max-h-[80vh] max-w-[90vw] object-contain rounded-xl shadow-2xl border-2 border-purple-500"
          />
        </div>,
        document.body
      )}
    </>
  );
}
