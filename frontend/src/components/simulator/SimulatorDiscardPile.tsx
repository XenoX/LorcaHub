import { useDroppable } from '@dnd-kit/core';
import type { CardInGame } from '@/types/simulator.types';
import { useLanguage } from '@/i18n/LanguageContext';

interface SimulatorDiscardPileProps {
  discard: CardInGame[];
}

export function SimulatorDiscardPile({ discard }: SimulatorDiscardPileProps) {
  const { t, language } = useLanguage();
  const { setNodeRef, isOver } = useDroppable({ id: 'discard' });

  const topCard = discard[discard.length - 1];
  const translation = topCard?.card.translations.find((t) => t.language === language);
  const cardName = translation?.fullName || topCard?.card.translations[0]?.fullName;

  return (
    <div className="bg-gray-800 rounded-xl border border-gray-700 p-4">
      <h3 className="text-sm font-semibold text-white mb-3 text-center">
        {t.simulator?.discard || 'Discard'} ({discard.length})
      </h3>

      <div
        ref={setNodeRef}
        className={`relative w-32 h-44 mx-auto rounded-lg transition-all ${
          isOver
            ? 'border-2 border-red-400 shadow-lg shadow-red-400/50'
            : 'border-2 border-gray-600'
        }`}
      >
        {topCard ? (
          <img
            src={topCard.card.imageUrl}
            alt={cardName}
            className="w-full h-full object-cover rounded-lg"
          />
        ) : (
          <div className="flex items-center justify-center h-full bg-gray-900 rounded-lg">
            <div className="text-xs text-gray-500 text-center">
              {t.simulator?.emptyDiscard || 'Empty'}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
