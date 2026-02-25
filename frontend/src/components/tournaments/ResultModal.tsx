import { useState, useMemo } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X, UserX, AlertTriangle, Clock, ChevronDown, ChevronUp } from 'lucide-react';
import { tournamentService } from '../../services/tournamentService';
import { useToast } from '../../contexts/ToastContext';
import { useAuth } from '../../contexts/AuthContext';
import { useTranslation } from '../../i18n/LanguageContext';
import { Avatar } from '../common/Avatar';
import type { TournamentMatch, Tournament } from '../../types/tournament.types';
import { MatchResultType, RoundType, TournamentRole } from '../../types/tournament.types';

interface ResultModalProps {
  match: TournamentMatch;
  tournament: Tournament;
  openInOverrideMode?: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

type BestOfFormat = 'BO1' | 'BO3' | 'BO5';

export function ResultModal({ match, tournament, openInOverrideMode = false, onClose, onSuccess }: ResultModalProps) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { user } = useAuth();
  const t = useTranslation();

  // Get user's participant ID for this tournament (player1Id/player2Id are now participantIds)
  const myParticipantId = tournament.userParticipation?.id;

  // Determine match format based on round type
  const getMatchFormat = (): BestOfFormat => {
    const isEliminationRound = match.round?.roundType === RoundType.ELIMINATION;
    if (isEliminationRound && tournament.topCutMatchFormat) {
      return tournament.topCutMatchFormat as BestOfFormat;
    }
    return tournament.matchFormat as BestOfFormat;
  };

  const [activeTab] = useState<BestOfFormat>(getMatchFormat());
  const [isOverride, setIsOverride] = useState(openInOverrideMode);
  const [overrideReason, setOverrideReason] = useState('');
  const [showForfeit, setShowForfeit] = useState(false);

  // Game winners for each format (null = not played/selected yet, 'DRAW' = draw)
  const [bo1Games, setBo1Games] = useState<(string | null)[]>([null]);
  const [bo3Games, setBo3Games] = useState<(string | null)[]>([null, null, null]);
  const [bo5Games, setBo5Games] = useState<(string | null)[]>([null, null, null, null, null]);

  // Check if user can override results (Creator, Admin Staff, Head Judge, LH Admin only - NOT regular judges)
  const userStaffEntry = tournament.staff?.find(s => s.userId === user?.id);
  const canOverride = user && (
    tournament.creatorId === user.id ||
    userStaffEntry?.roles?.includes(TournamentRole.ADMIN) ||
    userStaffEntry?.roles?.includes(TournamentRole.HEAD_JUDGE) ||
    user.role === 'ADMIN'
  );

  // Check if match already has a result (for override)
  const hasExistingResult = match.status === 'COMPLETED';

  // Check if match can be overridden (backend determines this based on tournament type and next round status)
  const canBeOverridden = match.canBeOverridden;

  // Determine if user is an arbiter (creator, any staff member, or LH admin)
  const isArbiter = user && (
    tournament.creatorId === user.id ||
    !!userStaffEntry ||
    user.role === 'ADMIN'
  );

  // Calculate if timer is expired
  const isTimerExpired = useMemo(() => {
    if (!match.round?.startedAt || !tournament.roundDurationMinutes) return false;
    const startTime = new Date(match.round.startedAt).getTime();
    const extensionMinutes = match.timeExtensionMinutes || 0;
    const timerAdjustment = match.round.timerAdjustmentMinutes || 0;
    const totalDuration = (tournament.roundDurationMinutes + timerAdjustment + extensionMinutes) * 60 * 1000;
    return Date.now() > startTime + totalDuration;
  }, [match.round?.startedAt, match.round?.timerAdjustmentMinutes, match.timeExtensionMinutes, tournament.roundDurationMinutes]);

