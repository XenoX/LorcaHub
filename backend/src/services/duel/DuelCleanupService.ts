import { prisma } from '../../config/database';
import { DuelRoomStatus } from '@prisma/client';
import { DuelSocketService } from './DuelSocketService';

// Inactivity thresholds in milliseconds
const THRESHOLDS = {
  // Rooms waiting for a guest: 2 hours
  WAITING: 2 * 60 * 60 * 1000,
  // Rooms in deck selection, toss, starting hands, mulligan: 1 hour
  PRE_GAME: 1 * 60 * 60 * 1000,
  // Rooms in progress: 48 hours
  IN_PROGRESS: 48 * 60 * 60 * 1000,
};

export interface CleanupResult {
  totalCleaned: number;
  byStatus: Record<string, number>;
  roomIds: string[];
  dataCleanedUp: {
    gameStates: number;
    histories: number;
    chatMessages: number;
    spectators: number;
  };
}

export class DuelCleanupService {
  /**
   * Clean up inactive duel rooms based on their status and last activity
   */
  static async cleanupInactiveRooms(): Promise<CleanupResult> {
    const now = new Date();
    const result: CleanupResult = {
      totalCleaned: 0,
      byStatus: {},
      roomIds: [],
      dataCleanedUp: {
        gameStates: 0,
        histories: 0,
        chatMessages: 0,
        spectators: 0,
      },
    };

    // Get all active rooms (not COMPLETED or ABANDONED)
    const activeRooms = await prisma.duelRoom.findMany({
      where: {
        status: {
          notIn: [DuelRoomStatus.COMPLETED, DuelRoomStatus.ABANDONED],
        },
      },
      select: {
        id: true,
        status: true,
        lastActivityAt: true,
      },
    });

    const roomsToClean: string[] = [];

    for (const room of activeRooms) {
      const inactiveMs = now.getTime() - room.lastActivityAt.getTime();
      let threshold: number;

      switch (room.status) {
        case DuelRoomStatus.WAITING:
          threshold = THRESHOLDS.WAITING;
          break;
        case DuelRoomStatus.DECK_SELECTION:
        case DuelRoomStatus.TOSS:
        case DuelRoomStatus.STARTING_HANDS:
        case DuelRoomStatus.MULLIGAN:
          threshold = THRESHOLDS.PRE_GAME;
          break;
        case DuelRoomStatus.IN_PROGRESS:
          threshold = THRESHOLDS.IN_PROGRESS;
          break;
        default:
          continue;
      }

      if (inactiveMs >= threshold) {
        roomsToClean.push(room.id);
        result.byStatus[room.status] = (result.byStatus[room.status] || 0) + 1;
      }
    }

    // Clean up the rooms
    if (roomsToClean.length > 0) {
      // Update rooms to ABANDONED status
      await prisma.duelRoom.updateMany({
        where: {
          id: { in: roomsToClean },
        },
        data: {
          status: DuelRoomStatus.ABANDONED,
          completedAt: now,
        },
      });

      // Notify connected clients that rooms have been closed
      for (const roomId of roomsToClean) {
        DuelSocketService.emitRoomClosed(roomId);
      }

      // Clean up game data for abandoned rooms
      const [gameStates, histories, chatMessages, spectators] = await Promise.all([
        prisma.duelGameState.deleteMany({
          where: { roomId: { in: roomsToClean } },
        }),
        prisma.duelHistory.deleteMany({
          where: { roomId: { in: roomsToClean } },
        }),
        prisma.duelChatMessage.deleteMany({
          where: { roomId: { in: roomsToClean } },
        }),
        prisma.duelSpectator.deleteMany({
          where: { roomId: { in: roomsToClean } },
        }),
      ]);

      result.totalCleaned = roomsToClean.length;
      result.roomIds = roomsToClean;
      result.dataCleanedUp = {
        gameStates: gameStates.count,
        histories: histories.count,
        chatMessages: chatMessages.count,
        spectators: spectators.count,
      };
    }

    return result;
  }

  /**
   * Get statistics about inactive rooms that would be cleaned
   */
  static async getInactiveRoomsStats(): Promise<{
    wouldClean: number;
    byStatus: Record<string, number>;
  }> {
    const now = new Date();
    const stats = {
      wouldClean: 0,
      byStatus: {} as Record<string, number>,
    };

    const activeRooms = await prisma.duelRoom.findMany({
      where: {
        status: {
          notIn: [DuelRoomStatus.COMPLETED, DuelRoomStatus.ABANDONED],
        },
      },
      select: {
        id: true,
        status: true,
        lastActivityAt: true,
      },
    });

    for (const room of activeRooms) {
      const inactiveMs = now.getTime() - room.lastActivityAt.getTime();
      let threshold: number;

      switch (room.status) {
        case DuelRoomStatus.WAITING:
          threshold = THRESHOLDS.WAITING;
          break;
        case DuelRoomStatus.DECK_SELECTION:
        case DuelRoomStatus.TOSS:
        case DuelRoomStatus.STARTING_HANDS:
        case DuelRoomStatus.MULLIGAN:
          threshold = THRESHOLDS.PRE_GAME;
          break;
        case DuelRoomStatus.IN_PROGRESS:
          threshold = THRESHOLDS.IN_PROGRESS;
          break;
        default:
          continue;
      }

      if (inactiveMs >= threshold) {
        stats.wouldClean++;
        stats.byStatus[room.status] = (stats.byStatus[room.status] || 0) + 1;
      }
    }

    return stats;
  }
}
