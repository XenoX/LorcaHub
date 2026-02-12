import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { CardInGame, MulliganDecision } from '@/types/simulator.types';
import { useLanguage } from '@/i18n/LanguageContext';
import { calculateMulliganProbabilities } from '@/utils/gameSimulatorUtils';
import { matchesShortcut, formatShortcut, type SimulatorShortcuts } from '@/types/keyboardShortcuts';
import inkcostIcon from '@/assets/icons/inkcost.svg';
import { ZoomIn, ArrowLeft, Plus, X, Settings, RefreshCw } from 'lucide-react';
import { ColorIcon } from '@/components/cards/ColorIcon';

// Detect if device is touch-based (mobile/tablet)
const isTouchDevice = () => {
  if (typeof window === 'undefined') return false;
  return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
};

// Sort colors in canonical Lorcana order
const COLOR_ORDER = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];
const sortColors = (colors: [string, string]): [string, string] => {
  const sorted = [...colors].sort((a, b) => COLOR_ORDER.indexOf(a) - COLOR_ORDER.indexOf(b));
  return sorted as [string, string];
};

// Generate random color combination
const generateRandomColors = (presets: [string, string][]): [string, string] => {
  if (presets.length > 0) {
    // Pick randomly from presets
    const randomIndex = Math.floor(Math.random() * presets.length);
    return presets[randomIndex];
  }
  // Generate completely random bi-color
  const shuffled = [...COLOR_ORDER].sort(() => Math.random() - 0.5);
  return sortColors([shuffled[0], shuffled[1]] as [string, string]);
};

// Custom color dropdown component with icons
interface ColorDropdownProps {
  value: string;
  onChange: (color: string) => void;
}

