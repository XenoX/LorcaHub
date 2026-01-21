import { Crown, Swords, Check, Clock, Loader2, Users, AlertTriangle } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { ColorIcons } from '../cards/ColorIcon';
import { Avatar } from '../common/Avatar';
import type { DuelRoomPlayer, DeckInfo } from '../../types/duel.types';
import { getPlayerDisplayName, isDeletedUser } from '../../types/duel.types';

interface PlayerBattleCardProps {
  player: DuelRoomPlayer | null;
  isHost: boolean;
  isReady: boolean;
  deck: DeckInfo | null;
  isCurrentUser: boolean;
  isWaitingForPlayer?: boolean;
  isWaitingForOpponent?: boolean; // True when room status is WAITING (no opponent yet)
  onJoin?: () => void;
  isJoining?: boolean;
  hasSelectedDeck?: boolean; // True if player has selected a deck (even if deck details are hidden)
  deckChangedWarning?: boolean; // True if player changed deck from previous game (BO3/BO5)
}

export function PlayerBattleCard({
  player,
  isHost,
  isReady,
  deck,
  isCurrentUser,
  isWaitingForPlayer = false,
  isWaitingForOpponent = false,
  onJoin,
  isJoining = false,
  hasSelectedDeck = false,
  deckChangedWarning = false,
}: PlayerBattleCardProps) {
  const { t } = useLanguage();

  // Gradient colors based on role
  const gradientClass = isHost
    ? 'from-amber-500/20 via-orange-500/10 to-transparent'
    : 'from-blue-500/20 via-indigo-500/10 to-transparent';

  const borderClass = isReady
    ? 'border-green-500/50'
    : isHost
      ? 'border-amber-500/30'
      : 'border-blue-500/30';

  // Glow animation removed per user request
  const glowClass = '';

  const roleColor = isHost ? 'text-amber-400' : 'text-blue-400';

  // Empty state - waiting for player
  if (isWaitingForPlayer && !player) {
    return (
      <div className="relative">
        <div
          className={`
            relative overflow-hidden rounded-2xl border-2 border-dashed border-gray-600
            bg-gray-800/50 backdrop-blur-sm p-6 min-h-[200px]
            flex flex-col items-center justify-center gap-4
            transition-all duration-300
          `}
        >
          <div className="p-4 rounded-full bg-gray-700/50">
            <Users className="w-8 h-8 text-gray-500" />
          </div>
          <p className="text-gray-400 text-center">
            {t.duel.room.waitingForOpponent}
          </p>
          {onJoin && (
            <button
              onClick={onJoin}
              disabled={isJoining}
              className="px-6 py-2.5 bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-medium rounded-lg
                hover:from-blue-600 hover:to-indigo-700 transition-all duration-300
                shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40
                disabled:opacity-50 disabled:cursor-not-allowed
                flex items-center gap-2"
            >
              {isJoining ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : null}
              {t.duel.room.joinAsPlayer}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="relative animate-pop-in">
      {/* Card with gradient background */}
      <div
        className={`
          relative overflow-hidden rounded-2xl border-2 ${borderClass}
          bg-gray-800/80 backdrop-blur-sm
          transition-all duration-300 ${glowClass}
        `}
      >
        {/* Gradient overlay */}
        <div className={`absolute inset-0 bg-gradient-to-br ${gradientClass} pointer-events-none`} />

        {/* Content */}
        <div className="relative p-5">
          {/* Header: Role + Status */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              {/* Avatar with role badge */}
              <div className="relative">
                <Avatar
                  src={player?.avatar}
                  username={getPlayerDisplayName(player, 'Player', t.duel.lobby.deletedUser)}
                  alt={getPlayerDisplayName(player, 'Player', t.duel.lobby.deletedUser)}
                  size="lg"
                  className={`ring-2 ${isHost ? 'ring-amber-500/50' : 'ring-blue-500/50'}`}
                />
                {/* Role badge */}
                <div className={`absolute -bottom-1 -right-1 p-1 rounded-full ${isHost ? 'bg-amber-500' : 'bg-blue-500'}`}>
                  {isHost ? (
                    <Crown className="w-3 h-3 text-white" />
                  ) : (
                    <Swords className="w-3 h-3 text-white" />
                  )}
                </div>
              </div>
              <div>
                <p className={`text-xs uppercase tracking-wider font-semibold ${roleColor}`}>
                  {isHost ? t.duel.room.host : t.duel.room.guest}
                </p>
                <p className={`text-white font-medium ${isDeletedUser(player) ? 'italic text-gray-400' : ''}`}>
                  {getPlayerDisplayName(player, 'Unknown', t.duel.lobby.deletedUser)}
                  {isCurrentUser && (
                    <span className="ml-1 text-gray-400 text-xs">({t.duel.room.you || 'you'})</span>
                  )}
                </p>
              </div>
            </div>

            {/* Ready indicator */}
            {isReady ? (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-green-500/20 border border-green-500/30">
                <Check className="w-4 h-4 text-green-400" />
                <span className="text-xs font-medium text-green-400">{t.duel.room.ready || 'Ready'}</span>
              </div>
            ) : deck ? (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gray-700/50">
                <Clock className="w-4 h-4 text-gray-400 animate-pulse" />
                <span className="text-xs text-gray-400">{t.duel.room.waiting || 'Waiting'}</span>
              </div>
            ) : null}
          </div>

          {/* Deck info */}
          <div className="mt-4 p-3 rounded-xl bg-gray-900/50 border border-gray-700/50">
            {deck && isCurrentUser ? (
              // Show deck details only for current user
              <div className="flex items-center gap-3">
                <ColorIcons colors={deck.colors} size="md" />
                <div className="flex-1 min-w-0">
                  <p className="text-white font-medium truncate">{deck.name}</p>
                  <p className="text-xs text-gray-400">{t.duel.room.deckSelected}</p>
                </div>
                <Check className="w-5 h-5 text-green-400 flex-shrink-0" />
              </div>
            ) : (deck || hasSelectedDeck) ? (
              // Hide deck details for opponent - only show that they selected a deck
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-gray-700/50 flex items-center justify-center">
                  <Check className="w-5 h-5 text-green-400" />
                </div>
                <p className="text-white font-medium">{t.duel.room.deckSelected}</p>
              </div>
            ) : isWaitingForOpponent ? (
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-gray-700/50 flex items-center justify-center">
                  <Users className="w-5 h-5 text-gray-500" />
                </div>
                <p className="text-gray-400">{t.duel.room.waitingForOpponent}</p>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-gray-700/50 flex items-center justify-center">
                  <Clock className="w-5 h-5 text-gray-500" />
                </div>
                <div>
                  <p className="text-gray-400">{t.duel.room.selectingDeck}</p>
                  <p className="text-xs text-gray-500">{t.duel.room.choosingDeck}</p>
                </div>
              </div>
            )}

            {/* Deck changed warning for BO3/BO5 */}
            {deckChangedWarning && (deck || hasSelectedDeck) && (
              <div className="mt-2 flex items-center gap-2 text-xs text-amber-400">
                <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                <span>{t.duel.room.deckChanged || 'Deck changed from previous game'}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
