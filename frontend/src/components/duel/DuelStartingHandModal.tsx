import { useState } from 'react';
import type { CardInGame } from '../../types/duel.types';
import { DuelCard } from './DuelCard';
import { Shuffle, Hand, Check } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

interface DuelStartingHandModalProps {
  deck: CardInGame[];
  onComplete: (mode: 'classic' | 'manual', selectedCardIds?: string[]) => void;
}

export function DuelStartingHandModal({ deck, onComplete }: DuelStartingHandModalProps) {
  const { t } = useLanguage();
  const [mode, setMode] = useState<'classic' | 'manual' | null>(null);
  const [selectedCards, setSelectedCards] = useState<string[]>([]);

  const handleCardToggle = (card: CardInGame) => {
    setSelectedCards((prev) => {
      if (prev.includes(card.instanceId)) {
        return prev.filter((id) => id !== card.instanceId);
      }
      if (prev.length >= 7) {
        return prev;
      }
      return [...prev, card.instanceId];
    });
  };

  const handleConfirmManual = () => {
    if (selectedCards.length === 7) {
      onComplete('manual', selectedCards);
    }
  };

  if (!mode) {
    return (
      <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
        <div className="bg-gray-800 rounded-xl p-8 max-w-lg w-full border border-gray-700">
          <h2 className="text-2xl font-bold text-white text-center mb-6">
            {t.duel.startingHand.title}
          </h2>

          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => onComplete('classic')}
              className="p-6 bg-gray-700 rounded-xl border-2 border-gray-600 hover:border-purple-500 transition-colors flex flex-col items-center gap-3"
            >
              <Shuffle className="w-12 h-12 text-purple-400" />
              <div className="text-center">
                <p className="text-white font-medium">{t.duel.startingHand.classic}</p>
                <p className="text-gray-400 text-sm">{t.duel.startingHand.classicDesc}</p>
              </div>
            </button>

            <button
              onClick={() => setMode('manual')}
              className="p-6 bg-gray-700 rounded-xl border-2 border-gray-600 hover:border-purple-500 transition-colors flex flex-col items-center gap-3"
            >
              <Hand className="w-12 h-12 text-blue-400" />
              <div className="text-center">
                <p className="text-white font-medium">{t.duel.startingHand.manual}</p>
                <p className="text-gray-400 text-sm">{t.duel.startingHand.manualDesc}</p>
              </div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-xl p-6 max-w-6xl w-full max-h-[90vh] overflow-hidden border border-gray-700 flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-white">
            {t.duel.startingHand.selectTitle}
          </h2>
          <span className="text-lg font-medium text-purple-400">
            {t.duel.startingHand.selectedCount.replace('{{count}}', String(selectedCards.length))}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-2">
            {deck.map((card) => (
              <div
                key={card.instanceId}
                onClick={() => handleCardToggle(card)}
                className={`cursor-pointer transition-all ${
                  selectedCards.includes(card.instanceId)
                    ? 'ring-4 ring-purple-500 scale-105'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                <DuelCard card={card} size="small" />
                {selectedCards.includes(card.instanceId) && (
                  <div className="absolute top-1 right-1 bg-purple-500 rounded-full p-1">
                    <Check className="w-3 h-3 text-white" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-between mt-4 pt-4 border-t border-gray-700">
          <button
            onClick={() => setMode(null)}
            className="px-6 py-2 border border-gray-600 text-gray-300 rounded-lg hover:bg-gray-700"
          >
            {t.duel.startingHand.back}
          </button>
          <button
            onClick={handleConfirmManual}
            disabled={selectedCards.length !== 7}
            className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {t.duel.startingHand.confirmSelection}
          </button>
        </div>
      </div>
    </div>
  );
}
