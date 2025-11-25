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
  type: 'added' | 'removed' | 'modified' | 'initial';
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
      case 'initial':
        return 'text-gray-300';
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
      case 'initial':
        return null;
    }
  };

  const getQuantityDisplay = () => {
    if (type === 'modified' && oldQuantity !== undefined && newQuantity !== undefined) {
      return `${oldQuantity} → ${newQuantity}`;
    }
    return quantity;
  };

  const prefix = getPrefix();

  return (
    <>
      <div className={`text-sm ${getColorClass()} flex items-center gap-2`}>
        {prefix && <span className="font-bold">{prefix}</span>}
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
  const isInitial = deckDiff.isInitialDeck;
  // Initial deck collapsed by default, changes expanded by default
  const [isExpanded, setIsExpanded] = useState(!isInitial);

  const hasChanges = deckDiff.added.length > 0 || deckDiff.removed.length > 0 || deckDiff.modified.length > 0;

  if (!hasChanges) {
    return null;
  }

  // Different styling for initial deck vs changes
  const bgClass = isInitial ? 'bg-purple-900/20 border-purple-600/30' : 'bg-blue-900/20 border-blue-600/30';
  const titleClass = isInitial ? 'text-purple-400' : 'text-blue-400';

  // Calculate total cards for initial deck
  const totalCards = isInitial ? deckDiff.added.reduce((sum, item) => sum + (item.quantity || 0), 0) : 0;

  // Calculate total changes count
  const totalChanges = deckDiff.added.length + deckDiff.removed.length + deckDiff.modified.length;

  return (
    <div className={`${bgClass} border rounded-lg p-4`}>
      <h3
        className={`text-sm font-semibold ${titleClass} flex items-center gap-2 cursor-pointer hover:opacity-80 transition`}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        {isInitial ? (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
          </svg>
        ) : (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
          </svg>
        )}
        {isInitial ? (t.deckPlay?.initialDeck || 'Deck initial') : t.deckPlay.deckDiff}
        {isInitial ? (
          <span className="text-gray-500 font-normal">({totalCards} {t.deckPlay?.cards || 'cartes'})</span>
        ) : (
          <span className="text-gray-500 font-normal">({totalChanges})</span>
        )}
        <svg
          className={`w-4 h-4 ml-auto transition-transform ${isExpanded ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </h3>

      {/* Collapsible content */}
      {isExpanded && (
        <div className="mt-3">

      <div className={`grid grid-cols-1 ${isInitial ? '' : 'md:grid-cols-3'} gap-4`}>
        {/* Added Cards (or Initial Deck) */}
        {deckDiff.added.length > 0 && (
          <div className={isInitial ? 'col-span-full' : ''}>
            {!isInitial && (
              <div className="text-xs font-semibold text-green-400 mb-2">
                {t.deckPlay.added} ({deckDiff.added.length})
              </div>
            )}
            <div className={`${isInitial ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-1' : 'space-y-1'}`}>
              {deckDiff.added.map((item) => (
                <CardItem
                  key={item.cardId}
                  cardId={item.cardId}
                  quantity={item.quantity}
                  type={isInitial ? 'initial' : 'added'}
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
      )}
    </div>
  );
}
