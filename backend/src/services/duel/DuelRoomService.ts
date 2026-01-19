import { prisma } from '../../config/database';
import { DuelRoomStatus, DeckFormat, DuelActionType, MatchFormat } from '@prisma/client';
import { nanoid } from 'nanoid';
import { DuelSocketService } from './DuelSocketService';

export interface CreateRoomDto {
  format: DeckFormat;
  matchFormat?: MatchFormat;
  allowSpectators: boolean;
  spectatorCanSeeHands: boolean;
}

export interface DeckInfo {
  id: string;
  name: string;
  colors: string[];
}

export interface DuelRoomWithDetails {
  id: string;
  code: string;
  status: DuelRoomStatus;
  format: DeckFormat;
  matchFormat: MatchFormat;
  allowSpectators: boolean;
  spectatorCanSeeHands: boolean;
  createdAt: Date;
  startedAt: Date | null;
  completedAt: Date | null;
  host: {
    id: string;
    username: string | null;
    discordUsername: string | null;
    avatar: string | null;
  };
  guest: {
    id: string;
    username: string | null;
    discordUsername: string | null;
    avatar: string | null;
  } | null;
  winner: {
    id: string;
    username: string | null;
    discordUsername: string | null;
  } | null;
  hostDeckId: string | null;
  guestDeckId: string | null;
  hostDeck: DeckInfo | null;
  guestDeck: DeckInfo | null;
  previousHostDeckId: string | null;
  previousGuestDeckId: string | null;
  firstPlayer: 1 | 2 | null;
  spectatorCount: number;
  spectators: {
    id: string;
    username: string | null;
    discordUsername: string | null;
  }[];
  // Match scoring fields (BO3/BO5)
  player1Wins: number;
  player2Wins: number;
  draws: number;
  currentGameNumber: number;
  matchId: string | null;
  // Game results for BO3/BO5
  gameResults?: {
    gameNumber: number;
    winnerId: string | null;
    firstPlayer: number;
    reason: string;
    completedAt: Date;
  }[];
}

/**
 * Generate a unique 6-character room code
 */
function generateRoomCode(): string {
  // Use uppercase letters and numbers, avoiding ambiguous characters (0, O, I, L)
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return code;
}

export class DuelRoomService {
  /**
   * Create a new duel room
   */
  static async createRoom(hostId: string, settings: CreateRoomDto): Promise<DuelRoomWithDetails> {
    // Generate unique code (retry if collision)
    let code: string;
    let attempts = 0;
    const maxAttempts = 10;

    do {
      code = generateRoomCode();
      const existing = await prisma.duelRoom.findUnique({ where: { code } });
      if (!existing) break;
      attempts++;
    } while (attempts < maxAttempts);

    if (attempts >= maxAttempts) {
      throw new Error('ROOM_CODE_GENERATION_FAILED');
    }

    // Generate matchId for BO3/BO5 matches
    const matchFormat = settings.matchFormat || MatchFormat.BO1;
    const matchId = matchFormat !== MatchFormat.BO1 ? nanoid() : null;

    const room = await prisma.duelRoom.create({
      data: {
        code,
        hostId,
        format: settings.format,
        matchFormat,
        matchId,
        allowSpectators: settings.allowSpectators,
        spectatorCanSeeHands: settings.spectatorCanSeeHands,
        status: DuelRoomStatus.WAITING,
      },
      include: {
        host: {
          select: { id: true, username: true, discordUsername: true, avatar: true },
        },
        guest: {
          select: { id: true, username: true, discordUsername: true, avatar: true },
        },
        winner: {
          select: { id: true, username: true, discordUsername: true },
        },
        gameState: {
          select: { player1DeckId: true, player2DeckId: true, previousPlayer1DeckId: true, previousPlayer2DeckId: true },
        },
        _count: {
          select: { spectators: true },
        },
      },
    });

    return this.formatRoomWithDetails(room);
  }

  /**
   * Get room by code
   */
  static async getRoomByCode(code: string): Promise<DuelRoomWithDetails | null> {
    const room = await prisma.duelRoom.findUnique({
      where: { code: code.toUpperCase() },
      include: {
        host: {
          select: { id: true, username: true, discordUsername: true, avatar: true },
        },
        guest: {
          select: { id: true, username: true, discordUsername: true, avatar: true },
        },
        winner: {
          select: { id: true, username: true, discordUsername: true },
        },
        gameState: {
          select: { player1DeckId: true, player2DeckId: true, previousPlayer1DeckId: true, previousPlayer2DeckId: true },
        },
        spectators: {
          select: {
            user: {
              select: { id: true, username: true, discordUsername: true },
            },
          },
        },
        _count: {
          select: { spectators: true },
        },
      },
    });

    if (!room) return null;
    return this.formatRoomWithDetails(room);
  }

