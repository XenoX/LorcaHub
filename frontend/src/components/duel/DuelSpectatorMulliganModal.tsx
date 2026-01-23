import { useState, useEffect } from 'react';
import type { CardInGame } from '../../types/duel.types';
import { DuelCard } from './DuelCard';
import { Play, Check, Loader2 } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

interface DuelSpectatorMulliganModalProps {
  player1Hand: CardInGame[];
  player2Hand: CardInGame[];
  player1Name: string;
  player2Name: string;
  player1Ready: boolean;
  player2Ready: boolean;
  onGameStart?: () => void;
  player1OriginalCardIds?: Set<string>;
  player2OriginalCardIds?: Set<string>;
  canSeeHands?: boolean;
  player1HandCount?: number;
  player2HandCount?: number;
  player1MulliganCount?: number;
  player2MulliganCount?: number;
  firstPlayer?: 1 | 2 | null; // Which player goes first
}

export function DuelSpectatorMulliganModal({
  player1Hand,
  player2Hand,
  player1Name,
  player2Name,
  player1Ready,
  player2Ready,
  onGameStart,
  player1OriginalCardIds,
  player2OriginalCardIds,
  canSeeHands = true,
  player1HandCount = 0,
  player2HandCount = 0,
  player1MulliganCount,
  player2MulliganCount,
  firstPlayer,
}: DuelSpectatorMulliganModalProps) {
  const { t } = useLanguage();
  const [countdown, setCountdown] = useState<number | null>(null);

  const bothReady = player1Ready && player2Ready;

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
      onGameStart?.();
    }
  }, [countdown, onGameStart]);

  // Render visible hand with actual cards
  const renderVisibleHand = (
    hand: CardInGame[],
    playerName: string,
    isReady: boolean,
    nameColor: string,
    originalCardIds?: Set<string>
  ) => (
    <div className="flex-1 min-h-0 flex flex-col">
      {/* Player header */}
      <div className="flex items-center justify-center gap-2 mb-2 flex-shrink-0">
        {isReady ? (
          <Check className="w-5 h-5 text-green-500" />
        ) : (
          <Loader2 className="w-5 h-5 text-gray-400 animate-spin" />
        )}
        <span className={`font-semibold text-lg ${nameColor}`}>
          {playerName}
        </span>
        {isReady && (
          <span className="text-xs text-green-500 bg-green-500/20 px-2 py-0.5 rounded">
            {t.duel.mulligan.ready}
          </span>
        )}
      </div>

      {/* Hand cards */}
      <div className="flex justify-center items-center gap-2 flex-wrap flex-1">
        {hand.map((card) => {
          // Check if this card is new (not in original hand)
          const isNewCard = originalCardIds && !originalCardIds.has(card.instanceId);

          return (
            <div
              key={card.instanceId}
              className={`flex-shrink-0 ${isNewCard ? 'ring-2 ring-green-500 ring-offset-2 ring-offset-gray-800 rounded-lg' : ''}`}
            >
              {/* Responsive sizes: medium below 1280px, large on xl+ */}
              <div className="block xl:hidden">
                <DuelCard card={card} size="medium" isLocation={false} rotateOnZoom={false} />
              </div>
              <div className="hidden xl:block">
                <DuelCard card={card} size="large" isLocation={false} rotateOnZoom={false} />
              </div>
            </div>
          );
        })}
        {hand.length === 0 && (
          <div className="text-gray-500 text-sm py-4">
            {t.duel.mulligan.waitingForOpponent}
          </div>
        )}
      </div>
    </div>
  );

  // Render hidden hand with card backs
  const renderHiddenHand = (
    handCount: number,
    playerName: string,
    isReady: boolean,
    nameColor: string,
    mulliganCount?: number
  ) => {
    // Use explicit mulligan count if provided
    const newCardsCount = isReady && mulliganCount !== undefined ? mulliganCount : 0;

    return (
      <div className="flex-1 min-h-0 flex flex-col">
        {/* Player header */}
        <div className="flex items-center justify-center gap-2 mb-2 flex-shrink-0">
          {isReady ? (
            <Check className="w-5 h-5 text-green-500" />
          ) : (
            <Loader2 className="w-5 h-5 text-gray-400 animate-spin" />
          )}
          <span className={`font-semibold text-lg ${nameColor}`}>
            {playerName}
          </span>
          {isReady && (
            <span className="text-xs text-green-500 bg-green-500/20 px-2 py-0.5 rounded">
              {t.duel.mulligan.ready}
            </span>
          )}
          {isReady && newCardsCount > 0 && (
            <span className="text-xs text-amber-500 bg-amber-500/20 px-2 py-0.5 rounded">
              {newCardsCount} {newCardsCount === 1 ? (t.duel.mulligan.cardChanged || 'carte changée') : (t.duel.mulligan.cardsChanged || 'cartes changées')}
            </span>
          )}
        </div>

        {/* Hand cards (card backs) */}
        <div className="flex justify-center items-center gap-2 flex-wrap flex-1">
          {Array.from({ length: handCount }).map((_, index) => {
            // The rightmost cards are the "new" ones (mulliganed cards)
            const isNewCard = newCardsCount > 0 && index >= handCount - newCardsCount;

            return (
              <div
                key={index}
                className={`flex-shrink-0 ${isNewCard ? 'ring-2 ring-green-500 ring-offset-2 ring-offset-gray-800 rounded-lg' : ''}`}
              >
                {/* Responsive sizes: medium below 1280px, large on xl+ */}
                <div className="block xl:hidden">
                  <div className="w-[100px] aspect-[2.5/3.5] rounded-lg overflow-hidden shadow-lg">
                    <img
                      src="/card-back.png"
                      alt="Card back"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
                <div className="hidden xl:block">
                  <div className="w-[144px] aspect-[2.5/3.5] rounded-lg overflow-hidden shadow-lg">
                    <img
                      src="/card-back.png"
                      alt="Card back"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>
            );
          })}
          {handCount === 0 && (
            <div className="text-gray-500 text-sm py-4">
              {t.duel.mulligan.waitingForOpponent}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-2">
      <div className="bg-gray-800 rounded-xl p-4 w-full max-w-[98vw] h-[95vh] border border-gray-700 flex flex-col overflow-hidden">
        {/* Title */}
        <h2 className="text-xl font-bold text-white text-center mb-1 flex-shrink-0">
          {t.duel.mulligan.title}
        </h2>
        <p className="text-gray-400 text-center mb-1 text-sm flex-shrink-0">
          {t.duel.header.spectating}
        </p>

        {/* Who goes first indicator */}
        {firstPlayer && (
          <p className="text-center text-sm font-medium mb-2 text-green-400 flex-shrink-0">
            {firstPlayer === 1 ? player1Name : player2Name} {t.duel.mulligan.startsFirst || 'goes first'}
          </p>
        )}

        {/* Player 1 (Host) - Top */}
        <div className="flex-1 min-h-0 flex flex-col">
          {canSeeHands
            ? renderVisibleHand(player1Hand, player1Name, player1Ready, 'text-amber-500', player1OriginalCardIds)
            : renderHiddenHand(player1HandCount, player1Name, player1Ready, 'text-amber-500', player1MulliganCount)
          }
        </div>

        {/* Divider */}
        <div className="border-t border-gray-600 my-2 flex-shrink-0" />

        {/* Player 2 (Guest) - Bottom */}
        <div className="flex-1 min-h-0 flex flex-col">
          {canSeeHands
            ? renderVisibleHand(player2Hand, player2Name, player2Ready, 'text-blue-500', player2OriginalCardIds)
            : renderHiddenHand(player2HandCount, player2Name, player2Ready, 'text-blue-500', player2MulliganCount)
          }
        </div>

        {/* Status footer */}
        <div className="flex justify-center mt-2 pt-2 border-t border-gray-700 flex-shrink-0">
          {bothReady && countdown !== null ? (
            <div className="px-6 py-2 bg-green-600 text-white rounded-lg flex items-center gap-3 font-bold">
              <Play className="w-5 h-5" />
              {t.duel.mulligan.gameStarting || 'Starting in'} {countdown}...
            </div>
          ) : (
            <div className="px-4 py-2 bg-gray-700 text-gray-300 rounded-lg flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              {t.duel.mulligan.waitingForPlayers || 'En attente du mulligan des joueurs...'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
