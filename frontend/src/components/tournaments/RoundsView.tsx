import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { ChevronDown, ChevronRight, Clock, CheckCircle, Eye, EyeOff, Plus, Trash2, AlertTriangle, Search, X, Filter, Play, ExternalLink } from 'lucide-react';
import { tournamentService } from '../../services/tournamentService';
import { useToast } from '../../contexts/ToastContext';
import { useTranslation } from '../../i18n/LanguageContext';
import { useApiError } from '../../utils/apiErrors';
import { MatchesTable } from './MatchesTable';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { RoundTimer } from './RoundTimer';
import type { Tournament } from '../../types/tournament.types';
import { TournamentStructure, RoundType } from '../../types/tournament.types';
import { slugify } from '../../utils/slugUtils';

interface RoundsViewProps {
  tournament: Tournament;
  currentUserId: string | undefined;
  currentUserRole?: string;
  canManage: boolean;
  canGenerateRounds?: boolean; // Separate permission for generating rounds and starting top cut
  canReportResults?: boolean; // Permission for reporting match results (includes judges)
  canViewDecklists?: boolean; // Permission for judges/head judge to view decklists
  canStartTimer?: boolean; // Permission for starting the round timer (includes head judge)
  canAddTimeExtension?: boolean; // Permission for adding time extensions (includes judges)
  canDeletePublishedRound?: boolean; // Permission to delete published rounds (creator, admin, head judge, LH admin)
  staffNotesMap?: Map<string, string>;
}

