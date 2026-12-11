import { prisma } from '../../config/database';
import { DeckPlayGameResult, MatchFormat } from '@prisma/client';

// Special ID to indicate auto-creation at match recording time
export const AUTO_SESSION_ID = '__auto__';

interface DeckSnapshot {
  deckCards: Array<{
    cardId: string;
    quantity: number;
    isSideboard: boolean;
  }>;
  colors: string[];
  format: string;
  name: string;
}

/**
 * Service for tracking duel games in the deck play system
 */
export class DuelTrackingService {
  /**
   * Create a deck snapshot for a session
   */
  private static async createDeckSnapshot(deckId: string): Promise<DeckSnapshot> {
    const deck = await prisma.deck.findUnique({
      where: { id: deckId },
      include: {
        deckCards: {
          select: {
            cardId: true,
            quantity: true,
            isSideboard: true,
          },
        },
      },
    });

    if (!deck) {
      throw new Error('Deck not found');
    }

    // Lists are not played: no sessions, no duel tracking
    if (deck.kind === 'LIST') {
      throw new Error('A list cannot be played');
    }

    return {
      deckCards: deck.deckCards,
      colors: deck.colors,
      format: deck.format,
      name: deck.name,
    };
  }

  /**
   * Get or create a duel session for today
   * Session name format: "LorcaHub Duel DD/MM/YY"
   * Uses transaction to avoid race conditions
   */
  static async getOrCreateDuelSession(
    deckId: string,
    userId: string
  ): Promise<{ id: string; name: string; isNew: boolean }> {
    // Verify deck ownership or team membership
    const deck = await prisma.deck.findUnique({
      where: { id: deckId },
      select: { id: true, userId: true, sharedWithTeam: true },
    });

    if (!deck) {
      throw new Error('Deck not found');
    }

    // Check if user is owner or team member with access
    if (deck.userId !== userId) {
      if (deck.sharedWithTeam) {
        const sharedTeam = await prisma.teamMember.findFirst({
          where: {
            userId,
            team: {
              members: {
                some: {
                  userId: deck.userId,
                },
              },
            },
          },
        });

        if (!sharedTeam) {
          throw new Error('You do not have access to this deck');
        }
      } else {
        throw new Error('You do not have access to this deck');
      }
    }

    // Generate today's session name
    const today = new Date();
    const day = String(today.getDate()).padStart(2, '0');
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const year = String(today.getFullYear()).slice(-2);
    const sessionName = `LorcaHub Duel ${day}/${month}/${year}`;

    // Use transaction to avoid race conditions
    return await prisma.$transaction(async (tx) => {
      // Check if session already exists for today (get the oldest one to handle duplicates)
      const existingSession = await tx.deckPlaySession.findFirst({
        where: {
          deckId,
          name: sessionName,
        },
        orderBy: { createdAt: 'asc' },
        select: { id: true, name: true },
      });

      if (existingSession) {
        return { ...existingSession, isNew: false };
      }

      // Create new session with deck snapshot
      const snapshot = await this.createDeckSnapshot(deckId);
      const newSession = await tx.deckPlaySession.create({
        data: {
          deckId,
          name: sessionName,
          deckSnapshot: snapshot as any,
        },
        select: { id: true, name: true },
      });

      return { ...newSession, isNew: true };
    });
  }

  /**
   * Record a duel game result
   * Creates a match on first game, adds games for subsequent games in the match
   */
  static async recordDuelGame(
    roomId: string,
    winnerId: string | null,
    reason: 'victory_confirmed' | 'surrender' | 'draw',
    gameNumber: number
  ): Promise<void> {
    // Get room and game state with tracking info
    const room = await prisma.duelRoom.findUnique({
      where: { id: roomId },
      include: {
        gameState: true,
        host: {
          select: { id: true, username: true, discordUsername: true },
        },
        guest: {
          select: { id: true, username: true, discordUsername: true },
        },
      },
    });

    if (!room || !room.gameState || !room.guest) {
      return; // No tracking possible
    }

    const gameState = room.gameState;
    const firstPlayer = gameState.firstPlayer || 1;

    // Process tracking for player 1 (host)
    if (gameState.player1TrackingSessionId && gameState.player1DeckId) {
      await this.processPlayerTracking(
        roomId,
        1,
        room.hostId,
        room.guestId!,
        gameState.player1TrackingSessionId,
        gameState.player1TrackingMatchId,
        gameState.player1DeckId,
        winnerId,
        reason,
        firstPlayer === 1,
        gameNumber,
        room.matchFormat,
        room.guest.username || room.guest.discordUsername || 'Unknown',
        gameState.player2DeckId || undefined
      );
    }

    // Process tracking for player 2 (guest)
    if (gameState.player2TrackingSessionId && gameState.player2DeckId) {
      await this.processPlayerTracking(
        roomId,
        2,
        room.guestId!,
        room.hostId,
        gameState.player2TrackingSessionId,
        gameState.player2TrackingMatchId,
        gameState.player2DeckId,
        winnerId,
        reason,
        firstPlayer === 2,
        gameNumber,
        room.matchFormat,
        room.host.username || room.host.discordUsername || 'Unknown',
        gameState.player1DeckId || undefined
      );
    }
  }

