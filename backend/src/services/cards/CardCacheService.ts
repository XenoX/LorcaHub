import { prisma } from '../../config/database';
import { redisClient } from '../../config/redis';
import { Card, CardTranslation } from '@prisma/client';

// Types for cached card data
export interface CachedCardTranslation {
  id: string;
  language: string;
  name: string;
  version: string | null;
  fullName: string;
  text: string;
  flavorText: string | null;
  imageUrl: string;
  story: string | null;
  cardIdentifier: string | null;
  thumbnailUrl: string | null;
  abilities: string[];
  keywordAbilities: string[];
  subtypes: string[];
}

export interface CachedCard {
  id: string;
  globalId: number;
  setCode: string;
  setNumber: number; // Set's number for sorting (set.number)
  setType: string; // Set's type for filtering (expansion, quest, promo, etc.)
  number: number;
  variant: string | null;
  type: string;
  cost: number;
  inkwell: boolean;
  colors: string[];
  strength: number | null;
  willpower: number | null;
  lore: number | null;
  moveCost: number | null;
  rarity: string;
  imageUrl: string;
  imageFoilUrl: string | null;
  hasNonFoil: boolean;
  hasFoil: boolean;
  cardMarketUrl: string | null;
  cardMarketProductId: number | null;
  coreAllowed: boolean;
  coreBannedSince: string | null;
  infinityAllowed: boolean;
  infinityBannedSince: string | null;
  artists: string[];
  isCustom: boolean;
  createdAt: string;
  updatedAt: string;
  translations: Record<string, CachedCardTranslation>;
}

export interface CacheStats {
  cardCount: number;
  lastReload: string | null;
  memorySizeBytes: number;
  isWarmedUp: boolean;
}

// Redis key prefixes
const KEYS = {
  CARD_BY_ID: 'cards:id:',
  CARD_BY_GLOBAL_ID: 'cards:globalId:',
  ALL_CARD_IDS: 'cards:all',
  CARDS_BY_SET: 'cards:set:',
  META: 'cards:meta',
} as const;

// TTL for cache entries (7 days - card data rarely changes)
const CACHE_TTL = 604800; // 7 days in seconds

export class CardCacheService {
  private static isWarmedUp = false;

  /**
   * Warm up the cache by loading all cards from the database
   * Should be called on server startup
   * Skips loading if cache already exists in Redis
   */
  static async warmupCache(): Promise<void> {
    console.log('[CardCache] Checking cache status...');
    const startTime = Date.now();

    try {
      // Check if cache already exists in Redis and is still fresh
      const existingCount = await redisClient.sCard(KEYS.ALL_CARD_IDS);

      if (existingCount > 0) {
        // Check if cache is still fresh (reload if older than 6 days to avoid TTL expiration at 7 days)
        const meta = await redisClient.hGetAll(KEYS.META);
        const lastReload = meta.lastReload ? new Date(meta.lastReload).getTime() : 0;
        const sixDaysMs = 6 * 24 * 60 * 60 * 1000;
        const isStale = Date.now() - lastReload > sixDaysMs;

        if (!isStale) {
          // Verify cache integrity: sample random card keys to ensure data actually exists
          const integrityOk = await this.verifyCacheIntegrity(existingCount);
          if (integrityOk) {
            console.log(`[CardCache] Cache already exists with ${existingCount} cards, skipping warmup`);
            this.isWarmedUp = true;
            return;
          }
          console.log('[CardCache] Cache integrity check failed, reloading...');
        } else {
          console.log(`[CardCache] Cache exists but is stale (last reload: ${meta.lastReload}), reloading...`);
        }
      }

      console.log('[CardCache] Cache empty or invalid, loading from database...');
      await this.loadAllCardsToCache();
      this.isWarmedUp = true;

      const duration = Date.now() - startTime;
      console.log(`[CardCache] Cache warmup completed in ${duration}ms`);
    } catch (error) {
      console.error('[CardCache] Cache warmup failed:', error);
      // Don't throw - allow server to start in DB-only mode
    }
  }

