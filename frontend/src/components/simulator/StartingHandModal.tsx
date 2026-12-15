import { useState, useEffect, useRef, useCallback } from 'react';
import { Shuffle, MousePointerClick, Sparkles, ArrowLeft, Check, X } from 'lucide-react';
import type { CardInGame } from '@/types/simulator.types';
import { useLanguage } from '@/i18n/LanguageContext';

// Detect if device is touch-based (mobile/tablet)
const isTouchDevice = () => {
  if (typeof window === 'undefined') return false;
  return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
};

interface StartingHandModalProps {
  isOpen: boolean;
  allCards: CardInGame[];
  onComplete: (mode: 'classic' | 'manual', selectedCards?: CardInGame[]) => void;
  onClose?: () => void;
}

type StartingMode = 'choice' | 'manual';

export function StartingHandModal({ isOpen, allCards, onComplete, onClose }: StartingHandModalProps) {
  const { t, language } = useLanguage();
  const [mode, setMode] = useState<StartingMode>('choice');
  const [selectedCards, setSelectedCards] = useState<Set<string>>(new Set());
  const [isMobile, setIsMobile] = useState(false);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressTriggeredRef = useRef(false);

  // Detect touch device on mount
  useEffect(() => {
    setIsMobile(isTouchDevice());
  }, []);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setMode('choice');
      setSelectedCards(new Set());
    }
  }, [isOpen]);

  // Long press handlers for mobile
  const handleTouchStart = useCallback((onLongPress: () => void) => {
    longPressTriggeredRef.current = false;
    longPressTimerRef.current = setTimeout(() => {
      longPressTriggeredRef.current = true;
      onLongPress();
    }, 500); // 500ms for long press
  }, []);

  const handleTouchEnd = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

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
      <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-3 sm:p-4">
        <div className="bg-gray-900 rounded-2xl p-5 sm:p-8 short:p-4 max-w-2xl w-full max-h-[95dvh] overflow-y-auto border border-gray-700 relative">
          {onClose && (
            <button
              onClick={onClose}
              className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
              title={t.common?.close || 'Close'}
            >
              <X className="h-6 w-6" />
            </button>
          )}
          <div className="text-center mb-5 sm:mb-8 short:mb-3">
            <div className="flex items-center justify-center gap-3 mb-3">
              <Sparkles className="w-6 h-6 sm:w-8 sm:h-8 text-amber-400" />
              <h2 className="text-2xl sm:text-3xl font-bold text-white">
                {t.simulator?.startingHandTitle || 'Starting Hand'}
              </h2>
              <Sparkles className="w-6 h-6 sm:w-8 sm:h-8 text-amber-400" />
            </div>
            <p className="text-gray-400">
              {t.simulator?.startingHandDescription || 'Choose how you want to start your game simulation.'}
            </p>
          </div>

          <div className="space-y-4">
            <button
              onClick={handleClassicMode}
              className="w-full px-4 py-4 sm:px-8 sm:py-6 short:py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-bold rounded-xl transition-all shadow-lg hover:shadow-xl hover:scale-[1.02] text-lg group"
            >
              <div className="flex items-center gap-3 sm:gap-5">
                <div className="bg-white/20 p-3 sm:p-4 short:p-2 rounded-xl group-hover:bg-white/30 transition-colors">
                  <Shuffle className="w-8 h-8" />
                </div>
                <div className="text-left flex-1">
                  <div className="text-lg sm:text-xl font-bold mb-1">
                    {t.simulator?.classicMode || 'Classic Mode'}
                  </div>
                  <div className="text-sm opacity-80">
                    {t.simulator?.classicModeDescription || 'Draw 7 random cards, then mulligan if needed'}
                  </div>
                </div>
              </div>
            </button>

            <button
              onClick={handleManualMode}
              className="w-full px-4 py-4 sm:px-8 sm:py-6 short:py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-bold rounded-xl transition-all shadow-lg hover:shadow-xl hover:scale-[1.02] text-lg group"
            >
              <div className="flex items-center gap-3 sm:gap-5">
                <div className="bg-white/20 p-3 sm:p-4 short:p-2 rounded-xl group-hover:bg-white/30 transition-colors">
                  <MousePointerClick className="w-8 h-8" />
                </div>
                <div className="text-left flex-1">
                  <div className="text-lg sm:text-xl font-bold mb-1">
                    {t.simulator?.manualMode || 'Manual Selection'}
                  </div>
                  <div className="text-sm opacity-80">
                    {t.simulator?.manualModeDescription || 'Choose exactly 7 cards from your deck'}
                  </div>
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
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-0 sm:p-4 overflow-y-auto">
      <div className="bg-gray-900 sm:rounded-2xl p-4 sm:p-8 max-w-full sm:max-w-[95vw] w-full h-full sm:h-auto sm:max-h-[90dvh] overflow-y-auto border-0 sm:border border-gray-700">
        <div className="mb-4 sm:mb-6">
          <h2 className="text-xl sm:text-3xl font-bold text-white mb-2">
            {t.simulator?.selectStartingHand || 'Select Your Starting Hand'}
          </h2>
          <p className="text-gray-400">
            {t.simulator?.selectExactly7Cards || 'Select exactly 7 cards from your deck.'}
            {' '}
            <span className="font-semibold text-purple-400">
              {selectedCards.size}/7 {t.simulator?.selected || 'selected'}
            </span>
            {' '}
            <span className="text-gray-500 text-sm">
              ({isMobile
                ? (t.simulator?.longPressToRemove || 'Long press to remove')
                : (t.simulator?.rightClickToRemove || 'Right-click to remove')})
            </span>
          </p>
        </div>

        <div className="flex flex-wrap gap-2 sm:gap-4 mb-6 justify-center">
          {Array.from(uniqueCards.values())
            .sort((a, b) => a.card.cost - b.card.cost)
            .map((cardInstance) => {
            const globalId = cardInstance.card.globalId;
            const quantity = cardQuantities.get(globalId) || 0;
            const instances = cardsByGlobalId.get(globalId) || [];
            const selectedCount = instances.filter((inst) => selectedCards.has(inst.instanceId)).length;
            const translation = cardInstance.card.translations.find((t) => t.language === language);
            const cardName = translation?.fullName || cardInstance.card.translations[0]?.fullName;
            const imageUrl = translation?.imageUrl || cardInstance.card.imageUrl;

            const handleAdd = () => {
              if (selectedCount < quantity && selectedCards.size < 7) {
                const nextInstance = instances.find((inst) => !selectedCards.has(inst.instanceId));
                if (nextInstance) {
                  toggleCardSelection(nextInstance.instanceId);
                }
              }
            };

            const handleRemove = () => {
              if (selectedCount > 0) {
                const lastSelected = instances.filter((inst) => selectedCards.has(inst.instanceId)).pop();
                if (lastSelected) {
                  toggleCardSelection(lastSelected.instanceId);
                }
              }
            };

            return (
              <div key={globalId} className="relative">
                <button
                  onClick={(e) => {
                    // On mobile, if long press was triggered, don't add
                    if (isMobile && longPressTriggeredRef.current) {
                      e.preventDefault();
                      return;
                    }
                    handleAdd();
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    if (!isMobile) {
                      handleRemove();
                    }
                  }}
                  onTouchStart={isMobile ? () => handleTouchStart(handleRemove) : undefined}
                  onTouchEnd={isMobile ? handleTouchEnd : undefined}
                  onTouchCancel={isMobile ? handleTouchEnd : undefined}
                  className={`transition-all cursor-pointer focus:outline-none rounded-lg select-none ${
                    selectedCount > 0
                      ? 'ring-4 ring-purple-500'
                      : 'hover:scale-105 hover:-translate-y-2'
                  }`}
                  title={`${cardName} (${selectedCount}/${quantity})`}
                >
                  <img
                    src={imageUrl}
                    alt={cardName}
                    className="w-24 sm:w-32 md:w-40 h-auto rounded-lg shadow-lg pointer-events-none"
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

        <div className="flex gap-3 sm:gap-4 justify-center border-t border-gray-700 pt-4 sm:pt-6 sticky bottom-0 bg-gray-900 pb-1">
          <button
            onClick={() => {
              setMode('choice');
              setSelectedCards(new Set());
            }}
            className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white font-bold rounded-lg transition-all shadow-lg flex items-center gap-2"
          >
            <ArrowLeft className="w-5 h-5" />
            {t.simulator?.back || 'Back'}
          </button>

          <button
            onClick={handleConfirmSelection}
            disabled={selectedCards.size !== 7}
            className={`px-6 py-3 font-bold rounded-lg transition-all shadow-lg flex items-center gap-2 ${
              selectedCards.size === 7
                ? 'bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white hover:shadow-xl'
                : 'bg-gray-700 text-gray-500 cursor-not-allowed'
            }`}
          >
            <Check className="w-5 h-5" />
            {t.simulator?.confirmSelection || 'Confirm Selection'}
          </button>
        </div>
      </div>
    </div>
  );
}