  /**
   * Process tracking for a single player
   */
  private static async processPlayerTracking(
    roomId: string,
    playerNumber: 1 | 2,
    playerId: string,
    opponentId: string,
    sessionId: string,
    existingMatchId: string | null,
    deckId: string,
    winnerId: string | null,
    reason: string,
    wentFirst: boolean,
    gameNumber: number,
    matchFormat: MatchFormat,
    opponentName: string,
    opponentDeckId?: string
  ): Promise<void> {
    let matchId = existingMatchId;
    let actualSessionId = sessionId;

    // If session is "__auto__", create it now (on first game only)
    if (sessionId === AUTO_SESSION_ID && gameNumber === 1) {
      const autoSession = await this.getOrCreateDuelSession(deckId, playerId);
      actualSessionId = autoSession.id;

      // Update the game state with the real session ID
      await prisma.duelGameState.update({
        where: { roomId },
        data: playerNumber === 1
          ? { player1TrackingSessionId: actualSessionId }
          : { player2TrackingSessionId: actualSessionId },
      });
    } else if (sessionId === AUTO_SESSION_ID) {
      // For subsequent games, we need to get the real session ID from gameState
      const gameState = await prisma.duelGameState.findUnique({
        where: { roomId },
        select: { player1TrackingSessionId: true, player2TrackingSessionId: true },
      });
      actualSessionId = playerNumber === 1
        ? gameState?.player1TrackingSessionId || sessionId
        : gameState?.player2TrackingSessionId || sessionId;
    }

    // If first game, create the match
    if (gameNumber === 1 || !matchId) {
      // Get opponent deck colors and archetypes
      const opponentDeck = await prisma.deck.findUnique({
        where: { id: opponentDeckId },
        select: { colors: true, archetypes: true },
      });

      const match = await prisma.deckPlayMatch.create({
        data: {
          sessionId: actualSessionId,
          opponentName,
          opponentColors: opponentDeck?.colors || [],
          opponentArchetypes: opponentDeck?.archetypes || [],
          format: matchFormat,
          createdById: playerId,
          duelRoomId: roomId,
        },
      });

      matchId = match.id;

      // Store the match ID in game state
      await prisma.duelGameState.update({
        where: { roomId },
        data: playerNumber === 1
          ? { player1TrackingMatchId: matchId }
          : { player2TrackingMatchId: matchId },
      });
    }

    // Determine game result for this player
    let result: DeckPlayGameResult;
    if (reason === 'draw' || winnerId === null) {
      result = 'DRAW';
    } else if (winnerId === playerId) {
      result = 'WIN';
    } else {
      result = 'LOSS';
    }

    // Create the game record
    await prisma.deckPlayGame.create({
      data: {
        matchId,
        gameNumber,
        result,
        wentFirst,
        notes: null,
      },
    });
  }

  /**
   * Update notes for a game
   */
  static async updateGameNotes(
    roomId: string,
    userId: string,
    gameNumber: number,
    notes: string
  ): Promise<void> {
    // Get the room and game state
    const room = await prisma.duelRoom.findUnique({
      where: { id: roomId },
      include: {
        gameState: true,
      },
    });

    if (!room || !room.gameState) {
      throw new Error('Room not found');
    }

    // Determine which player the user is
    const isHost = room.hostId === userId;
    const isGuest = room.guestId === userId;

    if (!isHost && !isGuest) {
      throw new Error('User is not a player in this room');
    }

    const matchId = isHost
      ? room.gameState.player1TrackingMatchId
      : room.gameState.player2TrackingMatchId;

    if (!matchId) {
      throw new Error('No tracking match found for this player');
    }

    // Find and update the game
    const game = await prisma.deckPlayGame.findFirst({
      where: {
        matchId,
        gameNumber,
      },
    });

    if (!game) {
      throw new Error('Game not found');
    }

    await prisma.deckPlayGame.update({
      where: { id: game.id },
      data: { notes: notes.trim() || null },
    });
  }

  /**
   * Get tracking info for a player in a room
   */
  static async getPlayerTrackingInfo(
    roomId: string,
    userId: string
  ): Promise<{ sessionId: string | null; matchId: string | null } | null> {
    const room = await prisma.duelRoom.findUnique({
      where: { id: roomId },
      include: {
        gameState: true,
      },
    });

    if (!room || !room.gameState) {
      return null;
    }

    const isHost = room.hostId === userId;

    if (isHost) {
      return {
        sessionId: room.gameState.player1TrackingSessionId,
        matchId: room.gameState.player1TrackingMatchId,
      };
    } else if (room.guestId === userId) {
      return {
        sessionId: room.gameState.player2TrackingSessionId,
        matchId: room.gameState.player2TrackingMatchId,
      };
    }

    return null;
  }
}