  /**
   * Reload the cache (clear and reload all cards)
   * Should be called after nightly import
   * The clear happens inside loadAllCardsToCache after the DB fetch succeeds,
   * so the previous cache survives a DB failure instead of being wiped to empty.
   */
  static async reloadCache(): Promise<{ success: boolean; stats: CacheStats }> {
    console.log('[CardCache] Starting cache reload...');
    const startTime = Date.now();

    try {
      // Reload all cards (clears existing keys only after a successful DB fetch)
      await this.loadAllCardsToCache();
      this.isWarmedUp = true;

      const duration = Date.now() - startTime;
      console.log(`[CardCache] Cache reload completed in ${duration}ms`);

      const stats = await this.getCacheStats();
      return { success: true, stats };
    } catch (error) {
      console.error('[CardCache] Cache reload failed:', error);
      return {
        success: false,
        stats: { cardCount: 0, lastReload: null, memorySizeBytes: 0, isWarmedUp: false }
      };
    }
  }

  /**
   * Verify cache integrity by sampling random card keys
   * Returns false if too many sampled cards are missing from Redis
   */
  private static async verifyCacheIntegrity(indexedCount: number): Promise<boolean> {
    try {
      const SAMPLE_SIZE = Math.min(10, indexedCount);
      const sampleIds = await redisClient.sRandMemberCount(KEYS.ALL_CARD_IDS, SAMPLE_SIZE);

      if (!sampleIds || sampleIds.length === 0) {
        return false;
      }

      const keys = sampleIds.map(id => `${KEYS.CARD_BY_ID}${id}`);
      const results = await redisClient.mGet(keys);

      const foundCount = results.filter(r => r !== null).length;
      const hitRate = foundCount / sampleIds.length;

      if (hitRate < 1) {
        console.warn(`[CardCache] Integrity check: ${foundCount}/${sampleIds.length} sampled cards found (${(hitRate * 100).toFixed(0)}% hit rate)`);
      }

      // If more than 20% of sampled cards are missing, cache is corrupt
      return hitRate >= 0.8;
    } catch (error) {
      console.error('[CardCache] Cache integrity check failed:', error);
      return false;
    }
  }