  /**
   * Get room by ID
   */
  static async getRoomById(roomId: string): Promise<DuelRoomWithDetails | null> {
    const room = await prisma.duelRoom.findUnique({
      where: { id: roomId },
      include: {
        host: {
          select: { id: true, username: true, discordUsername: true, avatar: true },
        },
        guest: {
          select: { id: true, username: true, discordUsername: true, avatar: true },
        },
        winner: {
          select: { id: true, username: true, discordUsername: true },
        },
        gameState: {
          select: { player1DeckId: true, player2DeckId: true, previousPlayer1DeckId: true, previousPlayer2DeckId: true },
        },
        spectators: {
          select: {
            user: {
              select: { id: true, username: true, discordUsername: true },
            },
          },
        },
        _count: {
          select: { spectators: true },
        },
      },
    });

    if (!room) return null;
    return this.formatRoomWithDetails(room);
  }

  /**
   * Join a room as guest
   */
  static async joinRoom(code: string, guestId: string): Promise<DuelRoomWithDetails> {
    const room = await prisma.duelRoom.findUnique({
      where: { code: code.toUpperCase() },
    });

    if (!room) {
      throw new Error('ROOM_NOT_FOUND');
    }

    if (room.hostId === guestId) {
      throw new Error('CANNOT_JOIN_OWN_ROOM');
    }

    if (room.guestId) {
      throw new Error('ROOM_FULL');
    }

    if (room.status !== DuelRoomStatus.WAITING) {
      throw new Error('ROOM_NOT_AVAILABLE');
    }

    // Remove from spectators if the user was watching
    const deletedSpectator = await prisma.duelSpectator.deleteMany({
      where: { roomId: room.id, userId: guestId },
    });

    // If the user was a spectator, emit spectator-left event
    if (deletedSpectator.count > 0) {
      DuelSocketService.emitSpectatorLeft(room.id, guestId);
    }

    const updated = await prisma.duelRoom.update({
      where: { id: room.id },
      data: {
        guestId,
        status: DuelRoomStatus.DECK_SELECTION,
        lastActivityAt: new Date(),
      },
      include: {
        host: {
          select: { id: true, username: true, discordUsername: true, avatar: true },
        },
        guest: {
          select: { id: true, username: true, discordUsername: true, avatar: true },
        },
        winner: {
          select: { id: true, username: true, discordUsername: true },
        },
        gameState: {
          select: { player1DeckId: true, player2DeckId: true, previousPlayer1DeckId: true, previousPlayer2DeckId: true },
        },
        _count: {
          select: { spectators: true },
        },
      },
    });

    // Record action in history
    await prisma.duelHistory.create({
      data: {
        roomId: room.id,
        playerId: guestId,
        turn: 0,
        actionType: DuelActionType.JOIN_ROOM,
        actionData: {},
      },
    });

    // Emit player joined event to notify host
    DuelSocketService.emitPlayerJoined(
      room.id,
      {
        id: updated.guest!.id,
        username: updated.guest!.username,
        discordUsername: updated.guest!.discordUsername,
        avatar: updated.guest!.avatar,
      },
      'guest'
    );

    // Emit room status changed
    DuelSocketService.emitRoomStatusChanged(room.id, updated.status);

    return this.formatRoomWithDetails(updated);
  }

  /**
   * Close/abandon a room (only host can do this before game starts)
   */
  static async closeRoom(roomId: string, userId: string): Promise<void> {
    const room = await prisma.duelRoom.findUnique({
      where: { id: roomId },
    });

    if (!room) {
      throw new Error('ROOM_NOT_FOUND');
    }

    if (room.hostId !== userId) {
      throw new Error('NOT_AUTHORIZED');
    }

    if (room.status === DuelRoomStatus.COMPLETED) {
      throw new Error('ROOM_ALREADY_COMPLETED');
    }

    await prisma.duelRoom.update({
      where: { id: roomId },
      data: {
        status: DuelRoomStatus.ABANDONED,
        completedAt: new Date(),
      },
    });

    // Notify all users in the room that it has been closed
    DuelSocketService.emitRoomClosed(roomId);
  }

