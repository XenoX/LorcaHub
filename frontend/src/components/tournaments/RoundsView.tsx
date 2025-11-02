import { useState, useEffect, useRef } from 'react';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { ChevronDown, ChevronRight, Clock, CheckCircle, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { tournamentService } from '../../services/tournamentService';
import { useToast } from '../../contexts/ToastContext';
import { useTranslation } from '../../i18n/LanguageContext';
import { MatchesTable } from './MatchesTable';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { RoundTimer } from './RoundTimer';
import type { Tournament } from '../../types/tournament.types';

interface RoundsViewProps {
  tournament: Tournament;
  currentUserId: string | undefined;
  currentUserRole?: string;
  canManage: boolean;
}

export function RoundsView({ tournament, currentUserId, currentUserRole, canManage }: RoundsViewProps) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const t = useTranslation();
  const [expandedRounds, setExpandedRounds] = useState<Set<string>>(new Set());
  const [showGenerateDialog, setShowGenerateDialog] = useState(false);
  const [showPublishDialog, setShowPublishDialog] = useState(false);
  const [showCompleteDialog, setShowCompleteDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedRoundId, setSelectedRoundId] = useState<string | null>(null);
  const [secondsSinceLastUpdate, setSecondsSinceLastUpdate] = useState(0);
  const hasAutoExpandedRef = useRef(false);
  const lastUpdateRef = useRef<number>(Date.now());

  // Fetch rounds
  const { data: allRounds = [], isLoading } = useQuery({
    queryKey: ['rounds', tournament.id],
    queryFn: () => tournamentService.getRounds(tournament.id),
  });

  // Filter rounds: show only published rounds for players, all rounds for managers
  const rounds = canManage ? allRounds : allRounds.filter(r => r.isPublished);

  // Fetch matches for tournament
  const { data: matches = [], dataUpdatedAt } = useQuery({
    queryKey: ['matches', tournament.id],
    queryFn: () => tournamentService.getMatches(tournament.id),
    // Auto-refresh when tournament is ongoing
    refetchInterval: () => {
      // Only refresh if tournament is ongoing
      if (tournament.status !== 'ONGOING') return false;

      // Check if there's at least one published round
      const hasPublishedRound = allRounds.some(round => round.isPublished);
      if (!hasPublishedRound) return false;

      // For admin: always refresh every 10 seconds when tournament is ongoing
      if (canManage) return 10000;

      // For players: check if they are a participant
      const isParticipant = !!currentUserId && (
        !!tournament.userParticipation ||
        tournament.participants?.some(p => p.userId === currentUserId)
      );

      if (!isParticipant) return false;

      // Normal polling interval for players: 45 seconds
      return 45000;
    },
  });

  // Generate round mutation
  const generateRoundMutation = useMutation({
    mutationFn: () => tournamentService.generateRound(tournament.id),
    onSuccess: () => {
      showToast(t.tournaments.rounds.generateSuccess, 'success');
      queryClient.invalidateQueries({ queryKey: ['rounds', tournament.id] });
      queryClient.invalidateQueries({ queryKey: ['matches', tournament.id] });
      queryClient.invalidateQueries({ queryKey: ['tournament', tournament.id] });
      setShowGenerateDialog(false);
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || t.tournaments.rounds.generateError, 'error');
    },
  });

  // Publish round mutation
  const publishRoundMutation = useMutation({
    mutationFn: (roundId: string) => tournamentService.publishRound(tournament.id, roundId),
    onSuccess: () => {
      showToast(t.tournaments.rounds.publishSuccess, 'success');
      queryClient.invalidateQueries({ queryKey: ['rounds', tournament.id] });
      queryClient.invalidateQueries({ queryKey: ['matches', tournament.id] });
      setShowPublishDialog(false);
      setSelectedRoundId(null);
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || t.tournaments.rounds.publishError, 'error');
    },
  });

  // Delete round mutation
  const deleteRoundMutation = useMutation({
    mutationFn: (roundId: string) => tournamentService.deleteRound(tournament.id, roundId),
    onSuccess: () => {
      showToast(t.tournaments.rounds.deleteSuccess, 'success');
      queryClient.invalidateQueries({ queryKey: ['rounds', tournament.id] });
      queryClient.invalidateQueries({ queryKey: ['matches', tournament.id] });
      queryClient.invalidateQueries({ queryKey: ['tournament', tournament.id] });
      setShowDeleteDialog(false);
      setSelectedRoundId(null);
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || t.tournaments.rounds.deleteError, 'error');
    },
  });

  // Complete tournament mutation
  const completeTournamentMutation = useMutation({
    mutationFn: () => tournamentService.completeTournament(tournament.id),
    onSuccess: () => {
      showToast(t.tournaments.rounds.finishSuccess, 'success');
      queryClient.invalidateQueries({ queryKey: ['tournament', tournament.id] });
      queryClient.invalidateQueries({ queryKey: ['rounds', tournament.id] });
      queryClient.invalidateQueries({ queryKey: ['standings', tournament.id] });
      setShowCompleteDialog(false);
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || t.tournaments.rounds.finishError, 'error');
    },
  });

  const toggleRound = (roundId: string) => {
    const newExpanded = new Set(expandedRounds);
    if (newExpanded.has(roundId)) {
      newExpanded.delete(roundId);
    } else {
      newExpanded.add(roundId);
    }
    setExpandedRounds(newExpanded);
  };

  const handleGenerateRound = () => {
    setShowGenerateDialog(true);
  };

  const handlePublishRound = (roundId: string) => {
    setSelectedRoundId(roundId);
    setShowPublishDialog(true);
  };

  const handleDeleteRound = (roundId: string) => {
    setSelectedRoundId(roundId);
    setShowDeleteDialog(true);
  };

  // Update lastUpdateRef when data changes
  useEffect(() => {
    if (dataUpdatedAt) {
      lastUpdateRef.current = dataUpdatedAt;
      setSecondsSinceLastUpdate(0);
    }
  }, [dataUpdatedAt]);

  // Timer to update seconds since last update
  useEffect(() => {
    const timer = setInterval(() => {
      const elapsed = Math.floor((Date.now() - lastUpdateRef.current) / 1000);
      setSecondsSinceLastUpdate(elapsed);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const getMatchesForRound = (roundId: string) => {
    return matches.filter(m => m.roundId === roundId);
  };

  const getRoundStats = (roundId: string) => {
    const roundMatches = getMatchesForRound(roundId);
    const completed = roundMatches.filter(m => m.status === 'COMPLETED').length;
    const total = roundMatches.length;
    const isInProgress = total > 0 && completed < total;
    return { completed, total, percentage: total > 0 ? (completed / total) * 100 : 0, isInProgress };
  };

  // Auto-expand the current round (in progress) only on initial load
  useEffect(() => {
    if (!hasAutoExpandedRef.current && rounds.length > 0 && matches.length > 0) {
      // Find the round that is published and in progress
      const currentRound = rounds.find(round => {
        if (!round.isPublished) return false;
        const stats = getRoundStats(round.id);
        return stats.isInProgress;
      });

      if (currentRound && !expandedRounds.has(currentRound.id)) {
        setExpandedRounds(new Set([currentRound.id]));
        hasAutoExpandedRef.current = true;
      }
    }
  }, [rounds, matches]);

  // Calculate maximum rounds for the tournament
  const getMaxRounds = () => {
    // Use numberOfRounds from tournament or calculate from maxPlayers
    if (tournament.numberOfRounds) {
      return tournament.numberOfRounds;
    }

    // Swiss system default calculation
    const playerCount = tournament.maxPlayers;
    if (playerCount <= 8) return 3;
    if (playerCount <= 16) return 4;
    if (playerCount <= 32) return 5;
    if (playerCount <= 64) return 6;
    if (playerCount <= 128) return 7;
    if (playerCount <= 226) return 8;
    return 9;
  };

  // Check if all rounds have been created
  const allRoundsCreated = () => {
    const maxRounds = getMaxRounds();
    return rounds.length >= maxRounds;
  };

  // Check if the last round is published
  const lastRoundIsPublished = () => {
    if (rounds.length === 0) return false;
    const maxRounds = getMaxRounds();
    if (rounds.length < maxRounds) return false;

    // Get the last round
    const lastRound = rounds.find(r => r.roundNumber === maxRounds);
    return lastRound?.isPublished || false;
  };

  // Check if tournament can be completed
  const canCompleteTournament = () => {
    if (!lastRoundIsPublished()) return false;

    const maxRounds = getMaxRounds();
    const lastRound = rounds.find(r => r.roundNumber === maxRounds);
    if (!lastRound) return false;

    const lastRoundStats = getRoundStats(lastRound.id);
    return lastRoundStats.completed === lastRoundStats.total;
  };

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500 mx-auto"></div>
        <p className="text-gray-400 mt-4">{t.tournaments.rounds.loading}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-bold text-white">{t.tournaments.rounds.title}</h3>
          <p className="text-sm text-gray-400 mt-1">
            {rounds.length > 0 ? t.tournaments.rounds.roundsCreated.replace('{count}', rounds.length.toString()) : t.tournaments.rounds.noRounds}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Show last update indicator only if tournament is ongoing */}
          {tournament.status === 'ONGOING' && (
            <span className="text-xs text-gray-500 flex items-center gap-1.5">
              <Clock size={14} />
              {t.tournaments.rounds.updatedAgo.replace('{seconds}', secondsSinceLastUpdate.toString())}
            </span>
          )}

          {/* Show "Complete Tournament" button if all rounds are done */}
          {canManage && tournament.status === 'ONGOING' && canCompleteTournament() && (
            <button
              onClick={() => setShowCompleteDialog(true)}
              disabled={completeTournamentMutation.isPending}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <CheckCircle size={18} />
              {t.tournaments.rounds.finishTournament}
            </button>
          )}

          {/* Show "Generate Round" button only if not all rounds are created yet */}
          {canManage && tournament.status === 'ONGOING' && !allRoundsCreated() && (
            <button
              onClick={handleGenerateRound}
              disabled={generateRoundMutation.isPending}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <Plus size={18} />
              {t.tournaments.rounds.generateNext}
            </button>
          )}
        </div>
      </div>

      {/* Rounds List */}
      {rounds.length === 0 ? (
        <div className="text-center py-12 bg-gray-800/30 rounded-lg">
          <Clock size={48} className="mx-auto mb-4 text-gray-600" />
          <p className="text-gray-400">{t.tournaments.rounds.noRoundsYet}</p>
          {canManage && tournament.status === 'ONGOING' && (
            <p className="text-sm text-gray-500 mt-2">
              {t.tournaments.rounds.clickToGenerate}
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {rounds.map((round) => {
            const stats = getRoundStats(round.id);
            const isExpanded = expandedRounds.has(round.id);
            const roundMatches = getMatchesForRound(round.id);

            return (
              <div
                key={round.id}
                className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden"
              >
                {/* Round Header */}
                <div
                  className="p-4 cursor-pointer hover:bg-gray-700/50 transition-colors"
                  onClick={() => toggleRound(round.id)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <button
                        className="text-gray-400 hover:text-white transition-colors"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleRound(round.id);
                        }}
                      >
                        {isExpanded ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
                      </button>
                      <div>
                        <h4 className="text-lg font-semibold text-white">
                          {t.tournaments.rounds.round.replace('{number}', round.roundNumber.toString())}
                        </h4>
                        <p className="text-sm text-gray-400">
                          {t.tournaments.rounds.matchesCompletedWithPercent
                            .replace('{completed}', stats.completed.toString())
                            .replace('{total}', stats.total.toString())
                            .replace('{percent}', stats.percentage.toFixed(0))}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {/* Publication Status */}
                      {round.isPublished ? (
                        stats.isInProgress ? (
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-900/30 text-blue-400 gap-1.5">
                            <Clock size={14} />
                            {t.tournaments.rounds.ongoing}
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-900/30 text-green-400 gap-1.5">
                            <CheckCircle size={14} />
                            {t.tournaments.rounds.completed}
                          </span>
                        )
                      ) : (
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-amber-900/30 text-amber-400 gap-1.5">
                          <Clock size={14} />
                          {t.tournaments.rounds.draft}
                        </span>
                      )}

                      {/* Round Timer */}
                      {round.isPublished && round.startedAt && tournament.roundDurationMinutes && getRoundStats(round.id).isInProgress && (
                        <RoundTimer
                          startedAt={round.startedAt}
                          durationMinutes={tournament.roundDurationMinutes}
                        />
                      )}

                      {/* Publish and Delete Buttons */}
                      {canManage && !round.isPublished && (
                        <>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handlePublishRound(round.id);
                            }}
                            disabled={publishRoundMutation.isPending}
                            className="px-3 py-1.5 bg-indigo-600 text-white text-sm rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
                          >
                            <Eye size={14} />
                            {t.tournaments.rounds.publish}
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteRound(round.id);
                            }}
                            disabled={deleteRoundMutation.isPending}
                            className="px-3 py-1.5 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
                            title={t.tournaments.rounds.deleteTooltip}
                          >
                            <Trash2 size={14} />
                            {t.tournaments.rounds.delete}
                          </button>
                        </>
                      )}

                      {/* Progress Bar */}
                      <div className="w-32 h-2 bg-gray-700 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-500 transition-all duration-300"
                          style={{ width: `${stats.percentage}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Round Matches */}
                {isExpanded && (
                  <div className="border-t border-gray-700 p-4">
                    {!round.isPublished && canManage && (
                      <div className="mb-4 p-3 bg-amber-900/20 border border-amber-700 rounded-lg">
                        <div className="flex items-center gap-2 text-amber-300 text-sm">
                          <EyeOff size={16} />
                          <span>
                            {t.tournaments.rounds.notPublishedWarning}
                          </span>
                        </div>
                      </div>
                    )}
                    <MatchesTable
                      matches={roundMatches}
                      tournament={tournament}
                      currentUserId={currentUserId}
                      currentUserRole={currentUserRole}
                      canEdit={canManage}
                      onResultReported={() => {
                        queryClient.invalidateQueries({ queryKey: ['matches', tournament.id] });
                        queryClient.invalidateQueries({ queryKey: ['standings', tournament.id] });
                      }}
                      onMatchEdited={() => {
                        queryClient.invalidateQueries({ queryKey: ['matches', tournament.id] });
                      }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Dialogs */}
      <ConfirmDialog
        isOpen={showGenerateDialog}
        title={t.tournaments.rounds.generateTitle}
        message={t.tournaments.rounds.generateMessage}
        confirmLabel={t.tournaments.rounds.generateConfirm}
        cancelLabel={t.tournaments.rounds.generateCancel}
        variant="info"
        onConfirm={() => {
          generateRoundMutation.mutate();
        }}
        onClose={() => setShowGenerateDialog(false)}
      />

      <ConfirmDialog
        isOpen={showPublishDialog && selectedRoundId !== null}
        title={t.tournaments.rounds.publishTitle}
        message={t.tournaments.rounds.publishMessage}
        confirmLabel={t.tournaments.rounds.publishConfirm}
        cancelLabel={t.tournaments.rounds.publishCancel}
        variant="warning"
        onConfirm={() => {
          if (selectedRoundId) {
            publishRoundMutation.mutate(selectedRoundId);
          }
        }}
        onClose={() => {
          setShowPublishDialog(false);
          setSelectedRoundId(null);
        }}
      />

      <ConfirmDialog
        isOpen={showDeleteDialog && selectedRoundId !== null}
        title={t.tournaments.rounds.deleteTitle}
        message={t.tournaments.rounds.deleteMessage}
        confirmLabel={t.tournaments.rounds.deleteConfirm}
        cancelLabel={t.tournaments.rounds.deleteCancel}
        variant="danger"
        onConfirm={() => {
          if (selectedRoundId) {
            deleteRoundMutation.mutate(selectedRoundId);
          }
        }}
        onClose={() => {
          setShowDeleteDialog(false);
          setSelectedRoundId(null);
        }}
      />

      <ConfirmDialog
        isOpen={showCompleteDialog}
        title={t.tournaments.rounds.finishTitle}
        message={t.tournaments.rounds.finishMessage}
        confirmLabel={t.tournaments.rounds.finishConfirm}
        cancelLabel={t.tournaments.rounds.finishCancel}
        variant="warning"
        onConfirm={() => {
          completeTournamentMutation.mutate();
        }}
        onClose={() => setShowCompleteDialog(false)}
      />
    </div>
  );
}
