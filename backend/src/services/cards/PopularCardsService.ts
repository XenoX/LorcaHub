import { prisma } from '../../config/database';
import { redisClient } from '../../config/redis';
import { CardRarity } from '@prisma/client';

// Types for popular cards
export interface PopularCardFilters {
  format?: 'CORE' | 'INFINITY' | 'ALL';
  colors?: string[];
  rarities?: CardRarity[];
  limit?: number;
  offset?: number;
  language?: string;
}

export interface PopularCardResult {
  cardId: string;
  fullName: string;
  imageUrl: string;
  fallbackImageUrl: string; // Fallback image if primary fails (404)
  colors: string[];
  rarity: string;
  type: string;
  cost: number;
  setCode: string;
  number: number;
  deckCount: number;
  totalDecks: number;
  percentage: number;
  coreAllowed: boolean;
  infinityAllowed: boolean;
}

export interface PopularCardWithCollection extends PopularCardResult {
  owned: number;
  foilOwned: number;
}

// Cache configuration
const CACHE_PREFIX = 'popular-cards:';
const CACHE_META_KEY = 'popular-cards:meta';
const CACHE_TTL = 43200; // 12 hours

// Only consider decks from the last 3 months for popularity calculation
const DECK_RECENCY_MONTHS = 3;

// Standard rarities to prioritize for display (over enchanted, iconic, special, epic)
const STANDARD_RARITIES = new Set<CardRarity>([
  'COMMON',
  'UNCOMMON',
  'RARE',
  'SUPER_RARE',
  'LEGENDARY',
]);

/**
 * Check if a rarity is a standard rarity (not special/promo)
 */
function isStandardRarity(rarity: CardRarity): boolean {
  return STANDARD_RARITIES.has(rarity);
}

// Internal type for cached data (language-independent)
interface CachedPopularCard {
  cardId: string;
  englishFullName: string;
  imageUrl: string; // LorcanaJSON image
  colors: string[];
  rarity: string;
  type: string;
  cost: number;
  setCode: string;
  number: number;
  deckCount: number;
  totalDecks: number;
  percentage: number;
  coreAllowed: boolean;
  infinityAllowed: boolean;
}

export class PopularCardsService {
  /**
   * Generate a cache key based on filters (language-independent)
   */
  private static getCacheKey(filters: PopularCardFilters): string {
    const parts = [
      filters.format || 'CORE',
      filters.colors?.sort().join(',') || 'all',
      filters.rarities?.sort().join(',') || 'all',
      // Note: offset/limit not in cache key - we cache ALL results and paginate after
    ];
    return `${CACHE_PREFIX}${parts.join(':')}`;
  }

