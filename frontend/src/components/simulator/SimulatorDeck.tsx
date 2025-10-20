import type { CardInGame, CardProbability } from '@/types/simulator.types';
import { useDeckProbabilities } from '@/hooks/useDeckProbabilities';
import { useLanguage } from '@/i18n/LanguageContext';

interface SimulatorDeckProps {
  deck: CardInGame[];
}

export function SimulatorDeck({ deck }: SimulatorDeckProps) {
  const { t, language } = useLanguage();
  const probabilities = useDeckProbabilities(deck);

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 h-full">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-white">
          {t.simulator?.deck || 'Deck'} ({deck.length} {t.simulator?.cards || 'cards'})
        </h3>
      </div>

      {deck.length === 0 ? (
        <p className="text-center text-gray-400 py-8">
          {t.simulator?.emptyDeck || 'Deck is empty'}
        </p>
      ) : (
        <div className="space-y-2 max-h-96 overflow-y-auto">
          <p className="text-sm text-gray-400 mb-3">
            {t.simulator?.drawProbabilities || 'Draw probabilities:'}
          </p>
          {probabilities.map((prob: CardProbability) => {
            const translation = prob.card.translations.find((t) => t.language === language);
            const cardName = translation?.fullName || prob.card.translations[0]?.fullName;

            return (
              <div
                key={prob.card.globalId}
                className="flex items-center justify-between p-2 bg-gray-700/50 rounded hover:bg-gray-700 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={prob.card.imageUrl}
                    alt={cardName}
                    className="w-12 h-auto rounded"
                  />
                  <span className="text-sm text-white">{cardName}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-gray-400">
                    {prob.count} {prob.count > 1 ? (t.simulator?.copies || 'copies') : (t.simulator?.copy || 'copy')}
                  </span>
                  <span className="text-sm font-semibold text-purple-400 min-w-[4rem] text-right">
                    {prob.probability.toFixed(1)}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
