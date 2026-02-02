import { useState, useEffect, useMemo } from 'react';
import type { CardInGame } from '../../types/duel.types';
import { DuelCard } from './DuelCard';
import { Play, X, Loader2, Check } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { calculateDrawProbability } from '../../utils/gameSimulatorUtils';
import inkcostIcon from '../../assets/icons/inkcost.svg';

// Local type for card probability display (simplified version for duel cards)
interface DuelCardProbability {
  card: CardInGame;
  count: number;
  probability: number;
}

// Hook to get responsive values based on screen size
function useResponsiveCardLayout() {
  const [layout, setLayout] = useState({ overlap: -40, zigzag: 25 });

  useEffect(() => {
    const updateLayout = () => {
      const width = window.innerWidth;
      if (width >= 1024) {
        // lg: xlarge cards
        setLayout({ overlap: -60, zigzag: 35 });
      } else if (width >= 768) {
        // md: large cards
        setLayout({ overlap: -50, zigzag: 30 });
      } else {
        // mobile: medium cards
        setLayout({ overlap: -40, zigzag: 25 });
      }
    };

    updateLayout();
    window.addEventListener('resize', updateLayout);
    return () => window.removeEventListener('resize', updateLayout);
  }, []);

  return layout;
}

// Hook to detect small window height
function useSmallHeight(threshold = 900) {
  const [isSmallHeight, setIsSmallHeight] = useState(false);

  useEffect(() => {
    const checkHeight = () => {
      setIsSmallHeight(window.innerHeight < threshold);
    };

    checkHeight();
    window.addEventListener('resize', checkHeight);
    return () => window.removeEventListener('resize', checkHeight);
  }, [threshold]);

  return isSmallHeight;
}

interface DuelMulliganModalProps {
  hand: CardInGame[];
  isWaitingForOpponent: boolean;
  opponentReady: boolean;
  onComplete: (decision: 'keep_all' | 'mulligan_all' | 'mulligan_partial', cardIds?: string[]) => void;
  onGameStart?: () => void;
  originalCardIds?: Set<string>; // Original card IDs from parent to survive remounts
  firstPlayer?: 1 | 2 | null; // Which player goes first (from room)
  myPlayerNumber?: 1 | 2 | null; // This player's number
  trainingMode?: boolean; // Enable draw probability stats display
  deck?: CardInGame[]; // Remaining deck for probability calculations
}

