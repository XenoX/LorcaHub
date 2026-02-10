import { getSocketInstance } from '../../config/socketInstance';
import { DuelRoomWithDetails } from './DuelRoomService';
import { DuelActionType } from '@prisma/client';

export interface DuelAction {
  type: DuelActionType;
  playerId: string;
  playerNumber: 1 | 2;
  turn: number;
  data: Record<string, any>;
  timestamp: Date;
}

export interface StateUpdate {
  player1State?: any;
  player2State?: any;
  currentTurn?: number;
  activePlayer?: number;
  phase?: string;
  victoryClaimBy?: number | null;
  drawClaimBy?: number | null;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatar: string | null;
  content: string;
  createdAt: Date;
}

/**
 * Socket.IO service for duel real-time events
 *
 * Room structure:
 * - duel:{roomId}           -> All (players + spectators)
 * - duel:{roomId}:players   -> Players only
 * - duel:{roomId}:spectators -> Spectators only
 */
export class DuelSocketService {
  private static getIo() {
    return getSocketInstance();
  }

  // ============================================
  // PLAYMAT STORE (in-memory, per session)
  // ============================================
  private static playmats: Map<string, { player1?: string; player2?: string }> = new Map();

  /**
   * Set a player's playmat URL for a room
   */
  static setPlaymat(roomId: string, playerNumber: 1 | 2, playmatUrl: string | null): void {
    let roomPlaymats = this.playmats.get(roomId);
    if (!roomPlaymats) {
      roomPlaymats = {};
      this.playmats.set(roomId, roomPlaymats);
    }
    if (playerNumber === 1) {
      roomPlaymats.player1 = playmatUrl || undefined;
    } else {
      roomPlaymats.player2 = playmatUrl || undefined;
    }
  }

  /**
   * Get playmats for a room
   */
  static getPlaymats(roomId: string): { player1?: string; player2?: string } {
    return this.playmats.get(roomId) || {};
  }

  /**
   * Clear playmats for a room (call when room is closed)
   */
  static clearPlaymats(roomId: string): void {
    this.playmats.delete(roomId);
  }