  /**
   * Load all cards from database to Redis cache
   * Uses batched processing to reduce CPU load
   * Clears the existing cache only AFTER the DB fetch succeeds, so a DB failure
   * (e.g. PG connection pool exhaustion) does not leave Redis empty.
   */
  private static async loadAllCardsToCache(): Promise<void> {
    // Fetch all cards with translations and set info FIRST.
    // This is the most likely failure point — if it throws, we keep the old cache.
    const cards = await prisma.card.findMany({
      include: {
        translations: true,
        set: {
          select: {
            number: true,
            type: true,
          },
        },
      },
    });

    if (cards.length === 0) {
      throw new Error('No cards found in database, aborting cache reload to preserve existing cache');
    }

    // DB fetch succeeded — safe to clear the existing cache before writing the new one
    await this.clearCache();

    console.log(`[CardCache] Loading ${cards.length} cards to cache...`);

    // Process in batches to reduce CPU load
    const BATCH_SIZE = 200;
    const BATCH_DELAY_MS = 50; // Small delay between batches to let event loop breathe

    const cardIds: string[] = [];
    const cardsBySet: Record<string, string[]> = {};
    let failedBatches = 0;

    // Process cards in batches
    for (let i = 0; i < cards.length; i += BATCH_SIZE) {
      const batch = cards.slice(i, i + BATCH_SIZE);
      const pipeline = redisClient.multi();
      const batchCardIds: string[] = [];

      for (const card of batch) {
        const cachedCard = this.transformCardForCache(card);
        const cardJson = JSON.stringify(cachedCard);

        // Store card by ID
        pipeline.setEx(`${KEYS.CARD_BY_ID}${card.id}`, CACHE_TTL, cardJson);

        // Store globalId -> cardId mapping
        pipeline.setEx(`${KEYS.CARD_BY_GLOBAL_ID}${card.globalId}`, CACHE_TTL, card.id);

        batchCardIds.push(card.id);

        // Group by setCode
        if (!cardsBySet[card.setCode]) {
          cardsBySet[card.setCode] = [];
        }
        cardsBySet[card.setCode].push(card.id);
      }

      // Execute this batch with error handling
      try {
        const results = await pipeline.exec();
        // Check for errors in pipeline results
        const hasErrors = results.some((result: unknown) => result instanceof Error);
        if (hasErrors) {
          const errorCount = results.filter((r: unknown) => r instanceof Error).length;
          console.error(`[CardCache] Batch ${Math.floor(i / BATCH_SIZE) + 1}: ${errorCount} commands failed`);
          failedBatches++;
        } else {
          // Only count successfully written cards
          cardIds.push(...batchCardIds);
        }
      } catch (error) {
        failedBatches++;
        console.error(`[CardCache] Batch ${Math.floor(i / BATCH_SIZE) + 1} failed entirely:`, error);
        // Remove setCode entries for this failed batch
        for (const card of batch) {
          const setCards = cardsBySet[card.setCode];
          if (setCards) {
            const idx = setCards.indexOf(card.id);
            if (idx !== -1) setCards.splice(idx, 1);
          }
        }
      }

      // Small delay to reduce CPU pressure and let other requests through
      if (i + BATCH_SIZE < cards.length) {
        await new Promise(resolve => setTimeout(resolve, BATCH_DELAY_MS));
      }
    }

    if (failedBatches > 0) {
      console.error(`[CardCache] ${failedBatches} batch(es) failed. ${cardIds.length}/${cards.length} cards cached successfully.`);
    }

    if (cardIds.length === 0) {
      throw new Error('All batches failed, no cards were cached');
    }

    // Store metadata and indexes in a final pipeline
    const metaPipeline = redisClient.multi();

    // Store all card IDs set
    metaPipeline.del(KEYS.ALL_CARD_IDS);
    metaPipeline.sAdd(KEYS.ALL_CARD_IDS, cardIds);
    metaPipeline.expire(KEYS.ALL_CARD_IDS, CACHE_TTL);

    // Store cards by set
    for (const [setCode, ids] of Object.entries(cardsBySet)) {
      if (ids.length === 0) continue;
      const setKey = `${KEYS.CARDS_BY_SET}${setCode}`;
      metaPipeline.del(setKey);
      metaPipeline.sAdd(setKey, ids);
      metaPipeline.expire(setKey, CACHE_TTL);
    }

    // Store metadata with actual cached count
    metaPipeline.hSet(KEYS.META, {
      cardCount: cardIds.length.toString(),
      lastReload: new Date().toISOString(),
    });
    metaPipeline.expire(KEYS.META, CACHE_TTL);

    // Execute metadata commands
    try {
      await metaPipeline.exec();
    } catch (error) {
      throw new Error(`Failed to write cache metadata: ${error}`);
    }

    // Final verification: ensure the index matches what we wrote
    const actualCount = await redisClient.sCard(KEYS.ALL_CARD_IDS);
    if (actualCount !== cardIds.length) {
      console.warn(`[CardCache] Index mismatch: expected ${cardIds.length}, got ${actualCount} in cards:all`);
    }

    console.log(`[CardCache] Successfully cached ${cardIds.length}/${cards.length} cards`);
  }

  /**
   * Transform Prisma card to cached format
   */
  private static transformCardForCache(
    card: Card & { translations: CardTranslation[]; set?: { number: number; type: string } | null }
  ): CachedCard {
    // Group translations by language
    const translations: Record<string, CachedCardTranslation> = {};
    for (const t of card.translations) {
      translations[t.language] = {
        id: t.id,
        language: t.language,
        name: t.name,
        version: t.version,
        fullName: t.fullName,
        text: t.text,
        flavorText: t.flavorText,
        imageUrl: t.imageUrl,
        story: t.story,
        cardIdentifier: t.cardIdentifier,
        thumbnailUrl: t.thumbnailUrl,
        abilities: t.abilities,
        keywordAbilities: t.keywordAbilities,
        subtypes: t.subtypes,
      };
    }

    return {
      id: card.id,
      globalId: card.globalId,
      setCode: card.setCode,
      setNumber: card.set?.number ?? 0,
      setType: card.set?.type ?? 'expansion',
      number: card.number,
      variant: card.variant,
      type: card.type,
      cost: card.cost,
      inkwell: card.inkwell,
      colors: card.colors,
      strength: card.strength,
      willpower: card.willpower,
      lore: card.lore,
      moveCost: card.moveCost,
      rarity: card.rarity,
      imageUrl: card.imageUrl,
      imageFoilUrl: card.imageFoilUrl,
      hasNonFoil: card.hasNonFoil,
      hasFoil: card.hasFoil,
      cardMarketUrl: card.cardMarketUrl,
      cardMarketProductId: card.cardMarketProductId,
      coreAllowed: card.coreAllowed,
      coreBannedSince: card.coreBannedSince?.toISOString() || null,
      infinityAllowed: card.infinityAllowed,
      infinityBannedSince: card.infinityBannedSince?.toISOString() || null,
      artists: card.artists,
      isCustom: card.isCustom,
      createdAt: card.createdAt.toISOString(),
      updatedAt: card.updatedAt.toISOString(),
      translations,
    };
  }

