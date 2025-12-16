import { prisma } from '../../config/database';
import { ReferenceDataCacheService } from '../cards/ReferenceDataCacheService';

export class SetService {
  /**
   * Get all sets with translations (from cache)
   */
  static async getAllSets(language: string = 'en') {
    // Get sets from cache (without card count)
    const cachedSets = await ReferenceDataCacheService.getAllSets(language);

    // Get card counts from database (this is dynamic data)
    const cardCounts = await prisma.card.groupBy({
      by: ['setCode'],
      _count: { id: true },
    });

    const countMap = new Map(cardCounts.map((c) => [c.setCode, c._count.id]));

    return cachedSets.map((set) => ({
      ...set,
      cardCount: countMap.get(set.setCode) || 0,
    }));
  }

  /**
   * Get a specific set by setCode (from cache)
   */
  static async getSetByCode(setCode: string, language: string = 'en') {
    // Get set from cache
    const cachedSet = await ReferenceDataCacheService.getSetByCode(setCode, language);

    if (!cachedSet) {
      return null;
    }

    // Get card count from database (dynamic data)
    const cardCount = await prisma.card.count({
      where: { setCode },
    });

    return {
      ...cachedSet,
      cardCount,
    };
  }
}