  /**
   * Emit playmat update to all in room
   */
  static emitPlaymatUpdated(roomId: string, playerNumber: 1 | 2, playmatUrl: string | null): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:playmat-updated', {
      playerNumber,
      playmatUrl,
    });
  }

  // ============================================
  // ROOM EVENTS
  // ============================================

  /**
   * Emit when a player joins the room
   */
  static emitPlayerJoined(
    roomId: string,
    player: { id: string; username: string | null; discordUsername: string | null; avatar: string | null },
    role: 'host' | 'guest'
  ): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:player-joined', {
      player,
      role,
    });
  }

  /**
   * Emit when a player leaves the room
   */
  static emitPlayerLeft(roomId: string, playerId: string, role: 'host' | 'guest'): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:player-left', {
      playerId,
      role,
    });
  }

  /**
   * Emit when a player selects their deck
   */
  static emitDeckSelected(
    roomId: string,
    playerId: string,
    playerNumber: 1 | 2,
    deckInfo: { id: string; name: string; colors: string[] }
  ): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:deck-selected', {
      playerId,
      playerNumber,
      deck: deckInfo,
    });
  }

  /**
   * Emit when a player is ready
   */
  static emitPlayerReady(roomId: string, playerId: string, playerNumber: 1 | 2, mulliganCount?: number): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:player-ready', {
      playerId,
      playerNumber,
      mulliganCount,
    });
  }

  /**
   * Emit when a player cancels ready
   */
  static emitPlayerUnready(roomId: string, playerId: string, playerNumber: 1 | 2): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:player-unready', {
      playerId,
      playerNumber,
    });
  }

  /**
   * Emit toss result to all players
   */
  static emitTossResult(
    roomId: string,
    result: { method: 'random' | 'manual'; firstPlayer: 1 | 2 }
  ): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:toss-result', result);
  }

  /**
   * Emit when the room is closed/abandoned by host
   */
  static emitRoomClosed(roomId: string): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:room-closed', { roomId });
  }

  /**
   * Emit when the game starts
   */
  static emitGameStarted(roomId: string, initialState: any): void {
    const io = this.getIo();
    io.to(`duel:${roomId}:players`).emit('duel:game-started', {
      ...initialState,
    });

    // Spectators get filtered state
    io.to(`duel:${roomId}:spectators`).emit('duel:game-started', {
      phase: initialState.phase,
      currentTurn: initialState.currentTurn,
      activePlayer: initialState.activePlayer,
    });
  }

  /**
   * Emit room status change
   */
  static emitRoomStatusChanged(roomId: string, status: string): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:room-status-changed', { status });
  }

  // ============================================
  // GAME STATE EVENTS
  // ============================================

  /**
   * Emit full state update to a specific player
   */
  static emitStateToPlayer(roomId: string, playerId: string, state: any): void {
    const io = this.getIo();
    io.to(`user:${playerId}`).emit('duel:state-sync', state);
  }

  /**
   * Emit deck cards to a specific player (for search deck feature)
   */
  static emitSearchDeckCards(playerId: string, deck: any[]): void {
    const io = this.getIo();
    io.to(`user:${playerId}`).emit('duel:search-deck-cards', { deck });
  }

  /**
   * Emit action performed (visible to opponent)
   * Used for actions that affect visible game state
   */
  static emitActionPerformed(roomId: string, action: DuelAction): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:action-performed', action);
  }

  /**
   * Emit private action (only to the acting player)
   * Used for actions like drawing cards that opponent shouldn't see details of
   */
  static emitPrivateAction(roomId: string, playerId: string, action: DuelAction): void {
    const io = this.getIo();
    io.to(`user:${playerId}`).emit('duel:private-action', action);
  }

  /**
   * Emit opponent action (sanitized version for opponent)
   * E.g., "Player drew a card" without revealing which card
   */
  static emitOpponentAction(
    roomId: string,
    excludePlayerId: string,
    action: { type: string; playerNumber: 1 | 2; summary: string; toInk?: number; toHand?: number; toTop?: number; toBottom?: number; toDiscard?: number; shuffled?: number; scryCount?: number }
  ): void {
    const io = this.getIo();
    // Emit to room except the acting player
    io.to(`duel:${roomId}`).except(`user:${excludePlayerId}`).emit('duel:opponent-action', action);
  }

  /**
   * Emit turn change
   */
  static emitTurnChanged(roomId: string, turn: number, activePlayer: 1 | 2): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:turn-changed', {
      turn,
      activePlayer,
    });
  }

  /**
   * Emit lore update
   */
  static emitLoreUpdated(
    roomId: string,
    playerNumber: 1 | 2,
    lore: number,
    delta: number
  ): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:lore-updated', {
      playerNumber,
      lore,
      delta,
    });
  }

  /**
   * Emit card revealed to all (e.g., when inking with reveal)
   */
  static emitCardRevealed(
    roomId: string,
    playerNumber: 1 | 2,
    card: { instanceId: string; cardId: string; name: string; imageUrl: string; imageUrls?: Record<string, string>; cardNames?: Record<string, string>; cardType?: string },
    context: string,
    handIndex?: number
  ): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:card-revealed', {
      playerNumber,
      card,
      context,
      handIndex,
    });
  }

  /**
   * Emit when opponent chooses cards from player's hand
   */
  static emitHandCardsChosen(
    roomId: string,
    chooserPlayerNumber: 1 | 2,
    targetPlayerNumber: 1 | 2,
    cardIndices: number[],
    cardInstanceIds: string[]
  ): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:hand-cards-chosen', {
      chooserPlayerNumber,
      targetPlayerNumber,
      cardIndices,
      cardInstanceIds,
    });
  }

  /**
   * Emit when opponent chooses cards from player's board
   */
  static emitBoardCardsChosen(
    roomId: string,
    chooserPlayerNumber: 1 | 2,
    targetPlayerNumber: 1 | 2,
    cardInstanceIds: string[]
  ): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:board-cards-chosen', {
      chooserPlayerNumber,
      targetPlayerNumber,
      cardInstanceIds,
    });
  }

  /**
   * Emit when a player reveals their full hand
   */
  static emitFullHandRevealed(
    roomId: string,
    playerNumber: 1 | 2,
    cards: { instanceId: string; cardId: string; name: string; imageUrl: string; imageUrls?: Record<string, string>; cardNames?: Record<string, string>; cardType?: string }[]
  ): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:full-hand-revealed', {
      playerNumber,
      cards,
    });
  }

  /**
   * Emit when a player reveals their ink cards
   */
  static emitInkCardsRevealed(
    roomId: string,
    playerNumber: 1 | 2,
    cards: { instanceId: string; cardId: string; name: string; imageUrl?: string; imageUrls?: Record<string, string>; isTapped: boolean }[]
  ): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:ink-cards-revealed', {
      playerNumber,
      cards,
    });
  }

  /**
   * Emit revealed scry state to opponent and spectators
   */
  static emitRevealedScryState(
    roomId: string,
    excludePlayerId: string,
    playerNumber: 1 | 2,
    scryState: any
  ): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).except(`user:${excludePlayerId}`).emit('duel:revealed-scry-state', {
      playerNumber,
      scryState,
    });
  }

  /**
   * Emit scry state to spectators only (when spectatorCanSeeHands is true)
   */
  static emitScryStateToSpectators(
    roomId: string,
    playerNumber: 1 | 2,
    scryState: any
  ): void {
    const io = this.getIo();
    io.to(`duel:${roomId}:spectators`).emit('duel:revealed-scry-state', {
      playerNumber,
      scryState,
    });
  }

  /**
   * Emit when player hides their scry
   */
  static emitScryHidden(
    roomId: string,
    excludePlayerId: string,
    playerNumber: 1 | 2
  ): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).except(`user:${excludePlayerId}`).emit('duel:scry-hidden', {
      playerNumber,
    });
  }

  /**
   * Emit scry hidden to spectators only (when spectatorCanSeeHands is true)
   */
  static emitScryHiddenToSpectators(
    roomId: string,
    playerNumber: 1 | 2
  ): void {
    const io = this.getIo();
    io.to(`duel:${roomId}:spectators`).emit('duel:scry-hidden', {
      playerNumber,
    });
  }

  // ============================================
  // GAME END EVENTS
  // ============================================

  /**
   * Emit victory claim (player declares victory)
   */
  static emitVictoryClaimed(roomId: string, claimedBy: 1 | 2): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:victory-claimed', { claimedBy });
  }

  /**
   * Emit victory confirmation response
   */
  static emitVictoryResponse(roomId: string, confirmed: boolean): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:victory-response', { confirmed });
  }

  /**
   * Emit game completed (single game result)
   */
  static emitGameCompleted(
    roomId: string,
    winnerId: string | null,
    reason: 'surrender' | 'victory_confirmed' | 'timeout' | 'draw'
  ): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:game-completed', {
      winnerId,
      reason,
    });
  }

  /**
   * Emit game result with match score (for BO3/BO5)
   */
  static emitGameResult(
    roomId: string,
    gameWinnerId: string | null,
    reason: 'surrender' | 'victory_confirmed' | 'draw',
    matchScore: { player1Wins: number; player2Wins: number; draws: number },
    matchComplete: boolean,
    matchWinnerId: string | null
  ): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:game-result', {
      gameWinnerId,
      reason,
      matchScore,
      matchComplete,
      matchWinnerId,
    });
  }

  /**
   * Emit draw claimed (player declares draw)
   */
  static emitDrawClaimed(roomId: string, claimedBy: 1 | 2): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:draw-claimed', { claimedBy });
  }

  /**
   * Emit draw response
   */
  static emitDrawResponse(roomId: string, confirmed: boolean): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:draw-response', { confirmed });
  }

  /**
   * Emit next game ready (for BO3/BO5 matches)
   */
  static emitNextGameReady(roomId: string, gameNumber: number): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:next-game-ready', { gameNumber });
  }

  /**
   * Emit rematch created (after a completed match)
   */
  static emitRematchCreated(
    originalRoomId: string,
    data: { newRoomId: string; initiatorId: string; initiatorName: string }
  ): void {
    const io = this.getIo();
    io.to(`duel:${originalRoomId}`).emit('duel:rematch-created', data);
  }

  /**
   * Emit room options changed
   */
  static emitRoomOptionsChanged(
    roomId: string,
    options: {
      format: string;
      matchFormat: string;
      allowSpectators: boolean;
      spectatorCanSeeHands: boolean;
      trainingMode: boolean;
      revealedHands: boolean;
      decksReset?: boolean;
    }
  ): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:room-options-changed', options);
  }

  /**
   * Emit deck changed notification (between games)
   */
  static emitDeckChanged(
    roomId: string,
    playerNumber: 1 | 2,
    playerId: string,
    deckInfo: { id: string; name: string; colors: string[] }
  ): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:deck-changed', {
      playerNumber,
      playerId,
      deck: deckInfo,
    });
  }

  // ============================================
  // CHAT EVENTS
  // ============================================

  /**
   * Emit chat message
   */
  static emitChatMessage(roomId: string, message: ChatMessage): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:chat-message', message);
  }

  // ============================================
  // SPECTATOR EVENTS
  // ============================================

  /**
   * Emit spectator joined
   */
  static emitSpectatorJoined(
    roomId: string,
    spectator: { id: string; username: string | null; discordUsername: string | null }
  ): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:spectator-joined', { spectator });
  }

  /**
   * Emit spectator left
   */
  static emitSpectatorLeft(roomId: string, spectatorId: string): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:spectator-left', { spectatorId });
  }

  /**
   * Emit to kick all non-players from the room (when spectators are not allowed and guest joins)
   */
  static emitSpectatorsKicked(roomId: string): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:spectators-kicked');
  }

  /**
   * Emit to notify a specific user they have been kicked by the host
   */
  static emitUserKicked(roomId: string, kickedUserId: string, role: 'guest' | 'spectator'): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:user-kicked', { userId: kickedUserId, role });
  }

  /**
   * Emit when decks have been reset (e.g., when guest is kicked)
   */
  static emitDecksReset(roomId: string): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:decks-reset');
  }

  /**
   * Emit player connection status change
   */
  static emitPlayerConnectionStatus(
    roomId: string,
    playerId: string,
    playerNumber: 1 | 2,
    isConnected: boolean
  ): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:player-connection-status', {
      playerId,
      playerNumber,
      isConnected,
    });
  }

  /**
   * Emit state to spectators (filtered based on settings)
   */
  static emitStateToSpectators(
    roomId: string,
    state: any,
    canSeeHands: boolean
  ): void {
    const io = this.getIo();

    let spectatorState = { ...state };

    if (!canSeeHands) {
      // Hide hand contents, only show count
      if (spectatorState.player1State) {
        spectatorState.player1State = {
          ...spectatorState.player1State,
          hand: spectatorState.player1State.hand?.map(() => ({ hidden: true })) || [],
        };
      }
      if (spectatorState.player2State) {
        spectatorState.player2State = {
          ...spectatorState.player2State,
          hand: spectatorState.player2State.hand?.map(() => ({ hidden: true })) || [],
        };
      }
    }

    io.to(`duel:${roomId}:spectators`).emit('duel:state-sync', spectatorState);
  }

  // ============================================
  // ACTION CARD EVENTS
  // ============================================

  /**
   * Emit when an action card becomes active (played and stays visible)
   */
  static emitActionCardActive(
    roomId: string,
    card: any,
    ownerPlayerNumber: 1 | 2,
    playedAtTurn: number
  ): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:action-card-active', {
      card,
      ownerPlayerNumber,
      playedAtTurn,
    });
  }

  /**
   * Emit when an action card is dismissed
   */
  static emitActionCardDismissed(roomId: string, dismissedBy: 1 | 2): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:action-card-dismissed', {
      dismissedBy,
    });
  }

  // ============================================
  // ERROR EVENTS
  // ============================================

  /**
   * Emit error to specific user
   */
  static emitError(userId: string, error: { code: string; message: string }): void {
    const io = this.getIo();
    io.to(`user:${userId}`).emit('duel:error', error);
  }

  /**
   * Emit room error to all in room
   */
  static emitRoomError(roomId: string, error: { code: string; message: string }): void {
    const io = this.getIo();
    io.to(`duel:${roomId}`).emit('duel:error', error);
  }
}
