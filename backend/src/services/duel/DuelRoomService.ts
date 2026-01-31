import { prisma } from '../../config/database';
import { DuelRoomStatus, DeckFormat, DuelActionType, MatchFormat } from '@prisma/client';
import { nanoid } from 'nanoid';
import { DuelSocketService } from './DuelSocketService';
import { DuelTrackingService } from '../deckPlay/DuelTrackingService';

export interface CreateRoomDto {
  format: DeckFormat;
  matchFormat?: MatchFormat;
  allowSpectators: boolean;
  spectatorCanSeeHands: boolean;
  trainingMode?: boolean;
  revealedHands?: boolean;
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
  trainingMode: boolean;
  revealedHands: boolean;
  createdAt: Date;
  startedAt: Date | null;
  completedAt: Date | null;
  host: {
    id: string;
    username: string | null;
    discordUsername: string | null;
    avatar: string | null;
    team: { id: string; name: string; logoUrl: string | null } | null;
  };
  guest: {
    id: string;
    username: string | null;
    discordUsername: string | null;
    avatar: string | null;
    team: { id: string; name: string; logoUrl: string | null } | null;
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
  // Tracking session IDs (null means tracking disabled)
  hostTrackingSessionId: string | null;
  guestTrackingSessionId: string | null;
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

/**
 * User select with team info for duel room
 */
const userSelectWithTeam = {
  id: true,
  username: true,
  discordUsername: true,
  avatar: true,
  teamMemberships: {
    select: {
      team: {
        select: { id: true, name: true, logoUrl: true },
      },
    },
    take: 1, // User can only be in one team
  },
};

/**
 * Format user with team info
 */
function formatUserWithTeam(user: any) {
  if (!user) return null;
  return {
    id: user.id,
    username: user.username,
    discordUsername: user.discordUsername,
    avatar: user.avatar,
    team: user.teamMemberships?.[0]?.team || null,
  };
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
        trainingMode: settings.trainingMode ?? false,
        revealedHands: settings.revealedHands ?? false,
        status: DuelRoomStatus.WAITING,
      },
      include: {
        host: {
          select: userSelectWithTeam,
        },
        guest: {
          select: userSelectWithTeam,
        },
        winner: {
          select: { id: true, username: true, discordUsername: true },
        },
        gameState: {
          select: { player1DeckId: true, player2DeckId: true, previousPlayer1DeckId: true, previousPlayer2DeckId: true, firstPlayer: true, player1TrackingSessionId: true, player2TrackingSessionId: true },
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
          select: userSelectWithTeam,
        },
        guest: {
          select: userSelectWithTeam,
        },
        winner: {
          select: { id: true, username: true, discordUsername: true },
        },
        gameState: {
          select: { player1DeckId: true, player2DeckId: true, previousPlayer1DeckId: true, previousPlayer2DeckId: true, firstPlayer: true, player1TrackingSessionId: true, player2TrackingSessionId: true },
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
          select: userSelectWithTeam,
        },
        guest: {
          select: userSelectWithTeam,
        },
        winner: {
          select: { id: true, username: true, discordUsername: true },
        },
        gameState: {
          select: { player1DeckId: true, player2DeckId: true, previousPlayer1DeckId: true, previousPlayer2DeckId: true, firstPlayer: true, player1TrackingSessionId: true, player2TrackingSessionId: true },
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
          select: userSelectWithTeam,
        },
        guest: {
          select: userSelectWithTeam,
        },
        winner: {
          select: { id: true, username: true, discordUsername: true },
        },
        gameState: {
          select: { player1DeckId: true, player2DeckId: true, previousPlayer1DeckId: true, previousPlayer2DeckId: true, firstPlayer: true, player1TrackingSessionId: true, player2TrackingSessionId: true },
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

    // If spectators are not allowed, kick any pending users who were viewing the room
    if (!room.allowSpectators) {
      DuelSocketService.emitSpectatorsKicked(room.id);
    }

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

    const preGameStatuses: DuelRoomStatus[] = [
      DuelRoomStatus.WAITING,
      DuelRoomStatus.DECK_SELECTION,
      DuelRoomStatus.TOSS,
    ];

    // If guest leaves before game starts, free their spot
    if (room.guestId === userId && preGameStatuses.includes(room.status)) {
      // Reset room to waiting state
      await prisma.duelRoom.update({
        where: { id: roomId },
        data: {
          guestId: null,
          status: DuelRoomStatus.WAITING,
          lastActivityAt: new Date(),
        },
      });

      // Delete game state if exists (contains deck selections, toss, etc.)
      await prisma.duelGameState.deleteMany({
        where: { roomId },
      });

      // Notify other users (host and spectators) that the guest left
      DuelSocketService.emitPlayerLeft(roomId, userId, 'guest');
      DuelSocketService.emitRoomStatusChanged(roomId, DuelRoomStatus.WAITING);

      return;
    }

    // If game is in progress, treat as surrender
    if (room.status === DuelRoomStatus.IN_PROGRESS ||
        room.status === DuelRoomStatus.STARTING_HANDS ||
        room.status === DuelRoomStatus.MULLIGAN) {
      const winnerId = room.hostId === userId ? room.guestId : room.hostId;
      await prisma.duelRoom.update({
        where: { id: roomId },
        data: {
          status: DuelRoomStatus.COMPLETED,
          winnerId,
          completedAt: new Date(),
        },
      });
      // Clear history and chat messages when match is completed by surrender
      await prisma.duelHistory.deleteMany({
        where: { roomId },
      });
      await prisma.duelChatMessage.deleteMany({
        where: { roomId },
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
   * Kick a user from the room (host only)
   */
  static async kickUser(roomId: string, hostId: string, targetUserId: string): Promise<{ role: 'guest' | 'spectator' }> {
    const room = await prisma.duelRoom.findUnique({
      where: { id: roomId },
    });

    if (!room) {
      throw new Error('ROOM_NOT_FOUND');
    }

    if (room.hostId !== hostId) {
      throw new Error('NOT_HOST');
    }

    // Cannot kick self
    if (targetUserId === hostId) {
      throw new Error('CANNOT_KICK_SELF');
    }

    // Check if target is the guest
    if (room.guestId === targetUserId) {
      // Only allow kicking guest before game starts
      const preGameStatuses: DuelRoomStatus[] = [DuelRoomStatus.WAITING, DuelRoomStatus.DECK_SELECTION, DuelRoomStatus.TOSS];
      if (!preGameStatuses.includes(room.status)) {
        throw new Error('CANNOT_KICK_DURING_GAME');
      }

      // Remove guest
      await prisma.duelRoom.update({
        where: { id: roomId },
        data: {
          guestId: null,
          status: DuelRoomStatus.WAITING,
          lastActivityAt: new Date(),
        },
      });

      // Delete game state (this also resets deck selections)
      await prisma.duelGameState.deleteMany({
        where: { roomId },
      });

      // Notify via WebSocket
      DuelSocketService.emitUserKicked(roomId, targetUserId, 'guest');
      DuelSocketService.emitPlayerLeft(roomId, targetUserId, 'guest');
      DuelSocketService.emitRoomStatusChanged(roomId, DuelRoomStatus.WAITING);
      // Notify that decks have been reset
      DuelSocketService.emitDecksReset(roomId);

      return { role: 'guest' };
    }

    // Check if target is a spectator
    const spectator = await prisma.duelSpectator.findUnique({
      where: { roomId_userId: { roomId, userId: targetUserId } },
    });

    if (spectator) {
      // Remove spectator
      await prisma.duelSpectator.delete({
        where: { roomId_userId: { roomId, userId: targetUserId } },
      });

      // Notify via WebSocket
      DuelSocketService.emitUserKicked(roomId, targetUserId, 'spectator');
      DuelSocketService.emitSpectatorLeft(roomId, targetUserId);

      return { role: 'spectator' };
    }

    throw new Error('USER_NOT_IN_ROOM');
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
          select: userSelectWithTeam,
        },
        guest: {
          select: userSelectWithTeam,
        },
        winner: {
          select: { id: true, username: true, discordUsername: true },
        },
        gameState: {
          select: { player1DeckId: true, player2DeckId: true, previousPlayer1DeckId: true, previousPlayer2DeckId: true, firstPlayer: true, player1TrackingSessionId: true, player2TrackingSessionId: true },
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
          select: userSelectWithTeam,
        },
        guest: {
          select: userSelectWithTeam,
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
      trainingMode: room.trainingMode ?? false,
      revealedHands: room.revealedHands ?? false,
      createdAt: room.createdAt,
      startedAt: room.startedAt,
      completedAt: room.completedAt,
      host: formatUserWithTeam(room.host)!,
      guest: formatUserWithTeam(room.guest),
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
      // Tracking session IDs
      hostTrackingSessionId: room.gameState?.player1TrackingSessionId || null,
      guestTrackingSessionId: room.gameState?.player2TrackingSessionId || null,
    };
  }

  /**
   * Update room options (host only, only in WAITING or DECK_SELECTION status)
   */
  static async updateRoomOptions(
    roomId: string,
    hostId: string,
    options: {
      format?: DeckFormat;
      matchFormat?: MatchFormat;
      allowSpectators?: boolean;
      spectatorCanSeeHands?: boolean;
      trainingMode?: boolean;
      revealedHands?: boolean;
    }
  ): Promise<{ room: DuelRoomWithDetails; decksReset: boolean }> {
    const room = await prisma.duelRoom.findUnique({
      where: { id: roomId },
    });

    if (!room) {
      throw new Error('ROOM_NOT_FOUND');
    }

    if (room.hostId !== hostId) {
      throw new Error('NOT_HOST');
    }

    // Only allow changes in WAITING or DECK_SELECTION status
    if (room.status !== DuelRoomStatus.WAITING && room.status !== DuelRoomStatus.DECK_SELECTION) {
      throw new Error('CANNOT_UPDATE_OPTIONS');
    }

    // Validate format if provided
    if (options.format && !Object.values(DeckFormat).includes(options.format)) {
      throw new Error('INVALID_FORMAT');
    }

    // Validate matchFormat if provided
    if (options.matchFormat && !Object.values(MatchFormat).includes(options.matchFormat)) {
      throw new Error('INVALID_MATCH_FORMAT');
    }

    // Build update data (only include provided options)
    const updateData: any = {};
    if (options.format !== undefined) updateData.format = options.format;
    if (options.matchFormat !== undefined) updateData.matchFormat = options.matchFormat;
    if (options.allowSpectators !== undefined) updateData.allowSpectators = options.allowSpectators;
    if (options.spectatorCanSeeHands !== undefined) updateData.spectatorCanSeeHands = options.spectatorCanSeeHands;
    if (options.trainingMode !== undefined) updateData.trainingMode = options.trainingMode;
    if (options.revealedHands !== undefined) updateData.revealedHands = options.revealedHands;

    // If format changes and we're in DECK_SELECTION, we need to reset deck selections
    // since the selected decks might not be compatible with the new format
    let decksReset = false;
    if (options.format && options.format !== room.format && room.status === DuelRoomStatus.DECK_SELECTION) {
      // Delete the game state to force deck re-selection
      await prisma.duelGameState.deleteMany({
        where: { roomId },
      });
      decksReset = true;
    }

    await prisma.duelRoom.update({
      where: { id: roomId },
      data: updateData,
    });

    // If allowSpectators changed from true to false, kick all spectators
    if (options.allowSpectators === false && room.allowSpectators === true) {
      // Delete all spectators from DB
      await prisma.duelSpectator.deleteMany({
        where: { roomId },
      });
      // Notify spectators to leave
      DuelSocketService.emitSpectatorsKicked(roomId);
    }

    const updatedRoom = await this.getRoomById(roomId) as DuelRoomWithDetails;
    return { room: updatedRoom, decksReset };
  }

  /**
   * Create a rematch with the same options as the original room
   */
  static async createRematch(
    originalRoomId: string,
    initiatorId: string
  ): Promise<{ newRoom: DuelRoomWithDetails; opponentId: string }> {
    // 1. Get the original room
    const originalRoom = await prisma.duelRoom.findUnique({
      where: { id: originalRoomId },
      include: { host: true, guest: true },
    });

    if (!originalRoom) {
      throw new Error('ROOM_NOT_FOUND');
    }

    if (originalRoom.status !== DuelRoomStatus.COMPLETED) {
      throw new Error('MATCH_NOT_COMPLETED');
    }

    // 2. Verify that the initiator was a player
    const isHost = originalRoom.hostId === initiatorId;
    const isGuest = originalRoom.guestId === initiatorId;
    if (!isHost && !isGuest) {
      throw new Error('NOT_A_PLAYER');
    }

    // 3. Determine the opponent
    const opponentId = isHost ? originalRoom.guestId : originalRoom.hostId;
    if (!opponentId) {
      throw new Error('NO_OPPONENT');
    }

    // 4. Create new room with same options
    const newRoom = await this.createRoom(initiatorId, {
      format: originalRoom.format,
      matchFormat: originalRoom.matchFormat,
      allowSpectators: originalRoom.allowSpectators,
      spectatorCanSeeHands: originalRoom.spectatorCanSeeHands,
      trainingMode: originalRoom.trainingMode,
      revealedHands: originalRoom.revealedHands,
    });

    return { newRoom, opponentId };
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
          select: userSelectWithTeam,
        },
        guest: {
          select: userSelectWithTeam,
        },
        winner: {
          select: { id: true, username: true, discordUsername: true },
        },
        gameState: {
          select: { player1DeckId: true, player2DeckId: true, previousPlayer1DeckId: true, previousPlayer2DeckId: true, firstPlayer: true, player1TrackingSessionId: true, player2TrackingSessionId: true },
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

    // Clear history from previous game
    await prisma.duelHistory.deleteMany({
      where: { roomId },
    });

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

    // Record in deck play tracking system
    try {
      await DuelTrackingService.recordDuelGame(
        roomId,
        winnerId,
        reason,
        room.currentGameNumber
      );
    } catch (error) {
      // Don't fail the game result if tracking fails
      console.error('Error recording duel game in tracking system:', error);
    }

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
      // Clear history when match is completed
      await prisma.duelHistory.deleteMany({
        where: { roomId },
      });
      // Clear chat messages when match is completed
      await prisma.duelChatMessage.deleteMany({
        where: { roomId },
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