  /**
   * Validate match result according to Lorcana rules
   */
  const validateMatchResult = (
    format: BestOfFormat,
    wins: number,
    losses: number,
    draws: number
  ): { valid: boolean; error?: string } => {
    const maxGames = format === 'BO1' ? 1 : format === 'BO3' ? 3 : 5;
    const winsRequired = format === 'BO1' ? 1 : format === 'BO3' ? 2 : 3;
    const totalGames = wins + losses + draws;
    const isEliminationRound = match.round?.roundType === RoundType.ELIMINATION;

    // 1. Check max games
    if (totalGames > maxGames) {
      return { valid: false, error: 'tooManyGames' };
    }

    // 2. Check only one draw allowed (except intentional draw 0-0-N)
    const isIntentionalDraw = wins === 0 && losses === 0 && draws === maxGames;
    if (draws > 1 && !isIntentionalDraw) {
      return { valid: false, error: 'onlyOneDrawAllowed' };
    }

    // 3. If a player reached required wins, no draw possible after
    if (wins >= winsRequired && draws > 0) {
      return { valid: false, error: 'noDrawAfterWin' };
    }
    if (losses >= winsRequired && draws > 0) {
      return { valid: false, error: 'noDrawAfterWin' };
    }

    // 4. If wins exceed required, invalid
    if (wins > winsRequired || losses > winsRequired) {
      return { valid: false, error: 'winsExceedRequired' };
    }

    // 5. Incomplete match (no winner yet)
    const isMatchComplete = wins >= winsRequired || losses >= winsRequired || isIntentionalDraw;
    if (!isMatchComplete) {
      // In elimination, draw is not allowed (except intentional)
      if (isEliminationRound && draws > 0 && !isIntentionalDraw) {
        return { valid: false, error: 'noDrawInElimination' };
      }
      // Incomplete match only allowed if timer expired or arbiter
      if (!isTimerExpired && !isArbiter) {
        return { valid: false, error: 'matchIncomplete' };
      }
    }

    return { valid: true };
  };

  // Get validation error message for current score
  const getValidationMessage = (wins: number, losses: number, draws: number): string | null => {
    const validation = validateMatchResult(activeTab, wins, losses, draws);
    if (validation.valid) return null;

    const winsRequired = activeTab === 'BO1' ? 1 : activeTab === 'BO3' ? 2 : 3;

    switch (validation.error) {
      case 'tooManyGames':
        return t.tournaments.resultModal.validation?.tooManyGames || 'Trop de parties jouées';
      case 'winsExceedRequired':
        return (t.tournaments.resultModal.validation?.winsExceedRequired || '{wins} victoires suffisent').replace('{wins}', String(winsRequired));
      case 'noDrawAfterWin':
        return t.tournaments.resultModal.validation?.noDrawAfterWin || 'Résultat incorrect';
      case 'onlyOneDrawAllowed':
        return t.tournaments.resultModal.validation?.onlyOneDrawAllowed || 'Une seule égalité possible par match';
      case 'matchIncomplete':
        return t.tournaments.resultModal.validation?.matchIncomplete || 'Match incomplet - timer non expiré';
      case 'noDrawInElimination':
        return t.tournaments.resultModal.validation?.noDrawInElimination || 'Pas de draw en ronde éliminatoire';
      default:
        return null;
    }
  };

