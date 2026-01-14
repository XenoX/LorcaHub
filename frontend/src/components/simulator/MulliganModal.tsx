import { useState, useMemo, useEffect, useCallback } from 'react';
import type { CardInGame, MulliganDecision } from '@/types/simulator.types';
import { useLanguage } from '@/i18n/LanguageContext';
import { calculateMulliganProbabilities } from '@/utils/gameSimulatorUtils';
import { matchesShortcut, formatShortcut, type SimulatorShortcuts } from '@/types/keyboardShortcuts';
import inkcostIcon from '@/assets/icons/inkcost.svg';

interface MulliganModalProps {
  isOpen: boolean;
  hand: CardInGame[];
  deck: CardInGame[];
  onComplete: (
    decision: MulliganDecision,
    cardsToMulligan?: CardInGame[],
    finalHand?: CardInGame[],
    finalDeck?: CardInGame[],
    mulliganCount?: number
  ) => void;
  shortcuts: SimulatorShortcuts;
}

export function MulliganModal({ isOpen, hand, deck, onComplete, shortcuts }: MulliganModalProps) {
  const { t, language } = useLanguage();
  const [selectedCards, setSelectedCards] = useState<Set<string>>(new Set());
  const [selectedProbCards, setSelectedProbCards] = useState<Set<number>>(new Set()); // globalIds for probability calculation

  // Local state for iterative mulligans
  const [currentHand, setCurrentHand] = useState<CardInGame[]>(hand);
  const [currentDeck, setCurrentDeck] = useState<CardInGame[]>(deck);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [mulliganCount, setMulliganCount] = useState(0);

  // Reset state when modal opens/closes or when initial hand/deck changes
  useEffect(() => {
    if (isOpen) {
      setCurrentHand(hand);
      setCurrentDeck(deck);
      setSelectedCards(new Set());
      setSelectedProbCards(new Set());
      setIsPreviewMode(false);
      setMulliganCount(0);
    }
  }, [isOpen, hand, deck]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Enter: Keep all / Start simulation
      if (matchesShortcut(e, shortcuts.mulliganKeep)) {
        onComplete('keep', undefined, currentHand, currentDeck, mulliganCount);
        return;
      }

      // Mulligan selected (if cards selected and not in preview mode)
      if (matchesShortcut(e, shortcuts.mulliganSelected) && !isPreviewMode && selectedCards.size > 0) {
        const cardsToMulligan = currentHand.filter((card) => selectedCards.has(card.instanceId));
        const keptCards = currentHand.filter((card) => !selectedCards.has(card.instanceId));
        const shuffled = [...currentDeck, ...cardsToMulligan].sort(() => Math.random() - 0.5);
        const drawnCards = shuffled.slice(0, cardsToMulligan.length);
        const remainingDeck = shuffled.slice(cardsToMulligan.length);
        setCurrentHand([...keptCards, ...drawnCards]);
        setCurrentDeck(remainingDeck);
        setSelectedCards(new Set());
        setIsPreviewMode(true);
        setMulliganCount((prev) => prev + 1);
        return;
      }

      // Restart mulligan (in preview mode) - check mulliganAgain or mulliganSelected
      if (isPreviewMode && (matchesShortcut(e, shortcuts.mulliganAgain) || matchesShortcut(e, shortcuts.mulliganSelected))) {
        // Do mulligan locally to avoid modal flicker
        const allCards = [...currentDeck, ...currentHand];
        const shuffled = allCards.sort(() => Math.random() - 0.5);
        const newHand = shuffled.slice(0, 7);
        const newDeck = shuffled.slice(7);
        setCurrentHand(newHand);
        setCurrentDeck(newDeck);
        setSelectedCards(new Set());
        setIsPreviewMode(false);
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isPreviewMode, selectedCards, currentHand, currentDeck, mulliganCount, onComplete, shortcuts]);

  // Calculate probabilities for mulligan
  const probabilities = useMemo(() => {
    // Don't show probabilities in preview mode
    if (isPreviewMode) {
      return [];
    }

    // If no cards selected, show all unique cards in deck with 0% probability
    if (selectedCards.size === 0) {
      const cardCounts = new Map<number, { card: CardInGame; count: number }>();
      for (const cardInstance of currentDeck) {
        const globalId = cardInstance.card.globalId;
        const existing = cardCounts.get(globalId);
        if (existing) {
          existing.count++;
        } else {
          cardCounts.set(globalId, { card: cardInstance, count: 1 });
        }
      }
      return Array.from(cardCounts.values())
        .map(({ card, count }) => ({
          card: card.card,
          count,
          probability: 0,
        }))
        .sort((a, b) => b.count - a.count);
    }
    const cardsToMulligan = currentHand.filter((card) => selectedCards.has(card.instanceId));
    return calculateMulliganProbabilities(currentDeck, cardsToMulligan);
  }, [currentDeck, currentHand, selectedCards, isPreviewMode]);

  // Calculate probabilities by ink cost
  const inkCostProbabilities = useMemo(() => {
    if (isPreviewMode) {
      return [];
    }

    const numToDraw = selectedCards.size;
    const deckSize = currentDeck.length;

    // Count cards by ink cost in deck
    const costCounts = new Map<number, number>();
    for (const cardInstance of currentDeck) {
      const cost = cardInstance.card.cost;
      costCounts.set(cost, (costCounts.get(cost) || 0) + 1);
    }

    // Calculate probability for each cost (hypergeometric distribution)
    // P(at least 1) = 1 - P(0) = 1 - C(deckSize - count, numToDraw) / C(deckSize, numToDraw)
    const results: { cost: number; count: number; probability: number }[] = [];

    for (const [cost, count] of costCounts.entries()) {
      if (count === 0) continue;

      // If no cards selected, show 0% probability
      if (numToDraw === 0) {
        results.push({ cost, count, probability: 0 });
        continue;
      }

      // Calculate probability of drawing at least one card of this cost
      // Using hypergeometric: 1 - (ways to draw none / total ways)
      let probNone = 1;
      const nonCostCards = deckSize - count;

      for (let i = 0; i < numToDraw; i++) {
        probNone *= (nonCostCards - i) / (deckSize - i);
      }

      const probability = (1 - probNone) * 100;
      results.push({ cost, count, probability });
    }

    // Sort by cost ascending
    return results.sort((a, b) => a.cost - b.cost);
  }, [currentDeck, selectedCards, isPreviewMode]);

  // Calculate probability of drawing a non-inkable card
  const nonInkableProbability = useMemo(() => {
    if (isPreviewMode) {
      return null;
    }

    const numToDraw = selectedCards.size;
    const deckSize = currentDeck.length;

    // Count non-inkable cards in deck
    let nonInkableCount = 0;
    for (const cardInstance of currentDeck) {
      if (!cardInstance.card.inkwell) {
        nonInkableCount++;
      }
    }

    if (nonInkableCount === 0 || numToDraw === 0) {
      return { count: nonInkableCount, probability: 0 };
    }

    // Calculate probability of drawing at least one non-inkable card
    let probNone = 1;
    const inkableCards = deckSize - nonInkableCount;

    for (let i = 0; i < numToDraw; i++) {
      probNone *= (inkableCards - i) / (deckSize - i);
    }

    const probability = (1 - probNone) * 100;
    return { count: nonInkableCount, probability };
  }, [currentDeck, selectedCards, isPreviewMode]);

  // Calculate probability for selected cards in "By card" section
  const selectedCardsProbability = useMemo(() => {
    if (isPreviewMode || selectedProbCards.size === 0 || selectedCards.size === 0) {
      return null;
    }

    const numToDraw = selectedCards.size;
    const deckSize = currentDeck.length;

    // Count total copies of selected cards in deck
    let totalSelectedCopies = 0;
    for (const cardInstance of currentDeck) {
      if (selectedProbCards.has(cardInstance.card.globalId)) {
        totalSelectedCopies++;
      }
    }

    if (totalSelectedCopies === 0) {
      return 0;
    }

    // Calculate probability of drawing at least one of the selected cards
    let probNone = 1;
    const nonSelectedCards = deckSize - totalSelectedCopies;

    for (let i = 0; i < numToDraw; i++) {
      probNone *= (nonSelectedCards - i) / (deckSize - i);
    }

    return (1 - probNone) * 100;
  }, [currentDeck, selectedCards, selectedProbCards, isPreviewMode]);

  // Toggle card selection for probability calculation
  const toggleProbCardSelection = (globalId: number) => {
    setSelectedProbCards((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(globalId)) {
        newSet.delete(globalId);
      } else {
        newSet.add(globalId);
      }
      return newSet;
    });
  };

  // Shuffle array helper
  const shuffleArray = useCallback(<T,>(array: T[]): T[] => {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }, []);

  if (!isOpen) return null;

  const toggleCardSelection = (instanceId: string) => {
    if (isPreviewMode) return; // Can't select cards in preview mode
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
    // Pass the current hand and deck state to onComplete
    onComplete('keep', undefined, currentHand, currentDeck, mulliganCount);
  };

  const handleMulliganSelected = () => {
    const cardsToMulligan = currentHand.filter((card) => selectedCards.has(card.instanceId));
    const keptCards = currentHand.filter((card) => !selectedCards.has(card.instanceId));

    // Add mulliganed cards back to deck and shuffle
    const newDeck = shuffleArray([...currentDeck, ...cardsToMulligan]);

    // Draw new cards
    const numToDraw = cardsToMulligan.length;
    const drawnCards = newDeck.slice(0, numToDraw);
    const remainingDeck = newDeck.slice(numToDraw);

    // Update state
    setCurrentHand([...keptCards, ...drawnCards]);
    setCurrentDeck(remainingDeck);
    setSelectedCards(new Set());
    setIsPreviewMode(true);
    setMulliganCount((prev) => prev + 1);
  };

  const handleStartSimulation = () => {
    // Start the simulation with the current hand
    // We pass 'keep' with the final hand and deck since mulligan was done locally
    onComplete('keep', undefined, currentHand, currentDeck, mulliganCount);
  };

  const handleMulliganAgain = () => {
    // Put all cards back in deck, shuffle, and draw 7 new cards locally
    const allCards = [...currentDeck, ...currentHand];
    const shuffled = allCards.sort(() => Math.random() - 0.5);
    const newHand = shuffled.slice(0, 7);
    const newDeck = shuffled.slice(7);

    setCurrentHand(newHand);
    setCurrentDeck(newDeck);
    setSelectedCards(new Set());
    setIsPreviewMode(false);
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-0 sm:p-4">
      <div className="bg-gray-900 rounded-none sm:rounded-2xl p-4 sm:p-8 max-w-full sm:max-w-[1400px] w-full max-h-[100vh] sm:max-h-[90vh] overflow-y-auto border-0 sm:border border-gray-700">
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-white mb-2">
            {t.simulator?.mulliganTitle || 'Mulligan Phase'}
          </h2>
          <p className="text-gray-400">
            {isPreviewMode
              ? t.simulator?.mulliganPreviewDescription || 'Here is your new hand. You can start the simulation or mulligan again.'
              : t.simulator?.mulliganDescription || 'Choose which cards to mulligan. Selected cards will be returned to the deck and you will draw new ones.'}
          </p>
        </div>

        <div className="mb-6">
          <h3 className="text-lg font-semibold text-white mb-4">
            {isPreviewMode
              ? t.simulator?.newHand || 'New Hand'
              : t.simulator?.openingHand || 'Opening Hand'} ({currentHand.length} {t.simulator?.cards || 'cards'})
            {!isPreviewMode && selectedCards.size > 0 && (
              <span className="ml-2 text-purple-400">
                - {selectedCards.size} {t.simulator?.selected || 'selected'}
              </span>
            )}
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-4 mb-6">
            {currentHand.map((cardInstance) => {
              const translation = cardInstance.card.translations.find((t) => t.language === language);
              const cardName = translation?.fullName || cardInstance.card.translations[0]?.fullName;
              const imageUrl = translation?.imageUrl || cardInstance.card.imageUrl;
              const isSelected = selectedCards.has(cardInstance.instanceId);

              // Mulligan indicator: green = keep, orange = maybe, red = mulligan
              const { cost, inkwell } = cardInstance.card;
              let indicatorColor = 'bg-green-500'; // Default: keep
              let indicatorTitle = t.simulator?.mulliganIndicatorKeep || 'Good to keep';

              if (cost >= 5 || (cost >= 4 && !inkwell)) {
                indicatorColor = 'bg-red-500';
                indicatorTitle = t.simulator?.mulliganIndicatorMulligan || 'Consider mulliganing';
              } else if (cost === 4 || !inkwell) {
                indicatorColor = 'bg-orange-500';
                indicatorTitle = t.simulator?.mulliganIndicatorMaybe || 'Situational';
              }

              return (
                <div key={cardInstance.instanceId} className="flex flex-col items-center gap-1">
                  <button
                    onClick={() => toggleCardSelection(cardInstance.instanceId)}
                    disabled={isPreviewMode}
                    className={`transition-all focus:outline-none rounded-lg ${
                      isPreviewMode
                        ? 'cursor-default'
                        : isSelected
                          ? 'ring-4 ring-purple-500 scale-95 opacity-60 cursor-pointer'
                          : 'hover:scale-105 hover:-translate-y-2 cursor-pointer'
                    }`}
                    title={isPreviewMode ? cardName : isSelected ? `Deselect ${cardName}` : `Select ${cardName}`}
                  >
                    <img
                      src={imageUrl}
                      alt={cardName}
                      className="w-full h-auto rounded-lg shadow-lg"
                    />
                  </button>
                  <div
                    className={`w-8 h-1.5 rounded-full ${indicatorColor}`}
                    title={indicatorTitle}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Probability Display - only show when not in preview mode */}
        {!isPreviewMode && probabilities.length > 0 && (
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-white mb-4">
              {t.simulator?.mulliganDrawProbabilities || 'Draw Probabilities'} ({selectedCards.size} {t.simulator?.cards || 'cards'})
            </h3>
            <p className="text-sm text-gray-400 mb-4">
              {t.simulator?.mulliganDrawProbabilitiesDesc || 'Probability of drawing at least one copy when mulliganing'}
            </p>
            {/* Probabilities row: by ink cost + selected cards */}
            <div className="flex flex-wrap gap-6 mb-4">
              {/* Probabilities by ink cost */}
              {inkCostProbabilities.length > 0 && (
                <div>
                  <p className="text-sm text-gray-400 mb-2">
                    {t.simulator?.mulliganInkCostProbabilities || 'By ink cost'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {inkCostProbabilities.map(({ cost, count, probability }) => (
                      <div
                        key={cost}
                        className="flex items-center gap-2 bg-gray-800/50 rounded-lg px-3 py-2 border border-gray-700/50"
                        title={`${count} ${t.simulator?.cards || 'cards'} ${t.simulator?.inDeck || 'in deck'}`}
                      >
                        <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center text-xs font-bold text-white">
                          {cost}
                        </div>
                        <div className="text-sm font-bold text-blue-400">
                          {probability.toFixed(0)}%
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Non-inkable probability */}
              {nonInkableProbability && nonInkableProbability.count > 0 && (
                <div>
                  <p className="text-sm text-gray-400 mb-2">
                    {t.simulator?.mulliganNonInkable || 'Non-inkable'}
                  </p>
                  <div
                    className="flex items-center gap-2 bg-orange-900/30 rounded-lg px-3 py-2 border border-orange-500/50"
                    title={`${nonInkableProbability.count} ${t.simulator?.cards || 'cards'} ${t.simulator?.inDeck || 'in deck'}`}
                  >
                    <img src={inkcostIcon} alt="" className="w-5 h-5 opacity-70" />
                    <div className="text-sm font-bold text-orange-400">
                      {nonInkableProbability.probability.toFixed(0)}%
                    </div>
                  </div>
                </div>
              )}

              {/* Selected cards probability */}
              {selectedProbCards.size > 0 && selectedCardsProbability !== null && (
                <div>
                  <p className="text-sm text-gray-400 mb-2">
                    {t.simulator?.mulliganSelectedCards || 'Selected cards'} ({selectedProbCards.size})
                  </p>
                  <div className="flex items-center gap-2 bg-gradient-to-r from-purple-900/50 to-pink-900/50 rounded-lg px-4 py-2 border border-purple-500/50">
                    <div className="text-lg font-bold text-purple-300">
                      {selectedCardsProbability.toFixed(0)}%
                    </div>
                    <button
                      onClick={() => setSelectedProbCards(new Set())}
                      className="ml-2 text-gray-400 hover:text-white transition-colors"
                      title={t.simulator?.clearSelection || 'Clear selection'}
                    >
                      ✕
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Probabilities by card */}
            <div className="flex items-center gap-2 mb-2">
              <p className="text-sm text-gray-400">
                {t.simulator?.mulliganByCard || 'By card'}
              </p>
              {selectedProbCards.size === 0 && (
                <p className="text-xs text-purple-400 italic">
                  ({t.simulator?.mulliganClickToSelect || 'Click cards to calculate combined probability'})
                </p>
              )}
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 max-h-52 overflow-y-auto">
              {probabilities.map((prob) => {
                const translation = prob.card.translations.find((t) => t.language === language);
                const cardName = translation?.fullName || prob.card.translations[0]?.fullName;
                const imageUrl = translation?.imageUrl || prob.card.imageUrl;
                const isSelectedForProb = selectedProbCards.has(prob.card.globalId);

                return (
                  <button
                    key={prob.card.globalId}
                    onClick={() => toggleProbCardSelection(prob.card.globalId)}
                    className={`flex items-center gap-2 rounded p-1.5 border transition-all text-left ${
                      isSelectedForProb
                        ? 'bg-purple-900/50 border-purple-500 ring-1 ring-purple-500'
                        : 'bg-gray-800/50 border-gray-700/50 hover:border-purple-500/50 hover:bg-gray-800'
                    }`}
                    title={cardName}
                  >
                    <div className="w-12 h-8 shrink-0 rounded overflow-hidden">
                      <img
                        src={imageUrl}
                        alt={cardName}
                        className="w-full object-cover object-top"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs text-white truncate leading-tight">
                        {cardName}
                      </div>
                      <div className="text-[10px] text-gray-400">
                        ×{prob.count}
                      </div>
                    </div>
                    <div className="text-sm font-bold text-purple-400 shrink-0">
                      {prob.probability.toFixed(0)}%
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-4 justify-center border-t border-gray-700 pt-6">
          {isPreviewMode ? (
            <>
              <button
                onClick={handleStartSimulation}
                className="px-8 py-4 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-bold rounded-lg transition-all shadow-lg hover:shadow-xl text-lg flex items-center gap-2"
              >
                {t.simulator?.startSimulation || 'Start Simulation'}
                <kbd className="px-1.5 py-0.5 text-xs bg-white/20 rounded">{formatShortcut(shortcuts.mulliganKeep)}</kbd>
              </button>

              <button
                onClick={handleMulliganAgain}
                className="px-8 py-4 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-bold rounded-lg transition-all shadow-lg hover:shadow-xl text-lg flex items-center gap-2"
              >
                {t.simulator?.mulliganAgain || 'Mulligan Again'}
                <kbd className="px-1.5 py-0.5 text-xs bg-white/20 rounded">{formatShortcut(shortcuts.mulliganAgain)}</kbd>
              </button>
            </>
          ) : (
            <>
              <button
                onClick={handleKeepAll}
                className="px-8 py-4 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-bold rounded-lg transition-all shadow-lg hover:shadow-xl text-lg flex items-center gap-2"
              >
                {t.simulator?.keepAll || 'Keep All'}
                <kbd className="px-1.5 py-0.5 text-xs bg-white/20 rounded">{formatShortcut(shortcuts.mulliganKeep)}</kbd>
              </button>

              <button
                onClick={handleMulliganSelected}
                disabled={selectedCards.size === 0}
                className={`px-8 py-4 font-bold rounded-lg transition-all shadow-lg text-lg flex items-center gap-2 ${
                  selectedCards.size > 0
                    ? 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white hover:shadow-xl'
                    : 'bg-gray-700 text-gray-500 cursor-not-allowed'
                }`}
              >
                {t.simulator?.mulliganSelected || 'Mulligan Selected'} ({selectedCards.size})
                <kbd className={`px-1.5 py-0.5 text-xs rounded ${selectedCards.size > 0 ? 'bg-white/20' : 'bg-white/10'}`}>{formatShortcut(shortcuts.mulliganSelected)}</kbd>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