export function DuelMulliganModal({ hand, isWaitingForOpponent, opponentReady, onComplete, onGameStart, originalCardIds: originalCardIdsProp, firstPlayer, myPlayerNumber, trainingMode, deck }: DuelMulliganModalProps) {
  const { t, language } = useLanguage();
  const [selectedCards, setSelectedCards] = useState<string[]>([]);
  // Use prop from parent if provided (survives remounts), otherwise fallback to local state
  const [localOriginalCardIds] = useState<Set<string>>(() => new Set(hand.map(c => c.instanceId)));
  const originalCardIds = originalCardIdsProp || localOriginalCardIds;
  const [countdown, setCountdown] = useState<number | null>(null);
  const { overlap, zigzag } = useResponsiveCardLayout();
  const isSmallHeight = useSmallHeight(900);
  // For combined probability selection in training mode
  const [selectedProbCards, setSelectedProbCards] = useState<Set<number>>(new Set());

  // Number of cards to draw for probability calculation
  const cardsToDraw = selectedCards.length;

  // Calculate probabilities for cards in deck (training mode)
  // Using local implementation since duel CardInGame differs from simulator CardInGame
  const probabilities = useMemo((): DuelCardProbability[] => {
    if (!trainingMode || !deck) return [];
    if (deck.length === 0) return [];

    // Group cards by globalId
    const cardCounts = new Map<number, { card: CardInGame; count: number }>();
    for (const cardInstance of deck) {
      const globalId = cardInstance.card.globalId;
      const existing = cardCounts.get(globalId);
      if (existing) {
        existing.count++;
      } else {
        cardCounts.set(globalId, { card: cardInstance, count: 1 });
      }
    }

    // Calculate probabilities (0 if no cards to draw)
    const probs: DuelCardProbability[] = [];
    for (const { card, count } of cardCounts.values()) {
      const probability = cardsToDraw === 0 ? 0 : calculateDrawProbability(deck.length, count, cardsToDraw);
      probs.push({ card, count, probability });
    }

    // Sort by probability descending, then by card name
    return probs.sort((a, b) => {
      if (Math.abs(b.probability - a.probability) > 0.01) {
        return b.probability - a.probability;
      }
      return a.card.card.name.localeCompare(b.card.card.name);
    });
  }, [trainingMode, deck, cardsToDraw]);

  // Calculate probabilities by ink cost
  const inkCostProbabilities = useMemo(() => {
    if (!trainingMode || !deck) return new Map<number, number>();

    const costCounts = new Map<number, number>();

    // Count cards by ink cost in deck (using 'cost' field from duel card)
    for (const card of deck) {
      const cost = card.card.cost || 0;
      costCounts.set(cost, (costCounts.get(cost) || 0) + 1);
    }

    // Calculate probability for each cost (0 if no cards to draw)
    const costProbs = new Map<number, number>();
    for (const [cost, count] of costCounts.entries()) {
      const prob = cardsToDraw === 0 ? 0 : calculateDrawProbability(deck.length, count, cardsToDraw);
      costProbs.set(cost, prob);
    }

    return costProbs;
  }, [trainingMode, deck, cardsToDraw]);

  // Calculate probability of non-inkable cards
  const nonInkableProbability = useMemo(() => {
    if (!trainingMode || !deck) return 0;
    if (cardsToDraw === 0) return 0;

    // Using 'inkwell' field from duel card (true = inkable, false = not inkable)
    const nonInkableCount = deck.filter(card => !card.card.inkwell).length;

    if (nonInkableCount === 0) return 0;
    return calculateDrawProbability(deck.length, nonInkableCount, cardsToDraw);
  }, [trainingMode, deck, cardsToDraw]);

  // Calculate combined probability for selected cards
  const selectedCardsProbability = useMemo(() => {
    if (!trainingMode || !deck || selectedProbCards.size === 0) return null;
    if (cardsToDraw === 0) return 0;

    // Count total copies of selected cards
    let totalSelectedCopies = 0;
    for (const globalId of selectedProbCards) {
      const copiesInDeck = deck.filter(c => c.card.globalId === globalId).length;
      totalSelectedCopies += copiesInDeck;
    }

    if (totalSelectedCopies === 0) return 0;
    return calculateDrawProbability(deck.length, totalSelectedCopies, cardsToDraw);
  }, [trainingMode, deck, selectedProbCards, cardsToDraw]);

  // Toggle card selection for combined probability
  const toggleProbCardSelection = (globalId: number) => {
    setSelectedProbCards(prev => {
      const newSet = new Set(prev);
      if (newSet.has(globalId)) {
        newSet.delete(globalId);
      } else {
        newSet.add(globalId);
      }
      return newSet;
    });
  };

  // Get card name for display (extract base name from translated fullName)
  const getCardDisplayName = (card: CardInGame): string => {
    // cardNames contains the translated fullName, extract just the name part
    const translatedFullName = card.card.cardNames?.[language] || card.card.fullName;
    if (translatedFullName && translatedFullName.includes(' - ')) {
      return translatedFullName.split(' - ')[0];
    }
    return translatedFullName || card.card.name || 'Unknown';
  };

  // Get card version (subtitle) from translated fullName
  const getCardVersion = (card: CardInGame): string | null => {
    // cardNames contains the translated fullName, extract the version part
    const translatedFullName = card.card.cardNames?.[language] || card.card.fullName;
    if (!translatedFullName) return null;
    // fullName format: "Name - Version" or "Name"
    if (translatedFullName.includes(' - ')) {
      const parts = translatedFullName.split(' - ');
      if (parts.length > 1) {
        return parts.slice(1).join(' - ');
      }
    }
    return null;
  };

  // Check if a card is new (replaced after mulligan)
  const isNewCard = (instanceId: string) => !originalCardIds.has(instanceId);

  // Both players are ready - start countdown
  const bothReady = isWaitingForOpponent && opponentReady;

  useEffect(() => {
    if (bothReady && countdown === null) {
      setCountdown(3);
    }
  }, [bothReady, countdown]);

  useEffect(() => {
    if (countdown === null) return;

    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      // Countdown finished, start the game
      onGameStart?.();
    }
  }, [countdown, onGameStart]);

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
    <div className={`fixed inset-0 bg-black/90 md:bg-black/70 z-50 ${isSmallHeight ? '' : 'flex items-center justify-center p-0 md:p-4'}`}>
      <div className={`bg-gray-800 w-full flex flex-col ${
        isSmallHeight
          ? 'h-full p-2 overflow-y-auto'
          : 'md:rounded-xl p-2 md:p-6 h-full md:h-auto md:max-w-7xl border-0 md:border border-gray-700 overflow-hidden'
      }`}>
        {/* Compact header: Title + Who starts + Status */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-1 md:gap-4 mb-2">
          <h2 className="text-lg md:text-2xl font-bold text-white text-center md:text-left">
            {t.duel.mulligan.title}
          </h2>

          <div className="flex items-center justify-center gap-3 md:gap-4">
            {/* Who goes first */}
            {firstPlayer && myPlayerNumber && (
              <span className={`text-xs md:text-sm font-medium ${firstPlayer === myPlayerNumber ? 'text-green-400' : 'text-amber-400'}`}>
                {firstPlayer === myPlayerNumber ? (t.duel.mulligan.youStart || 'You go first') : (t.duel.mulligan.opponentStarts || 'Your opponent goes first')}
              </span>
            )}

            {/* Status indicators */}
            <div className="flex items-center gap-2 md:gap-3">
              <div className="flex items-center gap-1">
                {isWaitingForOpponent ? (
                  <Check className="w-3.5 h-3.5 md:w-4 md:h-4 text-green-500" />
                ) : (
                  <div className="w-3.5 h-3.5 md:w-4 md:h-4 rounded-full border-2 border-gray-500" />
                )}
                <span className={`text-[10px] md:text-xs ${isWaitingForOpponent ? 'text-green-400' : 'text-gray-400'}`}>
                  {t.duel.mulligan.you}
                </span>
              </div>
              <div className="flex items-center gap-1">
                {opponentReady ? (
                  <Check className="w-3.5 h-3.5 md:w-4 md:h-4 text-green-500" />
                ) : (
                  <div className="w-3.5 h-3.5 md:w-4 md:h-4 rounded-full border-2 border-gray-500" />
                )}
                <span className={`text-[10px] md:text-xs ${opponentReady ? 'text-green-400' : 'text-gray-400'}`}>
                  {t.duel.mulligan.opponent}
                </span>
              </div>
            </div>
          </div>
        </div>

        <p className="text-gray-400 text-center mb-2 md:mb-4 text-xs md:text-sm">
          {bothReady
            ? t.duel.mulligan.bothReady || 'Both players ready!'
            : isWaitingForOpponent
              ? t.duel.mulligan.waitingForOpponent
              : selectedCards.length === 0
                ? t.duel.mulligan.selectCards
                : selectedCards.length === 1
                  ? (t.duel.mulligan.cardToReplace || '{{count}} card will be replaced').replace('{{count}}', '1')
                  : t.duel.mulligan.cardsToReplace.replace('{{count}}', String(selectedCards.length))}
        </p>

        {/* Show hand with selection - cards in a single row with overlap */}
        <div className={`${trainingMode ? 'flex-shrink-0' : 'flex-1'} min-h-0 flex items-center justify-center pt-2 pb-4 md:pt-6 md:pb-10 overflow-visible`}>
          <div className="flex justify-center items-center px-2 md:px-8">
            {hand.map((card, index) => (
              <div
                key={card.instanceId}
                onClick={() => handleCardToggle(card)}
                style={{
                  marginLeft: index === 0 ? 0 : `${overlap}px`,
                  transform: `translateY(${index % 2 === 1 ? `${zigzag}px` : '0'})`,
                }}
                className={`transition-all duration-200 relative flex-shrink-0 ${
                  isWaitingForOpponent ? 'cursor-default' : 'cursor-pointer hover:scale-110 hover:z-50'
                } ${
                  selectedCards.includes(card.instanceId)
                    ? 'z-30 scale-110 rounded-lg'
                    : ''
                }`}
              >
                {/* Responsive card sizes: medium on mobile, large on tablet, xlarge on desktop */}
                {/* isLocation={false} and rotateOnZoom={false} to display locations like normal cards */}
                <div className="block md:hidden">
                  <DuelCard card={card} size="medium" isLocation={false} rotateOnZoom={false} />
                </div>
                <div className="hidden md:block lg:hidden">
                  <DuelCard card={card} size="large" isLocation={false} rotateOnZoom={false} />
                </div>
                <div className="hidden lg:block">
                  <DuelCard card={card} size="xlarge" isLocation={false} rotateOnZoom={false} />
                </div>
                {/* Highlight new cards (replacements) with green glow */}
                {isNewCard(card.instanceId) && (
                  <div className="absolute inset-0 ring-2 md:ring-4 ring-green-500 rounded-lg pointer-events-none animate-pulse" />
                )}
                {/* Show X overlay for cards selected for mulligan */}
                {selectedCards.includes(card.instanceId) && (
                  <>
                    <div className="absolute inset-0 ring-2 md:ring-4 ring-red-500 rounded-lg pointer-events-none" />
                    <div className="absolute inset-0 flex items-center justify-center bg-red-500/40 rounded-lg">
                      <X className="w-8 h-8 md:w-16 md:h-16 text-red-500" />
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Draw probabilities section (training mode only) */}
        {trainingMode && deck && (
          <div className={`bg-gray-900/50 rounded-lg p-2 md:p-3 mx-2 md:mx-0 mb-2 md:mb-3 overflow-y-auto ${
            isSmallHeight ? 'flex-shrink-0' : 'flex-1 min-h-[180px] md:min-h-[350px]'
          }`}>
            <h3 className="text-xs md:text-sm font-semibold text-white mb-1.5">
              {t.duel.mulligan.drawProbabilities || 'Draw Probabilities'} ({cardsToDraw} {cardsToDraw === 1 ? (t.duel.mulligan.cardLabel || 'card') : (t.duel.mulligan.cardsLabel || 'cards')})
            </h3>

            <div className="flex flex-col md:flex-row gap-2 md:gap-4">
              {/* By ink cost */}
              <div className="flex-1">
                <p className="text-xs text-gray-400 mb-1">{t.duel.mulligan.byInkCost || 'By ink cost'}</p>
                <div className="flex flex-wrap gap-1.5">
                  {Array.from(inkCostProbabilities.entries())
                    .sort((a, b) => a[0] - b[0])
                    .map(([cost, prob]) => (
                      <div
                        key={cost}
                        className="flex items-center gap-1 bg-gray-800 rounded px-2 py-0.5"
                      >
                        <div className="relative w-4 h-4 flex-shrink-0">
                          <img src={inkcostIcon} alt="" className="w-4 h-4" />
                          <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-white">
                            {cost}
                          </span>
                        </div>
                        <span className="text-xs text-amber-400">{prob.toFixed(0)}%</span>
                      </div>
                    ))}
                  {/* Non-inkable probability */}
                  <div className="flex items-center gap-1 bg-gray-800 rounded px-2 py-0.5">
                    <div className="w-4 h-4 flex items-center justify-center">
                      <X className="w-3 h-3 text-red-400" />
                    </div>
                    <span className="text-xs text-red-400">{nonInkableProbability.toFixed(0)}%</span>
                    <span className="text-[10px] text-gray-500">{t.duel.mulligan.nonInkable || 'Non-inkable'}</span>
                  </div>
                </div>
              </div>

              {/* Combined probability of selected cards */}
              {selectedCardsProbability !== null && (
                <div className="md:border-l md:border-gray-700 md:pl-4">
                  <p className="text-xs text-gray-400 mb-1">{t.duel.mulligan.selectedProb || 'Selected'}</p>
                  <div className="flex items-center gap-2">
                    <span className="text-lg md:text-xl font-bold text-cyan-400">
                      {selectedCardsProbability.toFixed(0)}%
                    </span>
                    <button
                      onClick={() => setSelectedProbCards(new Set())}
                      className="text-xs text-gray-500 hover:text-gray-300"
                    >
                      ({t.duel.probabilities?.clearSelection || 'Clear'})
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* By card grid */}
            <div className="mt-2">
              <p className="text-xs text-gray-400 mb-1">
                {t.duel.mulligan.byCard || 'By card'}
                <span className="text-gray-500 ml-1">({t.duel.mulligan.clickToSelect || 'Click to select'})</span>
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-1.5 flex-1 md:max-h-64 overflow-y-auto">
                {probabilities.slice(0, 20).map((prob) => (
                  <button
                    key={prob.card.card.globalId}
                    onClick={() => toggleProbCardSelection(prob.card.card.globalId)}
                    className={`flex items-center gap-1.5 p-1.5 rounded text-left transition-colors ${
                      selectedProbCards.has(prob.card.card.globalId)
                        ? 'bg-cyan-900/50 ring-1 ring-cyan-500'
                        : 'bg-gray-800 hover:bg-gray-700'
                    }`}
                  >
                    {/* Mini card image */}
                    {prob.card.card.imageUrl && (
                      <img
                        src={prob.card.card.imageUrls?.[language] || prob.card.card.imageUrl}
                        alt=""
                        className="w-8 h-11 md:w-10 md:h-14 object-cover rounded flex-shrink-0"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] md:text-xs text-white truncate leading-tight">
                        {getCardDisplayName(prob.card)}
                      </p>
                      {getCardVersion(prob.card) && (
                        <p className="text-[9px] md:text-[10px] text-gray-400 truncate leading-tight">
                          {getCardVersion(prob.card)}
                        </p>
                      )}
                      <div className="flex items-center gap-1 mt-0.5">
                        <span className="text-[10px] text-gray-400">
                          {prob.count}x
                        </span>
                        <span className="text-[10px] md:text-xs font-medium text-amber-400">
                          {prob.probability.toFixed(0)}%
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Confirm button or waiting indicator */}
        <div className="flex justify-center mt-1 md:mt-3 pb-1 md:pb-0 flex-shrink-0">
          {bothReady && countdown !== null ? (
            <span className="text-green-400 text-xl md:text-2xl font-bold">
              {t.duel.mulligan.gameStarting || 'Game starting in'} {countdown}...
            </span>
          ) : isWaitingForOpponent ? (
            <div className="px-3 py-1.5 md:px-5 md:py-2 bg-gray-700 text-gray-300 rounded-lg flex items-center gap-2 text-xs md:text-sm">
              <Loader2 className="w-3.5 h-3.5 md:w-4 md:h-4 animate-spin" />
              {t.duel.mulligan.waiting}
            </div>
          ) : (
            <button
              onClick={handleStart}
              className="px-3 py-1.5 md:px-5 md:py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium flex items-center gap-2 text-xs md:text-sm"
            >
              <Play className="w-3.5 h-3.5 md:w-4 md:h-4" />
              {selectedCards.length === 0 ? t.duel.mulligan.keepHand : t.duel.mulligan.confirmReady}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
