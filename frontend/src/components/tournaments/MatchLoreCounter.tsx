import { useState, useEffect } from 'react';
import { Plus, Minus, Trophy, Zap, Hash, CheckCircle, Flag, Clock, RotateCcw } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { tournamentService } from '../../services/tournamentService';
import { Avatar } from '../common/Avatar';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { useTranslation } from '../../i18n/LanguageContext';
import loreIcon from '../../assets/icons/lore.png';

interface MatchLoreCounterProps {
  tournamentId: string;
  matchId: string;
  player1Id: string;
  currentUserId: string;
  player1Lore: number;
  player2Lore: number;
  player1Name: string;
  player2Name: string;
  player1Avatar?: string;
  player2Avatar?: string;
  roundNumber?: number;
  tableNumber?: number;
  matchStatus: string;
  onReportResult: () => void;
  onCallJudge: () => void;
  isBye?: boolean;
  roundStartedAt?: Date | null;
  roundDurationMinutes?: number | null;
  roundType?: string;
  eliminationRound?: string | null;
  timeExtensionMinutes?: number | null;
}

export function MatchLoreCounter({
  tournamentId,
  matchId,
  player1Id,
  currentUserId,
  player1Lore,
  player2Lore,
  player1Name,
  player2Name,
  player1Avatar,
  player2Avatar,
  roundNumber,
  tableNumber,
  onReportResult,
  onCallJudge,
  isBye = false,
  roundStartedAt,
  roundDurationMinutes,
  roundType,
  eliminationRound,
  timeExtensionMinutes,
}: MatchLoreCounterProps) {
  const t = useTranslation();
  const isPlayer1 = currentUserId === player1Id;

  // Use local state for immediate UI updates
  const [localMyLore, setLocalMyLore] = useState(isPlayer1 ? player1Lore : player2Lore);
  const [localOpponentLore, setLocalOpponentLore] = useState(isPlayer1 ? player2Lore : player1Lore);
  const [timeRemaining, setTimeRemaining] = useState<string>('');
  const [isTimeExpired, setIsTimeExpired] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  // Sync local state when props change (from WebSocket updates)
  useEffect(() => {
    setLocalMyLore(isPlayer1 ? player1Lore : player2Lore);
    setLocalOpponentLore(isPlayer1 ? player2Lore : player1Lore);
  }, [player1Lore, player2Lore, isPlayer1]);

  // Calculate time remaining for the round (including match time extension)
  useEffect(() => {
    // If no duration is set, don't show timer
    if (!roundDurationMinutes) {
      setTimeRemaining('');
      return;
    }

    // If round hasn't started yet, show duration
    if (!roundStartedAt) {
      setTimeRemaining(`${roundDurationMinutes} min`);
      setIsTimeExpired(false);
      return;
    }

    // Calculate total duration including match extension
    const totalDuration = roundDurationMinutes + (timeExtensionMinutes || 0);

    const calculateTimeRemaining = () => {
      const now = new Date();
      const startTime = new Date(roundStartedAt);
      const endTime = new Date(startTime.getTime() + totalDuration * 60 * 1000);
      const diff = endTime.getTime() - now.getTime();

      if (diff <= 0) {
        // Show negative time when expired
        const absDiff = Math.abs(diff);
        const minutes = Math.floor(absDiff / 60000);
        const seconds = Math.floor((absDiff % 60000) / 1000);
        setTimeRemaining(`-${minutes}:${seconds.toString().padStart(2, '0')}`);
        setIsTimeExpired(true);
        return;
      }

      setIsTimeExpired(false);
      const minutes = Math.floor(diff / 60000);
      const seconds = Math.floor((diff % 60000) / 1000);
      setTimeRemaining(`${minutes}:${seconds.toString().padStart(2, '0')}`);
    };

    calculateTimeRemaining();
    const interval = setInterval(calculateTimeRemaining, 1000);

    return () => clearInterval(interval);
  }, [roundStartedAt, roundDurationMinutes, timeExtensionMinutes]);

  const opponentName = isPlayer1 ? player2Name : player1Name;
  const myAvatar = isPlayer1 ? player1Avatar : player2Avatar;
  const opponentAvatar = isPlayer1 ? player2Avatar : player1Avatar;
  const myName = isPlayer1 ? player1Name : player2Name;

  // Mutation to update lore
  const updateLoreMutation = useMutation({
    mutationFn: (newLore: number) => {
      return tournamentService.updateMatchLore(tournamentId, matchId, newLore);
    },
    onSuccess: () => {
      // WebSocket will handle the real-time sync for both players
    },
    onError: (_err: any, previousLore: number) => {
      // Rollback local state on error
      setLocalMyLore(previousLore);
    },
  });

  const handleIncrement = () => {
    const newLore = localMyLore + 1;
    // Update local state immediately for instant UI feedback
    setLocalMyLore(newLore);
    updateLoreMutation.mutate(newLore);
  };

  const handleDecrement = () => {
    if (localMyLore > 0) {
      const newLore = localMyLore - 1;
      // Update local state immediately for instant UI feedback
      setLocalMyLore(newLore);
      updateLoreMutation.mutate(newLore);
    }
  };

  const handleReset = () => {
    setLocalMyLore(0);
    updateLoreMutation.mutate(0);
    setShowResetConfirm(false);
  };

  // Check if player should be suggested to report victory (20 lore is the standard win condition)
  const shouldSuggestVictory = localMyLore >= 20;

  // Calculate HP bar width (max 20 for standard game)
  const myLorePercent = Math.min((localMyLore / 20) * 100, 100);
  const opponentLorePercent = Math.min((localOpponentLore / 20) * 100, 100);

  return (
    <div className="relative overflow-hidden rounded-xl border border-purple-500/30 bg-gradient-to-br from-gray-900 via-purple-900/20 to-gray-900 shadow-2xl">
      {/* Animated background glow */}
      <div className="absolute inset-0 bg-gradient-to-r from-purple-500/10 via-pink-500/10 to-purple-500/10 animate-pulse" />

      {/* Header Section */}
      <div className="relative bg-gradient-to-r from-indigo-900/40 to-purple-900/40 p-4 border-b border-gray-700">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg">
              <Trophy className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">
                {roundNumber
                  ? roundType === 'ELIMINATION' && eliminationRound && t.tournaments.detail.eliminationRounds?.[eliminationRound as keyof typeof t.tournaments.detail.eliminationRounds]
                    ? `${t.tournaments.detail.currentMatch} - ${t.tournaments.detail.round} ${roundNumber} (${t.tournaments.detail.eliminationRounds[eliminationRound as keyof typeof t.tournaments.detail.eliminationRounds]})`
                    : t.tournaments.detail.currentMatchRound.replace('{round}', roundNumber.toString())
                  : t.tournaments.detail.currentMatch
                }
              </h3>
              {tableNumber && (
                <p className="text-sm text-gray-400 flex items-center gap-1">
                  <Hash size={14} />
                  {t.tournaments.detail.table} {tableNumber}
                </p>
              )}
            </div>
          </div>
          {/* Status Badge & Timer Badge */}
          <div className="flex items-center gap-2">
            <div className="px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wide bg-green-600 text-white">
              {t.tournaments.detail.inProgress}
            </div>
            {timeRemaining && (
              <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full shadow-lg ${
                isTimeExpired
                  ? 'bg-red-600 text-white animate-pulse'
                  : 'bg-blue-600 text-white'
              }`}>
                <Clock size={14} />
                <span className="text-xs font-bold tracking-wider">{timeRemaining}</span>
              </div>
            )}
            {/* Time extension badge */}
            {timeExtensionMinutes && timeExtensionMinutes > 0 && (
              <div className="flex items-center gap-1 px-2 py-1 bg-purple-600 text-white rounded-full shadow-lg">
                <Clock size={12} />
                <span className="text-xs font-bold">+{timeExtensionMinutes}min</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="relative p-6 space-y-6">

        {/* Error message */}
        {updateLoreMutation.isError && (
          <div className="p-3 bg-red-900/40 border border-red-500 rounded-lg text-sm text-red-200 backdrop-blur-sm animate-fade-in">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4" />
              <span>{t.tournaments.detail.error}: {(updateLoreMutation.error as any)?.response?.data?.error || (updateLoreMutation.error as any)?.message || t.tournaments.detail.unknownError}</span>
            </div>
          </div>
        )}

        {/* VS Layout - Main Battle Display */}
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-4 items-center">
          {/* Player 1 (You) */}
          <div className="relative group">
            <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/20 to-blue-500/20 rounded-xl blur-xl transition-all duration-300" />
            <div className="relative bg-gradient-to-br from-cyan-900/40 to-blue-900/40 border-2 border-cyan-500/50 rounded-xl p-4 backdrop-blur-sm transition-all duration-300">
              {/* Player Info */}
              <div className="flex items-center gap-3 mb-4">
                <Avatar
                  src={myAvatar}
                  alt={myName}
                  size="md"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-cyan-300 font-semibold uppercase tracking-wide">{t.tournaments.detail.you}</p>
                  <p className="text-sm text-white font-medium truncate">{myName}</p>
                </div>
              </div>

              {/* Lore Display with HP Bar Style */}
              <div className="space-y-2 mb-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <img src={loreIcon} alt="Lore" className="w-4 h-4" />
                    <span className="text-xs text-cyan-300 font-semibold uppercase tracking-wide">Lore</span>
                  </div>
                  <span className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-400">
                    {localMyLore}
                  </span>
                </div>
                {/* HP Bar */}
                <div className="relative h-3 bg-gray-800 rounded-full overflow-hidden border border-cyan-500/30">
                  <div
                    className="absolute inset-y-0 left-0 bg-gradient-to-r from-cyan-500 to-blue-500 transition-all duration-500 ease-out shadow-lg shadow-cyan-500/50"
                    style={{ width: `${myLorePercent}%` }}
                  />
                  {/* Animated shine effect */}
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
                </div>
                <p className="text-xs text-gray-400 text-right">{localMyLore}/20</p>
              </div>

              {/* Controls */}
              <div className="flex gap-2">
                <button
                  onClick={() => setShowResetConfirm(true)}
                  disabled={localMyLore === 0}
                  className="flex items-center justify-center px-3 py-2.5 bg-gradient-to-br from-gray-700 to-gray-800 hover:from-gray-600 hover:to-gray-700 disabled:from-gray-800 disabled:to-gray-900 disabled:cursor-not-allowed disabled:opacity-50 text-white rounded-lg font-bold transition-all duration-200 shadow-lg hover:shadow-gray-500/30 border border-gray-600 hover:border-gray-500/50"
                  title={t.tournaments.detail.resetLore}
                >
                  <RotateCcw size={18} />
                </button>
                <button
                  onClick={handleDecrement}
                  disabled={localMyLore === 0}
                  className="flex-1 flex items-center justify-center px-4 py-2.5 bg-gradient-to-br from-gray-700 to-gray-800 hover:from-gray-600 hover:to-gray-700 disabled:from-gray-800 disabled:to-gray-900 disabled:cursor-not-allowed disabled:opacity-50 text-white rounded-lg font-bold transition-all duration-200 shadow-lg hover:shadow-cyan-500/30 border border-gray-600 hover:border-cyan-500/50"
                >
                  <Minus size={20} />
                </button>
                <button
                  onClick={handleIncrement}
                  className="flex-1 flex items-center justify-center px-4 py-2.5 bg-gradient-to-br from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white rounded-lg font-bold transition-all duration-200 shadow-lg hover:shadow-cyan-500/50"
                >
                  <Plus size={20} />
                </button>
              </div>

              {/* Victory suggestion */}
              {shouldSuggestVictory && (
                <div className="mt-3 p-3 bg-gradient-to-r from-green-900/50 to-emerald-900/50 border border-green-500 rounded-lg text-xs text-green-200 backdrop-blur-sm animate-pulse shadow-lg shadow-green-500/30">
                  <div className="flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-yellow-400" />
                    <span className="font-semibold">{t.tournaments.detail.victoryPossible}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* VS Divider */}
          <div className="hidden md:flex items-center justify-center">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-purple-500 to-pink-500 blur-xl animate-pulse" />
              <div className="relative w-16 h-16 rounded-full bg-gradient-to-br from-purple-600 via-pink-600 to-orange-600 flex items-center justify-center shadow-2xl border-2 border-white/20 animate-bounce-slow">
                <span className="text-2xl font-black text-white drop-shadow-lg">VS</span>
              </div>
            </div>
          </div>

          {/* Mobile VS Divider */}
          <div className="md:hidden flex items-center justify-center py-2">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-600 via-pink-600 to-orange-600 flex items-center justify-center shadow-lg border border-white/20">
              <span className="text-lg font-black text-white">VS</span>
            </div>
          </div>

          {/* Player 2 (Opponent) - Read Only */}
          <div className="relative group">
            <div className="absolute inset-0 bg-gradient-to-r from-orange-500/20 to-red-500/20 rounded-xl blur-xl transition-all duration-300" />
            <div className="relative bg-gradient-to-br from-orange-900/40 to-red-900/40 border-2 border-orange-500/50 rounded-xl p-4 backdrop-blur-sm transition-all duration-300">
              {/* Player Info */}
              <div className="flex items-center gap-3 mb-4">
                <Avatar
                  src={opponentAvatar}
                  alt={opponentName}
                  size="md"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-orange-300 font-semibold uppercase tracking-wide">{t.tournaments.detail.opponent}</p>
                  <p className="text-sm text-white font-medium truncate">{opponentName}</p>
                </div>
              </div>

              {/* Lore Display with HP Bar Style */}
              <div className="space-y-2 mb-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <img src={loreIcon} alt="Lore" className="w-4 h-4" />
                    <span className="text-xs text-orange-300 font-semibold uppercase tracking-wide">Lore</span>
                  </div>
                  <span className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-red-400">
                    {localOpponentLore}
                  </span>
                </div>
                {/* HP Bar */}
                <div className="relative h-3 bg-gray-800 rounded-full overflow-hidden border border-orange-500/30">
                  <div
                    className="absolute inset-y-0 left-0 bg-gradient-to-r from-orange-500 to-red-500 transition-all duration-500 ease-out shadow-lg shadow-orange-500/50"
                    style={{ width: `${opponentLorePercent}%` }}
                  />
                  {/* Animated shine effect */}
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
                </div>
                <p className="text-xs text-gray-400 text-right">{localOpponentLore}/20</p>
              </div>

              {/* Read-only indicator */}
              <div className="flex items-center justify-center py-2.5 bg-gray-800/50 rounded-lg border border-gray-700">
                <span className="text-xs text-gray-400 font-medium">{t.tournaments.detail.updatedByOpponent}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Section - Action Buttons */}
      {!isBye && (
        <div className="relative p-4 bg-gray-800/50 border-t border-gray-700">
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={onReportResult}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-br from-green-600 to-green-700 hover:from-green-500 hover:to-green-600 text-white rounded-lg font-bold transition-all duration-200 shadow-lg"
            >
              <CheckCircle size={18} />
              <span>{t.tournaments.detail.reportResult}</span>
            </button>
            <button
              onClick={onCallJudge}
              className="flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-br from-orange-600 to-orange-700 hover:from-orange-500 hover:to-orange-600 text-white rounded-lg font-bold transition-all duration-200 shadow-lg"
            >
              <Flag size={18} />
              <span>{t.tournaments.detail.callJudge}</span>
            </button>
          </div>
        </div>
      )}

      {/* Reset Lore Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showResetConfirm}
        onClose={() => setShowResetConfirm(false)}
        onConfirm={handleReset}
        title={t.tournaments.detail.resetLore}
        message={t.tournaments.detail.confirmResetLore}
        confirmLabel={t.common.confirm}
        cancelLabel={t.common.cancel}
        variant="danger"
      />
    </div>
  );
}
