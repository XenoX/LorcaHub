import { useEffect, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { socketService } from '../services/socketService';
import { useAuth } from '../contexts/AuthContext';

interface TournamentSocketEvents {
  'tournament:status-changed': { tournamentId: string; status: string };
  'tournament:broadcast-updated': { tournamentId: string; broadcastMessage: string | null };
  'tournament:round-generated': { tournamentId: string; roundId: string; roundNumber: number };
  'tournament:round-published': { tournamentId: string; roundId: string; roundNumber: number };
  'tournament:round-deleted': { tournamentId: string; roundId: string };
  'tournament:match-result-reported': { tournamentId: string; matchId: string; roundId: string };
  'tournament:match-result-overridden': { tournamentId: string; matchId: string; roundId: string };
  'tournament:match-lore-updated': { tournamentId: string; matchId: string; player1Lore: number; player2Lore: number };
  'tournament:standings-updated': { tournamentId: string };
  'tournament:standings-settings-changed': { tournamentId: string };
  'tournament:incident-created': { tournamentId: string; incidentId: string; matchId: string };
  'tournament:incident-resolved': { tournamentId: string; matchId: string };
  'tournament:player-dropped': { tournamentId: string; participantId: string; userId: string };
  'tournament:player-undropped': { tournamentId: string; participantId: string; userId: string };
  'tournament:top-cut-started': { tournamentId: string };
  'tournament:completed': { tournamentId: string };
  'tournament:participant-status-changed': { tournamentId: string; participantId: string; status: string };
  'tournament:timer-started': { tournamentId: string; roundId: string; roundNumber: number; startedAt: string };
  'tournament:timer-adjusted': { tournamentId: string; roundId: string; adjustmentMinutes: number; totalAdjustmentMinutes: number };
  'tournament:match-time-extended': { tournamentId: string; matchId: string; extensionMinutes: number; player1Id: string | null; player2Id: string | null };
  'match:chat-message': {
    matchId: string;
    message: {
      id: string;
      content: string;
      createdAt: string;
      sender: {
        id: string;
        username: string | null;
        discordUsername: string | null;
        avatar: string | null;
      };
    };
  };
}

/**
 * Hook to manage tournament Socket.io connection and events
 */
export function useTournamentSocket(
  tournamentId: string | undefined,
  tournamentStatus?: string
) {
  const queryClient = useQueryClient();
  const { token, isAuthenticated } = useAuth();

  /**
   * Connect to socket and join tournament room
   */
  useEffect(() => {
    if (!isAuthenticated || !token || !tournamentId) {
      return;
    }

    // Skip socket connection for completed tournaments
    if (tournamentStatus === 'COMPLETED') {
      return;
    }

    // Connect socket with token
    const socket = socketService.connect(token);

    // Join tournament room
    socketService.joinTournament(tournamentId);

    const invalidateStandings = () => {
      queryClient.invalidateQueries({ queryKey: ['standings', tournamentId] });
      queryClient.invalidateQueries({ queryKey: ['team-standings', tournamentId] });
    };

    // Tournament status changed -> refetch tournament
    const onStatusChanged = () => {
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId] });
      queryClient.invalidateQueries({ queryKey: ['tournaments'] });
    };

    // Broadcast message updated -> refetch broadcast
    const onBroadcastUpdated = () => {
      queryClient.invalidateQueries({ queryKey: ['broadcastMessage', tournamentId] });
    };

    // Round published/deleted -> refetch rounds, matches and standings (BYE matches affect standings)
    const onRoundChange = () => {
      queryClient.invalidateQueries({ queryKey: ['rounds', tournamentId] });
      queryClient.invalidateQueries({ queryKey: ['matches', tournamentId] });
      invalidateStandings();
    };

    // Match result reported/overridden -> refetch rounds, matches, standings
    const onMatchResultChange = () => {
      queryClient.invalidateQueries({ queryKey: ['rounds', tournamentId] });
      queryClient.invalidateQueries({ queryKey: ['matches', tournamentId] });
      invalidateStandings();
    };

    // Standings updated -> refetch standings
    const onStandingsUpdated = () => {
      invalidateStandings();
    };

    // Organizer changed who sees the standings, or when they update
    const onStandingsSettingsChanged = () => {
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId] });
      invalidateStandings();
    };

    // Incident created/resolved -> refetch incidents
    const onIncidentChange = () => {
      queryClient.invalidateQueries({ queryKey: ['tournaments', tournamentId, 'incidents'] });
      queryClient.invalidateQueries({ queryKey: ['tournaments', tournamentId, 'my-incidents'] });
    };

    // Player dropped -> refetch rounds, matches, standings
    const onPlayerDropped = () => {
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId] });
      queryClient.invalidateQueries({ queryKey: ['rounds', tournamentId] });
      queryClient.invalidateQueries({ queryKey: ['matches', tournamentId] });
      invalidateStandings();
    };

    // Player undropped (drop cancelled) -> refetch rounds, matches, standings
    const onPlayerUndropped = () => {
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId] });
      queryClient.invalidateQueries({ queryKey: ['rounds', tournamentId] });
      queryClient.invalidateQueries({ queryKey: ['matches', tournamentId] });
      invalidateStandings();
      queryClient.invalidateQueries({ queryKey: ['tournament-participants', tournamentId] });
    };

    // Top cut started -> refetch everything
    const onTopCutStarted = () => {
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId] });
      queryClient.invalidateQueries({ queryKey: ['rounds', tournamentId] });
      queryClient.invalidateQueries({ queryKey: ['matches', tournamentId] });
      invalidateStandings();
    };

    // Tournament completed -> refetch tournament (unless we're the one completing it)
    const onTournamentCompleted = () => {
      // Check if we're the one completing the tournament (celebration modal should be shown first)
      const completingTournamentId = sessionStorage.getItem('tournament-completing');
      if (completingTournamentId === tournamentId) {
        // We're completing this tournament - don't invalidate cache yet
        // The cache will be invalidated when user closes the celebration modal
        return;
      }
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId] });
      queryClient.invalidateQueries({ queryKey: ['tournaments'] });
      invalidateStandings();
    };

    // Timer started -> invalidate rounds (sound is played by RoundsView when it detects startedAt change)
    const onTimerStarted = () => {
      queryClient.invalidateQueries({ queryKey: ['rounds', tournamentId] });
    };

    // Timer adjusted -> invalidate rounds
    const onTimerAdjusted = () => {
      queryClient.invalidateQueries({ queryKey: ['rounds', tournamentId] });
    };

    // Match time extended -> invalidate rounds
    const onMatchTimeExtended = () => {
      queryClient.invalidateQueries({ queryKey: ['rounds', tournamentId] });
    };

    // Match lore updated -> update cache immediately for instant UI updates
    const onMatchLoreUpdated = (data: { matchId: string; player1Lore: number; player2Lore: number }) => {
      // Update tournament cache
      queryClient.setQueryData(['tournament', tournamentId], (old: any) => {
        if (!old) return old;
        return {
          ...old,
          matches: old.matches?.map((m: any) =>
            m.id === data.matchId
              ? { ...m, player1Lore: data.player1Lore, player2Lore: data.player2Lore }
              : m
          ),
        };
      });

      // Update matches cache (from rounds)
      queryClient.setQueryData(['rounds', tournamentId], (old: any) => {
        if (!old || !Array.isArray(old)) return old;
        return old.map((round: any) => ({
          ...round,
          matches: round.matches?.map((m: any) =>
            m.id === data.matchId
              ? { ...m, player1Lore: data.player1Lore, player2Lore: data.player2Lore }
              : m
          ),
        }));
      });
    };

    // Register event listeners
    socket.on('tournament:status-changed', onStatusChanged);
    socket.on('tournament:broadcast-updated', onBroadcastUpdated);
    socket.on('tournament:round-published', onRoundChange);
    socket.on('tournament:round-deleted', onRoundChange);
    socket.on('tournament:match-result-reported', onMatchResultChange);
    socket.on('tournament:match-result-overridden', onMatchResultChange);
    socket.on('tournament:match-lore-updated', onMatchLoreUpdated);
    socket.on('tournament:standings-updated', onStandingsUpdated);
    socket.on('tournament:standings-settings-changed', onStandingsSettingsChanged);
    socket.on('tournament:incident-created', onIncidentChange);
    socket.on('tournament:incident-resolved', onIncidentChange);
    socket.on('tournament:player-dropped', onPlayerDropped);
    socket.on('tournament:player-undropped', onPlayerUndropped);
    socket.on('tournament:top-cut-started', onTopCutStarted);
    socket.on('tournament:completed', onTournamentCompleted);
    socket.on('tournament:timer-started', onTimerStarted);
    socket.on('tournament:timer-adjusted', onTimerAdjusted);
    socket.on('tournament:match-time-extended', onMatchTimeExtended);

    // Cleanup on unmount
    return () => {
      socketService.leaveTournament(tournamentId);

      socket.off('tournament:status-changed', onStatusChanged);
      socket.off('tournament:broadcast-updated', onBroadcastUpdated);
      socket.off('tournament:round-published', onRoundChange);
      socket.off('tournament:round-deleted', onRoundChange);
      socket.off('tournament:match-result-reported', onMatchResultChange);
      socket.off('tournament:match-result-overridden', onMatchResultChange);
      socket.off('tournament:match-lore-updated', onMatchLoreUpdated);
      socket.off('tournament:standings-updated', onStandingsUpdated);
      socket.off('tournament:standings-settings-changed', onStandingsSettingsChanged);
      socket.off('tournament:incident-created', onIncidentChange);
      socket.off('tournament:incident-resolved', onIncidentChange);
      socket.off('tournament:player-dropped', onPlayerDropped);
      socket.off('tournament:player-undropped', onPlayerUndropped);
      socket.off('tournament:top-cut-started', onTopCutStarted);
      socket.off('tournament:completed', onTournamentCompleted);
      socket.off('tournament:timer-started', onTimerStarted);
      socket.off('tournament:timer-adjusted', onTimerAdjusted);
      socket.off('tournament:match-time-extended', onMatchTimeExtended);
    };
  }, [tournamentId, token, isAuthenticated, tournamentStatus, queryClient]);

  return {
    subscribe: useCallback(
      <K extends keyof TournamentSocketEvents>(
        event: K,
        callback: (data: TournamentSocketEvents[K]) => void
      ) => {
        socketService.onTournamentEvent(event, callback);
      },
      []
    ),
    unsubscribe: useCallback(
      <K extends keyof TournamentSocketEvents>(
        event: K,
        callback?: (data: TournamentSocketEvents[K]) => void
      ) => {
        socketService.offTournamentEvent(event, callback);
      },
      []
    ),
    isConnected: socketService.isConnected(),
  };
}