export function RoundsView({ tournament, currentUserId, currentUserRole, canManage, canGenerateRounds = canManage, canReportResults = canManage, canViewDecklists = false, canStartTimer = canManage, canAddTimeExtension = canManage, canDeletePublishedRound = false, staffNotesMap }: RoundsViewProps) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const t = useTranslation();
  const { translateError } = useApiError();
  const [expandedRounds, setExpandedRounds] = useState<Set<string>>(new Set());
  const [showGenerateDialog, setShowGenerateDialog] = useState(false);
  const [showPublishDialog, setShowPublishDialog] = useState(false);
  const [showCompleteDialog, setShowCompleteDialog] = useState(false);
  const [showTopCutDialog, setShowTopCutDialog] = useState(false);
  const [showCancelTopCutDialog, setShowCancelTopCutDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deletingPublishedRound, setDeletingPublishedRound] = useState(false);
  const [deleteConfirmationText, setDeleteConfirmationText] = useState('');
  const [showStartTimerDialog, setShowStartTimerDialog] = useState(false);
  const [showCompletedModal, setShowCompletedModal] = useState(false);
  const [selectedRoundId, setSelectedRoundId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'swiss' | 'playoffs'>('swiss');
  const [playerSearchQuery, setPlayerSearchQuery] = useState('');
  const [showOnlyUnfinishedMatches, setShowOnlyUnfinishedMatches] = useState(false);
  const [searchInputHighlight, setSearchInputHighlight] = useState(false);
  const hasAutoExpandedRef = useRef(false);
  const hasAutoSelectedTabRef = useRef(false);
  const previousUserMatchIdsRef = useRef<Set<string>>(new Set());
  const hasPlayedInitialSoundRef = useRef(false);
  const previousPublishedRoundIdsRef = useRef<Set<string>>(new Set());
  const previousStartedRoundIdsRef = useRef<Set<string>>(new Set());
  const hasInitializedStartedRoundsRef = useRef(false);

  // Fetch rounds - WebSocket handles real-time updates via useTournamentSocket
  // Also poll every 30s as fallback for users without active socket connection
  const { data: allRounds = [], isLoading } = useQuery({
    queryKey: ['rounds', tournament.id],
    queryFn: () => tournamentService.getRounds(tournament.id),
    staleTime: 0, // Always refetch on invalidation for real-time tournament updates
    refetchInterval: tournament.status === 'ONGOING' ? 30000 : false, // Poll every 30s during tournament
  });

  // Filter rounds: show only published rounds for players, all rounds for managers
  let rounds = canManage ? allRounds : allRounds.filter(r => r.isPublished);

  // For Hybrid tournaments, filter by active tab
  const isHybridTournament = tournament.structure === TournamentStructure.HYBRID;
  if (isHybridTournament) {
    if (activeTab === 'swiss') {
      rounds = rounds.filter(r => r.roundType === RoundType.SWISS || !r.roundType);
    } else {
      rounds = rounds.filter(r => r.roundType === RoundType.ELIMINATION);
    }
  }

  // Extract matches from rounds (no need for separate API call)
  // Since /rounds includes all matches, we flatten them here
  const matches = allRounds.flatMap(round => round.matches || []);

  // Detect new matches for the current user and play sound
  useEffect(() => {
    // Use participantId for match comparison (player1Id/player2Id are participantIds)
    const myParticipantId = tournament.userParticipation?.id;
    if (!myParticipantId || matches.length === 0) return;

    // Get current user's matches (only from published rounds)
    const publishedRoundIds = new Set(allRounds.filter(r => r.isPublished).map(r => r.id));
    const userMatches = matches.filter(m =>
      publishedRoundIds.has(m.roundId) &&
      (m.player1Id === myParticipantId || m.player2Id === myParticipantId)
    );
    const currentUserMatchIds = new Set(userMatches.map(m => m.id));

    // Skip sound on initial load - only play for new matches appearing after page load
    if (!hasPlayedInitialSoundRef.current) {
      previousUserMatchIdsRef.current = currentUserMatchIds;
      hasPlayedInitialSoundRef.current = true;
      return;
    }

    // Check if there's a new match
    const newMatchIds = [...currentUserMatchIds].filter(id => !previousUserMatchIdsRef.current.has(id));

    if (newMatchIds.length > 0) {
      // Play sound for new match
      const audio = new Audio('/sounds/let-it-go-frozen.mp3');
      audio.volume = 0.5;
      audio.play().catch(err => {
        // Ignore autoplay errors (browser may block if no user interaction)
        console.log('Could not play sound:', err.message);
      });
    }

    // Update previous match IDs
    previousUserMatchIdsRef.current = currentUserMatchIds;
  }, [matches, tournament.userParticipation?.id, allRounds]);

  // Detect when a round timer just started and play sound
  // This covers all users (arbiters, players) via React Query data changes
  useEffect(() => {
    if (allRounds.length === 0) return;

    const currentStartedRoundIds = new Set(
      allRounds.filter(r => r.isPublished && r.startedAt).map(r => r.id)
    );

    // Skip sound on initial load
    if (!hasInitializedStartedRoundsRef.current) {
      previousStartedRoundIdsRef.current = currentStartedRoundIds;
      hasInitializedStartedRoundsRef.current = true;
      return;
    }

    // Check if a round just had its timer started
    const newlyStartedRounds = [...currentStartedRoundIds].filter(
      id => !previousStartedRoundIdsRef.current.has(id)
    );

    if (newlyStartedRounds.length > 0) {
      const audio = new Audio('/sounds/tictactictac.mp3');
      audio.volume = 0.5;
      audio.play().catch(() => {});
    }

    previousStartedRoundIdsRef.current = currentStartedRoundIds;
  }, [allRounds]);

  // Get incidents from the cache (already fetched by MatchesTable)
  // Use the same query key as MatchesTable to avoid duplicate requests
  const incidents = queryClient.getQueryData<any[]>(['tournaments', tournament.id, 'incidents']) || [];

  // Generate round mutation
  const generateRoundMutation = useMutation({
    mutationFn: () => tournamentService.generateRound(tournament.id),
    onSuccess: () => {
      showToast(t.tournaments.rounds.generateSuccess, 'success');
      queryClient.invalidateQueries({ queryKey: ['rounds', tournament.id] });
      queryClient.invalidateQueries({ queryKey: ['tournament', tournament.id] });
      setShowGenerateDialog(false);
    },
    onError: (error: any) => {
      const errorCode = error.response?.data?.error;
      const errorMessage = translateError(errorCode, t.tournaments.rounds.generateError);
      showToast(errorMessage, 'error');
    },
  });

  // Publish round mutation
  const publishRoundMutation = useMutation({
    mutationFn: (roundId: string) => tournamentService.publishRound(tournament.id, roundId),
    onSuccess: () => {
      showToast(t.tournaments.rounds.publishSuccess, 'success');
      queryClient.invalidateQueries({ queryKey: ['rounds', tournament.id] });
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
      queryClient.invalidateQueries({ queryKey: ['tournament', tournament.id] });
      setShowDeleteDialog(false);
      setSelectedRoundId(null);
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || t.tournaments.rounds.deleteError, 'error');
    },
  });

  // Start timer mutation
  const startTimerMutation = useMutation({
    mutationFn: (roundId: string) => tournamentService.startRoundTimer(tournament.id, roundId),
    onSuccess: () => {
      // Play sound directly in onSuccess (user gesture context) to avoid autoplay blocking
      const audio = new Audio('/sounds/tictactictac.mp3');
      audio.volume = 0.5;
      audio.play().catch(() => {});
      showToast(t.tournaments.rounds.timerStarted || 'Timer started', 'success');
      queryClient.invalidateQueries({ queryKey: ['rounds', tournament.id] });
      setShowStartTimerDialog(false);
      setSelectedRoundId(null);
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || t.tournaments.rounds.timerStartError || 'Failed to start timer', 'error');
    },
  });

  // Adjust round timer mutation
  const adjustTimerMutation = useMutation({
    mutationFn: ({ roundId, minutes }: { roundId: string; minutes: number }) =>
      tournamentService.adjustRoundTimer(tournament.id, roundId, minutes),
    onSuccess: (_data, variables) => {
      const label = variables.minutes > 0 ? `+${variables.minutes}` : `${variables.minutes}`;
      showToast(t.tournaments.rounds.timerAdjusted?.replace('{minutes}', label) || `Timer adjusted: ${label} min`, 'success');
      queryClient.invalidateQueries({ queryKey: ['rounds', tournament.id] });
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || 'Failed to adjust timer', 'error');
    },
  });

  // Complete tournament mutation
  const completeTournamentMutation = useMutation({
    mutationFn: () => {
      // Set flag to prevent WebSocket from invalidating cache before modal is shown
      sessionStorage.setItem('tournament-completing', tournament.id);
      return tournamentService.completeTournament(tournament.id);
    },
    onSuccess: () => {
      // Don't invalidate cache yet - show celebration modal first
      // Cache will be invalidated when user closes the modal
      setShowCompleteDialog(false);
      setShowCompletedModal(true);
    },
    onError: (error: any) => {
      sessionStorage.removeItem('tournament-completing');
      showToast(error.response?.data?.error || t.tournaments.rounds.finishError, 'error');
    },
  });

  // Start Top Cut mutation
  const startTopCutMutation = useMutation({
    mutationFn: () => tournamentService.startTopCut(tournament.id),
    onSuccess: () => {
      showToast(t.tournaments.rounds.startTopCutSuccess, 'success');
      queryClient.invalidateQueries({ queryKey: ['tournament', tournament.id] });
      queryClient.invalidateQueries({ queryKey: ['rounds', tournament.id] });
      queryClient.invalidateQueries({ queryKey: ['standings', tournament.id] });
      setShowTopCutDialog(false);
      // Switch to playoffs tab for Hybrid tournaments
      if (isHybridTournament) {
        setActiveTab('playoffs');
      }
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || t.tournaments.rounds.startTopCutError, 'error');
    },
  });

  // Cancel Top Cut mutation (deletes all elimination rounds)
  const cancelTopCutMutation = useMutation({
    mutationFn: () => tournamentService.cancelTopCut(tournament.id),
    onSuccess: () => {
      showToast(t.tournaments.rounds.cancelTopCutSuccess, 'success');
      queryClient.invalidateQueries({ queryKey: ['tournament', tournament.id] });
      queryClient.invalidateQueries({ queryKey: ['rounds', tournament.id] });
      queryClient.invalidateQueries({ queryKey: ['standings', tournament.id] });
      setShowCancelTopCutDialog(false);
      setActiveTab('swiss');
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || t.tournaments.rounds.cancelTopCutError, 'error');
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

  const handleDeleteRound = (roundId: string, isPublished: boolean) => {
    setSelectedRoundId(roundId);
    setDeletingPublishedRound(isPublished);
    setDeleteConfirmationText('');
    setShowDeleteDialog(true);
  };

  const handleStartTimer = (roundId: string) => {
    setSelectedRoundId(roundId);
    setShowStartTimerDialog(true);
  };

  const getMatchesForRound = (roundId: string) => {
    return matches.filter(m => m.roundId === roundId);
  };

  // Filter matches by player search query and completion status
  const filterMatches = (roundMatches: typeof matches) => {
    let filtered = roundMatches;

    // Filter by player search query
    if (playerSearchQuery.trim()) {
      const query = playerSearchQuery.toLowerCase();
      filtered = filtered.filter(m => {
        const player1Username = (m.player1?.username || '').toLowerCase();
        const player1Discord = (m.player1?.discordUsername || '').toLowerCase();
        const player2Username = (m.player2?.username || '').toLowerCase();
        const player2Discord = (m.player2?.discordUsername || '').toLowerCase();
        return player1Username.includes(query) || player1Discord.includes(query) ||
               player2Username.includes(query) || player2Discord.includes(query);
      });
    }

    // Filter by completion status
    if (showOnlyUnfinishedMatches) {
      filtered = filtered.filter(m => m.status !== 'COMPLETED');
    }

    return filtered;
  };

  // Get filtered matches for a round (for display)
  const getFilteredMatchesForRound = (roundId: string) => {
    const roundMatches = getMatchesForRound(roundId);
    return filterMatches(roundMatches);
  };

  // Check if a round has unfinished matches (before any filtering)
  const roundHasUnfinishedMatches = (roundId: string) => {
    const roundMatches = getMatchesForRound(roundId);
    return roundMatches.some(m => m.status !== 'COMPLETED');
  };

  // Check if a round should be displayed
  // Returns true if:
  // - No search query AND (no unfinished filter OR round has unfinished matches OR we want to show message)
  // - Has matching players (with search query)
  const shouldShowRound = (roundId: string) => {
    // If there's a player search query, check if any matches match
    if (playerSearchQuery.trim()) {
      // Apply player search first
      const roundMatches = getMatchesForRound(roundId);
      const query = playerSearchQuery.toLowerCase();
      const playerFilteredMatches = roundMatches.filter(m => {
        const player1Username = (m.player1?.username || '').toLowerCase();
        const player1Discord = (m.player1?.discordUsername || '').toLowerCase();
        const player2Username = (m.player2?.username || '').toLowerCase();
        const player2Discord = (m.player2?.discordUsername || '').toLowerCase();
        return player1Username.includes(query) || player1Discord.includes(query) ||
               player2Username.includes(query) || player2Discord.includes(query);
      });
      if (playerFilteredMatches.length === 0) return false;
    }

    // Always show the round even if all matches are completed (we'll show a message instead)
    return true;
  };

  const getRoundStats = (roundId: string) => {
    const roundMatches = getMatchesForRound(roundId);
    const completed = roundMatches.filter(m => m.status === 'COMPLETED').length;
    const total = roundMatches.length;
    const isInProgress = total > 0 && completed < total;
    return { completed, total, percentage: total > 0 ? (completed / total) * 100 : 0, isInProgress };
  };

  // Auto-select the appropriate tab based on current round (only on initial load)
  useEffect(() => {
    if (!hasAutoSelectedTabRef.current && tournament.structure === TournamentStructure.HYBRID && allRounds.length > 0) {
      // Check if there are any elimination rounds
      const hasEliminationRounds = allRounds.some(r => r.roundType === RoundType.ELIMINATION);

      if (hasEliminationRounds) {
        // Find the current round (published and in progress or last published)
        const publishedRounds = allRounds.filter(r => r.isPublished);

        if (publishedRounds.length > 0) {
          // Sort by round number descending to get the latest
          const sortedRounds = [...publishedRounds].sort((a, b) => b.roundNumber - a.roundNumber);
          const latestPublishedRound = sortedRounds[0];

          // Set the appropriate tab based on the latest published round type
          if (latestPublishedRound.roundType === RoundType.ELIMINATION) {
            setActiveTab('playoffs');
          }
        }
      }

      hasAutoSelectedTabRef.current = true;
    }
  }, [allRounds, tournament.structure]);

  // Auto-expand all current rounds (in progress) only on initial load
  useEffect(() => {
    if (!hasAutoExpandedRef.current && rounds.length > 0 && matches.length > 0) {
      // Find all rounds that are published and in progress
      const currentRounds = rounds.filter(round => {
        if (!round.isPublished) return false;
        const stats = getRoundStats(round.id);
        return stats.isInProgress;
      });

      if (currentRounds.length > 0) {
        // Create a set with all in-progress round IDs
        const roundIds = currentRounds.map(r => r.id);
        const newExpandedSet = new Set(roundIds);
        setExpandedRounds(newExpandedSet);
        hasAutoExpandedRef.current = true;
      }

      // Initialize the previous published rounds tracking
      const publishedRoundIds = new Set(allRounds.filter(r => r.isPublished).map(r => r.id));
      previousPublishedRoundIdsRef.current = publishedRoundIds;
    }
  }, [rounds, matches, allRounds]);

  // Auto-expand newly published rounds and collapse others
  useEffect(() => {
    // Skip if initial auto-expand hasn't happened yet
    if (!hasAutoExpandedRef.current) return;

    const currentPublishedRoundIds = new Set(allRounds.filter(r => r.isPublished).map(r => r.id));

    // Find newly published rounds (present now but not before)
    const newlyPublishedRoundIds = [...currentPublishedRoundIds].filter(
      id => !previousPublishedRoundIdsRef.current.has(id)
    );

    // If there are newly published rounds, expand only them and collapse others
    if (newlyPublishedRoundIds.length > 0) {
      setExpandedRounds(new Set(newlyPublishedRoundIds));
    }

    // Update the previous published rounds tracking
    previousPublishedRoundIdsRef.current = currentPublishedRoundIds;
  }, [allRounds]);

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
    // For Single Elimination tournaments, check if the finals are complete
    if (tournament.structure === TournamentStructure.SINGLE_ELIMINATION) {
      // Find the finals round (the last elimination round)
      const finalsRound = rounds.find(r => r.eliminationRound === 'FINALS');
      if (!finalsRound) return false;
      if (!finalsRound.isPublished) return false;

      // Check if the finals round is complete
      const finalsStats = getRoundStats(finalsRound.id);
      if (finalsStats.completed !== finalsStats.total) return false;

      // Also check if third place match exists and is complete
      const thirdPlaceRound = rounds.find(r => r.eliminationRound === 'THIRD_PLACE');
      if (thirdPlaceRound) {
        if (!thirdPlaceRound.isPublished) return false;
        const thirdPlaceStats = getRoundStats(thirdPlaceRound.id);
        if (thirdPlaceStats.completed !== thirdPlaceStats.total) return false;
      }

      return true;
    }

    // For Hybrid tournaments, only check if Top Cut elimination rounds are complete
    if (tournament.structure === TournamentStructure.HYBRID) {
      const hasTopCutStarted = rounds.some(r => r.roundType === RoundType.ELIMINATION);
      if (!hasTopCutStarted) return false;

      // Get all elimination rounds
      const eliminationRounds = rounds.filter(r => r.roundType === RoundType.ELIMINATION);
      if (eliminationRounds.length === 0) return false;

      // Check if all elimination rounds are published and complete
      const allPublished = eliminationRounds.every(r => r.isPublished);
      if (!allPublished) return false;

      const allComplete = eliminationRounds.every(r => {
        const stats = getRoundStats(r.id);
        return stats.completed === stats.total;
      });

      return allComplete;
    }

    // For other tournament structures (Swiss), use existing logic
    if (!lastRoundIsPublished()) return false;

    const maxRounds = getMaxRounds();
    const lastRound = rounds.find(r => r.roundNumber === maxRounds);
    if (!lastRound) return false;

    const lastRoundStats = getRoundStats(lastRound.id);
    return lastRoundStats.completed === lastRoundStats.total;
  };

  // Check if all Swiss rounds are complete (for Hybrid tournaments)
  const allSwissRoundsComplete = () => {
    if (tournament.structure !== TournamentStructure.HYBRID) return false;

    const swissRounds = rounds.filter(r => r.roundType === RoundType.SWISS || !r.roundType);
    if (swissRounds.length === 0) return false;

    // Check if we have all Swiss rounds
    const expectedRounds = tournament.numberOfRounds || 0;
    if (swissRounds.length < expectedRounds) return false;

    // Check if all Swiss rounds are published and complete
    return swissRounds.every(r => {
      if (!r.isPublished) return false;
      const stats = getRoundStats(r.id);
      return stats.completed === stats.total;
    });
  };

  // Check if Top Cut has started
  const hasTopCutStarted = () => {
    return allRounds.some(r => r.roundType === RoundType.ELIMINATION);
  };

  // Check if can start Top Cut
  const canStartTopCut = () => {
    if (tournament.structure !== TournamentStructure.HYBRID) return false;
    if (hasTopCutStarted()) return false;
    return allSwissRoundsComplete();
  };

  // Count incidents per round
  const getIncidentsCountForRound = (roundId: string) => {
    if (!canManage || !incidents) return 0;

    // Get all match IDs for this round
    const roundMatchIds = matches
      .filter(m => m.roundId === roundId)
      .map(m => m.id);

    // Count incidents where the match belongs to this round
    return incidents.filter(incident =>
      roundMatchIds.includes(incident.matchId)
    ).length;
  };

  // Memoized confetti pieces to prevent regeneration on re-renders
  const confettiPieces = useMemo(() => {
    const colors = ['#F59E0B', '#8B5CF6', '#10B981', '#EF4444', '#3B82F6', '#EC4899'];
    return Array.from({ length: 100 }, (_, i) => ({
      id: i,
      color: colors[Math.floor(Math.random() * colors.length)],
      left: Math.random() * 100,
      delay: Math.random() * 0.8,
      duration: 2 + Math.random() * 3,
      size: 6 + Math.random() * 10,
      rotation: Math.random() * 360,
      isCircle: Math.random() > 0.5,
    }));
  }, [showCompletedModal]); // Regenerate only when modal opens

  // Handler for closing completed modal and navigating to public page
  const handleViewTournament = () => {
    // Clear the completing flag
    sessionStorage.removeItem('tournament-completing');
    // Invalidate cache now that user is done with celebration
    queryClient.invalidateQueries({ queryKey: ['tournament', tournament.id] });
    queryClient.invalidateQueries({ queryKey: ['rounds', tournament.id] });
    queryClient.invalidateQueries({ queryKey: ['standings', tournament.id] });
    queryClient.invalidateQueries({ queryKey: ['tournaments'] });
    setShowCompletedModal(false);
    navigate(`/tournaments/${tournament.id}/${slugify(tournament.name)}`);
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
      {/* Tabs for Hybrid tournaments */}
      {isHybridTournament && (
        <div className="flex border-b border-gray-700">
          <button
            onClick={() => setActiveTab('swiss')}
            className={`px-6 py-3 font-medium transition-colors relative ${
              activeTab === 'swiss'
                ? 'text-indigo-400 border-b-2 border-indigo-400'
                : 'text-gray-400 hover:text-gray-300'
            }`}
          >
            {t.tournaments.rounds.swissRoundsTab}
          </button>
          <button
            onClick={() => setActiveTab('playoffs')}
            className={`px-6 py-3 font-medium transition-colors relative ${
              activeTab === 'playoffs'
                ? 'text-amber-400 border-b-2 border-amber-400'
                : 'text-gray-400 hover:text-gray-300'
            }`}
          >
            {t.tournaments.rounds.playoffsTab}
          </button>
        </div>
      )}

      {/* Search Input and Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={18} className={`absolute left-3 top-1/2 -translate-y-1/2 transition-colors duration-300 ${searchInputHighlight ? 'text-indigo-400' : 'text-gray-400'}`} />
          <input
            type="text"
            value={playerSearchQuery}
            onChange={(e) => setPlayerSearchQuery(e.target.value)}
            placeholder={t.tournaments.admin.searchParticipants || 'Search participants...'}
            className={`w-full pl-10 ${playerSearchQuery ? 'pr-10' : 'pr-4'} py-2 bg-gray-700 border-2 rounded-lg text-white placeholder-gray-400 focus:outline-none transition-all duration-300 ${
              searchInputHighlight
                ? 'border-indigo-500 shadow-lg shadow-indigo-500/30'
                : 'border-gray-600 focus:border-purple-500'
            }`}
          />
          {playerSearchQuery && (
            <button
              onClick={() => setPlayerSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
            >
              <X size={18} />
            </button>
          )}
        </div>
        <button
          onClick={() => setShowOnlyUnfinishedMatches(!showOnlyUnfinishedMatches)}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors whitespace-nowrap ${
            showOnlyUnfinishedMatches
              ? 'bg-indigo-600 border-indigo-500 text-white'
              : 'bg-gray-700 border-gray-600 text-gray-300 hover:border-gray-500'
          }`}
        >
          <Filter size={18} />
          {t.tournaments.rounds.showOnlyUnfinished || 'Unfinished only'}
        </button>
      </div>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-bold text-white">{t.tournaments.rounds.title}</h3>
          <p className="text-sm text-gray-400 mt-1">
            {rounds.length > 0 ? t.tournaments.rounds.roundsCreated.replace('{count}', rounds.length.toString()) : t.tournaments.rounds.noRounds}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Show "Start Top Cut" button for Hybrid tournaments when Swiss rounds are complete */}
          {canGenerateRounds && tournament.status === 'ONGOING' && canStartTopCut() && (!isHybridTournament || activeTab === 'swiss') && (
            <button
              onClick={() => setShowTopCutDialog(true)}
              disabled={startTopCutMutation.isPending}
              className="px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <CheckCircle size={18} />
              {t.tournaments.rounds.startTopCut}
            </button>
          )}

          {/* Show "Cancel Top Cut" button on the playoffs tab once the Top Cut has started */}
          {canGenerateRounds && tournament.status === 'ONGOING' && isHybridTournament && hasTopCutStarted() && activeTab === 'playoffs' && (
            <button
              onClick={() => setShowCancelTopCutDialog(true)}
              disabled={cancelTopCutMutation.isPending}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <Trash2 size={18} />
              {t.tournaments.rounds.cancelTopCut}
            </button>
          )}

          {/* Show "Complete Tournament" button if all rounds are done */}
          {canManage && tournament.status === 'ONGOING' && canCompleteTournament() && (!isHybridTournament || activeTab === 'playoffs') && (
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
          {canGenerateRounds && tournament.status === 'ONGOING' && !allRoundsCreated() && !hasTopCutStarted() && (!isHybridTournament || activeTab === 'swiss') && (
            <button
              onClick={handleGenerateRound}
              disabled={generateRoundMutation.isPending}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <Plus size={18} />
              <span className="hidden sm:inline">{t.tournaments.rounds.generateNext}</span>
              <span className="sm:hidden">{t.tournaments.rounds.generateNextShort}</span>
            </button>
          )}
        </div>
      </div>

      {/* Rounds List or Bracket View */}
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
      ) : rounds.filter(round => shouldShowRound(round.id)).length === 0 ? (
        <div className="text-center py-12 bg-gray-800/30 rounded-lg">
          <Search size={48} className="mx-auto mb-4 text-gray-600" />
          <p className="text-gray-400">{t.tournaments.rounds.noMatchingPlayers || 'No matches found for this search'}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {(() => {
            const visibleRounds = rounds.filter(round => shouldShowRound(round.id));
            const lastSwissRound = visibleRounds
              .filter(r => r.roundType !== RoundType.ELIMINATION)
              .sort((a, b) => b.roundNumber - a.roundNumber)[0];

            return visibleRounds.map((round) => {
            const stats = getRoundStats(round.id);
            const isExpanded = expandedRounds.has(round.id);
            const roundMatches = getFilteredMatchesForRound(round.id);
            const isLastSwissRound = lastSwissRound && round.id === lastSwissRound.id;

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
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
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
                        <h4 className="text-lg font-semibold text-white flex items-center gap-2">
                          <span>
                            {round.eliminationRound ? (
                              <span>
                                {round.eliminationRound === 'FINALS' && (t.tournaments.rounds.finals || 'Finals')}
                                {round.eliminationRound === 'SEMIFINALS' && (t.tournaments.rounds.semifinals || 'Semifinals')}
                                {round.eliminationRound === 'QUARTERFINALS' && (t.tournaments.rounds.quarterfinals || 'Quarterfinals')}
                                {round.eliminationRound === 'ROUND_OF_16' && (t.tournaments.rounds.roundOf16 || 'Round of 16')}
                                {round.eliminationRound === 'ROUND_OF_32' && (t.tournaments.rounds.roundOf32 || 'Round of 32')}
                                {round.eliminationRound === 'ROUND_OF_64' && (t.tournaments.rounds.roundOf64 || 'Round of 64')}
                                {round.eliminationRound === 'THIRD_PLACE' && (t.tournaments.rounds.thirdPlace || '3rd Place Match')}
                                {!['FINALS', 'SEMIFINALS', 'QUARTERFINALS', 'ROUND_OF_16', 'ROUND_OF_32', 'ROUND_OF_64', 'THIRD_PLACE'].includes(round.eliminationRound) && round.eliminationRound}
                              </span>
                            ) : (
                              t.tournaments.rounds.round.replace('{number}', round.roundNumber.toString())
                            )}
                          </span>
                          {(() => {
                            const incidentsCount = getIncidentsCountForRound(round.id);
                            return incidentsCount > 0 && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-red-900/30 border border-red-700 text-red-400 rounded text-xs font-medium">
                                <AlertTriangle size={12} />
                                {incidentsCount}
                              </span>
                            );
                          })()}
                        </h4>
                        <p className="text-sm text-gray-400">
                          {round.roundType === 'ELIMINATION' && (
                            <span className="inline-flex items-center gap-1.5 mr-2">
                              <span className="w-2 h-2 bg-purple-400 rounded-full"></span>
                              {t.tournaments.rounds.eliminationRound || 'Elimination'}
                            </span>
                          )}
                          {t.tournaments.rounds.matchesCompletedWithPercent
                            .replace('{completed}', stats.completed.toString())
                            .replace('{total}', stats.total.toString())
                            .replace('{percent}', stats.percentage.toFixed(0))}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 md:gap-3 flex-wrap md:flex-nowrap ml-8 md:ml-0">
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
                      {round.isPublished && round.startedAt && (tournament.roundDurationMinutes || tournament.topCutRoundDurationMinutes) && getRoundStats(round.id).isInProgress && (
                        <div className="flex items-center gap-2">
                          <RoundTimer
                            tournament={{
                              roundDurationMinutes: tournament.roundDurationMinutes,
                              topCutRoundDurationMinutes: tournament.topCutRoundDurationMinutes,
                            }}
                            round={{
                              startedAt: round.startedAt,
                              roundNumber: round.roundNumber,
                              roundType: round.roundType,
                              timerAdjustmentMinutes: round.timerAdjustmentMinutes,
                            }}
                            compact
                          />

                          {/* Timer adjustment badge */}
                          {round.timerAdjustmentMinutes !== 0 && (
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                              round.timerAdjustmentMinutes > 0
                                ? 'bg-blue-900/30 text-blue-400'
                                : 'bg-orange-900/30 text-orange-400'
                            }`}>
                              {round.timerAdjustmentMinutes > 0 ? '+' : ''}{round.timerAdjustmentMinutes} min
                            </span>
                          )}

                          {/* Timer adjustment buttons */}
                          {canStartTimer && (
                            <div className="flex items-center gap-1">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  adjustTimerMutation.mutate({ roundId: round.id, minutes: -5 });
                                }}
                                disabled={adjustTimerMutation.isPending}
                                className="px-2 py-1 bg-orange-600/80 text-white text-xs rounded hover:bg-orange-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                title={t.tournaments.rounds.removeMinutes || 'Remove 5 minutes'}
                              >
                                -5 min
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  adjustTimerMutation.mutate({ roundId: round.id, minutes: 5 });
                                }}
                                disabled={adjustTimerMutation.isPending}
                                className="px-2 py-1 bg-blue-600/80 text-white text-xs rounded hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                title={t.tournaments.rounds.addMinutes || 'Add 5 minutes'}
                              >
                                +5 min
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Timer not started indicator */}
                      {round.isPublished && !round.startedAt && tournament.roundDurationMinutes && getRoundStats(round.id).isInProgress && (
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gray-700 text-gray-300 gap-1.5">
                          <Clock size={14} />
                          {t.tournaments.rounds.timerNotStarted || 'Timer not started'}
                        </span>
                      )}

                      {/* Start Timer Button */}
                      {canStartTimer && round.isPublished && !round.startedAt && tournament.roundDurationMinutes && getRoundStats(round.id).isInProgress && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStartTimer(round.id);
                          }}
                          disabled={startTimerMutation.isPending}
                          className="px-3 py-1.5 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
                        >
                          <Play size={14} />
                          {t.tournaments.rounds.startTimer || 'Start timer'}
                        </button>
                      )}

                      {/* Publish Button - only for unpublished rounds */}
                      {canManage && !round.isPublished && (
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
                      )}

                      {/* Delete Button - only for last swiss round */}
                      {/* For unpublished rounds (canManage) or published rounds (canDeletePublishedRound) */}
                      {isLastSwissRound &&
                       ((canManage && !round.isPublished) || (canDeletePublishedRound && round.isPublished)) && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteRound(round.id, round.isPublished);
                          }}
                          disabled={deleteRoundMutation.isPending}
                          className="px-3 py-1.5 border border-red-600 text-red-500 text-sm rounded-lg hover:bg-red-600/10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
                          title={round.isPublished ? t.tournaments.rounds.deletePublishedTooltip : t.tournaments.rounds.deleteTooltip}
                        >
                          <Trash2 size={14} />
                        </button>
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
                    {/* Show message when filter is active and all matches in this round are completed */}
                    {showOnlyUnfinishedMatches && roundMatches.length === 0 && !roundHasUnfinishedMatches(round.id) ? (
                      <div className="text-center py-8 bg-gray-700/30 rounded-lg">
                        <CheckCircle size={32} className="mx-auto mb-3 text-green-500" />
                        <p className="text-gray-300 font-medium">
                          {t.tournaments.rounds.allMatchesCompleted || 'All matches in this round are completed'}
                        </p>
                        <p className="text-sm text-gray-500 mt-1">
                          {t.tournaments.rounds.disableFilterToSee || 'Disable the filter to see the matches'}
                        </p>
                        <button
                          onClick={() => setShowOnlyUnfinishedMatches(false)}
                          className="mt-3 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-500 transition-colors text-sm"
                        >
                          {t.tournaments.rounds.showAllMatches || 'Show all matches'}
                        </button>
                      </div>
                    ) : (
                      <MatchesTable
                        matches={roundMatches}
                        tournament={tournament}
                        currentUserId={currentUserId}
                        currentUserRole={currentUserRole}
                        canEdit={canManage}
                        canReportResults={canReportResults}
                        canViewDecklists={canViewDecklists}
                        canAddTimeExtension={canAddTimeExtension}
                        round={round}
                        staffNotesMap={staffNotesMap}
                        isFiltered={!!playerSearchQuery.trim() || showOnlyUnfinishedMatches}
                        onPlayerClick={(playerName) => {
                          setPlayerSearchQuery(playerName);
                          setSearchInputHighlight(true);
                          setTimeout(() => setSearchInputHighlight(false), 800);
                        }}
                        onResultReported={() => {
                          queryClient.invalidateQueries({ queryKey: ['rounds', tournament.id] });
                          queryClient.invalidateQueries({ queryKey: ['standings', tournament.id] });
                        }}
                        onMatchEdited={() => {
                          queryClient.invalidateQueries({ queryKey: ['rounds', tournament.id] });
                        }}
                      />
                    )}
                  </div>
                )}
              </div>
            );
          });
          })()}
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
        title={deletingPublishedRound ? t.tournaments.rounds.deletePublishedTitle : t.tournaments.rounds.deleteTitle}
        message={deletingPublishedRound ? t.tournaments.rounds.deletePublishedMessage : t.tournaments.rounds.deleteMessage}
        confirmLabel={t.tournaments.rounds.deleteConfirm}
        cancelLabel={t.tournaments.rounds.deleteCancel}
        variant="danger"
        confirmDisabled={deletingPublishedRound && deleteConfirmationText !== 'SUPPRIMER'}
        onConfirm={() => {
          if (selectedRoundId) {
            if (deletingPublishedRound && deleteConfirmationText !== 'SUPPRIMER') {
              return;
            }
            deleteRoundMutation.mutate(selectedRoundId);
          }
        }}
        onClose={() => {
          setShowDeleteDialog(false);
          setSelectedRoundId(null);
          setDeletingPublishedRound(false);
          setDeleteConfirmationText('');
        }}
      >
        {deletingPublishedRound && (
          <div className="mt-4">
            <label className="block text-sm text-gray-300 mb-2">
              {t.tournaments.rounds.deletePublishedConfirmLabel}
            </label>
            <input
              type="text"
              value={deleteConfirmationText}
              onChange={(e) => setDeleteConfirmationText(e.target.value)}
              placeholder="SUPPRIMER"
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-red-500"
              autoFocus
            />
          </div>
        )}
      </ConfirmDialog>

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

      <ConfirmDialog
        isOpen={showTopCutDialog}
        title={t.tournaments.rounds.startTopCutTitle}
        message={t.tournaments.rounds.startTopCutMessage.replace(/{topCutSize}/g, (tournament.topCutSize || 8).toString())}
        confirmLabel={t.tournaments.rounds.startTopCutConfirm}
        cancelLabel={t.tournaments.rounds.startTopCutCancel}
        variant="warning"
        onConfirm={() => {
          startTopCutMutation.mutate();
        }}
        onClose={() => setShowTopCutDialog(false)}
      />

      <ConfirmDialog
        isOpen={showCancelTopCutDialog}
        title={t.tournaments.rounds.cancelTopCutTitle}
        message={t.tournaments.rounds.cancelTopCutMessage}
        confirmLabel={t.tournaments.rounds.cancelTopCutConfirm}
        cancelLabel={t.tournaments.rounds.startTopCutCancel}
        variant="danger"
        onConfirm={() => {
          cancelTopCutMutation.mutate();
        }}
        onClose={() => setShowCancelTopCutDialog(false)}
      />

      <ConfirmDialog
        isOpen={showStartTimerDialog && selectedRoundId !== null}
        title={t.tournaments.rounds.startTimerTitle || 'Start Timer'}
        message={t.tournaments.rounds.startTimerMessage || 'Start the timer for this round? All participants will be notified with a sound.'}
        confirmLabel={t.tournaments.rounds.startTimerConfirm || 'Start Timer'}
        cancelLabel={t.tournaments.rounds.startTimerCancel || 'Cancel'}
        variant="info"
        onConfirm={() => {
          if (selectedRoundId) {
            startTimerMutation.mutate(selectedRoundId);
          }
        }}
        onClose={() => {
          setShowStartTimerDialog(false);
          setSelectedRoundId(null);
        }}
      />

      {/* Tournament Completed Celebration Modal */}
      {showCompletedModal && (
        <>
          {/* Confetti */}
          <div className="fixed inset-0 pointer-events-none overflow-hidden z-[60]">
            {confettiPieces.map((piece) => (
              <div
                key={piece.id}
                className="absolute"
                style={{
                  left: `${piece.left}%`,
                  top: '-20px',
                  width: piece.size,
                  height: piece.size,
                  backgroundColor: piece.color,
                  animationName: 'confetti-fall',
                  animationTimingFunction: 'ease-out',
                  animationFillMode: 'forwards',
                  animationDelay: `${piece.delay}s`,
                  animationDuration: `${piece.duration}s`,
                  borderRadius: piece.isCircle ? '50%' : '2px',
                  transform: `rotate(${piece.rotation}deg)`,
                }}
              />
            ))}
          </div>
          {/* Modal */}
          <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
            <div
              className="bg-gray-800 rounded-xl p-8 max-w-md mx-4 text-center border-2 border-green-500 shadow-2xl shadow-green-500/20"
              style={{
                animation: 'bounce-in 0.5s ease-out forwards',
              }}
            >
              <div className="text-6xl mb-4">🎉</div>
              <h2 className="text-2xl font-bold text-white mb-4">
                {t.tournaments.rounds.completedModalTitle}
              </h2>
              <p className="text-gray-300 mb-6">
                {t.tournaments.rounds.completedModalMessage}
              </p>
              <div className="bg-gray-700/50 rounded-lg p-4 mb-6">
                <p className="text-gray-400 text-sm mb-2">
                  {t.tournaments.rounds.completedModalFeedback}
                </p>
                <a
                  href="https://discord.gg/kK9qZEMrzd"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-indigo-400 hover:text-indigo-300 transition-colors"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/>
                  </svg>
                  {t.tournaments.rounds.joinDiscord}
                </a>
              </div>
              <button
                onClick={handleViewTournament}
                className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium flex items-center gap-2 mx-auto"
              >
                <ExternalLink size={18} />
                {t.tournaments.rounds.viewTournament}
              </button>
            </div>
          </div>
          <style>{`
            @keyframes confetti-fall {
              0% {
                transform: translateY(0) rotate(0deg) scale(1);
                opacity: 1;
              }
              100% {
                transform: translateY(100vh) rotate(720deg) scale(0.5);
                opacity: 0;
              }
            }
            @keyframes bounce-in {
              0% { transform: scale(0.3); opacity: 0; }
              50% { transform: scale(1.05); }
              70% { transform: scale(0.9); }
              100% { transform: scale(1); opacity: 1; }
            }
          `}</style>
        </>
      )}
    </div>
  );
}
