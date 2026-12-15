import { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import type { CardInGame, CardProbability } from '@/types/simulator.types';
import { useLanguage } from '@/i18n/LanguageContext';
import { useDeckProbabilities } from '@/hooks/useDeckProbabilities';
import { calculateDrawProbability } from '@/utils/gameSimulatorUtils';
import inkcostIcon from '@/assets/icons/inkcost.svg';
import { BarChart3, X } from 'lucide-react';

interface SimulatorSidePanelsProps {
  deck: CardInGame[];
}

const MIN_WIDTH = 280;
const MAX_WIDTH = 600;
const DEFAULT_WIDTH = 340;

export function SimulatorSidePanels({
  deck,
}: SimulatorSidePanelsProps) {
  const { t } = useLanguage();
  const [panelWidth, setPanelWidth] = useState(DEFAULT_WIDTH);
  const [isResizing, setIsResizing] = useState(false);
  const resizeRef = useRef<{ startX: number; startWidth: number } | null>(null);

  // Resize handlers
  const handleResizeStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
    resizeRef.current = { startX: e.clientX, startWidth: panelWidth };
  }, [panelWidth]);

  useEffect(() => {
    if (!isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!resizeRef.current) return;
      const diff = resizeRef.current.startX - e.clientX;
      const newWidth = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, resizeRef.current.startWidth + diff));
      setPanelWidth(newWidth);
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      resizeRef.current = null;
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing]);

  return (
    <div
      className="bg-gray-800 border-l border-gray-700 hidden lg:flex flex-col h-full relative flex-shrink-0"
      style={{ width: panelWidth, minWidth: MIN_WIDTH }}
    >
      {/* Resize handle */}
      <div
        className={`absolute left-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-purple-500/50 transition-colors z-10 ${
          isResizing ? 'bg-purple-500/50' : ''
        }`}
        onMouseDown={handleResizeStart}
      />

      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-gray-700 flex-shrink-0">
        <BarChart3 className="w-4 h-4 text-purple-400" />
        <span className="text-xs font-semibold text-purple-400">
          {t.simulator?.probabilities || 'Probabilities'}
        </span>
        <span className="text-xs text-gray-500">({deck.length})</span>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        <ProbabilitiesPanel deck={deck} panelWidth={panelWidth} />
      </div>
    </div>
  );
}

// ─── Probabilities Panel ─────────────────────────────────────────