  /**
   * Leave a room (guest leaves, or player surrenders during game)
   */
  static async leaveRoom(roomId: string, userId: string): Promise<void> {
    const room = await prisma.duelRoom.findUnique({
      where: { id: roomId },
    });

    if (!room) {
      throw new Error('ROOM_NOT_FOUND');
    }

    // If guest leaves before game starts
    if (room.guestId === userId && room.status === DuelRoomStatus.DECK_SELECTION) {
      await prisma.duelRoom.update({
        where: { id: roomId },
        data: {
          guestId: null,
          status: DuelRoomStatus.WAITING,
          lastActivityAt: new Date(),
        },
      });
      return;
    }

    // If game is in progress, treat as surrender
    if (room.status === DuelRoomStatus.IN_PROGRESS) {
      const winnerId = room.hostId === userId ? room.guestId : room.hostId;
      await prisma.duelRoom.update({
        where: { id: roomId },
        data: {
          status: DuelRoomStatus.COMPLETED,
          winnerId,
          completedAt: new Date(),
        },
      });
    }
  }

  /**
   * Join as spectator
   */
  static async joinAsSpectator(roomId: string, userId: string): Promise<void> {
    const room = await prisma.duelRoom.findUnique({
      where: { id: roomId },
    });

    if (!room) {
      throw new Error('ROOM_NOT_FOUND');
    }

    if (!room.allowSpectators) {
      throw new Error('SPECTATORS_NOT_ALLOWED');
    }

    if (room.hostId === userId || room.guestId === userId) {
      throw new Error('ALREADY_PLAYER');
    }

    // Upsert to avoid duplicates
    await prisma.duelSpectator.upsert({
      where: {
        roomId_userId: { roomId, userId },
      },
      create: { roomId, userId },
      update: {},
    });
  }

  /**
   * Leave as spectator
   */
  static async leaveAsSpectator(roomId: string, userId: string): Promise<void> {
    await prisma.duelSpectator.deleteMany({
      where: { roomId, userId },
    });
  }

  /**
   * Get spectators list
   */
  static async getSpectators(roomId: string): Promise<{ id: string; username: string | null; discordUsername: string | null; avatar: string | null }[]> {
    const spectators = await prisma.duelSpectator.findMany({
      where: { roomId },
      include: {
        user: {
          select: { id: true, username: true, discordUsername: true, avatar: true },
        },
      },
      orderBy: { joinedAt: 'asc' },
    });

    return spectators.map((s) => s.user);
  }

  /**
   * Check if user is authorized to view/interact with room
   */
  static async getUserRole(
    roomId: string,
    userId: string
  ): Promise<'host' | 'guest' | 'spectator' | null> {
    const room = await prisma.duelRoom.findUnique({
      where: { id: roomId },
      include: {
        spectators: {
          where: { userId },
        },
      },
    });

    if (!room) return null;

    if (room.hostId === userId) return 'host';
    if (room.guestId === userId) return 'guest';
    if (room.spectators.length > 0) return 'spectator';

    return null;
  }

