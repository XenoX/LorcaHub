import { useState, useEffect } from 'react';
import type { CardInGame } from '@/types/simulator.types';
import { useLanguage } from '@/i18n/LanguageContext';

interface StartingHandModalProps {
  isOpen: boolean;
  allCards: CardInGame[];
  onComplete: (mode: 'classic' | 'manual', selectedCards?: CardInGame[]) => void;
}

type StartingMode = 'choice' | 'manual';

export function StartingHandModal({ isOpen, allCards, onComplete }: StartingHandModalProps) {
  const { t, language } = useLanguage();
  const [mode, setMode] = useState<StartingMode>('choice');
  const [selectedCards, setSelectedCards] = useState<Set<string>>(new Set());

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setMode('choice');
      setSelectedCards(new Set());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const toggleCardSelection = (instanceId: string) => {
    setSelectedCards((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(instanceId)) {
        newSet.delete(instanceId);
      } else {
        // Only allow 7 cards max
        if (newSet.size < 7) {
          newSet.add(instanceId);
        }
      }
      return newSet;
    });
  };

  const handleClassicMode = () => {
    onComplete('classic');
  };

  const handleManualMode = () => {
    setMode('manual');
  };

  const handleConfirmSelection = () => {
    if (selectedCards.size === 7) {
      const selected = allCards.filter((card) => selectedCards.has(card.instanceId));
      onComplete('manual', selected);
    }
  };

  // Group cards by globalId to show unique cards
  const uniqueCards = new Map<number, CardInGame>();
  const cardQuantities = new Map<number, number>();

  for (const card of allCards) {
    const globalId = card.card.globalId;
    if (!uniqueCards.has(globalId)) {
      uniqueCards.set(globalId, card);
      cardQuantities.set(globalId, 1);
    } else {
      cardQuantities.set(globalId, (cardQuantities.get(globalId) || 0) + 1);
    }
  }

  // Group instances by globalId for manual selection
  const cardsByGlobalId = new Map<number, CardInGame[]>();
  for (const card of allCards) {
    const globalId = card.card.globalId;
    if (!cardsByGlobalId.has(globalId)) {
      cardsByGlobalId.set(globalId, []);
    }
    cardsByGlobalId.get(globalId)!.push(card);
  }

  if (mode === 'choice') {
    return (
      <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
        <div className="bg-gray-900 rounded-2xl p-8 max-w-2xl w-full border border-gray-700">
          <div className="mb-6">
            <h2 className="text-3xl font-bold text-white mb-2">
              {t.simulator?.startingHandTitle || 'Starting Hand'}
            </h2>
            <p className="text-gray-400">
              {t.simulator?.startingHandDescription || 'Choose how you want to start your game simulation.'}
            </p>
          </div>

          <div className="space-y-4">
            <button
              onClick={handleClassicMode}
              className="w-full px-8 py-6 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-bold rounded-lg transition-all shadow-lg hover:shadow-xl text-lg"
            >
              <div className="text-left">
                <div className="text-xl mb-1">
                  {t.simulator?.classicMode || 'Classic Mode'}
                </div>
                <div className="text-sm opacity-80">
                  {t.simulator?.classicModeDescription || 'Draw 7 random cards, then mulligan if needed'}
                </div>
              </div>
            </button>

            <button
              onClick={handleManualMode}
              className="w-full px-8 py-6 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-bold rounded-lg transition-all shadow-lg hover:shadow-xl text-lg"
            >
              <div className="text-left">
                <div className="text-xl mb-1">
                  {t.simulator?.manualMode || 'Manual Selection'}
                </div>
                <div className="text-sm opacity-80">
                  {t.simulator?.manualModeDescription || 'Choose exactly 7 cards from your deck'}
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Manual mode - card selection
  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-gray-900 rounded-2xl p-8 max-w-7xl w-full max-h-[90vh] overflow-y-auto border border-gray-700">
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-white mb-2">
            {t.simulator?.selectStartingHand || 'Select Your Starting Hand'}
          </h2>
          <p className="text-gray-400">
            {t.simulator?.selectExactly7Cards || 'Select exactly 7 cards from your deck.'}
            {' '}
            <span className="font-semibold text-purple-400">
              {selectedCards.size}/7 {t.simulator?.selected || 'selected'}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap gap-4 mb-6">
          {Array.from(uniqueCards.values()).map((cardInstance) => {
            const globalId = cardInstance.card.globalId;
            const quantity = cardQuantities.get(globalId) || 0;
            const instances = cardsByGlobalId.get(globalId) || [];
            const selectedCount = instances.filter((inst) => selectedCards.has(inst.instanceId)).length;
            const translation = cardInstance.card.translations.find((t) => t.language === language);
            const cardName = translation?.fullName || cardInstance.card.translations[0]?.fullName;
            const imageUrl = translation?.imageUrl || cardInstance.card.imageUrl;

            return (
              <div key={globalId} className="relative">
                <button
                  onClick={() => {
                    // Find first unselected instance or last selected instance
                    if (selectedCount < quantity && selectedCards.size < 7) {
                      // Add next instance
                      const nextInstance = instances.find((inst) => !selectedCards.has(inst.instanceId));
                      if (nextInstance) {
                        toggleCardSelection(nextInstance.instanceId);
                      }
                    } else if (selectedCount > 0) {
                      // Remove last selected instance
                      const lastSelected = instances.filter((inst) => selectedCards.has(inst.instanceId)).pop();
                      if (lastSelected) {
                        toggleCardSelection(lastSelected.instanceId);
                      }
                    }
                  }}
                  className={`transition-all cursor-pointer focus:outline-none rounded-lg ${
                    selectedCount > 0
                      ? 'ring-4 ring-purple-500'
                      : 'hover:scale-105 hover:-translate-y-2'
                  }`}
                  title={`${cardName} (${selectedCount}/${quantity})`}
                >
                  <img
                    src={imageUrl}
                    alt={cardName}
                    className="w-40 h-auto rounded-lg shadow-lg"
                  />
                  {selectedCount > 0 && (
                    <div className="absolute top-2 right-2 bg-purple-600 text-white font-bold rounded-full w-8 h-8 flex items-center justify-center shadow-lg">
                      {selectedCount}
                    </div>
                  )}
                  <div className="absolute bottom-2 right-2 bg-gray-900/90 text-white text-xs font-semibold px-2 py-1 rounded">
                    x{quantity}
                  </div>
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex gap-4 justify-center border-t border-gray-700 pt-6">
          <button
            onClick={() => {
              setMode('choice');
              setSelectedCards(new Set());
            }}
            className="px-8 py-4 bg-gray-700 hover:bg-gray-600 text-white font-bold rounded-lg transition-all shadow-lg text-lg"
          >
            {t.simulator?.back || 'Back'}
          </button>

          <button
            onClick={handleConfirmSelection}
            disabled={selectedCards.size !== 7}
            className={`px-8 py-4 font-bold rounded-lg transition-all shadow-lg text-lg ${
              selectedCards.size === 7
                ? 'bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white hover:shadow-xl'
                : 'bg-gray-700 text-gray-500 cursor-not-allowed'
            }`}
          >
            {t.simulator?.confirmSelection || 'Confirm Selection'}
          </button>
        </div>
      </div>
    </div>
  );
}
