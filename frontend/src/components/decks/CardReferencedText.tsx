import { useState, useMemo, createContext, useContext } from 'react';
import { createPortal } from 'react-dom';
import { useQuery } from '@tanstack/react-query';
import { cardService } from '../../services/cardService';
import { useLanguage } from '../../i18n/LanguageContext';
import type { Card } from '../../types/card.types';

interface CardReferencedTextProps {
  text: string;
  className?: string;
}

interface ParsedSegment {
  type: 'text' | 'cardRef';
  content: string;
  cardId?: string;
}

// Context to share preloaded cards between CardReferencedText and CardReference
const CardCacheContext = createContext<Map<string, Card>>(new Map());

function parseText(text: string): ParsedSegment[] {
  const segments: ParsedSegment[] = [];
  const regex = /\{#([^}]+)\}/g;
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    // Add text before the match
    if (match.index > lastIndex) {
      segments.push({
        type: 'text',
        content: text.substring(lastIndex, match.index),
      });
    }

    // Add the card reference
    segments.push({
      type: 'cardRef',
      content: match[0],
      cardId: match[1],
    });

    lastIndex = regex.lastIndex;
  }

  // Add remaining text
  if (lastIndex < text.length) {
    segments.push({
      type: 'text',
      content: text.substring(lastIndex),
    });
  }

  return segments;
}

// Extract all card IDs from text
function extractCardIds(text: string): string[] {
  const regex = /\{#([^}]+)\}/g;
  const ids: string[] = [];
  let match;

  while ((match = regex.exec(text)) !== null) {
    ids.push(match[1]);
  }

  return ids;
}

interface CardReferenceProps {
  cardId: string;
}

function CardReference({ cardId }: CardReferenceProps) {
  const { language } = useLanguage();
  const cardCache = useContext(CardCacheContext);
  const [hoveredCard, setHoveredCard] = useState<{ imageUrl: string; x: number; y: number } | null>(null);

  // Get card from cache (preloaded by parent)
  const card = cardCache.get(cardId);

  const handleMouseEnter = (e: React.MouseEvent) => {
    if (card) {
      const translation = card.translations.find((t) => t.language === language) || card.translations[0];
      const imageUrl = translation?.imageUrl || card.imageUrl;

      setHoveredCard({
        imageUrl,
        x: e.clientX,
        y: e.clientY,
      });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (hoveredCard) {
      setHoveredCard({
        ...hoveredCard,
        x: e.clientX,
        y: e.clientY,
      });
    }
  };

  const handleMouseLeave = () => {
    setHoveredCard(null);
  };

  if (!card) {
    // Loading or error state
    return <span className="text-gray-500 italic">{`{#${cardId}}`}</span>;
  }

  const translation = card.translations.find((t) => t.language === language) || card.translations[0];
  const cardName = translation?.fullName || translation?.name || 'Card';

  return (
    <>
      <span
        className="text-purple-400 font-semibold cursor-help border-b border-purple-400 border-dotted hover:text-purple-300 transition"
        onMouseEnter={handleMouseEnter}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        {cardName}
      </span>

      {/* Card image preview following cursor - rendered via Portal to avoid modal transform issues */}
      {hoveredCard && createPortal(
        (() => {
          // Image dimensions
          const imageWidth = 256; // w-64
          const imageHeight = 358; // 256px * 1.4 aspect ratio

          // Check available space on both sides
          const spaceLeft = hoveredCard.x;
          const spaceRight = window.innerWidth - hoveredCard.x;

          // Prefer left, but use right if not enough space on left and enough on right
          const canFitLeft = spaceLeft > imageWidth + 20;
          const canFitRight = spaceRight > imageWidth + 20;
          const showOnLeft = canFitLeft || !canFitRight;

          // Calculate X position
          let leftPos: number;
          if (showOnLeft) {
            leftPos = Math.max(10, hoveredCard.x - imageWidth - 20);
          } else {
            leftPos = Math.min(window.innerWidth - imageWidth - 10, hoveredCard.x + 20);
          }

          // If not enough space below, show above
          const spaceBelow = window.innerHeight - hoveredCard.y;
          const showBelow = spaceBelow > imageHeight + 20;

          return (
            <div
              className="fixed z-[9999] pointer-events-none"
              style={{
                left: `${leftPos}px`,
                top: showBelow ? `${hoveredCard.y + 20}px` : `${hoveredCard.y - imageHeight - 10}px`,
              }}
            >
              <img
                src={hoveredCard.imageUrl}
                alt={cardName}
                className="w-64 rounded-lg shadow-2xl border-2 border-purple-500"
              />
            </div>
          );
        })(),
        document.body
      )}
    </>
  );
}

export function CardReferencedText({ text, className = '' }: CardReferencedTextProps) {
  const { language } = useLanguage();
  const segments = useMemo(() => parseText(text), [text]);
  const cardIds = useMemo(() => extractCardIds(text), [text]);

  // Fetch all cards in a single bulk request
  const { data: cards } = useQuery({
    queryKey: ['cards-batch', cardIds.sort().join(','), language],
    queryFn: () => cardService.getCardsByIds(cardIds, language),
    enabled: cardIds.length > 0,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Create a map of cardId -> card for quick lookup
  const cardCache = useMemo(() => {
    const cache = new Map<string, Card>();
    if (cards) {
      for (const card of cards) {
        cache.set(card.id, card);
      }
    }
    return cache;
  }, [cards]);

  return (
    <CardCacheContext.Provider value={cardCache}>
      <div className={`whitespace-pre-wrap ${className}`}>
        {segments.map((segment, index) => (
          <span key={index}>
            {segment.type === 'text' ? (
              <span>{segment.content}</span>
            ) : segment.cardId ? (
              <CardReference cardId={segment.cardId} />
            ) : null}
          </span>
        ))}
      </div>
    </CardCacheContext.Provider>
  );
}
