import { prisma } from '../../config/database';
import { redisClient } from '../../config/redis';
import { CardMarketPrice } from '@prisma/client';

// Type for cached price data
export interface CachedCardMarketPrice {
  id: string;
  language: string;
  productId: number;
  sell: number | null;
  low: number | null;
  lowExPlus: number | null;
  lowFoil: number | null;
  avg: number | null;
  trend: number | null;
  trendFoil: number | null;
  lastUpdated: string;
}

export interface PriceCacheStats {
  cardCount: number;
  priceEntryCount: number;
  lastReload: string | null;
  isWarmedUp: boolean;
}

// Redis key prefixes
const KEYS = {
  PRICE_BY_CARD_ID: 'card-prices:id:',
  ALL_CARD_IDS: 'card-prices:all',
  META: 'card-prices:meta',
} as const;

// TTL for price cache entries (8 hours - prices update every 2 hours)
const CACHE_TTL = 28800; // 8 hours in seconds

export class CardPriceCacheService {
  private static isWarmedUp = false;

  /**
   * Warm up the cache by loading all prices from the database
   * Should be called on server startup
   * Skips loading if cache already exists in Redis
   */
  static async warmupCache(): Promise<void> {
    console.log('[PriceCache] Checking cache status...');
    const startTime = Date.now();

    try {
      // Check if cache already exists in Redis
      const existingCount = await redisClient.sCard(KEYS.ALL_CARD_IDS);

      if (existingCount > 0) {
        console.log(`[PriceCache] Cache already exists with ${existingCount} cards, skipping warmup`);
        this.isWarmedUp = true;
        return;
      }

      console.log('[PriceCache] Cache empty, loading from database...');
      await this.loadAllPricesToCache();
      this.isWarmedUp = true;

      const duration = Date.now() - startTime;
      console.log(`[PriceCache] Cache warmup completed in ${duration}ms`);
    } catch (error) {
      console.error('[PriceCache] Cache warmup failed:', error);
      // Don't throw - allow server to start in DB-only mode
    }
  }

  /**
   * Reload the cache (clear and reload all prices)
   * Should be called after price import
   */
  static async reloadCache(): Promise<{ success: boolean; stats: PriceCacheStats }> {
    console.log('[PriceCache] Starting cache reload...');
    const startTime = Date.now();

    try {
      // Clear existing cache keys
      await this.clearCache();

      // Reload all prices
      await this.loadAllPricesToCache();
      this.isWarmedUp = true;

      const duration = Date.now() - startTime;
      console.log(`[PriceCache] Cache reload completed in ${duration}ms`);

      const stats = await this.getCacheStats();
      return { success: true, stats };
    } catch (error) {
      console.error('[PriceCache] Cache reload failed:', error);
      return {
        success: false,
        stats: { cardCount: 0, priceEntryCount: 0, lastReload: null, isWarmedUp: false }
      };
    }
  }

