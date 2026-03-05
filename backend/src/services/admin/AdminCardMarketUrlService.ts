import { prisma } from '../../config/database';
import { CardMarketUrlChangeStatus } from '@prisma/client';
import { CardCacheService } from '../cards/CardCacheService';
import { CardPriceCacheService } from '../cards/CardPriceCacheService';

export class AdminCardMarketUrlService {
  /**
   * Get paginated list of CardMarket URL changes with filters
   */
  static async getUrlChanges(params: {
    status?: CardMarketUrlChangeStatus;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const { status, search, page = 1, limit = 50 } = params;

    const where: any = {};

    if (status) {
      where.status = status;
    }

    if (search) {
      where.OR = [
        {
          user: {
            OR: [
              { username: { contains: search, mode: 'insensitive' } },
              { discordUsername: { contains: search, mode: 'insensitive' } },
            ],
          },
        },
        {
          card: {
            translations: {
              some: {
                language: 'en',
                fullName: { contains: search, mode: 'insensitive' },
              },
            },
          },
        },
      ];
    }

    const [changes, total] = await Promise.all([
      prisma.cardMarketUrlChange.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              username: true,
              discordUsername: true,
              avatar: true,
            },
          },
          card: {
            select: {
              id: true,
              setCode: true,
              number: true,
              translations: {
                where: { language: 'en' },
                select: {
                  fullName: true,
                  thumbnailUrl: true,
                  imageUrl: true,
                },
              },
            },
          },
          reviewedBy: {
            select: {
              id: true,
              username: true,
              discordUsername: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.cardMarketUrlChange.count({ where }),
    ]);

    return {
      changes,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Get statistics for CardMarket URL changes
   */
  static async getUrlChangeStats() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [total, pending, approvedToday, revertedToday] = await Promise.all([
      prisma.cardMarketUrlChange.count(),
      prisma.cardMarketUrlChange.count({ where: { status: 'PENDING' } }),
      prisma.cardMarketUrlChange.count({
        where: {
          status: 'APPROVED',
          reviewedAt: { gte: today },
        },
      }),
      prisma.cardMarketUrlChange.count({
        where: {
          status: 'REVERTED',
          reviewedAt: { gte: today },
        },
      }),
    ]);

    return { total, pending, approvedToday, revertedToday };
  }

  /**
   * Approve a pending URL change (no card modification needed)
   */
  static async approveChange(changeId: string, reviewedById: string) {
    const change = await prisma.cardMarketUrlChange.findUnique({
      where: { id: changeId },
    });

    if (!change) {
      throw new Error('Change not found');
    }

    if (change.status !== 'PENDING') {
      throw new Error('Change already processed');
    }

    return prisma.cardMarketUrlChange.update({
      where: { id: changeId },
      data: {
        status: 'APPROVED',
        reviewedById,
        reviewedAt: new Date(),
      },
    });
  }

  /**
   * Revert a URL change: restore old URL/productId on the card
   */
  static async revertChange(changeId: string, reviewedById: string) {
    const change = await prisma.cardMarketUrlChange.findUnique({
      where: { id: changeId },
    });

    if (!change) {
      throw new Error('Change not found');
    }

    if (change.status !== 'PENDING') {
      throw new Error('Change already processed');
    }

    // Restore old values on the card
    await prisma.card.update({
      where: { id: change.cardId },
      data: {
        cardMarketUrl: change.oldUrl,
        cardMarketProductId: change.oldProductId,
      },
    });

    // Mark as reverted
    const updated = await prisma.cardMarketUrlChange.update({
      where: { id: changeId },
      data: {
        status: 'REVERTED',
        reviewedById,
        reviewedAt: new Date(),
      },
    });

    // Refresh caches
    await CardCacheService.refreshCardInCache(change.cardId);
    await CardPriceCacheService.reloadCache();

    return updated;
  }

  /**
   * Toggle CardMarket ban for a user
   */
  static async toggleCardMarketBan(userId: string, banned: boolean) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('User not found');
    }

    return prisma.user.update({
      where: { id: userId },
      data: { cardMarketBanned: banned },
    });
  }
}
