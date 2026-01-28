import { PrismaClient, DuelRoomStatus, DeckFormat, MatchFormat } from '@prisma/client';

const prisma = new PrismaClient();

export interface DuelListFilters {
  page?: number;
  limit?: number;
  status?: DuelRoomStatus;
  format?: DeckFormat;
  matchFormat?: MatchFormat;
  sortBy?: 'createdAt' | 'status';
  sortOrder?: 'asc' | 'desc';
}

export class AdminDuelService {
  /**
   * Get paginated list of duels
   */
  static async getAllDuels(filters: DuelListFilters = {}) {
    const { page = 1, limit = 20, status, format, matchFormat, sortBy = 'createdAt', sortOrder = 'desc' } = filters;
    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {};
    if (status) {
      where.status = status;
    }
    if (format) {
      where.format = format;
    }
    if (matchFormat) {
      where.matchFormat = matchFormat;
    }

    // Build orderBy clause
    const orderBy: any = { [sortBy]: sortOrder };

    const [duels, total] = await Promise.all([
      prisma.duelRoom.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          host: {
            select: {
              id: true,
              username: true,
              discordUsername: true,
              avatar: true,
            },
          },
          guest: {
            select: {
              id: true,
              username: true,
              discordUsername: true,
              avatar: true,
            },
          },
          gameState: {
            select: {
              player1Deck: {
                select: {
                  id: true,
                  name: true,
                  colors: true,
                },
              },
              player2Deck: {
                select: {
                  id: true,
                  name: true,
                  colors: true,
                },
              },
            },
          },
        },
      }),
      prisma.duelRoom.count({ where }),
    ]);

    // Map duels with display names
    const mappedDuels = duels.map(duel => ({
      id: duel.id,
      status: duel.status,
      format: duel.format,
      matchFormat: duel.matchFormat,
      options: {
        allowSpectators: duel.allowSpectators,
        spectatorCanSeeHands: duel.spectatorCanSeeHands,
        trainingMode: duel.trainingMode,
        revealedHands: duel.revealedHands,
      },
      createdAt: duel.createdAt,
      host: duel.host ? {
        id: duel.host.id,
        displayName: duel.host.username || duel.host.discordUsername || 'User',
        avatar: duel.host.avatar,
      } : null,
      guest: duel.guest ? {
        id: duel.guest.id,
        displayName: duel.guest.username || duel.guest.discordUsername || 'User',
        avatar: duel.guest.avatar,
      } : null,
      hostDeck: duel.gameState?.player1Deck ? {
        id: duel.gameState.player1Deck.id,
        name: duel.gameState.player1Deck.name,
        colors: duel.gameState.player1Deck.colors,
      } : null,
      guestDeck: duel.gameState?.player2Deck ? {
        id: duel.gameState.player2Deck.id,
        name: duel.gameState.player2Deck.name,
        colors: duel.gameState.player2Deck.colors,
      } : null,
    }));

    return {
      duels: mappedDuels,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Close/abandon a duel room (admin only)
   */
  static async closeDuelRoom(roomId: string) {
    const room = await prisma.duelRoom.findUnique({
      where: { id: roomId },
    });

    if (!room) {
      throw new Error('Duel room not found');
    }

    if (room.status === 'COMPLETED' || room.status === 'ABANDONED') {
      throw new Error('Room is already closed');
    }

    const updatedRoom = await prisma.duelRoom.update({
      where: { id: roomId },
      data: {
        status: 'ABANDONED',
        completedAt: new Date(),
      },
    });

    return {
      message: 'Duel room closed successfully',
      roomId: updatedRoom.id,
      status: updatedRoom.status,
    };
  }
}
