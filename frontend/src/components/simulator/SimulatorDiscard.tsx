import type { CardInGame } from '@/types/simulator.types';
import { useLanguage } from '@/i18n/LanguageContext';

interface SimulatorDiscardProps {
  discard: CardInGame[];
  onCardClick: (card: CardInGame) => void;
}

export function SimulatorDiscard({ discard, onCardClick }: SimulatorDiscardProps) {
  const { t, language } = useLanguage();

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 h-full">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-white">
          {t.simulator?.discard || 'Discard'} ({discard.length})
        </h3>
        {discard.length > 0 && (
          <p className="text-sm text-gray-400">
            {t.simulator?.clickToReturn || 'Click to return'}
          </p>
        )}
      </div>

      {discard.length === 0 ? (
        <p className="text-center text-gray-400 py-8">
          {t.simulator?.emptyDiscard || 'No cards in discard'}
        </p>
      ) : (
        <div className="flex flex-wrap gap-3 max-h-96 overflow-y-auto">
          {discard.map((cardInstance) => {
            const translation = cardInstance.card.translations.find((t) => t.language === language);
            const cardName = translation?.fullName || cardInstance.card.translations[0]?.fullName;

            return (
              <button
                key={cardInstance.instanceId}
                onClick={() => onCardClick(cardInstance)}
                className="transition-transform hover:scale-105 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500 rounded-lg"
                title={`Return ${cardName}`}
              >
                <img
                  src={cardInstance.card.imageUrl}
                  alt={cardName}
                  className="w-24 h-auto rounded-lg shadow-lg opacity-80 hover:opacity-100"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
