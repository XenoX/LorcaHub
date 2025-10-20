import { useState } from 'react';
import type { CardInGame, MulliganDecision } from '@/types/simulator.types';
import { useLanguage } from '@/i18n/LanguageContext';

interface MulliganModalProps {
  isOpen: boolean;
  hand: CardInGame[];
  onComplete: (decision: MulliganDecision, cardsToMulligan?: CardInGame[]) => void;
}

export function MulliganModal({ isOpen, hand, onComplete }: MulliganModalProps) {
  const { t, language } = useLanguage();
  const [selectedCards, setSelectedCards] = useState<Set<string>>(new Set());

  if (!isOpen) return null;

  const toggleCardSelection = (instanceId: string) => {
    setSelectedCards((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(instanceId)) {
        newSet.delete(instanceId);
      } else {
        newSet.add(instanceId);
      }
      return newSet;
    });
  };

  const handleKeepAll = () => {
    onComplete('keep');
  };

  const handleMulliganSelected = () => {
    const cardsToMulligan = hand.filter((card) => selectedCards.has(card.instanceId));
    onComplete('partial', cardsToMulligan);
  };

  const handleMulliganAll = () => {
    onComplete('all');
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 rounded-2xl p-8 max-w-6xl w-full max-h-[90vh] overflow-y-auto border border-gray-700">
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-white mb-2">
            {t.simulator?.mulliganTitle || 'Mulligan Phase'}
          </h2>
          <p className="text-gray-400">
            {t.simulator?.mulliganDescription || 'Choose which cards to mulligan. Selected cards will be returned to the deck and you will draw new ones.'}
          </p>
        </div>

        <div className="mb-6">
          <h3 className="text-lg font-semibold text-white mb-4">
            {t.simulator?.openingHand || 'Opening Hand'} ({hand.length} {t.simulator?.cards || 'cards'})
            {selectedCards.size > 0 && (
              <span className="ml-2 text-purple-400">
                - {selectedCards.size} {t.simulator?.selected || 'selected'}
              </span>
            )}
          </h3>

          <div className="flex flex-wrap gap-4 mb-6">
            {hand.map((cardInstance) => {
              const translation = cardInstance.card.translations.find((t) => t.language === language);
              const cardName = translation?.fullName || cardInstance.card.translations[0]?.fullName;
              const isSelected = selectedCards.has(cardInstance.instanceId);

              return (
                <button
                  key={cardInstance.instanceId}
                  onClick={() => toggleCardSelection(cardInstance.instanceId)}
                  className={`transition-all cursor-pointer focus:outline-none rounded-lg ${
                    isSelected
                      ? 'ring-4 ring-purple-500 scale-95 opacity-60'
                      : 'hover:scale-105 hover:-translate-y-2'
                  }`}
                  title={isSelected ? `Deselect ${cardName}` : `Select ${cardName}`}
                >
                  <img
                    src={cardInstance.card.imageUrl}
                    alt={cardName}
                    className="w-40 h-auto rounded-lg shadow-lg"
                  />
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap gap-4 justify-center border-t border-gray-700 pt-6">
          <button
            onClick={handleKeepAll}
            className="px-8 py-4 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-bold rounded-lg transition-all shadow-lg hover:shadow-xl text-lg"
          >
            {t.simulator?.keepAll || 'Keep All'}
          </button>

          <button
            onClick={handleMulliganSelected}
            disabled={selectedCards.size === 0}
            className={`px-8 py-4 font-bold rounded-lg transition-all shadow-lg text-lg ${
              selectedCards.size > 0
                ? 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white hover:shadow-xl'
                : 'bg-gray-700 text-gray-500 cursor-not-allowed'
            }`}
          >
            {t.simulator?.mulliganSelected || 'Mulligan Selected'} ({selectedCards.size})
          </button>

          <button
            onClick={handleMulliganAll}
            className="px-8 py-4 bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-700 hover:to-orange-700 text-white font-bold rounded-lg transition-all shadow-lg hover:shadow-xl text-lg"
          >
            {t.simulator?.mulliganAll || 'Mulligan All 7 Cards'}
          </button>
        </div>
      </div>
    </div>
  );
}