  /**
   * Clear all cache keys
   */
  private static async clearCache(): Promise<void> {
    // Get all keys matching our patterns
    const patterns = [
      `${KEYS.CARD_BY_ID}*`,
      `${KEYS.CARD_BY_GLOBAL_ID}*`,
      `${KEYS.CARDS_BY_SET}*`,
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
   * Get a card by ID from cache
   * Falls back to database if not in cache
   */
  static async getCardById(cardId: string): Promise<CachedCard | null> {
    try {
      const cached = await redisClient.get(`${KEYS.CARD_BY_ID}${cardId}`);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (error) {
      console.error('[CardCache] Error reading from cache:', error);
    }

    // Fallback to database
    return this.fetchCardFromDbAndCache(cardId);
  }

  /**
   * Get a card by globalId from cache
   */
  static async getCardByGlobalId(globalId: number): Promise<CachedCard | null> {
    try {
      const cardId = await redisClient.get(`${KEYS.CARD_BY_GLOBAL_ID}${globalId}`);
      if (cardId) {
        return this.getCardById(cardId);
      }
    } catch (error) {
      console.error('[CardCache] Error reading globalId from cache:', error);
    }

    // Fallback: query DB by globalId
    const card = await prisma.card.findFirst({
      where: { globalId },
      include: { translations: true, set: { select: { number: true, type: true } } },
    });

    if (card) {
      const cachedCard = this.transformCardForCache(card);
      // Cache it for next time
      await this.cacheCard(cachedCard);
      return cachedCard;
    }

    return null;
  }

  /**
   * Get multiple cards by IDs from cache
   */
  static async getCardsByIds(cardIds: string[]): Promise<CachedCard[]> {
    if (cardIds.length === 0) return [];

    try {
      const keys = cardIds.map(id => `${KEYS.CARD_BY_ID}${id}`);
      const results = await redisClient.mGet(keys);

      const cards: CachedCard[] = [];
      const missingIds: string[] = [];

      results.forEach((result, index) => {
        if (result) {
          cards.push(JSON.parse(result));
        } else {
          missingIds.push(cardIds[index]);
        }
      });

      // Fetch missing cards from DB
      if (missingIds.length > 0) {
        const dbCards = await this.fetchCardsFromDbAndCache(missingIds);
        cards.push(...dbCards);
      }

      return cards;
    } catch (error) {
      console.error('[CardCache] Error reading multiple cards from cache:', error);
      // Full fallback to DB
      return this.fetchCardsFromDbAndCache(cardIds);
    }
  }

  /**
   * Get all cards for a specific set
   */
  static async getCardsBySetCode(setCode: string): Promise<CachedCard[]> {
    try {
      const cardIds = await redisClient.sMembers(`${KEYS.CARDS_BY_SET}${setCode}`);
      if (cardIds.length > 0) {
        return this.getCardsByIds(cardIds);
      }
    } catch (error) {
      console.error('[CardCache] Error reading set cards from cache:', error);
    }

    // Fallback to DB
    const cards = await prisma.card.findMany({
      where: { setCode },
      include: { translations: true, set: { select: { number: true, type: true } } },
    });

    return cards.map(card => this.transformCardForCache(card));
  }

  /**
   * Get all card IDs from cache
   */
  static async getAllCardIds(): Promise<string[]> {
    try {
      return await redisClient.sMembers(KEYS.ALL_CARD_IDS);
    } catch (error) {
      console.error('[CardCache] Error reading all card IDs:', error);
      // Fallback to DB
      const cards = await prisma.card.findMany({ select: { id: true } });
      return cards.map(c => c.id);
    }
  }

  /**
   * Get all cards from cache
   */
  static async getAllCards(): Promise<CachedCard[]> {
    const cardIds = await this.getAllCardIds();
    return this.getCardsByIds(cardIds);
  }

  /**
   * Cache a single card
   */
  private static async cacheCard(card: CachedCard): Promise<void> {
    try {
      const pipeline = redisClient.multi();
      pipeline.setEx(`${KEYS.CARD_BY_ID}${card.id}`, CACHE_TTL, JSON.stringify(card));
      pipeline.setEx(`${KEYS.CARD_BY_GLOBAL_ID}${card.globalId}`, CACHE_TTL, card.id);
      pipeline.sAdd(KEYS.ALL_CARD_IDS, card.id);
      pipeline.sAdd(`${KEYS.CARDS_BY_SET}${card.setCode}`, card.id);
      await pipeline.exec();
    } catch (error) {
      console.error('[CardCache] Error caching card:', error);
    }
  }

  /**
   * Fetch a card from DB and cache it
   */
  private static async fetchCardFromDbAndCache(cardId: string): Promise<CachedCard | null> {
    const card = await prisma.card.findUnique({
      where: { id: cardId },
      include: {
        translations: true,
        set: { select: { number: true, type: true } },
      },
    });

    if (!card) return null;

    const cachedCard = this.transformCardForCache(card);
    await this.cacheCard(cachedCard);
    return cachedCard;
  }

  /**
   * Fetch multiple cards from DB and cache them
   */
  private static async fetchCardsFromDbAndCache(cardIds: string[]): Promise<CachedCard[]> {
    const cards = await prisma.card.findMany({
      where: { id: { in: cardIds } },
      include: {
        translations: true,
        set: { select: { number: true, type: true } },
      },
    });

    const cachedCards = cards.map(card => this.transformCardForCache(card));

    // Cache all cards
    for (const card of cachedCards) {
      await this.cacheCard(card);
    }

    return cachedCards;
  }

  /**
   * Get cache statistics
   */
  static async getCacheStats(): Promise<CacheStats> {
    try {
      const meta = await redisClient.hGetAll(KEYS.META);
      const cardCount = await redisClient.sCard(KEYS.ALL_CARD_IDS);

      // Estimate memory size (rough calculation)
      const memorySizeBytes = cardCount * 2000; // ~2KB per card estimate

      return {
        cardCount,
        lastReload: meta.lastReload || null,
        memorySizeBytes,
        isWarmedUp: this.isWarmedUp,
      };
    } catch (error) {
      console.error('[CardCache] Error getting cache stats:', error);
      return {
        cardCount: 0,
        lastReload: null,
        memorySizeBytes: 0,
        isWarmedUp: this.isWarmedUp,
      };
    }
  }

  /**
   * Refresh a single card in cache (fetch from DB and update Redis)
   */
  static async refreshCardInCache(cardId: string): Promise<CachedCard | null> {
    return this.fetchCardFromDbAndCache(cardId);
  }

  /**
   * Remove a card from the cache
   */
  static async removeCardFromCache(cardId: string, setCode: string, globalId: number): Promise<void> {
    try {
      const pipeline = redisClient.multi();
      pipeline.del(`${KEYS.CARD_BY_ID}${cardId}`);
      pipeline.del(`${KEYS.CARD_BY_GLOBAL_ID}${globalId}`);
      pipeline.sRem(KEYS.ALL_CARD_IDS, cardId);
      pipeline.sRem(`${KEYS.CARDS_BY_SET}${setCode}`, cardId);
      await pipeline.exec();
    } catch (error) {
      console.error('[CardCache] Error removing card from cache:', error);
    }
  }

  /**
   * Check if cache is warmed up
   */
  static isReady(): boolean {
    return this.isWarmedUp;
  }
}