  /**
   * Load all prices from database to Redis cache
   * Uses batched processing to reduce CPU load
   */
  private static async loadAllPricesToCache(): Promise<void> {
    // Fetch all prices grouped by cardId
    const prices = await prisma.cardMarketPrice.findMany({
      orderBy: { cardId: 'asc' },
    });

    console.log(`[PriceCache] Loading ${prices.length} price entries to cache...`);

    // Group prices by cardId
    const pricesByCard = new Map<string, CardMarketPrice[]>();
    for (const price of prices) {
      if (!pricesByCard.has(price.cardId)) {
        pricesByCard.set(price.cardId, []);
      }
      pricesByCard.get(price.cardId)!.push(price);
    }

    const cardIds = Array.from(pricesByCard.keys());
    console.log(`[PriceCache] Prices for ${cardIds.length} cards to cache...`);

    // Process in batches to reduce CPU load
    const BATCH_SIZE = 200;
    const BATCH_DELAY_MS = 50;

    let priceEntryCount = 0;

    for (let i = 0; i < cardIds.length; i += BATCH_SIZE) {
      const batchCardIds = cardIds.slice(i, i + BATCH_SIZE);
      const pipeline = redisClient.multi();

      for (const cardId of batchCardIds) {
        const cardPrices = pricesByCard.get(cardId)!;
        const cachedPrices = cardPrices.map(p => this.transformPriceForCache(p));
        priceEntryCount += cachedPrices.length;

        // Store prices by cardId
        pipeline.setEx(
          `${KEYS.PRICE_BY_CARD_ID}${cardId}`,
          CACHE_TTL,
          JSON.stringify(cachedPrices)
        );
      }

      // Execute this batch
      await pipeline.exec();

      // Small delay to reduce CPU pressure
      if (i + BATCH_SIZE < cardIds.length) {
        await new Promise(resolve => setTimeout(resolve, BATCH_DELAY_MS));
      }
    }

    // Store metadata and indexes in a final pipeline
    const metaPipeline = redisClient.multi();

    // Store all card IDs set
    if (cardIds.length > 0) {
      metaPipeline.del(KEYS.ALL_CARD_IDS);
      metaPipeline.sAdd(KEYS.ALL_CARD_IDS, cardIds);
      metaPipeline.expire(KEYS.ALL_CARD_IDS, CACHE_TTL);
    }

    // Store metadata
    metaPipeline.hSet(KEYS.META, {
      cardCount: cardIds.length.toString(),
      priceEntryCount: priceEntryCount.toString(),
      lastReload: new Date().toISOString(),
    });
    metaPipeline.expire(KEYS.META, CACHE_TTL);

    // Execute metadata commands
    await metaPipeline.exec();
  }

  /**
   * Transform Prisma price to cached format
   */
  private static transformPriceForCache(price: CardMarketPrice): CachedCardMarketPrice {
    return {
      id: price.id,
      language: price.language,
      productId: price.productId,
      sell: price.sell ? Number(price.sell) : null,
      low: price.low ? Number(price.low) : null,
      lowExPlus: price.lowExPlus ? Number(price.lowExPlus) : null,
      lowFoil: price.lowFoil ? Number(price.lowFoil) : null,
      avg: price.avg ? Number(price.avg) : null,
      trend: price.trend ? Number(price.trend) : null,
      trendFoil: price.trendFoil ? Number(price.trendFoil) : null,
      lastUpdated: price.lastUpdated.toISOString(),
    };
  }

  /**
   * Clear all cache keys
   */
  private static async clearCache(): Promise<void> {
    const patterns = [
      `${KEYS.PRICE_BY_CARD_ID}*`,
      KEYS.ALL_CARD_IDS,
      KEYS.META,
    ];

    for (const pattern of patterns) {
      if (pattern.includes('*')) {
        const keys = await redisClient.keys(pattern);
        if (keys.length > 0) {
          await redisClient.del(keys);
        }
      } else {
        await redisClient.del(pattern);
      }
    }
  }

