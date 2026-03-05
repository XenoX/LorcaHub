import { prisma } from '../config/database';

export class RateLimitService {
  // Daily limits per resource type
  static readonly LIMITS = {
    deck: 210,
    tournament: 10,
    cardmarket_url: 20,
  } as const;

  /**
   * Check if a user has reached their daily limit for a resource type
   * @returns Object with allowed status, current count, and limit
   */
  static async checkDailyLimit(
    userId: string,
    resourceType: 'deck' | 'tournament' | 'cardmarket_url'
  ): Promise<{ allowed: boolean; current: number; limit: number }> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const limit = this.LIMITS[resourceType];
    let count: number;

    switch (resourceType) {
      case 'deck':
        count = await prisma.deck.count({
          where: {
            userId,
            createdAt: { gte: today },
          },
        });
        break;
      case 'tournament':
        count = await prisma.tournament.count({
          where: {
            creatorId: userId,
            createdAt: { gte: today },
          },
        });
        break;
      case 'cardmarket_url':
        count = await prisma.cardMarketUrlChange.count({
          where: {
            userId,
            createdAt: { gte: today },
          },
        });
        break;
    }

    return {
      allowed: count < limit,
      current: count,
      limit,
    };
  }
}