  /**
   * Get user's active rooms (hosting or playing)
   */
  static async getUserActiveRooms(userId: string): Promise<DuelRoomWithDetails[]> {
    const rooms = await prisma.duelRoom.findMany({
      where: {
        OR: [{ hostId: userId }, { guestId: userId }],
        status: {
          in: [
            DuelRoomStatus.WAITING,
            DuelRoomStatus.DECK_SELECTION,
            DuelRoomStatus.STARTING_HANDS,
            DuelRoomStatus.MULLIGAN,
            DuelRoomStatus.IN_PROGRESS,
            DuelRoomStatus.BETWEEN_GAMES,
          ],
        },
      },
      include: {
        host: {
          select: { id: true, username: true, discordUsername: true, avatar: true },
        },
        guest: {
          select: { id: true, username: true, discordUsername: true, avatar: true },
        },
        winner: {
          select: { id: true, username: true, discordUsername: true },
        },
        gameState: {
          select: { player1DeckId: true, player2DeckId: true, previousPlayer1DeckId: true, previousPlayer2DeckId: true },
        },
        _count: {
          select: { spectators: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return rooms.map((r) => this.formatRoomWithDetails(r));
  }

  /**
   * Get user's completed rooms (history)
   */
  static async getUserRoomHistory(
    userId: string,
    limit: number = 20
  ): Promise<DuelRoomWithDetails[]> {
    const rooms = await prisma.duelRoom.findMany({
      where: {
        OR: [{ hostId: userId }, { guestId: userId }],
        status: DuelRoomStatus.COMPLETED,
      },
      include: {
        host: {
          select: { id: true, username: true, discordUsername: true, avatar: true },
        },
        guest: {
          select: { id: true, username: true, discordUsername: true, avatar: true },
        },
        winner: {
          select: { id: true, username: true, discordUsername: true },
        },
        gameState: {
          select: {
            player1DeckId: true,
            player2DeckId: true,
            previousPlayer1DeckId: true,
            previousPlayer2DeckId: true,
            firstPlayer: true,
            player1Deck: {
              select: { id: true, name: true, colors: true },
            },
            player2Deck: {
              select: { id: true, name: true, colors: true },
            },
          },
        },
        gameResults: {
          select: {
            gameNumber: true,
            winnerId: true,
            firstPlayer: true,
            reason: true,
            completedAt: true,
          },
          orderBy: { gameNumber: 'asc' },
        },
        _count: {
          select: { spectators: true },
        },
      },
      orderBy: { completedAt: 'desc' },
      take: limit,
    });

    return rooms.map((r) => this.formatRoomWithDetails(r));
  }

  /**
   * Update room's last activity timestamp
   */
  static async updateActivity(roomId: string): Promise<void> {
    await prisma.duelRoom.update({
      where: { id: roomId },
      data: { lastActivityAt: new Date() },
    });
  }

  /**
   * Format room with details for API response
   */
  private static formatRoomWithDetails(room: any): DuelRoomWithDetails {
    return {
      id: room.id,
      code: room.code,
      status: room.status,
      format: room.format,
      matchFormat: room.matchFormat,
      allowSpectators: room.allowSpectators,
      spectatorCanSeeHands: room.spectatorCanSeeHands,
      createdAt: room.createdAt,
      startedAt: room.startedAt,
      completedAt: room.completedAt,
      host: room.host,
      guest: room.guest,
      winner: room.winner,
      hostDeckId: room.gameState?.player1DeckId || null,
      guestDeckId: room.gameState?.player2DeckId || null,
      hostDeck: room.gameState?.player1Deck || null,
      guestDeck: room.gameState?.player2Deck || null,
      previousHostDeckId: room.gameState?.previousPlayer1DeckId || null,
      previousGuestDeckId: room.gameState?.previousPlayer2DeckId || null,
      firstPlayer: room.gameState?.firstPlayer || null,
      spectatorCount: room._count?.spectators || 0,
      spectators: room.spectators?.map((s: any) => s.user) || [],
      // Match scoring fields
      player1Wins: room.player1Wins || 0,
      player2Wins: room.player2Wins || 0,
      draws: room.draws || 0,
      currentGameNumber: room.currentGameNumber || 1,
      matchId: room.matchId || null,
      // Game results for BO3/BO5
      gameResults: room.gameResults || [],
    };
  }

  /**
   * Check if a match is complete based on the format
   * BO1: always true after 1 game
   * BO3: true if player1Wins >= 2 OR player2Wins >= 2 OR gamesPlayed >= 3
   * BO5: true if player1Wins >= 3 OR player2Wins >= 3 OR gamesPlayed >= 5
   */
  static isMatchComplete(
    matchFormat: MatchFormat,
    player1Wins: number,
    player2Wins: number,
    draws: number
  ): boolean {
    const gamesPlayed = player1Wins + player2Wins + draws;

    switch (matchFormat) {
      case MatchFormat.BO1:
        return gamesPlayed >= 1;
      case MatchFormat.BO3:
        return player1Wins >= 2 || player2Wins >= 2 || gamesPlayed >= 3;
      case MatchFormat.BO5:
        return player1Wins >= 3 || player2Wins >= 3 || gamesPlayed >= 5;
      default:
        return true;
    }
  }

  /**
   * Get the winner of the match (null if no clear winner or match not complete)
   */
  static getMatchWinnerId(
    room: { hostId: string; guestId: string | null; matchFormat: MatchFormat; player1Wins: number; player2Wins: number }
  ): string | null {
    if (room.player1Wins > room.player2Wins) {
      return room.hostId;
    } else if (room.player2Wins > room.player1Wins) {
      return room.guestId;
    }
    return null; // Draw or tie
  }

  /**
   * Prepare room for next game in the match (BO3/BO5)
   * Resets game state but keeps deck selections
   */
  static async prepareNextGame(roomId: string): Promise<DuelRoomWithDetails> {
    const room = await prisma.duelRoom.findUnique({
      where: { id: roomId },
      include: {
        gameState: true,
      },
    });

    if (!room) {
      throw new Error('ROOM_NOT_FOUND');
    }

    if (room.status !== DuelRoomStatus.BETWEEN_GAMES) {
      throw new Error('INVALID_ROOM_STATUS');
    }

    if (room.matchFormat === MatchFormat.BO1) {
      throw new Error('NEXT_GAME_NOT_AVAILABLE_FOR_BO1');
    }

    // Check if match is already complete
    if (this.isMatchComplete(room.matchFormat, room.player1Wins, room.player2Wins, room.draws)) {
      throw new Error('MATCH_ALREADY_COMPLETE');
    }

    // Update room status to DECK_SELECTION for next game
    // Players can change their deck between games
    const updated = await prisma.duelRoom.update({
      where: { id: roomId },
      data: {
        status: DuelRoomStatus.DECK_SELECTION,
        currentGameNumber: room.currentGameNumber + 1,
        lastActivityAt: new Date(),
      },
      include: {
        host: {
          select: { id: true, username: true, discordUsername: true, avatar: true },
        },
        guest: {
          select: { id: true, username: true, discordUsername: true, avatar: true },
        },
        winner: {
          select: { id: true, username: true, discordUsername: true },
        },
        gameState: {
          select: { player1DeckId: true, player2DeckId: true, previousPlayer1DeckId: true, previousPlayer2DeckId: true },
        },
        _count: {
          select: { spectators: true },
        },
      },
    });

    // Reset game state for next game (keep deck IDs for pre-selection)
    if (room.gameState) {
      await prisma.duelGameState.update({
        where: { roomId },
        data: {
          player1Ready: false,
          player2Ready: false,
          currentTurn: 1,
          activePlayer: 1,
          phase: 'starting',
          victoryClaimBy: null,
          drawClaimBy: null,
          tossMethod: null,
          firstPlayer: null,
          tossCompletedAt: null,
          // Reset player states (will be re-initialized when game starts)
          player1State: {},
          player2State: {},
        },
      });
    }

    // Emit room status change
    DuelSocketService.emitRoomStatusChanged(roomId, DuelRoomStatus.DECK_SELECTION);
    DuelSocketService.emitNextGameReady(roomId, updated.currentGameNumber);

    return this.formatRoomWithDetails(updated);
  }

  /**
   * Record a game result and update match score
   */
  static async recordGameResult(
    roomId: string,
    winnerId: string | null, // null for draw
    reason: 'victory_confirmed' | 'surrender' | 'draw'
  ): Promise<{ matchComplete: boolean; matchWinnerId: string | null }> {
    const room = await prisma.duelRoom.findUnique({
      where: { id: roomId },
      include: { gameState: true },
    });

    if (!room) {
      throw new Error('ROOM_NOT_FOUND');
    }

    const isHostWinner = winnerId === room.hostId;
    const isGuestWinner = winnerId === room.guestId;
    const isDraw = winnerId === null && reason === 'draw';

    // Record individual game result
    await prisma.duelGameResult.create({
      data: {
        roomId,
        gameNumber: room.currentGameNumber,
        winnerId,
        firstPlayer: room.gameState?.firstPlayer || 1,
        reason,
      },
    });

    // Update scores
    const updatedRoom = await prisma.duelRoom.update({
      where: { id: roomId },
      data: {
        player1Wins: isHostWinner ? room.player1Wins + 1 : room.player1Wins,
        player2Wins: isGuestWinner ? room.player2Wins + 1 : room.player2Wins,
        draws: isDraw ? room.draws + 1 : room.draws,
        lastActivityAt: new Date(),
      },
    });

    // Check if match is complete
    const matchComplete = this.isMatchComplete(
      updatedRoom.matchFormat,
      updatedRoom.player1Wins,
      updatedRoom.player2Wins,
      updatedRoom.draws
    );

    // Determine final status
    if (matchComplete) {
      const matchWinnerId = this.getMatchWinnerId(updatedRoom);
      await prisma.duelRoom.update({
        where: { id: roomId },
        data: {
          status: DuelRoomStatus.COMPLETED,
          winnerId: matchWinnerId,
          completedAt: new Date(),
        },
      });
      return { matchComplete: true, matchWinnerId };
    } else {
      // Match continues - set status to BETWEEN_GAMES
      await prisma.duelRoom.update({
        where: { id: roomId },
        data: {
          status: DuelRoomStatus.BETWEEN_GAMES,
        },
      });
      // Save current deck IDs as previous deck IDs (for deck change warning)
      if (room.gameState) {
        await prisma.duelGameState.update({
          where: { roomId },
          data: {
            previousPlayer1DeckId: room.gameState.player1DeckId,
            previousPlayer2DeckId: room.gameState.player2DeckId,
          },
        });
      }
      return { matchComplete: false, matchWinnerId: null };
    }
  }
}
