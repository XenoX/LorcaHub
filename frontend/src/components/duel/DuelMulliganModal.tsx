import { useState } from 'react';
import type { CardInGame } from '../../types/duel.types';
import { DuelCard } from './DuelCard';
import { Play, X, Loader2, Check } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

interface DuelMulliganModalProps {
  hand: CardInGame[];
  isWaitingForOpponent: boolean;
  opponentReady: boolean;
  onComplete: (decision: 'keep_all' | 'mulligan_all' | 'mulligan_partial', cardIds?: string[]) => void;
}

export function DuelMulliganModal({ hand, isWaitingForOpponent, opponentReady, onComplete }: DuelMulliganModalProps) {
  const { t } = useLanguage();
  const [selectedCards, setSelectedCards] = useState<string[]>([]);

  const handleCardToggle = (card: CardInGame) => {
    if (isWaitingForOpponent) return; // Can't change selection while waiting
    setSelectedCards((prev) => {
      if (prev.includes(card.instanceId)) {
        return prev.filter((id) => id !== card.instanceId);
      }
      return [...prev, card.instanceId];
    });
  };

  const handleStart = () => {
    if (selectedCards.length === 0) {
      // Keep all cards
      onComplete('keep_all');
    } else {
      // Partial or full mulligan - always use partial to put cards at bottom of deck
      onComplete('mulligan_partial', selectedCards);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/90 md:bg-black/70 flex items-center justify-center z-50 p-0 md:p-4">
      <div className="bg-gray-800 md:rounded-xl p-4 md:p-10 w-full h-full md:h-auto md:max-w-7xl border-0 md:border border-gray-700 flex flex-col">
        <h2 className="text-2xl md:text-3xl font-bold text-white text-center mb-2">
          {t.duel.mulligan.title}
        </h2>

        {/* Status indicators */}
        <div className="flex justify-center gap-6 mb-4">
          <div className="flex items-center gap-2">
            {isWaitingForOpponent ? (
              <Check className="w-5 h-5 text-green-500" />
            ) : (
              <div className="w-5 h-5 rounded-full border-2 border-gray-500" />
            )}
            <span className={`text-sm ${isWaitingForOpponent ? 'text-green-400' : 'text-gray-400'}`}>
              {t.duel.mulligan.you} {isWaitingForOpponent ? t.duel.mulligan.ready : ''}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {opponentReady ? (
              <Check className="w-5 h-5 text-green-500" />
            ) : (
              <div className="w-5 h-5 rounded-full border-2 border-gray-500" />
            )}
            <span className={`text-sm ${opponentReady ? 'text-green-400' : 'text-gray-400'}`}>
              {t.duel.mulligan.opponent} {opponentReady ? t.duel.mulligan.ready : ''}
            </span>
          </div>
        </div>

        <p className="text-gray-400 text-center mb-6 md:mb-8 text-sm md:text-base">
          {isWaitingForOpponent
            ? t.duel.mulligan.waitingForOpponent
            : selectedCards.length === 0
              ? t.duel.mulligan.selectCards
              : t.duel.mulligan.cardsToReplace.replace('{{count}}', String(selectedCards.length))}
        </p>

        {/* Show hand with selection */}
        <div className="flex-1 flex items-center justify-center overflow-auto py-4">
          <div className="flex flex-wrap justify-center gap-3 md:gap-4">
            {hand.map((card) => (
              <div
                key={card.instanceId}
                onClick={() => handleCardToggle(card)}
                className={`transition-all relative ${
                  isWaitingForOpponent ? 'cursor-default opacity-75' : 'cursor-pointer'
                } ${
                  selectedCards.includes(card.instanceId)
                    ? 'ring-2 md:ring-4 ring-red-500 z-10 scale-105 rounded-lg'
                    : isWaitingForOpponent ? '' : 'hover:scale-105 hover:z-10'
                }`}
              >
                <DuelCard card={card} size="xlarge" />
                {selectedCards.includes(card.instanceId) && (
                  <div className="absolute inset-0 flex items-center justify-center bg-red-500/40 rounded-lg">
                    <X className="w-10 h-10 md:w-20 md:h-20 text-red-500" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Confirm button or waiting indicator */}
        <div className="flex justify-center mt-6 md:mt-10">
          {isWaitingForOpponent ? (
            <div className="px-10 py-4 bg-gray-700 text-gray-300 rounded-lg flex items-center gap-3 text-lg">
              <Loader2 className="w-6 h-6 animate-spin" />
              {t.duel.mulligan.waiting}
            </div>
          ) : (
            <button
              onClick={handleStart}
              className="px-10 py-4 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium flex items-center gap-2 text-lg"
            >
              <Play className="w-6 h-6" />
              {selectedCards.length === 0 ? t.duel.mulligan.keepHand : t.duel.mulligan.mulliganAndStart}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
