import { useState, Fragment } from 'react';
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

interface CardReferenceProps {
  cardId: string;
}

function CardReference({ cardId }: CardReferenceProps) {
  const { language } = useLanguage();
  const [hoveredCard, setHoveredCard] = useState<{ imageUrl: string; x: number; y: number } | null>(null);

  // Fetch card details by card ID
  const { data: card } = useQuery<Card>({
    queryKey: ['card', cardId, language],
    queryFn: async () => {
      // Get card by ID with current language
      try {
        return await cardService.getCardById(cardId, language);
      } catch (error) {
        console.error('Error fetching card:', error);
        throw error;
      }
    },
  });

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

      {/* Card image preview following cursor */}
      {hoveredCard && (() => {
        // Check if cursor is on the right side of the screen
        const isOnRightSide = hoveredCard.x > window.innerWidth / 2;
        // Image width (w-64 = 256px) + offset
        const imageOffset = isOnRightSide ? -280 : 20;

        return (
          <div
            className="fixed z-[100] pointer-events-none"
            style={{
              left: `${hoveredCard.x + imageOffset}px`,
              top: `${hoveredCard.y - 150}px`,
            }}
          >
            <img
              src={hoveredCard.imageUrl}
              alt={cardName}
              className="w-64 rounded-lg shadow-2xl border-2 border-purple-500"
            />
          </div>
        );
      })()}
    </>
  );
}

export function CardReferencedText({ text, className = '' }: CardReferencedTextProps) {
  const segments = parseText(text);

  return (
    <div className={`whitespace-pre-wrap ${className}`}>
      {segments.map((segment, index) => (
        <Fragment key={index}>
          {segment.type === 'text' ? (
            <span>{segment.content}</span>
          ) : segment.cardId ? (
            <CardReference cardId={segment.cardId} />
          ) : null}
        </Fragment>
      ))}
    </div>
  );
}
