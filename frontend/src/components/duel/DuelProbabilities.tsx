import { useState, useMemo } from 'react';
import type { CardInGame } from '../../types/duel.types';
import { useLanguage } from '../../i18n/LanguageContext';
import { calculateDrawProbability } from '../../utils/gameSimulatorUtils';
import { getCardImageUrl, getLocalizedCardName } from '../../utils/cardImageUtils';
import inkcostIcon from '../../assets/icons/inkcost.svg';
import { X } from 'lucide-react';

interface CardProbability {
  card: CardInGame['card'];
  instanceIds: string[];
  count: number;
  probability: number;
  nextDrawPosition?: number; // Position in deck if card is seen (isSeen=true)
  bottomCount?: number; // Count of cards at bottom (isSeenBottom=true)
}

interface DuelProbabilitiesProps {
  deck: CardInGame[];
  panelWidth?: number;
}

export function DuelProbabilities({ deck, panelWidth = 360 }: DuelProbabilitiesProps) {
  const { t, language } = useLanguage();
  const [selectedCardIds, setSelectedCardIds] = useState<Set<number>>(new Set());

  // Security check: filter out hidden cards (in case trainingMode is disabled)
  // Hidden cards don't have a 'card' property, only { hidden: true }
  const visibleDeck = useMemo(() =>
    deck.filter((c): c is CardInGame => 'card' in c && c.card !== undefined),
    [deck]
  );

  // Calculate probabilities for each unique card
  const probabilities = useMemo((): CardProbability[] => {
    if (visibleDeck.length === 0) return [];

    // Group cards by globalId
    const cardGroups = new Map<number, { card: CardInGame['card']; instanceIds: string[]; seenPositions: number[]; bottomCount: number }>();

    // Cards at top of deck (isSeen = true) - these are guaranteed draws
    const seenCards: { card: CardInGame; position: number }[] = [];

    for (let i = 0; i < visibleDeck.length; i++) {
      const cardInstance = visibleDeck[i];
      const globalId = cardInstance.card.globalId;

      if (cardInstance.isSeen) {
        seenCards.push({ card: cardInstance, position: i + 1 });
      }

      const existing = cardGroups.get(globalId);
      if (existing) {
        existing.instanceIds.push(cardInstance.instanceId);
        if (cardInstance.isSeen) {
          existing.seenPositions.push(i + 1);
        }
        if (cardInstance.isSeenBottom) {
          existing.bottomCount++;
        }
      } else {
        cardGroups.set(globalId, {
          card: cardInstance.card,
          instanceIds: [cardInstance.instanceId],
          seenPositions: cardInstance.isSeen ? [i + 1] : [],
          bottomCount: cardInstance.isSeenBottom ? 1 : 0,
        });
      }
    }

    // Calculate probabilities
    const results: CardProbability[] = [];

    for (const [, group] of cardGroups) {
      const totalCopies = group.instanceIds.length;
      const drawableCopies = totalCopies - group.bottomCount; // Cards at bottom are effectively not drawable for next draw

      // If any copy is seen at top, show 100% with position
      const nextDrawPosition = group.seenPositions.length > 0 ? Math.min(...group.seenPositions) : undefined;

      // Calculate probability for drawing at least one copy
      let probability: number;
      if (nextDrawPosition !== undefined) {
        probability = 100; // Guaranteed if we can see it at top
      } else if (drawableCopies === 0) {
        probability = 0; // All copies at bottom
      } else {
        probability = calculateDrawProbability(deck.length, drawableCopies, 1);
      }

      results.push({
        card: group.card,
        instanceIds: group.instanceIds,
        count: totalCopies,
        probability,
        nextDrawPosition,
        bottomCount: group.bottomCount > 0 ? group.bottomCount : undefined,
      });
    }

    // Sort by probability descending, then by name
    return results.sort((a, b) => {
      // Cards with known position first
      if (a.nextDrawPosition !== undefined && b.nextDrawPosition === undefined) return -1;
      if (b.nextDrawPosition !== undefined && a.nextDrawPosition === undefined) return 1;
      if (a.nextDrawPosition !== undefined && b.nextDrawPosition !== undefined) {
        return a.nextDrawPosition - b.nextDrawPosition;
      }
      // Then by probability
      if (b.probability !== a.probability) return b.probability - a.probability;
      // Then by name
      return a.card.name.localeCompare(b.card.name);
    });
  }, [visibleDeck]);

  // Calculate probabilities by ink cost
  const inkCostProbabilities = useMemo(() => {
    if (visibleDeck.length === 0) return [];

    // Group cards by ink cost
    const cardsByCost = new Map<number, number>();
    for (const cardInstance of visibleDeck) {
      const cost = cardInstance.card.cost;
      cardsByCost.set(cost, (cardsByCost.get(cost) || 0) + 1);
    }

    // Calculate probability for each cost
    const results: { cost: number; count: number; probability: number }[] = [];
    for (const [cost, count] of cardsByCost.entries()) {
      const probability = calculateDrawProbability(visibleDeck.length, count, 1);
      results.push({ cost, count, probability });
    }

    // Sort by cost
    return results.sort((a, b) => a.cost - b.cost);
  }, [visibleDeck]);

  // Calculate probability for non-inkable cards
  const nonInkableProbability = useMemo(() => {
    if (visibleDeck.length === 0) return null;

    const nonInkableCount = visibleDeck.filter((card) => !card.card.inkwell).length;
    if (nonInkableCount === 0) return null;

    const probability = calculateDrawProbability(visibleDeck.length, nonInkableCount, 1);
    return { count: nonInkableCount, probability };
  }, [visibleDeck]);

  // Calculate combined probability for selected cards
  const selectedCardsProbability = useMemo(() => {
    if (selectedCardIds.size === 0 || visibleDeck.length === 0) return null;

    // Count total copies of selected cards in deck
    let totalSelectedCopies = 0;
    for (const cardInstance of visibleDeck) {
      if (selectedCardIds.has(cardInstance.card.globalId)) {
        totalSelectedCopies++;
      }
    }

    if (totalSelectedCopies === 0) return null;

    return calculateDrawProbability(visibleDeck.length, totalSelectedCopies, 1);
  }, [visibleDeck, selectedCardIds]);

  // Toggle card selection
  const toggleCardSelection = (globalId: number) => {
    setSelectedCardIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(globalId)) {
        newSet.delete(globalId);
      } else {
        newSet.add(globalId);
      }
      return newSet;
    });
  };

  // Clear all selections
  const clearSelection = () => {
    setSelectedCardIds(new Set());
  };

  // Get translation strings
  const probT = t.duel.probabilities || {} as any;

  if (visibleDeck.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-gray-500 text-sm">
          {t.simulator?.emptyDeck || 'Deck is empty'}
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
      {/* Title */}
      <h3 className="text-sm font-semibold text-gray-300">
        {probT.title || 'Draw Probabilities'}
      </h3>

      {/* Ink Cost Probabilities */}
      <div className="bg-gray-700/30 rounded-lg p-3">
        <p className="text-xs text-gray-400 mb-2 font-medium">
          {probT.byCost || 'By ink cost'}:
        </p>
        <div className="flex flex-wrap gap-2">
          {inkCostProbabilities.map(({ cost, count, probability }) => (
            <div
              key={cost}
              className="flex items-center gap-1.5 px-2 py-1 bg-gray-700 rounded-lg h-[34px]"
              title={`${count} ${count > 1 ? (probT.copies || 'copies') : (probT.copy || 'copy')}`}
            >
              <span className="w-5 h-5 flex items-center justify-center bg-blue-600 rounded-full text-xs font-bold text-white">
                {cost}
              </span>
              <span className="text-sm font-semibold text-purple-400">
                {probability.toFixed(0)}%
              </span>
            </div>
          ))}
          {nonInkableProbability && (
            <div
              className="flex items-center gap-1.5 px-2 py-1 bg-gray-700 rounded-lg h-[34px]"
              title={`${nonInkableProbability.count} ${nonInkableProbability.count > 1 ? (probT.copies || 'copies') : (probT.copy || 'copy')} - ${probT.nonInkable || 'Non-inkable'}`}
            >
              <img src={inkcostIcon} alt="" className="w-5 h-5 opacity-50" />
              <span className="text-sm font-semibold text-purple-400">
                {nonInkableProbability.probability.toFixed(0)}%
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Selected Cards Combined Probability */}
      {selectedCardIds.size > 0 && (
        <div className="bg-purple-900/30 border border-purple-600/50 rounded-lg p-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-purple-300 font-medium">
                {probT.selected || 'Selected cards'} ({selectedCardIds.size})
              </p>
              <p className="text-lg font-bold text-purple-400">
                {selectedCardsProbability?.toFixed(1)}% {probT.combined || 'combined'}
              </p>
            </div>
            <button
              onClick={clearSelection}
              className="px-2 py-1 text-xs bg-gray-700 hover:bg-gray-600 text-gray-300 rounded transition-colors flex items-center gap-1"
            >
              <X className="w-3 h-3" />
              {probT.clearSelection || 'Clear'}
            </button>
          </div>
        </div>
      )}

      {/* Card List */}
      <div className={panelWidth > 480 ? 'grid grid-cols-2 gap-2' : 'space-y-2'}>
        {probabilities.map((prob) => {
          const fullName = getLocalizedCardName(prob.card, language);
          const imageUrl = getCardImageUrl({ card: prob.card } as CardInGame, language);
          const isSelected = selectedCardIds.has(prob.card.globalId);
          // Extract name and version from fullName (format: "Name - Version")
          const nameParts = fullName.split(' - ');
          const cardName = nameParts[0];
          const cardVersion = nameParts.length > 1 ? nameParts.slice(1).join(' - ') : null;

          return (
            <div
              key={prob.card.globalId}
              onClick={() => toggleCardSelection(prob.card.globalId)}
              className={`flex items-center justify-between p-2 rounded cursor-pointer transition-colors ${
                isSelected
                  ? 'bg-purple-900/40 border border-purple-500/50'
                  : 'bg-gray-700/50 hover:bg-gray-700 border border-transparent'
              }`}
            >
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <img
                  src={imageUrl}
                  alt={cardName}
                  className="w-14 h-auto rounded flex-shrink-0"
                />
                <div className="flex flex-col min-w-0">
                  <span className="text-sm text-white truncate">{cardName}</span>
                  {cardVersion && (
                    <span className="text-xs text-gray-400 truncate">{cardVersion}</span>
                  )}
                  <span className="text-xs text-gray-500">
                    {prob.count} {prob.count > 1 ? (probT.copies || 'copies') : (probT.copy || 'copy')}
                    {prob.bottomCount !== undefined && prob.bottomCount > 0 && (
                      <span className="text-orange-400 ml-1">
                        ({prob.bottomCount} {probT.atBottom || 'at bottom'})
                      </span>
                    )}
                  </span>
                </div>
              </div>
              <div className="flex flex-col items-end flex-shrink-0">
                <span className="text-lg font-bold text-purple-400">
                  {prob.probability.toFixed(1)}%
                </span>
                {prob.nextDrawPosition !== undefined && (
                  <span className="text-xs text-green-400 font-medium">
                    {prob.nextDrawPosition === 1
                      ? (probT.nextDraw || 'Next')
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
