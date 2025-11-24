import { useState, useMemo, useEffect } from 'react';
import type { CardInGame, MulliganDecision } from '@/types/simulator.types';
import { useLanguage } from '@/i18n/LanguageContext';
import { calculateMulliganProbabilities } from '@/utils/gameSimulatorUtils';

interface MulliganModalProps {
  isOpen: boolean;
  hand: CardInGame[];
  deck: CardInGame[];
  onComplete: (decision: MulliganDecision, cardsToMulligan?: CardInGame[]) => void;
}

export function MulliganModal({ isOpen, hand, deck, onComplete }: MulliganModalProps) {
  const { t, language } = useLanguage();
  const [selectedCards, setSelectedCards] = useState<Set<string>>(new Set());

  // Reset selection when modal closes
  useEffect(() => {
    if (!isOpen) {
      setSelectedCards(new Set());
    }
  }, [isOpen]);

  // Calculate probabilities for mulligan
  const probabilities = useMemo(() => {
    if (selectedCards.size === 0) {
      return [];
    }
    const cardsToMulligan = hand.filter((card) => selectedCards.has(card.instanceId));
    return calculateMulliganProbabilities(deck, cardsToMulligan);
  }, [deck, hand, selectedCards]);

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
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-0 sm:p-4">
      <div className="bg-gray-900 rounded-none sm:rounded-2xl p-4 sm:p-8 max-w-full sm:max-w-[1400px] w-full max-h-[100vh] sm:max-h-[90vh] overflow-y-auto border-0 sm:border border-gray-700">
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

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-4 mb-6">
            {hand.map((cardInstance) => {
              const translation = cardInstance.card.translations.find((t) => t.language === language);
              const cardName = translation?.fullName || cardInstance.card.translations[0]?.fullName;
              const imageUrl = translation?.imageUrl || cardInstance.card.imageUrl;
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
                    src={imageUrl}
                    alt={cardName}
                    className="w-full h-auto rounded-lg shadow-lg"
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Probability Display */}
        {probabilities.length > 0 && (
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-white mb-4">
              {t.simulator?.mulliganDrawProbabilities || 'Draw Probabilities'} ({selectedCards.size} {t.simulator?.cards || 'cards'})
            </h3>
            <p className="text-sm text-gray-400 mb-4">
              {t.simulator?.mulliganDrawProbabilitiesDesc || 'Probability of drawing at least one copy when mulliganing'}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-64 overflow-y-auto">
              {probabilities.map((prob) => {
                const translation = prob.card.translations.find((t) => t.language === language);
                const cardName = translation?.fullName || prob.card.translations[0]?.fullName;
                const imageUrl = translation?.imageUrl || prob.card.imageUrl;

                return (
                  <div
                    key={prob.card.globalId}
                    className="flex items-center gap-3 bg-gray-900 rounded-lg p-3 border border-gray-700"
                  >
                    <img
                      src={imageUrl}
                      alt={cardName}
                      className="w-12 h-auto rounded"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm text-white truncate" title={cardName}>
                        {cardName}
                      </div>
                      <div className="text-xs text-gray-400">
                        {prob.count} {t.simulator?.inDeck || 'in deck'}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-purple-400">
                        {prob.probability.toFixed(1)}%
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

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
