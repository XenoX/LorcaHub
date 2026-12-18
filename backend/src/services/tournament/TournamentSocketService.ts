import { getSocketInstance } from '../../config/socketInstance';

/**
 * Tournament Socket Service
 * Centralized service for emitting tournament-related Socket.io events
 */
export class TournamentSocketService {
  private static getIo() {
    return getSocketInstance();
  }
  /**
   * Emit tournament status change (PUBLISHED -> ONGOING, etc.)
   */
  static emitStatusChanged(tournamentId: string, status: string) {
    this.getIo().to(`tournament:${tournamentId}`).emit('tournament:status-changed', {
      tournamentId,
      status,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Emit broadcast message update
   */
  static emitBroadcastUpdated(tournamentId: string, broadcastMessage: string | null) {
    this.getIo().to(`tournament:${tournamentId}`).emit('tournament:broadcast-updated', {
      tournamentId,
      broadcastMessage,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Emit new round generated
   */
  static emitRoundGenerated(tournamentId: string, roundId: string, roundNumber: number) {
    this.getIo().to(`tournament:${tournamentId}:admin`).emit('tournament:round-generated', {
      tournamentId,
      roundId,
      roundNumber,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Emit round published
   */
  static emitRoundPublished(tournamentId: string, roundId: string, roundNumber: number) {
    this.getIo().to(`tournament:${tournamentId}`).emit('tournament:round-published', {
      tournamentId,
      roundId,
      roundNumber,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Emit round deleted
   */
  static emitRoundDeleted(tournamentId: string, roundId: string) {
    this.getIo().to(`tournament:${tournamentId}:admin`).emit('tournament:round-deleted', {
      tournamentId,
      roundId,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Emit match result reported
   */
  static emitMatchResultReported(
    tournamentId: string,
    matchId: string,
    roundId: string,
    reportedBy: string
  ) {
    this.getIo().to(`tournament:${tournamentId}`).emit('tournament:match-result-reported', {
      tournamentId,
      matchId,
      roundId,
      reportedBy,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Emit match result overridden by judge
   */
  static emitMatchResultOverridden(
    tournamentId: string,
    matchId: string,
    roundId: string,
    overriddenBy: string
  ) {
    this.getIo().to(`tournament:${tournamentId}`).emit('tournament:match-result-overridden', {
      tournamentId,
      matchId,
      roundId,
      overriddenBy,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Emit standings updated
   */
  static emitStandingsUpdated(tournamentId: string) {
    this.getIo().to(`tournament:${tournamentId}`).emit('tournament:standings-updated', {
      tournamentId,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Emit standings settings changed (visibility or update mode)
   */
  static emitStandingsSettingsChanged(tournamentId: string) {
    this.getIo().to(`tournament:${tournamentId}`).emit('tournament:standings-settings-changed', {
      tournamentId,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Emit incident created
   */
  static emitIncidentCreated(
    tournamentId: string,
    incidentId: string,
    matchId: string,
    createdBy: string
  ) {
    // Notify admins/judges
    this.getIo().to(`tournament:${tournamentId}:admin`).emit('tournament:incident-created', {
      tournamentId,
      incidentId,
      matchId,
      createdBy,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Emit incident resolved
   */
  static emitIncidentResolved(
    tournamentId: string,
    matchId: string,
    resolvedBy: string
  ) {
    // Notify everyone watching this tournament
    this.getIo().to(`tournament:${tournamentId}`).emit('tournament:incident-resolved', {
      tournamentId,
      matchId,
      resolvedBy,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Emit player dropped
   */
  static emitPlayerDropped(
    tournamentId: string,
    participantId: string,
    userId: string
  ) {
    this.getIo().to(`tournament:${tournamentId}`).emit('tournament:player-dropped', {
      tournamentId,
      participantId,
      userId,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Emit player undropped (drop cancelled)
   */
  static emitPlayerUndropped(
    tournamentId: string,
    participantId: string,
    userId: string
  ) {
    this.getIo().to(`tournament:${tournamentId}`).emit('tournament:player-undropped', {
      tournamentId,
      participantId,
      userId,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Emit top cut started
   */
  static emitTopCutStarted(tournamentId: string) {
    this.getIo().to(`tournament:${tournamentId}`).emit('tournament:top-cut-started', {
      tournamentId,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Emit tournament completed
   */
  static emitTournamentCompleted(tournamentId: string) {
    this.getIo().to(`tournament:${tournamentId}`).emit('tournament:completed', {
      tournamentId,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Emit participant status changed (approved, rejected, waitlisted)
   */
  static emitParticipantStatusChanged(
    tournamentId: string,
    participantId: string,
    status: string,
    userId: string
  ) {
    // Notify the specific user
    this.getIo().to(`user:${userId}`).emit('tournament:participant-status-changed', {
      tournamentId,
      participantId,
      status,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Emit match lore counters updated
   */
  static emitMatchLoreUpdated(
    tournamentId: string,
    matchId: string,
    player1Lore: number,
    player2Lore: number
  ) {
    // Notify all participants and admins watching this tournament
    this.getIo().to(`tournament:${tournamentId}:participant`).emit('tournament:match-lore-updated', {
      tournamentId,
      matchId,
      player1Lore,
      player2Lore,
      timestamp: new Date().toISOString(),
    });

    // Also notify admins
    this.getIo().to(`tournament:${tournamentId}:admin`).emit('tournament:match-lore-updated', {
      tournamentId,
      matchId,
      player1Lore,
      player2Lore,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Emit new chat message to match participants
   */
  static emitMatchChatMessage(
    tournamentId: string,
    matchId: string,
    message: {
      id: string;
      content: string;
      createdAt: Date;
      sender: {
        id: string;
        username: string | null;
        discordUsername: string | null;
        avatar: string | null;
      };
    }
  ) {
    // Emit to participants room (both players will receive it)
    this.getIo().to(`tournament:${tournamentId}:participant`).emit('match:chat-message', {
      matchId,
      message: {
        id: message.id,
        content: message.content,
        createdAt: message.createdAt.toISOString(),
        sender: message.sender,
      },
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Emit round timer started
   * Notifies all participants that the round timer has begun
   */
  static emitTimerStarted(
    tournamentId: string,
    roundId: string,
    roundNumber: number,
    startedAt: Date
  ) {
    this.getIo().to(`tournament:${tournamentId}`).emit('tournament:timer-started', {
      tournamentId,
      roundId,
      roundNumber,
      startedAt: startedAt.toISOString(),
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Emit round timer adjusted
   * Notifies all participants that the round timer has been adjusted
   */
  static emitTimerAdjusted(
    tournamentId: string,
    roundId: string,
    adjustmentMinutes: number,
    totalAdjustmentMinutes: number
  ) {
    this.getIo().to(`tournament:${tournamentId}`).emit('tournament:timer-adjusted', {
      tournamentId,
      roundId,
      adjustmentMinutes,
      totalAdjustmentMinutes,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Emit match time extension granted
   * Notifies participants that a match has received extra time
   */
  static emitMatchTimeExtended(
    tournamentId: string,
    matchId: string,
    extensionMinutes: number,
    player1Id: string | null,
    player2Id: string | null
  ) {
    this.getIo().to(`tournament:${tournamentId}`).emit('tournament:match-time-extended', {
      tournamentId,
      matchId,
      extensionMinutes,
      player1Id,
      player2Id,
      timestamp: new Date().toISOString(),
    });
  }
}