export function ProbabilitiesPanel({ deck, panelWidth }: { deck: CardInGame[]; panelWidth: number }) {
  const { t, language } = useLanguage();
  const [selectedCardIds, setSelectedCardIds] = useState<Set<number>>(new Set());
  const probabilities = useDeckProbabilities(deck);

  const inkCostProbabilities = useMemo(() => {
    if (deck.length === 0) return [];

    const cardsByCost = new Map<number, number>();
    for (const cardInstance of deck) {
      const cost = cardInstance.card.cost;
      cardsByCost.set(cost, (cardsByCost.get(cost) || 0) + 1);
    }

    const results: { cost: number; count: number; probability: number }[] = [];
    for (const [cost, count] of cardsByCost.entries()) {
      const probability = calculateDrawProbability(deck.length, count, 1);
      results.push({ cost, count, probability });
    }

    return results.sort((a, b) => a.cost - b.cost);
  }, [deck]);

  const nonInkableProbability = useMemo(() => {
    if (deck.length === 0) return null;
    const nonInkableCount = deck.filter((card) => !card.card.inkwell).length;
    if (nonInkableCount === 0) return null;
    const probability = calculateDrawProbability(deck.length, nonInkableCount, 1);
    return { count: nonInkableCount, probability };
  }, [deck]);

  const selectedCardsProbability = useMemo(() => {
    if (selectedCardIds.size === 0 || deck.length === 0) return null;
    let totalSelectedCopies = 0;
    for (const cardInstance of deck) {
      if (selectedCardIds.has(cardInstance.card.globalId)) {
        totalSelectedCopies++;
      }
    }
    if (totalSelectedCopies === 0) return null;
    return calculateDrawProbability(deck.length, totalSelectedCopies, 1);
  }, [deck, selectedCardIds]);

  const toggleCardSelection = (globalId: number) => {
    setSelectedCardIds((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(globalId)) {
        newSet.delete(globalId);
      } else {
        newSet.add(globalId);
      }
      return newSet;
    });
  };

  const clearSelection = () => setSelectedCardIds(new Set());

  if (deck.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-gray-500 text-sm">
        {t.simulator?.emptyDeck || 'Deck is empty'}
      </div>
    );
  }

  return (
    <div className="px-3 py-2 space-y-3">
      {/* Ink cost probabilities */}
      <div className="bg-gray-700/30 rounded-lg p-3">
        <p className="text-sm text-gray-400 mb-2.5 font-medium">
          {t.simulator?.probabilityByCost || 'Probability by ink cost:'}
        </p>
        <div className="flex flex-wrap gap-2">
          {inkCostProbabilities.map(({ cost, count, probability }) => (
            <div
              key={cost}
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-gray-700 rounded-lg"
              title={`${count} ${count > 1 ? (t.simulator?.copies || 'copies') : (t.simulator?.copy || 'copy')}`}
            >
              <span className="w-5 h-5 flex items-center justify-center bg-blue-600 rounded-full text-xs font-bold text-white">
                {cost}
              </span>
              <span className="text-sm font-semibold text-purple-400">{probability.toFixed(0)}%</span>
            </div>
          ))}
          {nonInkableProbability && (
            <div
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-gray-700 rounded-lg"
              title={`${nonInkableProbability.count} - ${t.simulator?.mulliganNonInkable || 'Non-inkable'}`}
            >
              <img src={inkcostIcon} alt="" className="w-5 h-5 opacity-50" />
              <span className="text-sm font-semibold text-purple-400">
                {nonInkableProbability.probability.toFixed(0)}%
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Selected cards combined probability */}
      {selectedCardIds.size > 0 && (
        <div className="bg-purple-900/30 border border-purple-600/50 rounded-lg p-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] text-purple-300 font-medium">
                {t.simulator?.selectedCards || 'Selected cards'} ({selectedCardIds.size})
              </p>
              <p className="text-sm font-bold text-purple-400">
                {selectedCardsProbability?.toFixed(1)}% {t.simulator?.toDraw || 'to draw'}
              </p>
            </div>
            <button
              onClick={clearSelection}
              className="px-2 py-1 text-[10px] bg-gray-700 hover:bg-gray-600 text-gray-300 rounded transition-colors flex items-center gap-1"
            >
              <X className="w-3 h-3" />
              {t.simulator?.clearSelection || 'Clear'}
            </button>
          </div>
        </div>
      )}

      {/* Card list */}
      <div className={panelWidth > 450 ? 'grid grid-cols-2 gap-2' : 'space-y-1.5'}>
        {probabilities.map((prob: CardProbability) => {
          const translation = prob.card.translations.find((t) => t.language === language);
          const fullName = translation?.fullName || prob.card.translations[0]?.fullName || '';
          const imageUrl = translation?.imageUrl || prob.card.imageUrl;
          const isSelected = selectedCardIds.has(prob.card.globalId);

          const nameParts = fullName.split(' - ');
          const cardName = nameParts[0];
          const cardVersion = nameParts.length > 1 ? nameParts.slice(1).join(' - ') : null;

          return (
            <div
              key={prob.card.globalId}
              onClick={() => toggleCardSelection(prob.card.globalId)}
              className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors ${
                isSelected
                  ? 'bg-purple-900/40 border border-purple-500/50'
                  : 'bg-gray-700/50 hover:bg-gray-700 border border-transparent'
              }`}
            >
              <div className="flex items-center gap-2.5 flex-1 min-w-0">
                <img src={imageUrl} alt={cardName} className="w-12 h-auto rounded flex-shrink-0" />
                <div className="flex flex-col min-w-0">
                  <span className="text-sm text-white truncate">{cardName}</span>
                  {cardVersion && (
                    <span className="text-xs text-gray-400 truncate">{cardVersion}</span>
                  )}
                  <span className="text-xs text-gray-500">
                    {prob.count} {prob.count > 1 ? (t.simulator?.copies || 'copies') : (t.simulator?.copy || 'copy')}
                    {prob.bottomCount !== undefined && prob.bottomCount > 0 && (
                      <span className="text-orange-400 ml-1">
                        ({prob.bottomCount} {t.simulator?.atBottom || 'at bottom'})
                      </span>
                    )}
                  </span>
                </div>
              </div>
              <div className="flex flex-col items-end flex-shrink-0 ml-2">
                <span className="text-base font-bold text-purple-400">{prob.probability.toFixed(1)}%</span>
                {prob.nextDrawPosition !== undefined && (
                  <span className="text-xs text-green-400 font-medium">
                    {prob.nextDrawPosition === 1
                      ? (t.simulator?.nextDraw || 'Next')
                      : `#${prob.nextDrawPosition}`}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