  /**
   * Get cached popularity data (language-independent)
   * Returns all cards sorted by popularity, without pagination
   */
  private static async getCachedPopularityData(filters: PopularCardFilters): Promise<{
    cards: CachedPopularCard[];
    total: number;
  }> {
    const format = filters.format || 'CORE';
    const cacheKey = this.getCacheKey(filters);

    // Try to get from cache
    try {
      const cached = await redisClient.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (error) {
      console.error('Redis cache read error:', error);
    }

    // Build format filter for cards
    const formatFilter: any = {};
    if (format === 'CORE') {
      formatFilter.coreAllowed = true;
    } else if (format === 'INFINITY') {
      formatFilter.coreAllowed = false;
      formatFilter.infinityAllowed = true;
    }

    // Build color filter for cards
    const colorFilter: any = {};
    if (filters.colors && filters.colors.length > 0) {
      colorFilter.hasSome = filters.colors;
    }

    // Build rarity filter
    const rarityFilter: any = {};
    if (filters.rarities && filters.rarities.length > 0) {
      rarityFilter.in = filters.rarities;
    }

    // Get all cards with English translations (for grouping by fullName)
    const cardsWithTranslations = await prisma.card.findMany({
      where: {
        ...formatFilter,
        ...(Object.keys(colorFilter).length > 0 && { colors: colorFilter }),
        ...(Object.keys(rarityFilter).length > 0 && { rarity: rarityFilter }),
      },
      include: {
        translations: {
          where: { language: 'en' },
          select: {
            fullName: true,
            name: true,
          },
        },
      },
    });

    // Group cards by fullName (to handle reprints)
    const cardsByFullName = new Map<
      string,
      {
        cardIds: string[];
        representativeCard: (typeof cardsWithTranslations)[0];
      }
    >();

    for (const card of cardsWithTranslations) {
      const fullName = card.translations[0]?.fullName;
      if (!fullName) continue;

      const existing = cardsByFullName.get(fullName);
      if (existing) {
        existing.cardIds.push(card.id);
        // Prefer standard rarity cards over special rarities (enchanted, iconic, etc.)
        // If both are same category, prefer most recent (highest setCode)
        const currentIsStandard = isStandardRarity(existing.representativeCard.rarity);
        const newIsStandard = isStandardRarity(card.rarity);

        if (
          (!currentIsStandard && newIsStandard) || // New is standard, current is special -> switch
          (currentIsStandard === newIsStandard && card.setCode > existing.representativeCard.setCode) // Same category, prefer most recent
        ) {
          existing.representativeCard = card;
        }
      } else {
        cardsByFullName.set(fullName, {
          cardIds: [card.id],
          representativeCard: card,
        });
      }
    }

    // Count decks for each unique card
    const popularityResults: CachedPopularCard[] = [];
    const totalDecksByColorsAndFormat = new Map<string, number>();

    // Calculate the date threshold for recent decks (3 months ago)
    const recencyDate = new Date();
    recencyDate.setMonth(recencyDate.getMonth() - DECK_RECENCY_MONTHS);

    for (const [fullName, { cardIds, representativeCard }] of cardsByFullName) {
      const cardColors = representativeCard.colors;
      const isCoreCard = representativeCard.coreAllowed;
      const targetDeckFormat = isCoreCard ? 'CORE' : 'INFINITY';

      const deckCount = await prisma.deck.count({
        where: {
          isOfficial: false,
          isValid: true,
          format: targetDeckFormat,
          colors: { hasSome: cardColors },
          updatedAt: { gte: recencyDate },
          deckCards: {
            some: {
              cardId: { in: cardIds },
              isSideboard: false,
            },
          },
        },
      });

      const colorCacheKey = `${cardColors.sort().join(',')}:${targetDeckFormat}`;
      let totalDecks = totalDecksByColorsAndFormat.get(colorCacheKey);

      if (totalDecks === undefined) {
        totalDecks = await prisma.deck.count({
          where: {
            isOfficial: false,
            isValid: true,
            format: targetDeckFormat,
            colors: { hasSome: cardColors },
            updatedAt: { gte: recencyDate },
          },
        });
        totalDecksByColorsAndFormat.set(colorCacheKey, totalDecks);
      }

      const percentage = totalDecks > 0 ? Math.round((deckCount / totalDecks) * 100) : 0;

      popularityResults.push({
        cardId: representativeCard.id,
        englishFullName: fullName,
        imageUrl: representativeCard.imageUrl,
        colors: representativeCard.colors,
        rarity: representativeCard.rarity,
        type: representativeCard.type,
        cost: representativeCard.cost,
        setCode: representativeCard.setCode,
        number: representativeCard.number,
        deckCount,
        totalDecks,
        percentage,
        coreAllowed: representativeCard.coreAllowed,
        infinityAllowed: representativeCard.infinityAllowed,
      });
    }

    // Filter out cards with 0 deck usage (they're not "popular")
    const filteredResults = popularityResults.filter((card) => card.deckCount > 0);

    // Sort by deckCount descending
    filteredResults.sort((a, b) => b.deckCount - a.deckCount);

    const result = { cards: filteredResults, total: filteredResults.length };

    // Cache the result
    try {
      await redisClient.setEx(cacheKey, CACHE_TTL, JSON.stringify(result));
    } catch (error) {
      console.error('Redis cache write error:', error);
    }

    return result;
  }

  /**
   * Get a map of cardId → deckCount for popularity sorting
   * Used by CardService.searchCardsFromCache to sort cards by popularity
   */
  static async getPopularityMap(format?: 'CORE' | 'INFINITY' | 'ALL'): Promise<Map<string, number>> {
    const { cards } = await this.getCachedPopularityData({ format });
    const map = new Map<string, number>();
    for (const card of cards) {
      map.set(card.cardId, card.deckCount);
    }
    return map;
  }

  /**
   * Get popular cards with optional filters
   */
  static async getPopularCards(filters: PopularCardFilters): Promise<{
    cards: PopularCardResult[];
    total: number;
  }> {
    const limit = filters.limit || 50;
    const offset = filters.offset || 0;
    const language = filters.language || 'en';

    // Get cached popularity data (language-independent)
    const { cards: allCards, total } = await this.getCachedPopularityData(filters);

    // Apply pagination
    const paginatedCards = allCards.slice(offset, offset + limit);

    if (paginatedCards.length === 0) {
      return { cards: [], total };
    }

    // Get translations in requested language
    const cardIds = paginatedCards.map((c) => c.cardId);
    const translations = await prisma.cardTranslation.findMany({
      where: {
        cardId: { in: cardIds },
        language: language,
      },
      select: {
        cardId: true,
        fullName: true,
        imageUrl: true,
      },
    });
    const translationMap = new Map(
      translations.map((t) => [t.cardId, { fullName: t.fullName, imageUrl: t.imageUrl }])
    );

    // Transform results with translations
    const cards: PopularCardResult[] = paginatedCards.map((cached) => {
      const translation = translationMap.get(cached.cardId);
      // Primary: translation imageUrl (Ravensburger), Fallback: card imageUrl (LorcanaJSON)
      const primaryImageUrl = translation?.imageUrl || cached.imageUrl;
      const fallbackImageUrl = translation?.imageUrl ? cached.imageUrl : '';

      return {
        cardId: cached.cardId,
        fullName: translation?.fullName || cached.englishFullName,
        imageUrl: primaryImageUrl,
        fallbackImageUrl: fallbackImageUrl,
        colors: cached.colors,
        rarity: cached.rarity,
        type: cached.type,
        cost: cached.cost,
        setCode: cached.setCode,
        number: cached.number,
        deckCount: cached.deckCount,
        totalDecks: cached.totalDecks,
        percentage: cached.percentage,
        coreAllowed: cached.coreAllowed,
        infinityAllowed: cached.infinityAllowed,
      };
    });

    return { cards, total };
  }

  /**
   * Get popular cards with user's collection information
   */
  static async getPopularCardsWithCollection(
    userId: string,
    filters: PopularCardFilters
  ): Promise<{
    cards: PopularCardWithCollection[];
    total: number;
  }> {
    const limit = filters.limit || 50;
    const offset = filters.offset || 0;
    const language = filters.language || 'en';

    // Get cached popularity data (language-independent)
    const { cards: allCachedCards, total } = await this.getCachedPopularityData(filters);

    // Apply pagination
    const paginatedCachedCards = allCachedCards.slice(offset, offset + limit);

    if (paginatedCachedCards.length === 0) {
      return { cards: [], total };
    }

    // Get all card IDs that match these English fullNames (to include reprints)
    const englishFullNames = paginatedCachedCards.map((c) => c.englishFullName);
    const cardTranslationsForReprints = await prisma.cardTranslation.findMany({
      where: {
        fullName: { in: englishFullNames },
        language: 'en', // Always use English for finding reprints
      },
      select: {
        cardId: true,
        fullName: true,
      },
    });

    const cardIdsByEnglishFullName = new Map<string, string[]>();
    for (const t of cardTranslationsForReprints) {
      const existing = cardIdsByEnglishFullName.get(t.fullName) || [];
      existing.push(t.cardId);
      cardIdsByEnglishFullName.set(t.fullName, existing);
    }

    // Get user collection for all related card IDs
    const allCardIds = Array.from(cardIdsByEnglishFullName.values()).flat();
    const collection = await prisma.userCardCollection.findMany({
      where: {
        userId,
        cardId: { in: allCardIds },
      },
      select: {
        cardId: true,
        quantity: true,
        foilQuantity: true,
      },
    });

    // Create a map of cardId -> collection data
    const collectionByCardId = new Map(collection.map((c) => [c.cardId, c]));

    // Calculate owned quantities by English fullName (sum across all reprints)
    const ownedByEnglishFullName = new Map<string, { owned: number; foilOwned: number }>();
    for (const [englishFullName, cardIds] of cardIdsByEnglishFullName) {
      let owned = 0;
      let foilOwned = 0;

      for (const cardId of cardIds) {
        const col = collectionByCardId.get(cardId);
        if (col) {
          owned += col.quantity;
          foilOwned += col.foilQuantity;
        }
      }

      ownedByEnglishFullName.set(englishFullName, { owned, foilOwned });
    }

    // Get translations in requested language
    const cardIds = paginatedCachedCards.map((c) => c.cardId);
    const translations = await prisma.cardTranslation.findMany({
      where: {
        cardId: { in: cardIds },
        language: language,
      },
      select: {
        cardId: true,
        fullName: true,
        imageUrl: true,
      },
    });
    const translationMap = new Map(
      translations.map((t) => [t.cardId, { fullName: t.fullName, imageUrl: t.imageUrl }])
    );

    // Transform results with translations and collection data
    const cards: PopularCardWithCollection[] = paginatedCachedCards.map((cached) => {
      const translation = translationMap.get(cached.cardId);
      const collectionData = ownedByEnglishFullName.get(cached.englishFullName) || { owned: 0, foilOwned: 0 };
      const primaryImageUrl = translation?.imageUrl || cached.imageUrl;
      const fallbackImageUrl = translation?.imageUrl ? cached.imageUrl : '';

      return {
        cardId: cached.cardId,
        fullName: translation?.fullName || cached.englishFullName,
        imageUrl: primaryImageUrl,
        fallbackImageUrl: fallbackImageUrl,
        colors: cached.colors,
        rarity: cached.rarity,
        type: cached.type,
        cost: cached.cost,
        setCode: cached.setCode,
        number: cached.number,
        deckCount: cached.deckCount,
        totalDecks: cached.totalDecks,
        percentage: cached.percentage,
        coreAllowed: cached.coreAllowed,
        infinityAllowed: cached.infinityAllowed,
        owned: collectionData.owned,
        foilOwned: collectionData.foilOwned,
      };
    });

    return { cards, total };
  }

  /**
   * Invalidate popular cards cache
   * Called when decks are created/deleted/updated
   */
  static async invalidateCache(): Promise<{ keysDeleted: number }> {
    try {
      const keys = await redisClient.keys(`${CACHE_PREFIX}*`);
      if (keys.length > 0) {
        await redisClient.del(keys);
      }
      return { keysDeleted: keys.length };
    } catch (error) {
      console.error('Failed to invalidate popular cards cache:', error);
      return { keysDeleted: 0 };
    }
  }

  /**
   * Get cache statistics for admin dashboard
   */
  static async getCacheStats(): Promise<{
    keyCount: number;
    cardCount: number;
    keys: string[];
    ttl: number;
    lastReload: string | null;
  }> {
    try {
      const keys = await redisClient.keys(`${CACHE_PREFIX}*`);
      const meta = await redisClient.hGetAll(CACHE_META_KEY);

      // Count total unique cards across all cache entries
      let totalCards = 0;
      for (const key of keys) {
        if (key === CACHE_META_KEY) continue;
        const cached = await redisClient.get(key);
        if (cached) {
          const data = JSON.parse(cached);
          totalCards = Math.max(totalCards, data.total || 0);
        }
      }

      return {
        keyCount: keys.filter(k => k !== CACHE_META_KEY).length,
        cardCount: totalCards,
        keys: keys.filter(k => k !== CACHE_META_KEY).map((k) => k.replace(CACHE_PREFIX, '')),
        ttl: CACHE_TTL,
        lastReload: meta.lastReload || null,
      };
    } catch (error) {
      console.error('Failed to get popular cards cache stats:', error);
      return { keyCount: 0, cardCount: 0, keys: [], ttl: CACHE_TTL, lastReload: null };
    }
  }

  /**
   * Warm up the popular cards cache by pre-fetching common filter combinations
   * Called after cache reload or card import
   */
  static async warmupCache(): Promise<{ success: boolean; keyCount: number }> {
    try {
      console.log('[PopularCardsService] Starting cache warmup...');
      const startTime = Date.now();

      // Pre-fetch the most common filter combinations
      const formats: Array<'CORE' | 'INFINITY' | 'ALL'> = ['CORE', 'INFINITY', 'ALL'];

      for (const format of formats) {
        // Fetch first page for each format (no color/rarity filters - most common case)
        await this.getCachedPopularityData({ format });
      }

      // Save metadata with reload timestamp
      await redisClient.hSet(CACHE_META_KEY, { lastReload: new Date().toISOString() });

      const stats = await this.getCacheStats();
      const duration = Date.now() - startTime;
      console.log(`[PopularCardsService] Cache warmup completed in ${duration}ms. ${stats.keyCount} keys cached.`);

      return { success: true, keyCount: stats.keyCount };
    } catch (error) {
      console.error('[PopularCardsService] Cache warmup failed:', error);
      return { success: false, keyCount: 0 };
    }
  }
}