  const reportMutation = useMutation({
    mutationFn: ({ resultType, winnerId }: { resultType: MatchResultType; winnerId: string | null }) =>
      tournamentService.reportResult(tournament.id, match.id, { resultType, winnerId }),
    onSuccess: () => {
      showToast(t.tournaments.resultModal.successReport, 'success');
      queryClient.invalidateQueries({ queryKey: ['tournament', tournament.id] });
      queryClient.invalidateQueries({ queryKey: ['matches', tournament.id] });
      queryClient.invalidateQueries({ queryKey: ['standings', tournament.id] });
      onSuccess();
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || t.tournaments.resultModal.errorReport, 'error');
    },
  });

  const overrideMutation = useMutation({
    mutationFn: ({ resultType, winnerId }: { resultType: MatchResultType; winnerId: string | null }) =>
      tournamentService.overrideResult(tournament.id, match.id, {
        resultType,
        winnerId,
        reason: overrideReason || undefined,
      }),
    onSuccess: () => {
      showToast(t.tournaments.resultModal.successEdit, 'success');
      queryClient.invalidateQueries({ queryKey: ['tournament', tournament.id] });
      queryClient.invalidateQueries({ queryKey: ['matches', tournament.id] });
      queryClient.invalidateQueries({ queryKey: ['standings', tournament.id] });
      onSuccess();
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || t.tournaments.resultModal.errorEdit, 'error');
    },
  });

  const calculateResult = (games: (string | null)[]): { resultType: MatchResultType | null; winnerId: string | null } => {
    const player1Wins = games.filter(g => g === match.player1Id).length;
    const player2Wins = games.filter(g => g === match.player2Id).length;
    const draws = games.filter(g => g === 'DRAW').length;

    let resultType: MatchResultType | null = null;
    let winnerId: string | null = null;

    const isEliminationRound = match.round?.roundType === RoundType.ELIMINATION;

    if (activeTab === 'BO1') {
      if (player1Wins === 1) {
        resultType = MatchResultType.WIN_1_0;
        winnerId = match.player1Id;
      } else if (player2Wins === 1) {
        resultType = MatchResultType.WIN_1_0;
        winnerId = match.player2Id;
      } else if (draws === 1 && !isEliminationRound) {
        // BO1 avec draw = match nul (non autorisé en élimination)
        resultType = MatchResultType.DRAW;
        winnerId = null;
      }
    } else if (activeTab === 'BO3') {
      // Résultats complets
      if (player1Wins === 2 && player2Wins === 0) {
        resultType = MatchResultType.WIN_2_0;
        winnerId = match.player1Id;
      } else if (player1Wins === 2 && player2Wins === 1) {
        resultType = MatchResultType.WIN_2_1;
        winnerId = match.player1Id;
      } else if (player2Wins === 2 && player1Wins === 0) {
        resultType = MatchResultType.WIN_2_0;
        winnerId = match.player2Id;
      } else if (player2Wins === 2 && player1Wins === 1) {
        resultType = MatchResultType.WIN_2_1;
        winnerId = match.player2Id;
      // Résultats incomplets (timer expiré ou arbitre)
      } else if (player1Wins === 1 && player2Wins === 0 && draws === 0) {
        // 1-0 incomplet
        resultType = MatchResultType.WIN_1_0_INCOMPLETE;
        winnerId = match.player1Id;
      } else if (player2Wins === 1 && player1Wins === 0 && draws === 0) {
        // 0-1 incomplet
        resultType = MatchResultType.WIN_1_0_INCOMPLETE;
        winnerId = match.player2Id;
      } else if (player1Wins === 1 && player2Wins === 0 && draws === 1) {
        // 1-0-1 incomplet
        resultType = MatchResultType.WIN_1_0_INCOMPLETE;
        winnerId = match.player1Id;
      } else if (player2Wins === 1 && player1Wins === 0 && draws === 1) {
        // 0-1-1 incomplet
        resultType = MatchResultType.WIN_1_0_INCOMPLETE;
        winnerId = match.player2Id;
      } else if (player1Wins === 1 && player2Wins === 1 && draws === 0 && !isEliminationRound && (isTimerExpired || isArbiter)) {
        // 1-1-0 = égalité incomplet (non autorisé en élimination, nécessite timer expiré ou arbitre)
        resultType = MatchResultType.WIN_1_1_INCOMPLETE;
        winnerId = null;
      } else if (player1Wins === 1 && player2Wins === 1 && draws === 1 && !isEliminationRound) {
        // 1-1-1 = égalité (non autorisé en élimination)
        resultType = MatchResultType.WIN_1_1_DRAW;
        winnerId = null;
      } else if (player1Wins === 0 && player2Wins === 0 && draws === 3 && !isEliminationRound) {
        // 0-0-3 = draw intentionnel (non autorisé en élimination)
        resultType = MatchResultType.DRAW;
        winnerId = null;
      }
    } else if (activeTab === 'BO5') {
      // Résultats complets
      if (player1Wins === 3 && player2Wins === 0) {
        resultType = MatchResultType.WIN_3_0;
        winnerId = match.player1Id;
      } else if (player1Wins === 3 && player2Wins === 1) {
        resultType = MatchResultType.WIN_3_1;
        winnerId = match.player1Id;
      } else if (player1Wins === 3 && player2Wins === 2) {
        resultType = MatchResultType.WIN_3_2;
        winnerId = match.player1Id;
      } else if (player2Wins === 3 && player1Wins === 0) {
        resultType = MatchResultType.WIN_3_0;
        winnerId = match.player2Id;
      } else if (player2Wins === 3 && player1Wins === 1) {
        resultType = MatchResultType.WIN_3_1;
        winnerId = match.player2Id;
      } else if (player2Wins === 3 && player1Wins === 2) {
        resultType = MatchResultType.WIN_3_2;
        winnerId = match.player2Id;
      // Résultats incomplets (timer expiré ou arbitre)
      } else if (player1Wins === 1 && player2Wins === 0 && draws === 0) {
        // 1-0 incomplet BO5
        resultType = MatchResultType.WIN_1_0_INCOMPLETE_BO5;
        winnerId = match.player1Id;
      } else if (player2Wins === 1 && player1Wins === 0 && draws === 0) {
        // 0-1 incomplet BO5
        resultType = MatchResultType.WIN_1_0_INCOMPLETE_BO5;
        winnerId = match.player2Id;
      } else if (player1Wins === 2 && player2Wins === 0 && draws === 0) {
        // 2-0 incomplet BO5
        resultType = MatchResultType.WIN_2_0_INCOMPLETE;
        winnerId = match.player1Id;
      } else if (player2Wins === 2 && player1Wins === 0 && draws === 0) {
        // 0-2 incomplet BO5
        resultType = MatchResultType.WIN_2_0_INCOMPLETE;
        winnerId = match.player2Id;
      } else if (player1Wins === 2 && player2Wins === 1 && draws === 0) {
        // 2-1 incomplet BO5
        resultType = MatchResultType.WIN_2_1_INCOMPLETE;
        winnerId = match.player1Id;
      } else if (player2Wins === 2 && player1Wins === 1 && draws === 0) {
        // 1-2 incomplet BO5
        resultType = MatchResultType.WIN_2_1_INCOMPLETE;
        winnerId = match.player2Id;
      } else if (player1Wins === 1 && player2Wins === 0 && draws === 1) {
        // 1-0-1 incomplet BO5
        resultType = MatchResultType.WIN_1_0_INCOMPLETE_BO5;
        winnerId = match.player1Id;
      } else if (player2Wins === 1 && player1Wins === 0 && draws === 1) {
        // 0-1-1 incomplet BO5
        resultType = MatchResultType.WIN_1_0_INCOMPLETE_BO5;
        winnerId = match.player2Id;
      } else if (player1Wins === 2 && player2Wins === 0 && draws === 1) {
        // 2-0-1 incomplet BO5
        resultType = MatchResultType.WIN_2_0_INCOMPLETE;
        winnerId = match.player1Id;
      } else if (player2Wins === 2 && player1Wins === 0 && draws === 1) {
        // 0-2-1 incomplet BO5
        resultType = MatchResultType.WIN_2_0_INCOMPLETE;
        winnerId = match.player2Id;
      } else if (player1Wins === 2 && player2Wins === 1 && draws === 1) {
        // 2-1-1 incomplet BO5
        resultType = MatchResultType.WIN_2_1_INCOMPLETE;
        winnerId = match.player1Id;
      } else if (player2Wins === 2 && player1Wins === 1 && draws === 1) {
        // 1-2-1 incomplet BO5
        resultType = MatchResultType.WIN_2_1_INCOMPLETE;
        winnerId = match.player2Id;
      } else if (player1Wins === 2 && player2Wins === 2 && draws === 1 && !isEliminationRound) {
        // 2-2-1 = égalité (non autorisé en élimination)
        resultType = MatchResultType.WIN_2_2_DRAW;
        winnerId = null;
      } else if (player1Wins === 0 && player2Wins === 0 && draws === 5 && !isEliminationRound) {
        // 0-0-5 = draw intentionnel (non autorisé en élimination)
        resultType = MatchResultType.DRAW;
        winnerId = null;
      }
    }

    return { resultType, winnerId };
  };

  const getCurrentGames = () => {
    switch (activeTab) {
      case 'BO1': return bo1Games;
      case 'BO3': return bo3Games;
      case 'BO5': return bo5Games;
    }
  };

  const setGameWinner = (gameIndex: number, playerId: string | 'DRAW') => {
    const currentGames = getCurrentGames();
    const newGames = [...currentGames];

    // Toggle: si on clique sur le même choix, on désélectionne
    if (newGames[gameIndex] === playerId) {
      newGames[gameIndex] = null;
    } else {
      newGames[gameIndex] = playerId;
    }

    switch (activeTab) {
      case 'BO1': setBo1Games(newGames); break;
      case 'BO3': setBo3Games(newGames); break;
      case 'BO5': setBo5Games(newGames); break;
    }
  };

  const isSubmitDisabled = () => {
    const games = getCurrentGames();
    const selectedGames = games.filter(g => g !== null).length;
    const player1Wins = games.filter(g => g === match.player1Id).length;
    const player2Wins = games.filter(g => g === match.player2Id).length;
    const draws = games.filter(g => g === 'DRAW').length;

    // No game selected yet
    if (selectedGames === 0) return true;

    // Use the validation function
    const validation = validateMatchResult(activeTab, player1Wins, player2Wins, draws);
    return !validation.valid;
  };

  // Get current validation error for display
  const currentValidationError = useMemo(() => {
    const games = getCurrentGames();
    const player1Wins = games.filter(g => g === match.player1Id).length;
    const player2Wins = games.filter(g => g === match.player2Id).length;
    const draws = games.filter(g => g === 'DRAW').length;
    const selectedGames = games.filter(g => g !== null).length;

    if (selectedGames === 0) return null;

    return getValidationMessage(player1Wins, player2Wins, draws);
  }, [bo1Games, bo3Games, bo5Games, activeTab, isTimerExpired, isArbiter]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (isOverride && !overrideReason.trim()) {
      showToast(t.tournaments.resultModal.errorReasonRequired, 'error');
      return;
    }

    const games = getCurrentGames();
    const { resultType, winnerId } = calculateResult(games);

    if (!resultType) {
      showToast(t.tournaments.resultModal.errorInvalidResult, 'error');
      return;
    }

    if (isOverride) {
      overrideMutation.mutate({ resultType, winnerId });
    } else {
      reportMutation.mutate({ resultType, winnerId });
    }
  };

  const handleForfeit = (forfeitingPlayerId: string | null) => {
    // Déterminer le gagnant (l'adversaire du joueur qui fait forfait)
    const winnerId = forfeitingPlayerId === match.player1Id ? match.player2Id : match.player1Id;

    // Utiliser WIN_BY_FORFEIT pour les forfaits
    const resultType = MatchResultType.WIN_BY_FORFEIT;

    // Soumettre le résultat
    if (isOverride) {
      overrideMutation.mutate({ resultType, winnerId });
    } else {
      reportMutation.mutate({ resultType, winnerId });
    }
  };

  const renderGameSelector = () => {
    const games = getCurrentGames();
    const numGames = activeTab === 'BO1' ? 1 : activeTab === 'BO3' ? 3 : 5;
    const player1Wins = games.filter(g => g === match.player1Id).length;
    const player2Wins = games.filter(g => g === match.player2Id).length;
    const draws = games.filter(g => g === 'DRAW').length;

    const player1Name = match.player1?.username || match.player1?.discordUsername || 'P1';
    const player2Name = match.player2?.username || match.player2?.discordUsername || 'P2';
    const truncateName = (name: string, max: number = 10) => name.length > max ? name.slice(0, max) + '…' : name;

    return (
      <div className="space-y-3">
        {/* Score display */}
        <div className="text-center py-2 bg-gray-800 rounded-lg">
          <p className="text-xs text-gray-400 mb-1">{t.tournaments.resultModal.selectWinner}</p>
          <p className="text-xl font-bold text-white">
            {player1Wins} - {player2Wins}{draws > 0 && ` - ${draws}`}
          </p>
        </div>

        {/* Compact game selectors */}
        <div className="space-y-2">
          {Array.from({ length: numGames }).map((_, index) => (
            <div key={index} className="flex items-center gap-2 bg-gray-800/50 rounded-lg p-2">
              {/* Game number */}
              <span className="text-xs text-gray-500 w-12 flex-shrink-0">
                {t.tournaments.resultModal.game.replace('{number}', String(index + 1))}
              </span>

              {/* Player 1 Button */}
              <button
                type="button"
                onClick={() => match.player1Id && setGameWinner(index, match.player1Id)}
                className={`flex-1 flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg border-2 transition-all ${
                  games[index] === match.player1Id
                    ? 'bg-green-900/40 border-green-500'
                    : 'bg-gray-700/50 border-gray-600 hover:border-gray-500'
                }`}
              >
                <Avatar
                  src={match.player1?.avatar || null}
                  alt={player1Name}
                  size="sm"
                />
                <span className={`text-xs font-medium truncate ${
                  games[index] === match.player1Id ? 'text-green-300' : 'text-white'
                }`}>
                  {truncateName(player1Name)}
                </span>
                {match.player1Id === myParticipantId && (
                  <span className="text-[10px] text-purple-400">{t.tournaments.resultModal.you}</span>
                )}
              </button>

              {/* Draw Button */}
              <button
                type="button"
                onClick={() => setGameWinner(index, 'DRAW')}
                className={`w-10 flex items-center justify-center rounded-lg border-2 transition-all ${
                  games[index] === 'DRAW'
                    ? 'bg-yellow-900/40 border-yellow-500'
                    : 'bg-gray-700/50 border-gray-600 hover:border-gray-500'
                }`}
              >
                <span className={`text-sm font-bold ${
                  games[index] === 'DRAW' ? 'text-yellow-300' : 'text-gray-400'
                }`}>
                  =
                </span>
              </button>

              {/* Player 2 Button */}
              <button
                type="button"
                onClick={() => match.player2Id && setGameWinner(index, match.player2Id)}
                className={`flex-1 flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg border-2 transition-all ${
                  games[index] === match.player2Id
                    ? 'bg-green-900/40 border-green-500'
                    : 'bg-gray-700/50 border-gray-600 hover:border-gray-500'
                }`}
              >
                <Avatar
                  src={match.player2?.avatar || null}
                  alt={player2Name}
                  size="sm"
                />
                <span className={`text-xs font-medium truncate ${
                  games[index] === match.player2Id ? 'text-green-300' : 'text-white'
                }`}>
                  {truncateName(player2Name)}
                </span>
                {match.player2Id === myParticipantId && (
                  <span className="text-[10px] text-purple-400">{t.tournaments.resultModal.you}</span>
                )}
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
      <div className="bg-gray-900 rounded-xl max-w-xl w-full max-h-[90vh] overflow-y-auto border border-gray-700">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-800">
          <div>
            <h2 className="text-xl font-bold text-white">
              {hasExistingResult && canOverride ? t.tournaments.resultModal.editResult : t.tournaments.resultModal.reportResult}
            </h2>
            <p className="text-gray-400 text-sm">
              {t.tournaments.resultModal.table} {match.tableNumber || '-'} • {activeTab}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* VS Header */}
        <div className="px-4 py-3 border-b border-gray-800 bg-gray-800/30">
          <div className="flex items-center justify-center gap-4">
            {/* Player 1 */}
            <div className="flex items-center gap-2">
              <Avatar
                src={match.player1?.avatar || null}
                alt={match.player1?.username || match.player1?.discordUsername || 'Player 1'}
                size="sm"
              />
              <div className="text-right">
                <p className="text-white font-medium text-sm">
                  {match.player1?.username || match.player1?.discordUsername}
                </p>
                {match.player1Id === myParticipantId && (
                  <span className="text-xs text-purple-400">{t.tournaments.resultModal.you}</span>
                )}
              </div>
            </div>

            {/* VS */}
            <div className="px-3 py-1 bg-gray-700 rounded-full">
              <span className="text-xs font-bold text-gray-300">VS</span>
            </div>

            {/* Player 2 */}
            <div className="flex items-center gap-2">
              <div className="text-left">
                <p className="text-white font-medium text-sm">
                  {match.player2?.username || match.player2?.discordUsername}
                </p>
                {match.player2Id === myParticipantId && (
                  <span className="text-xs text-purple-400">{t.tournaments.resultModal.you}</span>
                )}
              </div>
              <Avatar
                src={match.player2?.avatar || null}
                alt={match.player2?.username || match.player2?.discordUsername || 'Player 2'}
                size="sm"
              />
            </div>
          </div>
        </div>

        {/* Current Result */}
        {hasExistingResult && (
          <div className="px-4 py-2 border-b border-gray-800 bg-amber-900/10">
            <p className="text-xs text-gray-400">
              {t.tournaments.resultModal.currentResult}: <span className="text-white font-medium">{match.resultType}</span>
              {match.winner && match.resultType !== MatchResultType.DRAW && (
                <span className="text-gray-400"> • {t.tournaments.resultModal.winner || 'Gagnant'}: <span className="text-white">{match.winner.username || match.winner.discordUsername}</span></span>
              )}
            </p>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {/* Override Toggle (for judges/TO/creator only) - Only show if NOT opened directly from Override button */}
          {canOverride && hasExistingResult && canBeOverridden && !openInOverrideMode && (
            <div className="bg-amber-900/20 border border-amber-700 rounded-lg p-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isOverride}
                  onChange={(e) => setIsOverride(e.target.checked)}
                  className="w-4 h-4 rounded border-gray-600 bg-gray-800 text-indigo-600 focus:ring-indigo-500 focus:ring-offset-gray-900"
                />
                <span className="text-white text-sm font-medium">{t.tournaments.resultModal.overrideCheckbox}</span>
              </label>
            </div>
          )}

          {/* Elimination Round Warning */}
          {match.round?.roundType === RoundType.ELIMINATION && (
            <div className="bg-amber-900/20 border border-amber-700 rounded-lg p-2 flex items-center gap-2">
              <AlertTriangle size={16} className="text-amber-400 flex-shrink-0" />
              <p className="text-amber-300 text-xs">{t.tournaments.resultModal.eliminationWarning}</p>
            </div>
          )}

          {/* Timer Status Info */}
          {!isArbiter && match.round?.startedAt && (
            <div className={`rounded-lg p-2 text-xs flex items-center gap-2 mb-8 ${isTimerExpired ? 'bg-green-900/20 border border-green-700 text-green-300' : 'bg-gray-800 text-gray-400'}`}>
              <Clock size={14} />
              {isTimerExpired
                ? (t.tournaments.resultModal.validation?.timerExpired || 'Timer expiré')
                : (t.tournaments.resultModal.validation?.timerRunning || 'Timer en cours')
              }
            </div>
          )}

          {/* Game Results */}
          {renderGameSelector()}

          {/* Validation Error Message - Fixed height to prevent layout shift */}
          <div className={`rounded-lg p-2 flex items-center gap-2 min-h-[36px] transition-all ${
            currentValidationError
              ? 'bg-red-900/20 border border-red-700'
              : 'bg-transparent border border-transparent'
          }`}>
            {currentValidationError && (
              <>
                <AlertTriangle size={16} className="text-red-400 flex-shrink-0" />
                <p className="text-red-300 text-xs">{currentValidationError}</p>
              </>
            )}
          </div>

          {/* Forfeit Section - Collapsible */}
          <div className="border-t border-gray-700 pt-3">
            <button
              type="button"
              onClick={() => setShowForfeit(!showForfeit)}
              className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors w-full"
            >
              {showForfeit ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              <UserX size={16} />
              <span>{t.tournaments.resultModal.declareForfeit}</span>
            </button>

            {showForfeit && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleForfeit(match.player1Id)}
                  disabled={reportMutation.isPending || overrideMutation.isPending}
                  className="flex items-center gap-2 p-2 bg-red-900/20 border border-red-700 rounded-lg hover:bg-red-900/40 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Avatar
                    src={match.player1?.avatar || null}
                    alt={match.player1?.username || match.player1?.discordUsername || 'Player 1'}
                    size="sm"
                  />
                  <span className="text-white text-xs font-medium truncate flex-1 text-left">
                    {match.player1?.username || match.player1?.discordUsername}
                  </span>
                  <UserX size={14} className="text-red-400 flex-shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() => handleForfeit(match.player2Id)}
                  disabled={reportMutation.isPending || overrideMutation.isPending}
                  className="flex items-center gap-2 p-2 bg-red-900/20 border border-red-700 rounded-lg hover:bg-red-900/40 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Avatar
                    src={match.player2?.avatar || null}
                    alt={match.player2?.username || match.player2?.discordUsername || 'Player 2'}
                    size="sm"
                  />
                  <span className="text-white text-xs font-medium truncate flex-1 text-left">
                    {match.player2?.username || match.player2?.discordUsername}
                  </span>
                  <UserX size={14} className="text-red-400 flex-shrink-0" />
                </button>
              </div>
            )}
          </div>

          {/* Override Reason */}
          {isOverride && (
            <div className="space-y-1">
              <label htmlFor="overrideReason" className="block text-xs font-medium text-gray-300">
                {t.tournaments.resultModal.overrideReasonRequired}
              </label>
              <textarea
                id="overrideReason"
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
                placeholder={t.tournaments.resultModal.overrideReasonPlaceholder}
                rows={2}
                className="w-full bg-gray-800 text-white text-sm border border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500 resize-none"
                required
              />
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2 pt-3 border-t border-gray-800">
            <button
              type="button"
              onClick={onClose}
              disabled={reportMutation.isPending || overrideMutation.isPending}
              className="flex-1 px-3 py-2 bg-gray-800 text-white text-sm rounded-lg hover:bg-gray-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {t.tournaments.resultModal.cancel}
            </button>
            <button
              type="submit"
              disabled={isSubmitDisabled() || reportMutation.isPending || overrideMutation.isPending}
              className="flex-1 px-3 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {reportMutation.isPending || overrideMutation.isPending
                ? t.tournaments.resultModal.submitting
                : isOverride
                ? t.tournaments.resultModal.submitEdit
                : t.tournaments.resultModal.submit}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
