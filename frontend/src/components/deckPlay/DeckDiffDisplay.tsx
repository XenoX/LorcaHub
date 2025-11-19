import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { cardService } from '../../services/cardService';
import { useLanguage } from '../../i18n/LanguageContext';
import type { DeckDiff } from '../../types/deckPlay.types';
import type { Card } from '../../types/card.types';

interface DeckDiffDisplayProps {
  deckDiff: DeckDiff;
}

interface CardItemProps {
  cardId: string;
  quantity?: number;
  oldQuantity?: number;
  newQuantity?: number;
  type: 'added' | 'removed' | 'modified';
}

function CardItem({ cardId, quantity, oldQuantity, newQuantity, type }: CardItemProps) {
  const { language } = useLanguage();
  const [hoveredCard, setHoveredCard] = useState<{ imageUrl: string; x: number; y: number } | null>(null);

  // Fetch card details by card ID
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
    return (
      <div className="text-xs text-gray-500 italic">
        Loading...
      </div>
    );
  }

  const translation = card.translations.find((t) => t.language === language) || card.translations[0];
  const cardName = translation?.fullName || translation?.name || 'Card';

  const getColorClass = () => {
    switch (type) {
      case 'added':
        return 'text-green-400';
      case 'removed':
        return 'text-red-400';
      case 'modified':
        return 'text-yellow-400';
    }
  };

  const getPrefix = () => {
    switch (type) {
      case 'added':
        return '+';
      case 'removed':
        return '-';
      case 'modified':
        return '±';
    }
  };

  const getQuantityDisplay = () => {
    if (type === 'modified' && oldQuantity !== undefined && newQuantity !== undefined) {
      return `${oldQuantity} → ${newQuantity}`;
    }
    return quantity;
  };

  return (
    <>
      <div className={`text-sm ${getColorClass()} flex items-center gap-2`}>
        <span className="font-bold">{getPrefix()}</span>
        <span className="font-semibold">{getQuantityDisplay()}x</span>
        <span
          className="cursor-help border-b border-dotted hover:opacity-80 transition"
          onMouseEnter={handleMouseEnter}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
        >
          {cardName}
        </span>
      </div>

      {/* Card image preview following cursor */}
      {hoveredCard && (
        <div
          className="fixed z-[100] pointer-events-none"
          style={{
            left: `${hoveredCard.x + 20}px`,
            top: `${hoveredCard.y - 150}px`,
          }}
        >
          <img
            src={hoveredCard.imageUrl}
            alt={cardName}
            className="w-64 rounded-lg shadow-2xl border-2 border-purple-500"
          />
        </div>
      )}
    </>
  );
}

export function DeckDiffDisplay({ deckDiff }: DeckDiffDisplayProps) {
  const { t } = useLanguage();

  const hasChanges = deckDiff.added.length > 0 || deckDiff.removed.length > 0 || deckDiff.modified.length > 0;

  if (!hasChanges) {
    return null;
  }

  return (
    <div className="bg-blue-900/20 border border-blue-600/30 rounded-lg p-4">
      <h3 className="text-sm font-semibold text-blue-400 mb-3 flex items-center gap-2">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
        </svg>
        {t.deckPlay.deckDiff}
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Added Cards */}
        {deckDiff.added.length > 0 && (
          <div>
            <div className="text-xs font-semibold text-green-400 mb-2">
              {t.deckPlay.added} ({deckDiff.added.length})
            </div>
            <div className="space-y-1">
              {deckDiff.added.map((item) => (
                <CardItem
                  key={item.cardId}
                  cardId={item.cardId}
                  quantity={item.quantity}
                  type="added"
                />
              ))}
            </div>
          </div>
        )}

        {/* Removed Cards */}
        {deckDiff.removed.length > 0 && (
          <div>
            <div className="text-xs font-semibold text-red-400 mb-2">
              {t.deckPlay.removed} ({deckDiff.removed.length})
            </div>
            <div className="space-y-1">
              {deckDiff.removed.map((item) => (
                <CardItem
                  key={item.cardId}
                  cardId={item.cardId}
                  quantity={item.quantity}
                  type="removed"
                />
              ))}
            </div>
          </div>
        )}

        {/* Modified Cards */}
        {deckDiff.modified.length > 0 && (
          <div>
            <div className="text-xs font-semibold text-yellow-400 mb-2">
              {t.deckPlay.modified} ({deckDiff.modified.length})
            </div>
            <div className="space-y-1">
              {deckDiff.modified.map((item) => (
                <CardItem
                  key={item.cardId}
                  cardId={item.cardId}
                  oldQuantity={item.oldQuantity}
                  newQuantity={item.newQuantity}
                  type="modified"
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