function ColorDropdown({ value, onChange }: ColorDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center justify-center w-9 h-9 bg-gray-700 hover:bg-gray-600 rounded-lg border transition-colors ${
          isOpen ? 'border-purple-500' : 'border-gray-600'
        }`}
        title={value}
      >
        <ColorIcon color={value} size="sm" className="w-6 h-6" />
      </button>
      {isOpen && (
        <div
          className="absolute top-full left-1/2 -translate-x-1/2 mt-2 bg-gray-800 border border-gray-600 rounded-xl shadow-2xl p-2 flex gap-1"
          style={{ zIndex: 9999 }}
        >
          {COLOR_ORDER.map((color) => (
            <button
              key={color}
              onClick={() => {
                onChange(color);
                setIsOpen(false);
              }}
              className={`flex items-center justify-center w-10 h-10 rounded-lg transition-all ${
                color === value
                  ? 'bg-purple-600 ring-2 ring-purple-400 scale-110'
                  : 'hover:bg-gray-700 hover:scale-105'
              }`}
              title={color}
            >
              <ColorIcon color={color} size="sm" className="w-7 h-7" />
            </button>
          ))}
          {/* Arrow indicator */}
          <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-3 h-3 bg-gray-800 border-l border-t border-gray-600 rotate-45" />
        </div>
      )}
    </div>
  );
}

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
  onBack?: () => void;
  shortcuts: SimulatorShortcuts;
}

export function MulliganModal({ isOpen, hand, deck, onComplete, onBack, shortcuts }: MulliganModalProps) {
  const { t, language } = useLanguage();
  const [selectedCards, setSelectedCards] = useState<Set<string>>(new Set());
  const [selectedProbCards, setSelectedProbCards] = useState<Set<number>>(new Set()); // globalIds for probability calculation

  // Local state for iterative mulligans
  const [currentHand, setCurrentHand] = useState<CardInGame[]>(hand);
  const [currentDeck, setCurrentDeck] = useState<CardInGame[]>(deck);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [mulliganCount, setMulliganCount] = useState(0);
  const [newCardIds, setNewCardIds] = useState<Set<string>>(new Set()); // Track newly drawn cards

  // Zoom state
  const [zoomedCard, setZoomedCard] = useState<CardInGame | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Opponent simulation state - presets stored in localStorage
  const [colorPresets, setColorPresets] = useState<[string, string][]>(() => {
    if (typeof window === 'undefined') return [];
    const saved = localStorage.getItem('simulator-opponent-color-presets');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter(
            (p): p is [string, string] =>
              Array.isArray(p) && p.length === 2 && COLOR_ORDER.includes(p[0]) && COLOR_ORDER.includes(p[1])
          );
        }
      } catch {
        // ignore parsing errors
      }
    }
    return [];
  });
  const [opponentColors, setOpponentColors] = useState<[string, string]>(() => {
    if (typeof window === 'undefined') return ['Amber', 'Amethyst'];
    // Load presets first to generate random from them if available
    const savedPresets = localStorage.getItem('simulator-opponent-color-presets');
    let presets: [string, string][] = [];
    if (savedPresets) {
      try {
        const parsed = JSON.parse(savedPresets);
        if (Array.isArray(parsed)) {
          presets = parsed.filter(
            (p): p is [string, string] =>
              Array.isArray(p) && p.length === 2 && COLOR_ORDER.includes(p[0]) && COLOR_ORDER.includes(p[1])
          );
        }
      } catch {
        // ignore
      }
    }
    return generateRandomColors(presets);
  });
  const [tossResult, setTossResult] = useState<'player' | 'opponent' | null>(null);
  const [showOpponentOptions, setShowOpponentOptions] = useState(false);
  const [tossPreference, setTossPreference] = useState<'player' | 'opponent' | 'random'>(() => {
    if (typeof window === 'undefined') return 'random';
    const saved = localStorage.getItem('simulator-toss-preference');
    if (saved && ['player', 'opponent', 'random'].includes(saved)) {
      return saved as 'player' | 'opponent' | 'random';
    }
    return 'random';
  });

  // Detect touch device on mount
  useEffect(() => {
    setIsMobile(isTouchDevice());
  }, []);

  // Long press handlers for mobile zoom
  const handleZoomTouchStart = useCallback((card: CardInGame) => {
    longPressTimerRef.current = setTimeout(() => {
      setZoomedCard(card);
    }, 500);
  }, []);

  const handleZoomTouchEnd = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  // Save color presets to localStorage
  useEffect(() => {
    localStorage.setItem('simulator-opponent-color-presets', JSON.stringify(colorPresets));
  }, [colorPresets]);

  // Save toss preference to localStorage
  useEffect(() => {
    localStorage.setItem('simulator-toss-preference', tossPreference);
  }, [tossPreference]);

  // Check if current color combination already exists in presets
  const currentColorsExistInPresets = useMemo(() => {
    return colorPresets.some(
      (p) => p[0] === opponentColors[0] && p[1] === opponentColors[1]
    );
  }, [colorPresets, opponentColors]);

  // Add current colors to presets
  const addCurrentToPresets = useCallback(() => {
    if (currentColorsExistInPresets) return;
    setColorPresets((prev) => [...prev, opponentColors]);
  }, [opponentColors, currentColorsExistInPresets]);

  // Remove a preset
  const removePreset = useCallback((index: number) => {
    setColorPresets((prev) => prev.filter((_, i) => i !== index));
  }, []);

  // Handle toss based on preference
  const handleToss = useCallback(() => {
    if (tossPreference === 'player') {
      setTossResult('player');
    } else if (tossPreference === 'opponent') {
      setTossResult('opponent');
    } else {
      setTossResult(Math.random() < 0.5 ? 'player' : 'opponent');
    }
  }, [tossPreference]);

  // Auto-toss when modal opens
  useEffect(() => {
    if (isOpen && tossResult === null) {
      handleToss();
    }
  }, [isOpen, tossResult, handleToss]);

  // Reroll colors and toss
  const handleReroll = useCallback(() => {
    setOpponentColors(generateRandomColors(colorPresets));
    handleToss();
  }, [colorPresets, handleToss]);

  // Handle opponent color change
  const handleColorChange = (index: 0 | 1, color: string) => {
    setOpponentColors((prev) => {
      const newColors: [string, string] = [...prev] as [string, string];
      newColors[index] = color;
      return sortColors(newColors);
    });
  };

  // Reset state when modal opens/closes or when initial hand/deck changes
  useEffect(() => {
    if (isOpen) {
      setCurrentHand(hand);
      setCurrentDeck(deck);
      setSelectedCards(new Set());
      setSelectedProbCards(new Set());
      setIsPreviewMode(false);
      setMulliganCount(0);
      setNewCardIds(new Set());
      setZoomedCard(null);
      // Generate random opponent colors on modal open
      setOpponentColors(generateRandomColors(colorPresets));
    }
  }, [isOpen, hand, deck, colorPresets]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Enter: Keep all / Start simulation
      if (matchesShortcut(e, shortcuts.mulliganKeep)) {
        onComplete('keep', undefined, currentHand, currentDeck, mulliganCount);
        return;
      }

      // Mulligan (if not in preview mode)
      if (matchesShortcut(e, shortcuts.mulliganSelected) && !isPreviewMode) {
        // If no cards selected, mulligan all cards
        const cardsToMulligan = selectedCards.size > 0
          ? currentHand.filter((card) => selectedCards.has(card.instanceId))
          : currentHand;
        const keptCards = selectedCards.size > 0
          ? currentHand.filter((card) => !selectedCards.has(card.instanceId))
          : [];
        const shuffled = [...currentDeck, ...cardsToMulligan].sort(() => Math.random() - 0.5);
        const drawnCards = shuffled.slice(0, cardsToMulligan.length);
        const remainingDeck = shuffled.slice(cardsToMulligan.length);
        setCurrentHand([...keptCards, ...drawnCards]);
        setCurrentDeck(remainingDeck);
        setSelectedCards(new Set());
        setNewCardIds(new Set(drawnCards.map(c => c.instanceId)));
        setIsPreviewMode(true);
        setMulliganCount((prev) => prev + 1);
        // Randomize opponent colors on mulligan
        setOpponentColors(generateRandomColors(colorPresets));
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
        setNewCardIds(new Set());
        setIsPreviewMode(false);
        // Randomize opponent colors on mulligan again
        setOpponentColors(generateRandomColors(colorPresets));
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isPreviewMode, selectedCards, currentHand, currentDeck, mulliganCount, onComplete, shortcuts, colorPresets]);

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
        .sort((a, b) => a.card.cost - b.card.cost);
    }
    const cardsToMulligan = currentHand.filter((card) => selectedCards.has(card.instanceId));
    // Sort by ink cost instead of probability
    return calculateMulliganProbabilities(currentDeck, cardsToMulligan)
      .sort((a, b) => a.card.cost - b.card.cost);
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
    if (isPreviewMode || selectedProbCards.size === 0) {
      return null;
    }

    // If no cards selected for mulligan, show 0%
    if (selectedCards.size === 0) {
      return 0;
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
    // If no cards selected, mulligan all cards
    const cardsToMulligan = selectedCards.size > 0
      ? currentHand.filter((card) => selectedCards.has(card.instanceId))
      : currentHand;
    const keptCards = selectedCards.size > 0
      ? currentHand.filter((card) => !selectedCards.has(card.instanceId))
      : [];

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
    setNewCardIds(new Set(drawnCards.map(c => c.instanceId)));
    setIsPreviewMode(true);
    setMulliganCount((prev) => prev + 1);
    // Randomize opponent colors on mulligan
    setOpponentColors(generateRandomColors(colorPresets));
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
    setNewCardIds(new Set());
    setIsPreviewMode(false);
    // Randomize opponent colors on mulligan again
    setOpponentColors(generateRandomColors(colorPresets));
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-0 sm:p-4">
      <div className="relative bg-gray-900 rounded-none sm:rounded-2xl p-4 sm:p-8 max-w-full sm:max-w-[1400px] w-full max-h-[100vh] sm:max-h-[90vh] overflow-y-auto border-0 sm:border border-gray-700">
        {/* Close button */}
        {onBack && (
          <button
            onClick={onBack}
            className="absolute top-4 right-4 sm:top-6 sm:right-6 flex items-center justify-center w-9 h-9 rounded-lg bg-gray-700 hover:bg-gray-600 text-gray-300 hover:text-white transition-colors border border-gray-600"
            title={t.simulator?.back || 'Back'}
          >
            <X className="w-5 h-5" />
          </button>
        )}
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-white mb-2 pr-12">
            {t.simulator?.mulliganTitle || 'Mulligan Phase'}
          </h2>
          <p className="text-gray-400">
            {isPreviewMode
              ? t.simulator?.mulliganPreviewDescription || 'Here is your new hand. You can start the simulation or mulligan again.'
              : t.simulator?.mulliganDescription || 'Choose which cards to mulligan. Selected cards will be returned to the deck and you will draw new ones.'}
          </p>
        </div>

        {/* Opponent Simulation Section */}
        <div className="mb-6 p-4 bg-gray-800/50 rounded-xl border border-gray-700">
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Left: Opponent label */}
            <span className="text-sm font-medium text-gray-300">{t.simulator?.opponent || 'Opponent'}</span>

            {/* Center: Toss Result + Colors */}
            <div className="flex items-center gap-3">
              {tossResult && (
                <div className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
                  tossResult === 'player'
                    ? 'bg-green-600/20 text-green-400 border border-green-600/50'
                    : 'bg-blue-600/20 text-blue-400 border border-blue-600/50'
                }`}>
                  {tossResult === 'player'
                    ? (t.simulator?.youStart || 'You start')
                    : (t.simulator?.opponentStarts || 'Opponent starts')
                  }
                </div>
              )}
              {/* Opponent Colors */}
              <div className="flex items-center gap-2">
                <ColorDropdown
                  value={opponentColors[0]}
                  onChange={(color) => handleColorChange(0, color)}
                />
                <ColorDropdown
                  value={opponentColors[1]}
                  onChange={(color) => handleColorChange(1, color)}
                />
                {/* Add to presets button */}
                <button
                  onClick={addCurrentToPresets}
                  disabled={currentColorsExistInPresets}
                  className={`flex items-center justify-center w-9 h-9 rounded-lg text-xs font-medium transition-colors border ${
                    currentColorsExistInPresets
                      ? 'bg-gray-800 text-gray-500 border-gray-700 cursor-not-allowed'
                      : 'bg-gray-700 hover:bg-gray-600 text-gray-300 hover:text-white border-gray-600'
                  }`}
                  title={currentColorsExistInPresets
                    ? (t.simulator?.alreadyInPresets || 'Already in presets')
                    : (t.simulator?.addToPresets || 'Add to presets')
                  }
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Right: Reroll button + Show opponent options button */}
            <div className="flex items-center gap-2">
              <button
                onClick={handleReroll}
                className="flex items-center justify-center w-9 h-9 rounded-lg text-xs font-medium transition-colors border bg-gray-700 hover:bg-gray-600 text-gray-300 hover:text-white border-gray-600"
                title={t.simulator?.rerollAll || 'Re-roll'}
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <button
                onClick={() => setShowOpponentOptions(!showOpponentOptions)}
                className={`relative flex items-center justify-center w-9 h-9 rounded-lg text-xs font-medium transition-colors border ${
                  showOpponentOptions
                    ? 'bg-purple-600 text-white border-purple-500'
                    : 'bg-gray-700 hover:bg-gray-600 text-gray-300 hover:text-white border-gray-600'
                }`}
                title={t.simulator?.opponentOptions || 'Opponent options'}
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Opponent options panel */}
          {showOpponentOptions && (
            <div className="mt-3 pt-3 border-t border-gray-700 space-y-3">
              {/* Toss preference */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-gray-400">{t.simulator?.tossPreference || 'Toss preference'}:</span>
                <div className="flex gap-1">
                  <button
                    onClick={() => setTossPreference('player')}
                    className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                      tossPreference === 'player'
                        ? 'bg-green-600 text-white'
                        : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                    }`}
                  >
                    {t.simulator?.tossIWantToStart || 'I want to start'}
                  </button>
                  <button
                    onClick={() => setTossPreference('opponent')}
                    className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                      tossPreference === 'opponent'
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                    }`}
                  >
                    {t.simulator?.tossIDontWantToStart || "I don't want to start"}
                  </button>
                  <button
                    onClick={() => setTossPreference('random')}
                    className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                      tossPreference === 'random'
                        ? 'bg-purple-600 text-white'
                        : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                    }`}
                  >
                    {t.simulator?.tossRandom || 'Random'}
                  </button>
                </div>
              </div>

              {/* Color presets */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-gray-400">{t.simulator?.colorPresets || 'Color presets'}:</span>
                {colorPresets.length === 0 ? (
                  <span className="text-xs text-gray-500 italic">{t.simulator?.noPresets || 'No presets saved'}</span>
                ) : (
                  colorPresets.map((preset, index) => (
                    <div
                      key={`${preset[0]}-${preset[1]}-${index}`}
                      className="flex items-center gap-1 bg-gray-700/50 rounded-full px-2 py-1"
                    >
                      <ColorIcon color={preset[0]} size="sm" className="w-5 h-5" />
                      <ColorIcon color={preset[1]} size="sm" className="w-5 h-5" />
                      <button
                        onClick={() => removePreset(index)}
                        className="ml-1 text-gray-400 hover:text-red-400 transition-colors"
                        title={t.simulator?.removePreset || 'Remove'}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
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
              const isNewCard = newCardIds.has(cardInstance.instanceId);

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
                  <div
                    onClick={() => !isPreviewMode && toggleCardSelection(cardInstance.instanceId)}
                    role="button"
                    tabIndex={isPreviewMode ? -1 : 0}
                    onKeyDown={(e) => { if (!isPreviewMode && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggleCardSelection(cardInstance.instanceId); } }}
                    className={`relative transition-all focus:outline-none rounded-lg group ${
                      isPreviewMode
                        ? isNewCard
                          ? 'cursor-default ring-4 ring-green-500'
                          : 'cursor-default'
                        : 'cursor-pointer'
                    }`}
                    title={isPreviewMode ? cardName : isSelected ? `Deselect ${cardName}` : `Select ${cardName}`}
                  >
                    <img
                      src={imageUrl}
                      alt={cardName}
                      className={`w-full h-auto rounded-lg shadow-lg transition-all ${
                        !isPreviewMode && isSelected
                          ? 'grayscale-[70%] brightness-75'
                          : !isPreviewMode
                            ? 'group-hover:grayscale-[70%] group-hover:brightness-75'
                            : ''
                      }`}
                    />
                    {/* Red cross overlay - only when selected */}
                    {!isPreviewMode && isSelected && (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <svg className="w-12 h-12 text-red-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                          <line x1="4" y1="4" x2="20" y2="20" />
                          <line x1="20" y1="4" x2="4" y2="20" />
                        </svg>
                      </div>
                    )}
                    {/* Zoom button */}
                    <button
                      onClick={(e) => { e.stopPropagation(); setZoomedCard(cardInstance); }}
                      onTouchStart={isMobile ? (e) => { e.stopPropagation(); handleZoomTouchStart(cardInstance); } : undefined}
                      onTouchEnd={isMobile ? handleZoomTouchEnd : undefined}
                      onTouchCancel={isMobile ? handleZoomTouchEnd : undefined}
                      className="absolute bottom-1 right-1 bg-black/60 hover:bg-black/80 rounded p-1 opacity-0 group-hover:opacity-100 transition-opacity z-10"
                      title={t.simulator?.viewCard || 'View card'}
                    >
                      <ZoomIn className="w-4 h-4 text-white" />
                    </button>
                  </div>
                  <div
                    className={`w-8 h-1.5 rounded-full ${indicatorColor}`}
                    title={indicatorTitle}
                  />
                </div>
              );
            })}
          </div>

          {/* Legend for mulligan indicators */}
          {!isPreviewMode && (
            <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-gray-400">
              <span className="italic">{t.simulator?.mulliganIndicatorHint || 'Hint for new players:'}</span>
              <div className="flex items-center gap-1.5">
                <div className="w-4 h-1.5 rounded-full bg-green-500" />
                <span>{t.simulator?.mulliganIndicatorKeep || 'Good to keep'}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-4 h-1.5 rounded-full bg-orange-500" />
                <span>{t.simulator?.mulliganIndicatorMaybe || 'Situational'}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-4 h-1.5 rounded-full bg-red-500" />
                <span>{t.simulator?.mulliganIndicatorMulligan || 'Consider mulliganing'}</span>
              </div>
            </div>
          )}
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
                    className="flex items-center gap-2 bg-orange-900/30 rounded-lg px-3 py-2 border border-orange-500/50 h-[42px]"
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
                  <div className="flex items-center gap-2 bg-gradient-to-r from-purple-900/50 to-pink-900/50 rounded-lg px-4 py-2 border border-purple-500/50 h-[42px]">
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

        <div className="flex flex-wrap gap-3 justify-center border-t border-gray-700 pt-6">
          {onBack && (
            <button
              onClick={onBack}
              className="px-5 py-2.5 bg-gray-700 hover:bg-gray-600 text-white font-semibold rounded-lg transition-all shadow-lg flex items-center gap-2"
            >
              <ArrowLeft className="w-5 h-5" />
              {t.simulator?.back || 'Back'}
            </button>
          )}

          {isPreviewMode ? (
            <>
              <button
                onClick={handleStartSimulation}
                className="px-5 py-2.5 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-semibold rounded-lg transition-all shadow-lg hover:shadow-xl flex items-center gap-2"
              >
                {t.simulator?.startSimulation || 'Start Simulation'}
                <kbd className="px-1.5 py-0.5 text-xs bg-white/20 rounded">{formatShortcut(shortcuts.mulliganKeep)}</kbd>
              </button>

              <button
                onClick={handleMulliganAgain}
                className="px-5 py-2.5 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold rounded-lg transition-all shadow-lg hover:shadow-xl flex items-center gap-2"
              >
                {t.simulator?.mulliganAgain || 'Mulligan Again'}
                <kbd className="px-1.5 py-0.5 text-xs bg-white/20 rounded">{formatShortcut(shortcuts.mulliganAgain)}</kbd>
              </button>
            </>
          ) : (
            <>
              <button
                onClick={handleKeepAll}
                className="px-5 py-2.5 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-semibold rounded-lg transition-all shadow-lg hover:shadow-xl flex items-center gap-2"
              >
                {t.simulator?.keepAll || 'Keep All'}
                <kbd className="px-1.5 py-0.5 text-xs bg-white/20 rounded">{formatShortcut(shortcuts.mulliganKeep)}</kbd>
              </button>

              <button
                onClick={handleMulliganSelected}
                className="px-5 py-2.5 font-semibold rounded-lg transition-all shadow-lg flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white hover:shadow-xl"
              >
                {t.simulator?.mulligan || 'Mulligan'} ({selectedCards.size > 0 ? selectedCards.size : currentHand.length})
                <kbd className="px-1.5 py-0.5 text-xs rounded bg-white/20">{formatShortcut(shortcuts.mulliganSelected)}</kbd>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Zoom modal */}
      {zoomedCard && createPortal(
        <div
          className="fixed inset-0 bg-black/70 z-[9999] flex items-center justify-center"
          onClick={() => setZoomedCard(null)}
        >
          <img
            src={zoomedCard.card.translations.find((t) => t.language === language)?.imageUrl || zoomedCard.card.imageUrl}
            alt={zoomedCard.card.translations.find((t) => t.language === language)?.fullName || zoomedCard.card.translations[0]?.fullName}
            className="max-h-[80vh] max-w-[90vw] object-contain rounded-xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>,
        document.body
      )}
    </div>
  );
}
