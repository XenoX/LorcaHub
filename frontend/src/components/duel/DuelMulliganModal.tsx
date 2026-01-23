import { useState, useEffect } from 'react';
import type { CardInGame } from '../../types/duel.types';
import { DuelCard } from './DuelCard';
import { Play, X, Loader2, Check } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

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

interface DuelMulliganModalProps {
  hand: CardInGame[];
  isWaitingForOpponent: boolean;
  opponentReady: boolean;
  onComplete: (decision: 'keep_all' | 'mulligan_all' | 'mulligan_partial', cardIds?: string[]) => void;
  onGameStart?: () => void;
  originalCardIds?: Set<string>; // Original card IDs from parent to survive remounts
  firstPlayer?: 1 | 2 | null; // Which player goes first (from room)
  myPlayerNumber?: 1 | 2 | null; // This player's number
}

export function DuelMulliganModal({ hand, isWaitingForOpponent, opponentReady, onComplete, onGameStart, originalCardIds: originalCardIdsProp, firstPlayer, myPlayerNumber }: DuelMulliganModalProps) {
  const { t } = useLanguage();
  const [selectedCards, setSelectedCards] = useState<string[]>([]);
  // Use prop from parent if provided (survives remounts), otherwise fallback to local state
  const [localOriginalCardIds] = useState<Set<string>>(() => new Set(hand.map(c => c.instanceId)));
  const originalCardIds = originalCardIdsProp || localOriginalCardIds;
  const [countdown, setCountdown] = useState<number | null>(null);
  const { overlap, zigzag } = useResponsiveCardLayout();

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
    <div className="fixed inset-0 bg-black/90 md:bg-black/70 flex items-center justify-center z-50 p-0 md:p-4">
      <div className="bg-gray-800 md:rounded-xl p-3 md:p-10 w-full h-full md:h-auto md:max-w-7xl border-0 md:border border-gray-700 flex flex-col overflow-hidden">
        <h2 className="text-xl md:text-3xl font-bold text-white text-center mb-1 md:mb-2">
          {t.duel.mulligan.title}
        </h2>

        {/* Who goes first indicator */}
        {firstPlayer && myPlayerNumber && (
          <p className={`text-center text-sm md:text-base font-medium mb-2 ${firstPlayer === myPlayerNumber ? 'text-green-400' : 'text-amber-400'}`}>
            {firstPlayer === myPlayerNumber ? (t.duel.mulligan.youStart || 'You go first') : (t.duel.mulligan.opponentStarts || 'Your opponent goes first')}
          </p>
        )}

        {/* Status indicators */}
        <div className="flex justify-center gap-4 md:gap-6 mb-2 md:mb-4">
          <div className="flex items-center gap-1 md:gap-2">
            {isWaitingForOpponent ? (
              <Check className="w-4 h-4 md:w-5 md:h-5 text-green-500" />
            ) : (
              <div className="w-4 h-4 md:w-5 md:h-5 rounded-full border-2 border-gray-500" />
            )}
            <span className={`text-xs md:text-sm ${isWaitingForOpponent ? 'text-green-400' : 'text-gray-400'}`}>
              {t.duel.mulligan.you} {isWaitingForOpponent ? t.duel.mulligan.ready : ''}
            </span>
          </div>
          <div className="flex items-center gap-1 md:gap-2">
            {opponentReady ? (
              <Check className="w-4 h-4 md:w-5 md:h-5 text-green-500" />
            ) : (
              <div className="w-4 h-4 md:w-5 md:h-5 rounded-full border-2 border-gray-500" />
            )}
            <span className={`text-xs md:text-sm ${opponentReady ? 'text-green-400' : 'text-gray-400'}`}>
              {t.duel.mulligan.opponent} {opponentReady ? t.duel.mulligan.ready : ''}
            </span>
          </div>
        </div>

        <p className="text-gray-400 text-center mb-3 md:mb-8 text-xs md:text-base">
          {bothReady
            ? t.duel.mulligan.bothReady || 'Both players ready!'
            : isWaitingForOpponent
              ? t.duel.mulligan.waitingForOpponent
              : selectedCards.length === 0
                ? t.duel.mulligan.selectCards
                : t.duel.mulligan.cardsToReplace.replace('{{count}}', String(selectedCards.length))}
        </p>

        {/* Show hand with selection - cards in a single row with overlap */}
        <div className="flex-1 min-h-0 flex items-center justify-center py-6 md:py-8 overflow-visible">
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

        {/* Confirm button or waiting indicator */}
        <div className="flex justify-center mt-2 md:mt-6 pb-2 md:pb-0 flex-shrink-0">
          {bothReady && countdown !== null ? (
            <div className="px-6 py-3 md:px-8 md:py-4 bg-green-600 text-white rounded-lg flex items-center gap-3 text-base md:text-lg font-bold">
              <Play className="w-5 h-5 md:w-6 md:h-6" />
              {t.duel.mulligan.gameStarting || 'Début de la partie dans'} {countdown}...
            </div>
          ) : isWaitingForOpponent ? (
            <div className="px-4 py-2 md:px-6 md:py-3 bg-gray-700 text-gray-300 rounded-lg flex items-center gap-2 text-sm md:text-base">
              <Loader2 className="w-4 h-4 md:w-5 md:h-5 animate-spin" />
              {t.duel.mulligan.waiting}
            </div>
          ) : (
            <button
              onClick={handleStart}
              className="px-4 py-2 md:px-6 md:py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium flex items-center gap-2 text-sm md:text-base"
            >
              <Play className="w-4 h-4 md:w-5 md:h-5" />
              {selectedCards.length === 0 ? t.duel.mulligan.keepHand : t.duel.mulligan.confirmReady}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