  /**
   * Get prices for a card by ID from cache
   * Falls back to database if not in cache
   */
  static async getPricesByCardId(cardId: string): Promise<CachedCardMarketPrice[] | null> {
    try {
      const cached = await redisClient.get(`${KEYS.PRICE_BY_CARD_ID}${cardId}`);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (error) {
      console.error('[PriceCache] Error reading from cache:', error);
    }

    // Fallback to database
    return this.fetchPricesFromDbAndCache(cardId);
  }

  /**
   * Get prices for multiple cards by IDs from cache
   */
  static async getPricesByCardIds(cardIds: string[]): Promise<Map<string, CachedCardMarketPrice[]>> {
    if (cardIds.length === 0) return new Map();

    const result = new Map<string, CachedCardMarketPrice[]>();

    try {
      const keys = cardIds.map(id => `${KEYS.PRICE_BY_CARD_ID}${id}`);
      const cachedResults = await redisClient.mGet(keys);

      const missingIds: string[] = [];

      cachedResults.forEach((cached, index) => {
        const cardId = cardIds[index];
        if (cached) {
          result.set(cardId, JSON.parse(cached));
        } else {
          missingIds.push(cardId);
        }
      });

      // Fetch missing prices from DB
      if (missingIds.length > 0) {
        const dbPrices = await this.fetchPricesFromDbAndCacheBatch(missingIds);
        for (const [cardId, prices] of dbPrices) {
          result.set(cardId, prices);
        }
      }

      return result;
    } catch (error) {
      console.error('[PriceCache] Error reading multiple prices from cache:', error);
      // Full fallback to DB
      return this.fetchPricesFromDbAndCacheBatch(cardIds);
    }
  }

  /**
   * Fetch prices from DB and cache them
   */
  private static async fetchPricesFromDbAndCache(cardId: string): Promise<CachedCardMarketPrice[] | null> {
    const prices = await prisma.cardMarketPrice.findMany({
      where: { cardId },
    });

    if (prices.length === 0) return null;

    const cachedPrices = prices.map(p => this.transformPriceForCache(p));

    // Cache for next time
    try {
      await redisClient.setEx(
        `${KEYS.PRICE_BY_CARD_ID}${cardId}`,
        CACHE_TTL,
        JSON.stringify(cachedPrices)
      );
      await redisClient.sAdd(KEYS.ALL_CARD_IDS, cardId);
    } catch (error) {
      console.error('[PriceCache] Error caching prices:', error);
    }

    return cachedPrices;
  }

  /**
   * Fetch prices for multiple cards from DB and cache them
   */
  private static async fetchPricesFromDbAndCacheBatch(cardIds: string[]): Promise<Map<string, CachedCardMarketPrice[]>> {
    const result = new Map<string, CachedCardMarketPrice[]>();

    const prices = await prisma.cardMarketPrice.findMany({
      where: { cardId: { in: cardIds } },
    });

    // Group by cardId
    const pricesByCard = new Map<string, CardMarketPrice[]>();
    for (const price of prices) {
      if (!pricesByCard.has(price.cardId)) {
        pricesByCard.set(price.cardId, []);
      }
      pricesByCard.get(price.cardId)!.push(price);
    }

    // Transform and cache
    const pipeline = redisClient.multi();
    const cardIdsWithPrices: string[] = [];

    for (const [cardId, cardPrices] of pricesByCard) {
      const cachedPrices = cardPrices.map(p => this.transformPriceForCache(p));
      result.set(cardId, cachedPrices);
      cardIdsWithPrices.push(cardId);

      pipeline.setEx(
        `${KEYS.PRICE_BY_CARD_ID}${cardId}`,
        CACHE_TTL,
        JSON.stringify(cachedPrices)
      );
    }

    if (cardIdsWithPrices.length > 0) {
      pipeline.sAdd(KEYS.ALL_CARD_IDS, cardIdsWithPrices);
    }

    try {
      await pipeline.exec();
    } catch (error) {
      console.error('[PriceCache] Error caching batch prices:', error);
    }

    return result;
  }

  /**
   * Get cache statistics
   */
  static async getCacheStats(): Promise<PriceCacheStats> {
    try {
      const meta = await redisClient.hGetAll(KEYS.META);
      const cardCount = await redisClient.sCard(KEYS.ALL_CARD_IDS);

      return {
        cardCount,
        priceEntryCount: parseInt(meta.priceEntryCount || '0', 10),
        lastReload: meta.lastReload || null,
        isWarmedUp: this.isWarmedUp,
      };
    } catch (error) {
      console.error('[PriceCache] Error getting cache stats:', error);
      return {
        cardCount: 0,
        priceEntryCount: 0,
        lastReload: null,
        isWarmedUp: this.isWarmedUp,
      };
    }
  }

  /**
   * Check if cache is warmed up
   */
  static isReady(): boolean {
    return this.isWarmedUp;
  }
}
