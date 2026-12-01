import { PrismaClient, CardRarity, Prisma } from '@prisma/client';
import { redisClient } from '../../config/redis';
import { CardCacheService, type CachedCard } from '../cards/CardCacheService';
import { CardPriceCacheService } from '../cards/CardPriceCacheService';
import { ReferenceDataCacheService } from '../cards/ReferenceDataCacheService';
import { extractPromoSection } from '../../utils/promoSection';

const prisma = new PrismaClient();

// Cards with a classic rarity (COMMON to LEGENDARY) but number > 204 are considered "promo" cards
// They should be counted as "special" in collection stats and excluded from bulk add
const STANDARD_CARD_NUMBER_LIMIT = 204;

// Standard rarities that can appear as promo cards (number > 204)
const CLASSIC_RARITIES: CardRarity[] = [
  CardRarity.COMMON,
  CardRarity.UNCOMMON,
  CardRarity.RARE,
  CardRarity.SUPER_RARE,
  CardRarity.LEGENDARY,
];

/**
 * Check if a card is a "promo" card (classic rarity but number > 204)
 * These cards should be treated as special, not standard
 */
function isPromoCard(card: { number: number; rarity: string }): boolean {
  return card.number > STANDARD_CARD_NUMBER_LIMIT &&
         CLASSIC_RARITIES.includes(card.rarity as CardRarity);
}

/**
 * Whether a card's copies are pooled with other cards of the same name when counting reprints.
 * By default only classic rarities (reprints of the same card in other chapters) are pooled.
 * With includeAlternateVersions, every version counts: promos, enchanted, epic, iconic, etc.
 */
export function isReprintGroupEligible(rarity: string, includeAlternateVersions: boolean): boolean {
  return includeAlternateVersions || CLASSIC_RARITIES.includes(rarity as CardRarity);
}

export interface WishlistCandidate {
  id: string;
  rarity: string;
  hasNonFoil: boolean;
  hasFoil: boolean;
  fullName: string;
  setCode: string;
  number: number;
}

function isAvailableInFoilMode(card: WishlistCandidate, foilMode: 'all' | 'foil' | 'non-foil'): boolean {
  if (foilMode === 'foil') return card.hasFoil;
  if (foilMode === 'non-foil') return card.hasNonFoil;
  return card.hasNonFoil || card.hasFoil;
}

/**
 * Order the versions of a card from most to least preferred for the wishlist:
 * available in the requested finish, classic rarity, most recent chapter, then lowest number.
 */
function compareWishlistVersions(a: WishlistCandidate, b: WishlistCandidate, foilMode: 'all' | 'foil' | 'non-foil'): number {
  const availableDiff = Number(isAvailableInFoilMode(b, foilMode)) - Number(isAvailableInFoilMode(a, foilMode));
  if (availableDiff !== 0) return availableDiff;
  const classicDiff = Number(CLASSIC_RARITIES.includes(b.rarity as CardRarity)) - Number(CLASSIC_RARITIES.includes(a.rarity as CardRarity));
  if (classicDiff !== 0) return classicDiff;
  const setA = parseInt(a.setCode, 10);
  const setB = parseInt(b.setCode, 10);
  if (Number.isNaN(setA) !== Number.isNaN(setB)) return Number.isNaN(setA) ? 1 : -1;
  if (!Number.isNaN(setA) && setA !== setB) return setB - setA;
  return a.number - b.number;
}

/**
 * Decide which cards to put on the wishlist and how many copies.
 * - Without reprints: each card is topped up to the threshold on its own.
 * - With reprints: copies of every eligible version of a card (same English full name) are pooled.
 *   If the pool is short, only the missing copies are added, once, on the preferred version.
 */
export function planWishlistAdditions(params: {
  cards: WishlistCandidate[];
  reprintPool: WishlistCandidate[];
  getOwnedCount: (cardId: string) => number;
  threshold: number;
  foilMode: 'all' | 'foil' | 'non-foil';
  considerReprints: boolean;
  includeAlternateVersions: boolean;
}): Array<{ card: WishlistCandidate; quantity: number }> {
  const { cards, reprintPool, getOwnedCount, threshold, foilMode, considerReprints, includeAlternateVersions } = params;
  const additions: Array<{ card: WishlistCandidate; quantity: number }> = [];

  const addIndividually = (card: WishlistCandidate) => {
    const owned = getOwnedCount(card.id);
    if (owned < threshold) additions.push({ card, quantity: threshold - owned });
  };

  if (!considerReprints) {
    cards.forEach(addIndividually);
    return additions;
  }

  // Total owned per card name, across every eligible version
  const ownedByName = new Map<string, number>();
  const countedIds = new Set<string>();
  for (const card of reprintPool) {
    if (!card.fullName || countedIds.has(card.id) || !isReprintGroupEligible(card.rarity, includeAlternateVersions)) continue;
    countedIds.add(card.id);
    const key = card.fullName.toLowerCase();
    ownedByName.set(key, (ownedByName.get(key) || 0) + getOwnedCount(card.id));
  }

  // Group the filtered cards by name; ineligible ones are handled on their own
  const versionsByName = new Map<string, WishlistCandidate[]>();
  for (const card of cards) {
    if (!card.fullName || !isReprintGroupEligible(card.rarity, includeAlternateVersions)) {
      addIndividually(card);
      continue;
    }
    const key = card.fullName.toLowerCase();
    if (!versionsByName.has(key)) versionsByName.set(key, []);
    versionsByName.get(key)!.push(card);
  }

  for (const [key, versions] of versionsByName) {
    const missing = threshold - (ownedByName.get(key) || 0);
    if (missing <= 0) continue;
    const preferred = [...versions].sort((a, b) => compareWishlistVersions(a, b, foilMode))[0];
    additions.push({ card: preferred, quantity: missing });
  }

  return additions;
}

/**
 * Keep owned copies only in the finishes a card actually exists in
 * (e.g. an Enchanted card has no non-foil version).
 * - 'drop': copies in a missing finish are discarded.
 * - 'move-or-drop': they are moved to the existing finish when that one is empty
 *   (e.g. an Enchanted entered as non-foil by an import), otherwise discarded as duplicates.
 */
export function sanitizeFinishQuantities(
  card: { hasNonFoil: boolean; hasFoil: boolean },
  quantity: number,
  foilQuantity: number,
  mode: 'drop' | 'move-or-drop',
): { quantity: number; foilQuantity: number } {
  // A card with no finish at all is malformed data: leave the quantities alone
  if (!card.hasNonFoil && !card.hasFoil) return { quantity, foilQuantity };

  if (!card.hasNonFoil && quantity > 0) {
    if (mode === 'move-or-drop' && foilQuantity === 0) foilQuantity = quantity;
    quantity = 0;
  }
  if (!card.hasFoil && foilQuantity > 0) {
    if (mode === 'move-or-drop' && quantity === 0) quantity = foilQuantity;
    foilQuantity = 0;
  }
  return { quantity, foilQuantity };
}

// Redis cache keys for card lookups during imports
const CARD_CACHE_KEY = 'collection:card-cache';
const TRANSLATION_CACHE_KEY = 'collection:translation-cache';
const CACHE_TTL = 300; // 5 minutes

export interface CollectionFilters {
  foilMode?: 'all' | 'foil' | 'non-foil';
  collectionMode?: 'master' | 'play';
  playsetQuantity?: number;
  showMode?: 'all' | 'owned' | 'missing';
  query?: string;
  colors?: string[];
  rarities?: CardRarity[];
  types?: string[];
  costs?: number[];
  inkwell?: boolean;
  considerReprints?: boolean;
  // With considerReprints: also pool promos, enchanted, epic, iconic and other versions
  includeAlternateVersions?: boolean;
}

export interface BulkAddOptions {
  threshold: number;
  setCodes?: string[];
  rarities?: CardRarity[];
  colors?: string[];
  foilMode: 'all' | 'foil' | 'non-foil';
  considerReprints?: boolean;
  // With considerReprints: also pool promos, enchanted, epic, iconic and other versions
  includeAlternateVersions?: boolean;
}

export interface BulkPreviewResult {
  uniqueCards: number;
  totalQuantity: number;
}

export interface BulkExecuteResult {
  added: number;
  updated: number;
  totalQuantity: number;
}

export interface SetCollectionStats {
  setCode: string;
  setNumber: number;
  setName: string;
  setType: string;
  releaseDate: string | null;
  prereleaseDate: string | null;
  coreAllowed: boolean;

  // Progress bar 1: Non-foil standard cards (COMMON, UNCOMMON, RARE, SUPER_RARE, LEGENDARY)
  standardOwned: number;
  standardTotal: number;

  // Progress bar 2: Foil + special cards (EPIC, ENCHANTED, ICONIC, SPECIAL)
  specialOwned: number;
  specialTotal: number;

  // Flag if this set matches search/filters
  isActive: boolean;

  // Total price of owned cards in this set (CardMarket trend prices)
  totalPrice: number | null;

  // Total number of copies owned (sum of all quantity + foilQuantity)
  totalQuantity: number;
}

export class CollectionService {
  /**
   * Get user's collection
   */
  async getUserCollection(userId: string) {
    return prisma.userCardCollection.findMany({
      where: { userId },
      include: {
        card: {
          include: {
            translations: true,
          },
        },
      },
    });
  }

  /**
   * Update card quantity in user's collection
   */
  async updateCardQuantity(
    userId: string,
    cardId: string,
    quantity: number,
    foilQuantity: number
  ) {
    // Never store copies in a finish the card doesn't exist in
    const card = await CardCacheService.getCardById(cardId);
    if (card) {
      ({ quantity, foilQuantity } = sanitizeFinishQuantities(card, quantity, foilQuantity, 'drop'));
    }

    // Get existing entry to check other quantities
    const existing = await prisma.userCardCollection.findUnique({
      where: { userId_cardId: { userId, cardId } },
    });

    // If all quantities would be 0, delete the entry
    const hasOtherQuantities = existing &&
      (existing.wishQuantity > 0 || existing.wishFoilQuantity > 0 ||
       existing.tradeQuantity > 0 || existing.tradeFoilQuantity > 0);

    if (quantity === 0 && foilQuantity === 0 && !hasOtherQuantities) {
      await prisma.userCardCollection.deleteMany({
        where: { userId, cardId },
      });
      await this.invalidateStatsCache(userId);
      return null;
    }

    // Otherwise, upsert (no need to include card data - response is lightweight)
    await prisma.userCardCollection.upsert({
      where: {
        userId_cardId: {
          userId,
          cardId,
        },
      },
      update: {
        quantity,
        foilQuantity,
      },
      create: {
        userId,
        cardId,
        quantity,
        foilQuantity,
        wishQuantity: 0,
        wishFoilQuantity: 0,
        tradeQuantity: 0,
        tradeFoilQuantity: 0,
      },
    });

    // Invalidate stats cache after modification
    await this.invalidateStatsCache(userId);

    return { success: true };
  }

  /**
   * Batch update multiple cards quantities using deltas
   * Used for +1/-1 buttons on all filtered cards
   */
  async batchUpdateQuantities(
    userId: string,
    updates: Array<{ cardId: string; delta: number; foilDelta: number }>
  ): Promise<{ success: boolean; updatedCount: number }> {
    if (updates.length === 0) {
      return { success: true, updatedCount: 0 };
    }

    // Get current quantities for all cards
    const cardIds = updates.map(u => u.cardId);
    const existing = await prisma.userCardCollection.findMany({
      where: { userId, cardId: { in: cardIds } }
    });

    const existingMap = new Map(existing.map(e => [e.cardId, e]));
    const cards = await CardCacheService.getCardsByIds(cardIds);
    const cardMap = new Map(cards.map(c => [c.id, c]));

    // Prepare operations
    const upsertOperations: any[] = [];
    const deleteOperations: string[] = [];

    for (const update of updates) {
      const current = existingMap.get(update.cardId);
      const card = cardMap.get(update.cardId);
      // Ignore changes on a finish the card doesn't exist in (e.g. non-foil +1 on an Enchanted)
      const delta = card && !card.hasNonFoil ? 0 : update.delta;
      const foilDelta = card && !card.hasFoil ? 0 : update.foilDelta;
      const newQuantity = Math.max(0, (current?.quantity || 0) + delta);
      const newFoilQuantity = Math.max(0, (current?.foilQuantity || 0) + foilDelta);

      const hasOtherQuantities = !!current &&
        (current.wishQuantity > 0 || current.wishFoilQuantity > 0 ||
         current.tradeQuantity > 0 || current.tradeFoilQuantity > 0);

      if (newQuantity === 0 && newFoilQuantity === 0 && !hasOtherQuantities) {
        // Delete the entry only when nothing else (wishlist, trade) is stored on it
        if (current) {
          deleteOperations.push(update.cardId);
        }
      } else {
        upsertOperations.push({
          cardId: update.cardId,
          quantity: newQuantity,
          foilQuantity: newFoilQuantity,
        });
      }
    }

    // Execute in transaction
    await prisma.$transaction(async (tx) => {
      // Delete entries where both quantities are 0
      if (deleteOperations.length > 0) {
        await tx.userCardCollection.deleteMany({
          where: { userId, cardId: { in: deleteOperations } }
        });
      }

      // Upsert remaining entries
      for (const op of upsertOperations) {
        await tx.userCardCollection.upsert({
          where: { userId_cardId: { userId, cardId: op.cardId } },
          update: { quantity: op.quantity, foilQuantity: op.foilQuantity },
          create: { userId, cardId: op.cardId, quantity: op.quantity, foilQuantity: op.foilQuantity }
        });
      }
    });

    // Invalidate stats cache after modification
    await this.invalidateStatsCache(userId);

    return { success: true, updatedCount: updates.length };
  }

  /**
   * Batch update wishlist quantities using deltas
   * Used for +1/-1 buttons on all filtered cards in wishlist tab
   */
  async batchUpdateWishlistQuantities(
    userId: string,
    updates: Array<{ cardId: string; delta: number; foilDelta: number }>
  ): Promise<{ success: boolean; updatedCount: number }> {
    if (updates.length === 0) {
      return { success: true, updatedCount: 0 };
    }

    // Get current quantities for all cards
    const cardIds = updates.map(u => u.cardId);
    const existing = await prisma.userCardCollection.findMany({
      where: { userId, cardId: { in: cardIds } }
    });

    const existingMap = new Map(existing.map(e => [e.cardId, e]));

    // Prepare operations
    const upsertOperations: any[] = [];

    for (const update of updates) {
      const current = existingMap.get(update.cardId);
      const newWishQuantity = Math.max(0, (current?.wishQuantity || 0) + update.delta);
      const newWishFoilQuantity = Math.max(0, (current?.wishFoilQuantity || 0) + update.foilDelta);

      upsertOperations.push({
        cardId: update.cardId,
        wishQuantity: newWishQuantity,
        wishFoilQuantity: newWishFoilQuantity,
      });
    }

    // Execute in transaction
    await prisma.$transaction(async (tx) => {
      for (const op of upsertOperations) {
        await tx.userCardCollection.upsert({
          where: { userId_cardId: { userId, cardId: op.cardId } },
          update: { wishQuantity: op.wishQuantity, wishFoilQuantity: op.wishFoilQuantity },
          create: {
            userId,
            cardId: op.cardId,
            quantity: 0,
            foilQuantity: 0,
            wishQuantity: op.wishQuantity,
            wishFoilQuantity: op.wishFoilQuantity,
            tradeQuantity: 0,
            tradeFoilQuantity: 0,
          }
        });
      }
    });

    return { success: true, updatedCount: updates.length };
  }

  /**
   * Batch update trade list quantities using deltas
   * Used for +1/-1 buttons on all filtered cards in trade tab
   */
  async batchUpdateTradeQuantities(
    userId: string,
    updates: Array<{ cardId: string; delta: number; foilDelta: number }>
  ): Promise<{ success: boolean; updatedCount: number }> {
    if (updates.length === 0) {
      return { success: true, updatedCount: 0 };
    }

    // Get current quantities for all cards
    const cardIds = updates.map(u => u.cardId);
    const existing = await prisma.userCardCollection.findMany({
      where: { userId, cardId: { in: cardIds } }
    });

    const existingMap = new Map(existing.map(e => [e.cardId, e]));

    // Prepare operations
    const upsertOperations: any[] = [];

    for (const update of updates) {
      const current = existingMap.get(update.cardId);
      const newTradeQuantity = Math.max(0, (current?.tradeQuantity || 0) + update.delta);
      const newTradeFoilQuantity = Math.max(0, (current?.tradeFoilQuantity || 0) + update.foilDelta);

      upsertOperations.push({
        cardId: update.cardId,
        tradeQuantity: newTradeQuantity,
        tradeFoilQuantity: newTradeFoilQuantity,
      });
    }

    // Execute in transaction
    await prisma.$transaction(async (tx) => {
      for (const op of upsertOperations) {
        await tx.userCardCollection.upsert({
          where: { userId_cardId: { userId, cardId: op.cardId } },
          update: { tradeQuantity: op.tradeQuantity, tradeFoilQuantity: op.tradeFoilQuantity },
          create: {
            userId,
            cardId: op.cardId,
            quantity: 0,
            foilQuantity: 0,
            wishQuantity: 0,
            wishFoilQuantity: 0,
            tradeQuantity: op.tradeQuantity,
            tradeFoilQuantity: op.tradeFoilQuantity,
          }
        });
      }
    });

    return { success: true, updatedCount: updates.length };
  }

  /**
   * Get collection statistics by set with filters
   * Optimized to avoid N+1 queries by loading all cards in a single query
   * Results are cached in Redis for 2 minutes to avoid repeated expensive queries
   */
  async getCollectionStats(userId: string, filters: CollectionFilters, language: string = 'fr') {
    // Check Redis cache first
    const cacheKey = `collection:stats:${userId}:${language}:${JSON.stringify(filters)}`;
    const STATS_CACHE_TTL = 120; // 2 minutes

    const cached = await redisClient.get(cacheKey);
    if (cached) {
      return JSON.parse(cached);
    }

    const {
      foilMode = 'all',
      collectionMode = 'master',
      playsetQuantity = 4,
      showMode = 'all',
      query,
      colors,
      rarities,
      types,
      costs,
      inkwell,
      considerReprints = false,
      includeAlternateVersions = false,
    } = filters;
    // Alternate versions only make sense on top of reprint pooling
    const poolAlternateVersions = considerReprints && includeAlternateVersions;

    // Standard rarities (non-foil progress bar)
    const standardRarities: CardRarity[] = [
      CardRarity.COMMON,
      CardRarity.UNCOMMON,
      CardRarity.RARE,
      CardRarity.SUPER_RARE,
      CardRarity.LEGENDARY,
    ];

    // Special rarities (foil + special progress bar)
    const specialRarities: CardRarity[] = [
      CardRarity.EPIC,
      CardRarity.ENCHANTED,
      CardRarity.ICONIC,
      CardRarity.SPECIAL,
    ];

    // Build card filters
    const cardFilters: any = {};

    if (colors && colors.length > 0) {
      cardFilters.colors = { hasSome: colors };
    }

    if (rarities && rarities.length > 0) {
      cardFilters.rarity = { in: rarities };
    }

    if (types && types.length > 0) {
      cardFilters.type = { in: types };
    }

    if (costs && costs.length > 0) {
      // Handle cost 10+ as >= 10
      const normalCosts = costs.filter(c => c < 10);
      const hasTenPlus = costs.includes(10);

      if (hasTenPlus && normalCosts.length > 0) {
        cardFilters.OR = [
          { cost: { in: normalCosts } },
          { cost: { gte: 10 } },
        ];
      } else if (hasTenPlus) {
        cardFilters.cost = { gte: 10 };
      } else if (normalCosts.length > 0) {
        cardFilters.cost = { in: normalCosts };
      }
    }

    if (inkwell !== undefined) {
      cardFilters.inkwell = inkwell;
    }

    // Add search query filter on translations
    if (query && query.trim() !== '') {
      cardFilters.translations = {
        some: {
          language,
          fullName: {
            contains: query,
            mode: 'insensitive',
          },
        },
      };
    }

    // Get all sets with translations
    const sets = await prisma.set.findMany({
      include: {
        translations: {
          where: { language },
        },
      },
    });

    // Sort sets: numeric order first, then Q sets at the end
    sets.sort((a, b) => {
      const aIsQ = a.setCode.startsWith('Q');
      const bIsQ = b.setCode.startsWith('Q');

      // If one is Q and the other isn't, Q goes to the end
      if (aIsQ && !bIsQ) return 1;
      if (!aIsQ && bIsQ) return -1;

      // Otherwise, sort by number
      return a.number - b.number;
    });

    // Get user's collection with card prices
    const userCollection = await prisma.userCardCollection.findMany({
      where: { userId },
      include: {
        card: {
          include: {
            cardMarketPrices: true,
          },
        },
      },
    });

    // Create a map for quick lookup
    const collectionMap = new Map(
      userCollection.map(item => [item.cardId, item])
    );

    // OPTIMIZATION: Load ALL cards in a single query instead of per-set queries (N+1 fix)
    const allCards = await prisma.card.findMany({
      where: cardFilters,
      select: {
        id: true,
        setCode: true,
        number: true,
        rarity: true,
        hasNonFoil: true,
        hasFoil: true,
        translations: considerReprints ? {
          where: { language: 'en' },
          select: { fullName: true },
        } : false,
      },
    });

    // Group cards by setCode for O(1) lookup
    const cardsBySet = new Map<string, typeof allCards>();
    for (const card of allCards) {
      if (!cardsBySet.has(card.setCode)) {
        cardsBySet.set(card.setCode, []);
      }
      cardsBySet.get(card.setCode)!.push(card);
    }

    // Build reprint ownership map if considerReprints is enabled
    // Maps fullName (lowercase) -> total owned quantity across all eligible versions.
    // Built from the whole collection, not the filtered cards, so page filters (e.g. rarity)
    // don't hide copies owned in another version.
    const reprintOwnershipMap = new Map<string, number>();
    if (considerReprints) {
      const eligibleItems = userCollection.filter(item =>
        poolAlternateVersions || (standardRarities.includes(item.card.rarity) && !isPromoCard(item.card))
      );
      const enNames = await prisma.cardTranslation.findMany({
        where: { language: 'en', cardId: { in: eligibleItems.map(item => item.cardId) } },
        select: { cardId: true, fullName: true },
      });
      const nameByCardId = new Map(enNames.map(n => [n.cardId, n.fullName.toLowerCase()]));

      for (const item of eligibleItems) {
        const fullName = nameByCardId.get(item.cardId);
        if (!fullName) continue;

        let owned = 0;
        if (foilMode === 'all') {
          owned = item.quantity + item.foilQuantity;
        } else if (foilMode === 'foil') {
          owned = item.foilQuantity;
        } else {
          owned = item.quantity;
        }

        reprintOwnershipMap.set(fullName, (reprintOwnershipMap.get(fullName) || 0) + owned);
      }
    }

    // Calculate stats for each set
    const stats: SetCollectionStats[] = [];

    for (const set of sets) {
      const setTranslation = set.translations[0];
      if (!setTranslation) continue;

      const setCards = cardsBySet.get(set.setCode) || [];

      // Filter standard and special cards from the pre-loaded data
      // Standard: classic rarities with number <= 204 (exclude promo cards)
      const allStandardCards = setCards.filter(card =>
        standardRarities.includes(card.rarity) && !isPromoCard(card)
      );

      // Filter special cards with foilMode logic for SPECIAL rarity
      const allSpecialCards = setCards.filter(card => {
        // EPIC, ENCHANTED, ICONIC: always include
        if (card.rarity === CardRarity.EPIC ||
            card.rarity === CardRarity.ENCHANTED ||
            card.rarity === CardRarity.ICONIC) {
          return true;
        }
        // SPECIAL: filter based on foilMode
        if (card.rarity === CardRarity.SPECIAL) {
          if (foilMode === 'all') {
            return card.hasNonFoil || card.hasFoil;
          } else if (foilMode === 'foil') {
            return card.hasFoil;
          } else { // 'non-foil'
            return card.hasNonFoil;
          }
        }
        // Promo cards (classic rarity but number > 204): treat as special
        if (isPromoCard(card)) {
          return true;
        }
        return false;
      });

      // Calculate owned counts and total price based on filters
      let standardOwned = 0;
      let specialOwned = 0;
      let setTotalPrice = 0;
      let setTotalQuantity = 0;

      const requiredQuantity = collectionMode === 'master' ? 1 : playsetQuantity;

      // Helper to get card prices with fallback (trend -> low if trend is 0)
      const getCardPrices = (collectionItem: typeof userCollection[0]) => {
        const prices = collectionItem.card.cardMarketPrices?.find(p => p.language === language)
          || collectionItem.card.cardMarketPrices?.[0];

        const trend = prices?.trend ?? null;
        const trendFoil = prices?.trendFoil ?? null;
        const low = prices?.low ?? null;
        const lowFoil = prices?.lowFoil ?? null;

        return {
          trend: (trend !== null && Number(trend) > 0) ? Number(trend) : (low !== null ? Number(low) : null),
          trendFoil: (trendFoil !== null && Number(trendFoil) > 0) ? Number(trendFoil) : (lowFoil !== null ? Number(lowFoil) : null),
        };
      };

      // Helper to calculate price for a collection item based on foilMode
      const calculateItemPrice = (collectionItem: typeof userCollection[0]): number => {
        const prices = getCardPrices(collectionItem);
        let itemPrice = 0;

        if (foilMode === 'all') {
          if (prices.trend !== null && collectionItem.quantity > 0) {
            itemPrice += prices.trend * collectionItem.quantity;
          }
          if (prices.trendFoil !== null && collectionItem.foilQuantity > 0) {
            itemPrice += prices.trendFoil * collectionItem.foilQuantity;
          }
        } else if (foilMode === 'foil') {
          if (prices.trendFoil !== null && collectionItem.foilQuantity > 0) {
            itemPrice += prices.trendFoil * collectionItem.foilQuantity;
          }
        } else { // non-foil
          if (prices.trend !== null && collectionItem.quantity > 0) {
            itemPrice += prices.trend * collectionItem.quantity;
          }
        }

        return itemPrice;
      };

      for (const card of allStandardCards) {
        const collectionItem = collectionMap.get(card.id);

        // Calculate price only for cards actually owned in this set (not reprints)
        if (collectionItem) {
          setTotalPrice += calculateItemPrice(collectionItem);
          setTotalQuantity += collectionItem.quantity + collectionItem.foilQuantity;
        }

        // Check if card is owned (with or without reprints)
        let isOwned = false;

        if (considerReprints) {
          // Use reprint ownership map
          const translations = (card as any).translations;
          const fullName = translations?.[0]?.fullName?.toLowerCase();
          if (fullName) {
            const totalReprintOwned = reprintOwnershipMap.get(fullName) || 0;
            isOwned = totalReprintOwned >= requiredQuantity;
          }
        } else {
          // Original logic - check individual card
          if (collectionItem) {
            if (foilMode === 'all') {
              isOwned = collectionItem.quantity + collectionItem.foilQuantity >= requiredQuantity;
            } else if (foilMode === 'foil') {
              isOwned = collectionItem.foilQuantity >= requiredQuantity;
            } else {
              isOwned = collectionItem.quantity >= requiredQuantity;
            }
          }
        }

        if (isOwned) {
          standardOwned++;
        }
      }

      for (const card of allSpecialCards) {
        const collectionItem = collectionMap.get(card.id);

        // With alternate versions pooled, a special version counts as owned when the
        // copies owned across all versions of the card reach the target
        if (poolAlternateVersions) {
          if (collectionItem) {
            setTotalPrice += calculateItemPrice(collectionItem);
            setTotalQuantity += collectionItem.quantity + collectionItem.foilQuantity;
          }
          const fullName = (card as any).translations?.[0]?.fullName?.toLowerCase();
          if (fullName && (reprintOwnershipMap.get(fullName) || 0) >= requiredQuantity) {
            specialOwned++;
          }
          continue;
        }

        if (!collectionItem) continue;

        // Calculate price for this card
        setTotalPrice += calculateItemPrice(collectionItem);
        setTotalQuantity += collectionItem.quantity + collectionItem.foilQuantity;

        if (foilMode === 'all') {
          if (collectionItem.quantity + collectionItem.foilQuantity >= requiredQuantity) {
            specialOwned++;
          }
        } else if (foilMode === 'foil') {
          if (collectionItem.foilQuantity >= requiredQuantity) {
            specialOwned++;
          }
        } else { // non-foil
          if (collectionItem.quantity >= requiredQuantity) {
            specialOwned++;
          }
        }
      }

      const standardTotal = allStandardCards.length;
      const specialTotal = allSpecialCards.length;

      // Check if this set is active (has matching cards or no filters applied)
      const isActive = standardTotal > 0 || specialTotal > 0 || !query;

      stats.push({
        setCode: set.setCode,
        setNumber: set.number,
        setName: setTranslation.name,
        setType: set.type,
        releaseDate: set.releaseDate?.toISOString() || null,
        prereleaseDate: set.prereleaseDate?.toISOString() || null,
        coreAllowed: set.coreAllowed,
        standardOwned,
        standardTotal,
        specialOwned,
        specialTotal,
        isActive,
        totalPrice: setTotalPrice > 0 ? Math.round(setTotalPrice * 100) / 100 : null,
        totalQuantity: setTotalQuantity,
      });
    }

    // Filter sets based on showMode
    let result: SetCollectionStats[];
    if (showMode === 'owned') {
      // Show only sets where we own at least one card
      result = stats.filter(stat => stat.standardOwned > 0 || stat.specialOwned > 0);
    } else if (showMode === 'missing') {
      // Show only sets where we're missing at least one card
      result = stats.filter(stat =>
        (stat.standardOwned < stat.standardTotal) ||
        (stat.specialOwned < stat.specialTotal)
      );
    } else {
      // 'all' or undefined: show all sets
      result = stats;
    }

    // Cache result in Redis for 2 minutes
    await redisClient.setEx(cacheKey, STATS_CACHE_TTL, JSON.stringify(result));

    return result;
  }

  /**
   * Get card with user's collection info
   */
  async getCardWithCollectionInfo(userId: string, cardId: string) {
    const card = await prisma.card.findUnique({
      where: { id: cardId },
      include: {
        translations: true,
      },
    });

    if (!card) {
      return null;
    }

    const collectionItem = await prisma.userCardCollection.findUnique({
      where: {
        userId_cardId: {
          userId,
          cardId,
        },
      },
    });

    return {
      card,
      quantity: collectionItem?.quantity || 0,
      foilQuantity: collectionItem?.foilQuantity || 0,
      wishQuantity: collectionItem?.wishQuantity || 0,
      wishFoilQuantity: collectionItem?.wishFoilQuantity || 0,
      tradeQuantity: collectionItem?.tradeQuantity || 0,
      tradeFoilQuantity: collectionItem?.tradeFoilQuantity || 0,
    };
  }

  /**
   * Update wishlist quantities for a card
   */
  async updateWishlistQuantity(
    userId: string,
    cardId: string,
    wishQuantity: number,
    wishFoilQuantity: number
  ) {
    // Get existing entry to check other quantities
    const existing = await prisma.userCardCollection.findUnique({
      where: { userId_cardId: { userId, cardId } },
    });

    // If all quantities would be 0, delete the entry
    const hasOtherQuantities = existing &&
      (existing.quantity > 0 || existing.foilQuantity > 0 ||
       existing.tradeQuantity > 0 || existing.tradeFoilQuantity > 0);

    if (wishQuantity === 0 && wishFoilQuantity === 0 && !hasOtherQuantities) {
      await prisma.userCardCollection.deleteMany({
        where: { userId, cardId },
      });
      await this.invalidateStatsCache(userId);
      return null;
    }

    await prisma.userCardCollection.upsert({
      where: { userId_cardId: { userId, cardId } },
      update: { wishQuantity, wishFoilQuantity },
      create: {
        userId,
        cardId,
        quantity: 0,
        foilQuantity: 0,
        wishQuantity,
        wishFoilQuantity,
        tradeQuantity: 0,
        tradeFoilQuantity: 0,
      },
    });

    await this.invalidateStatsCache(userId);
    return { success: true };
  }

  /**
   * Update trade quantities for a card
   */
  async updateTradeQuantity(
    userId: string,
    cardId: string,
    tradeQuantity: number,
    tradeFoilQuantity: number
  ) {
    // Get existing entry to check other quantities
    const existing = await prisma.userCardCollection.findUnique({
      where: { userId_cardId: { userId, cardId } },
    });

    // If all quantities would be 0, delete the entry
    const hasOtherQuantities = existing &&
      (existing.quantity > 0 || existing.foilQuantity > 0 ||
       existing.wishQuantity > 0 || existing.wishFoilQuantity > 0);

    if (tradeQuantity === 0 && tradeFoilQuantity === 0 && !hasOtherQuantities) {
      await prisma.userCardCollection.deleteMany({
        where: { userId, cardId },
      });
      await this.invalidateStatsCache(userId);
      return null;
    }

    await prisma.userCardCollection.upsert({
      where: { userId_cardId: { userId, cardId } },
      update: { tradeQuantity, tradeFoilQuantity },
      create: {
        userId,
        cardId,
        quantity: 0,
        foilQuantity: 0,
        wishQuantity: 0,
        wishFoilQuantity: 0,
        tradeQuantity,
        tradeFoilQuantity,
      },
    });

    await this.invalidateStatsCache(userId);
    return { success: true };
  }

  /**
   * Get user's wishlist
   * Uses CardCacheService to get card data from Redis instead of DB
   */
  async getUserWishlist(userId: string) {
    // Get collection entries without card includes
    const collectionEntries = await prisma.userCardCollection.findMany({
      where: {
        userId,
        OR: [
          { wishQuantity: { gt: 0 } },
          { wishFoilQuantity: { gt: 0 } },
        ],
      },
    });

    if (collectionEntries.length === 0) {
      return [];
    }

    // Get card IDs and fetch from Redis cache
    const cardIds = collectionEntries.map(entry => entry.cardId);
    const cachedCards = await CardCacheService.getCardsByIds(cardIds);

    // Create a map for quick lookup
    const cardMap = new Map(cachedCards.map(card => [card.id, card]));

    // Fetch prices from price cache
    const pricesMap = await CardPriceCacheService.getPricesByCardIds(cardIds);

    // Merge collection entries with card data
    return collectionEntries.map(entry => {
      const cachedCard = cardMap.get(entry.cardId);
      // Convert cached card translations from Record to array format
      const translations = cachedCard
        ? Object.values(cachedCard.translations)
        : [];
      // Get prices for this card
      const cardMarketPrices = pricesMap.get(entry.cardId) || [];

      return {
        ...entry,
        card: cachedCard ? {
          ...cachedCard,
          translations,
          cardMarketPrices,
        } : null,
      };
    }).filter(entry => entry.card !== null);
  }

  /**
   * Get user's trade list
   * Uses CardCacheService to get card data from Redis instead of DB
   */
  async getUserTradeList(userId: string) {
    // Get collection entries without card includes
    const collectionEntries = await prisma.userCardCollection.findMany({
      where: {
        userId,
        OR: [
          { tradeQuantity: { gt: 0 } },
          { tradeFoilQuantity: { gt: 0 } },
        ],
      },
    });

    if (collectionEntries.length === 0) {
      return [];
    }

    // Get card IDs and fetch from Redis cache
    const cardIds = collectionEntries.map(entry => entry.cardId);
    const cachedCards = await CardCacheService.getCardsByIds(cardIds);

    // Create a map for quick lookup
    const cardMap = new Map(cachedCards.map(card => [card.id, card]));

    // Fetch prices from price cache
    const pricesMap = await CardPriceCacheService.getPricesByCardIds(cardIds);

    // Merge collection entries with card data
    return collectionEntries.map(entry => {
      const cachedCard = cardMap.get(entry.cardId);
      // Convert cached card translations from Record to array format
      const translations = cachedCard
        ? Object.values(cachedCard.translations)
        : [];
      // Get prices for this card
      const cardMarketPrices = pricesMap.get(entry.cardId) || [];

      return {
        ...entry,
        card: cachedCard ? {
          ...cachedCard,
          translations,
          cardMarketPrices,
        } : null,
      };
    }).filter(entry => entry.card !== null);
  }

  /**
   * Clear user's wishlist (set all wishQuantity and wishFoilQuantity to 0)
   */
  async clearWishlist(userId: string) {
    const result = await prisma.userCardCollection.updateMany({
      where: {
        userId,
        OR: [
          { wishQuantity: { gt: 0 } },
          { wishFoilQuantity: { gt: 0 } },
        ],
      },
      data: {
        wishQuantity: 0,
        wishFoilQuantity: 0,
      },
    });

    return { cleared: result.count };
  }

  /**
   * Clear user's trade list (set all tradeQuantity and tradeFoilQuantity to 0)
   */
  async clearTradeList(userId: string) {
    const result = await prisma.userCardCollection.updateMany({
      where: {
        userId,
        OR: [
          { tradeQuantity: { gt: 0 } },
          { tradeFoilQuantity: { gt: 0 } },
        ],
      },
      data: {
        tradeQuantity: 0,
        tradeFoilQuantity: 0,
      },
    });

    return { cleared: result.count };
  }

  /**
   * Check if a user's wishlist is public
   */
  async isWishlistPublic(userId: string): Promise<boolean> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { isPublicWishlist: true },
    });
    return user?.isPublicWishlist || false;
  }

  /**
   * Check if a user's trade list is public
   */
  async isTradeListPublic(userId: string): Promise<boolean> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { isPublicForTrade: true },
    });
    return user?.isPublicForTrade || false;
  }

  /**
   * Get public wishlist
   */
  async getPublicWishlist(userId: string) {
    const isPublic = await this.isWishlistPublic(userId);
    if (!isPublic) {
      throw new Error('Wishlist is not public');
    }
    return this.getUserWishlist(userId);
  }

  /**
   * Get public trade list
   */
  async getPublicTradeList(userId: string) {
    const isPublic = await this.isTradeListPublic(userId);
    if (!isPublic) {
      throw new Error('Trade list is not public');
    }
    return this.getUserTradeList(userId);
  }

  /**
   * Helper method to get cards from Redis cache with filters
   * Uses CardCacheService for optimized retrieval
   */
  private async getCardsFromCacheWithFilters(options: BulkAddOptions, { includePromos = false }: { includePromos?: boolean } = {}): Promise<WishlistCandidate[]> {
    const { setCodes, rarities, colors } = options;

    let cachedCards;

    // Get cards from cache - by set codes or all
    if (setCodes && setCodes.length > 0) {
      // Get cards for specific sets
      const cardsBySet = await Promise.all(
        setCodes.map(setCode => CardCacheService.getCardsBySetCode(setCode))
      );
      cachedCards = cardsBySet.flat();
    } else {
      // Get all cards
      cachedCards = await CardCacheService.getAllCards();
    }

    // Filter by rarity in memory (fast operation)
    if (rarities && rarities.length > 0) {
      const raritySet = new Set(rarities);
      cachedCards = cachedCards.filter(card => raritySet.has(card.rarity as CardRarity));
    }

    // Filter by colors in memory
    if (colors && colors.length > 0) {
      const colorSet = new Set(colors);
      cachedCards = cachedCards.filter(card => card.colors.some(c => colorSet.has(c)));
    }

    // Exclude promo cards (classic rarity but number > 204) from bulk add
    // These are special/promo cards that shouldn't be added in bulk
    // (kept when only counting what the user owns across versions)
    if (!includePromos) {
      cachedCards = cachedCards.filter(card => !isPromoCard(card));
    }

    return cachedCards.map(card => {
      // Get English translation for fullName (consistent across languages for reprint matching)
      const enTranslation = card.translations?.['en'];
      const fullName = enTranslation?.fullName || Object.values(card.translations || {})[0]?.fullName || '';

      return {
        id: card.id,
        rarity: card.rarity,
        hasNonFoil: card.hasNonFoil,
        hasFoil: card.hasFoil,
        fullName,
        setCode: card.setCode,
        number: card.number,
      };
    });
  }

  /**
   * Preview bulk add to wishlist
   * Returns count of cards that would be added based on filters
   * Optimized: uses Redis cache for card data
   */
  async previewWishlistBulk(userId: string, options: BulkAddOptions): Promise<BulkPreviewResult> {
    const { updates } = await this.getWishlistUpdates(userId, options);

    return {
      uniqueCards: updates.length,
      totalQuantity: updates.reduce((sum, u) => sum + u.wishQuantity + u.wishFoilQuantity, 0),
    };
  }

  /**
   * Compute the wishlist quantities a bulk add would set (shared by preview and execute)
   */
  private async getWishlistUpdates(userId: string, options: BulkAddOptions) {
    const { threshold, foilMode, considerReprints = false, includeAlternateVersions = false } = options;

    // Get cards from Redis cache (optimized)
    const cards = await this.getCardsFromCacheWithFilters(options);
    if (cards.length === 0) {
      return { updates: [], collectionMap: new Map<string, { cardId: string }>() };
    }

    // With reprints, owned copies are counted across ALL versions (not just the filtered ones)
    const reprintPool = considerReprints
      ? await this.getCardsFromCacheWithFilters(
          { ...options, setCodes: undefined, rarities: undefined },
          { includePromos: includeAlternateVersions },
        )
      : [];

    const cardIds = considerReprints ? reprintPool.map(c => c.id) : cards.map(c => c.id);
    const userCollection = await prisma.userCardCollection.findMany({
      where: { userId, cardId: { in: cardIds } },
    });
    const collectionMap = new Map(userCollection.map(item => [item.cardId, item]));

    const getOwnedCount = (cardId: string): number => {
      const item = collectionMap.get(cardId);
      if (!item) return 0;
      if (foilMode === 'foil') return item.foilQuantity;
      if (foilMode === 'non-foil') return item.quantity;
      return item.quantity + item.foilQuantity;
    };

    const additions = planWishlistAdditions({
      cards,
      reprintPool,
      getOwnedCount,
      threshold,
      foilMode,
      considerReprints,
      includeAlternateVersions,
    });

    // Put the copies on the finish the user asked for (or the one the card exists in)
    const updates: Array<{ cardId: string; wishQuantity: number; wishFoilQuantity: number }> = [];
    for (const { card, quantity } of additions) {
      let wishQuantity = 0;
      let wishFoilQuantity = 0;
      if (foilMode === 'foil') {
        if (card.hasFoil) wishFoilQuantity = quantity;
      } else if (foilMode === 'non-foil') {
        if (card.hasNonFoil) wishQuantity = quantity;
      } else if (card.hasNonFoil) {
        // 'all': prefer non-foil, fallback to foil
        wishQuantity = quantity;
      } else if (card.hasFoil) {
        wishFoilQuantity = quantity;
      }
      if (wishQuantity > 0 || wishFoilQuantity > 0) {
        updates.push({ cardId: card.id, wishQuantity, wishFoilQuantity });
      }
    }

    return { updates, collectionMap };
  }

  /**
   * Execute bulk add to wishlist
   * Adds cards to wishlist based on filters, replacing existing quantities
   * Optimized: uses Redis cache for card data
   */
  async executeWishlistBulk(userId: string, options: BulkAddOptions): Promise<BulkExecuteResult> {
    const { updates, collectionMap } = await this.getWishlistUpdates(userId, options);

    if (updates.length === 0) {
      return { added: 0, updated: 0, totalQuantity: 0 };
    }

    // Execute updates in batches
    let added = 0;
    let updated = 0;
    let totalQuantity = 0;

    const BATCH_SIZE = 50;

    for (let i = 0; i < updates.length; i += BATCH_SIZE) {
      const batch = updates.slice(i, i + BATCH_SIZE);

      await prisma.$transaction(
        batch.map(update => {
          const existing = collectionMap.get(update.cardId);
          if (existing) {
            updated++;
          } else {
            added++;
          }
          totalQuantity += update.wishQuantity + update.wishFoilQuantity;

          return prisma.userCardCollection.upsert({
            where: { userId_cardId: { userId, cardId: update.cardId } },
            update: { wishQuantity: update.wishQuantity, wishFoilQuantity: update.wishFoilQuantity },
            create: {
              userId,
              cardId: update.cardId,
              quantity: 0,
              foilQuantity: 0,
              wishQuantity: update.wishQuantity,
              wishFoilQuantity: update.wishFoilQuantity,
              tradeQuantity: 0,
              tradeFoilQuantity: 0,
            },
          });
        })
      );

      // Small delay between batches
      if (i + BATCH_SIZE < updates.length) {
        await new Promise(resolve => setTimeout(resolve, 50));
      }
    }

    await this.invalidateStatsCache(userId);

    return { added, updated, totalQuantity };
  }

  /**
   * Preview bulk add to trade list
   * Returns count of cards that would be added based on filters
   * Optimized: uses Redis cache for card data
   */
  async previewTradeBulk(userId: string, options: BulkAddOptions): Promise<BulkPreviewResult> {
    const { threshold, foilMode } = options;

    // Get cards from Redis cache (optimized)
    const cards = await this.getCardsFromCacheWithFilters(options);

    if (cards.length === 0) {
      return { uniqueCards: 0, totalQuantity: 0 };
    }

    const cardIds = cards.map(c => c.id);

    // Get user's collection for these cards
    const userCollection = await prisma.userCardCollection.findMany({
      where: {
        userId,
        cardId: { in: cardIds },
      },
      select: {
        cardId: true,
        quantity: true,
        foilQuantity: true,
      },
    });

    const collectionMap = new Map(
      userCollection.map(item => [item.cardId, item])
    );

    let uniqueCards = 0;
    let totalQuantity = 0;

    for (const card of cards) {
      const collectionItem = collectionMap.get(card.id);
      if (!collectionItem) continue; // No collection = nothing to trade

      let owned = 0;
      if (foilMode === 'all') {
        owned = collectionItem.quantity + collectionItem.foilQuantity;
      } else if (foilMode === 'foil') {
        owned = collectionItem.foilQuantity;
      } else {
        owned = collectionItem.quantity;
      }

      // Trade list: add cards where owned > threshold
      if (owned > threshold) {
        const quantityToAdd = owned - threshold;
        uniqueCards++;
        totalQuantity += quantityToAdd;
      }
    }

    return { uniqueCards, totalQuantity };
  }

  /**
   * Execute bulk add to trade list
   * Adds cards to trade list based on filters, replacing existing quantities
   * Optimized: uses Redis cache for card data
   */
  async executeTradeBulk(userId: string, options: BulkAddOptions): Promise<BulkExecuteResult> {
    const { threshold, foilMode } = options;

    // Get cards from Redis cache (optimized)
    const cards = await this.getCardsFromCacheWithFilters(options);

    if (cards.length === 0) {
      return { added: 0, updated: 0, totalQuantity: 0 };
    }

    const cardIds = cards.map(c => c.id);

    // Get user's collection for these cards
    const userCollection = await prisma.userCardCollection.findMany({
      where: {
        userId,
        cardId: { in: cardIds },
      },
    });

    const collectionMap = new Map(
      userCollection.map(item => [item.cardId, item])
    );

    const cardMap = new Map(
      cards.map(card => [card.id, card])
    );

    const updates: Array<{ cardId: string; tradeQuantity: number; tradeFoilQuantity: number }> = [];

    for (const card of cards) {
      const collectionItem = collectionMap.get(card.id);
      if (!collectionItem) continue; // No collection = nothing to trade

      let tradeQuantity = 0;
      let tradeFoilQuantity = 0;

      if (foilMode === 'foil') {
        // User wants to trade foil only
        if (card.hasFoil && collectionItem.foilQuantity > threshold) {
          tradeFoilQuantity = collectionItem.foilQuantity - threshold;
        }
      } else if (foilMode === 'non-foil') {
        // User wants to trade non-foil only
        if (card.hasNonFoil && collectionItem.quantity > threshold) {
          tradeQuantity = collectionItem.quantity - threshold;
        }
      } else {
        // foilMode === 'all' - combine quantities and prioritize non-foil
        const totalOwned = collectionItem.quantity + collectionItem.foilQuantity;
        if (totalOwned > threshold) {
          let surplus = totalOwned - threshold;

          // Prioritize non-foil first
          if (card.hasNonFoil && collectionItem.quantity > 0) {
            tradeQuantity = Math.min(surplus, collectionItem.quantity);
            surplus -= tradeQuantity;
          }

          // Then foils with the remaining surplus
          if (card.hasFoil && surplus > 0 && collectionItem.foilQuantity > 0) {
            tradeFoilQuantity = Math.min(surplus, collectionItem.foilQuantity);
          }
        }
      }

      if (tradeQuantity > 0 || tradeFoilQuantity > 0) {
        updates.push({ cardId: card.id, tradeQuantity, tradeFoilQuantity });
      }
    }

    if (updates.length === 0) {
      return { added: 0, updated: 0, totalQuantity: 0 };
    }

    // Execute updates in batches
    let added = 0;
    let updated = 0;
    let totalQuantity = 0;

    const BATCH_SIZE = 50;

    for (let i = 0; i < updates.length; i += BATCH_SIZE) {
      const batch = updates.slice(i, i + BATCH_SIZE);

      await prisma.$transaction(
        batch.map(update => {
          const existing = collectionMap.get(update.cardId);
          if (existing && (existing.tradeQuantity > 0 || existing.tradeFoilQuantity > 0)) {
            updated++;
          } else {
            added++;
          }
          totalQuantity += update.tradeQuantity + update.tradeFoilQuantity;

          return prisma.userCardCollection.upsert({
            where: { userId_cardId: { userId, cardId: update.cardId } },
            update: { tradeQuantity: update.tradeQuantity, tradeFoilQuantity: update.tradeFoilQuantity },
            create: {
              userId,
              cardId: update.cardId,
              quantity: 0,
              foilQuantity: 0,
              wishQuantity: 0,
              wishFoilQuantity: 0,
              tradeQuantity: update.tradeQuantity,
              tradeFoilQuantity: update.tradeFoilQuantity,
            },
          });
        })
      );

      // Small delay between batches
      if (i + BATCH_SIZE < updates.length) {
        await new Promise(resolve => setTimeout(resolve, 50));
      }
    }

    await this.invalidateStatsCache(userId);

    return { added, updated, totalQuantity };
  }

  /**
   * Transform a cached card into the shape returned by collection card endpoints
   */
  private mapCachedCard(cachedCard: CachedCard) {
    return {
      id: cachedCard.id,
      setCode: cachedCard.setCode,
      number: cachedCard.number,
      variant: cachedCard.variant,
      colors: cachedCard.colors,
      rarity: cachedCard.rarity,
      type: cachedCard.type,
      cost: cachedCard.cost,
      inkwell: cachedCard.inkwell,
      strength: cachedCard.strength,
      willpower: cachedCard.willpower,
      lore: cachedCard.lore,
      globalId: cachedCard.globalId,
      hasNonFoil: cachedCard.hasNonFoil,
      hasFoil: cachedCard.hasFoil,
      imageUrl: cachedCard.imageUrl,
      translations: Object.values(cachedCard.translations).map(t => ({
        language: t.language,
        name: t.name,
        version: t.version,
        fullName: t.fullName,
        imageUrl: t.imageUrl,
        subtypes: t.subtypes,
      })),
    };
  }

  /**
   * Get every card (all chapters, quests and promos) with user's collection quantities
   */
  async getAllCollectionCards(userId: string) {
    const cards = (await CardCacheService.getAllCards()).map(cachedCard => this.mapCachedCard(cachedCard));

    // Load the user's whole collection and all prices at once (cheaper than huge IN lists)
    const [userCollection, cardMarketPrices] = await Promise.all([
      prisma.userCardCollection.findMany({ where: { userId } }),
      // Only the price fields used by the list views, to keep this large payload small
      prisma.cardMarketPrice.findMany({
        select: { cardId: true, language: true, low: true, lowFoil: true, trend: true, trendFoil: true },
      }),
    ]);

    const collectionMap = new Map(userCollection.map(item => [item.cardId, item]));
    const pricesMap = new Map<string, typeof cardMarketPrices>();
    for (const price of cardMarketPrices) {
      if (!pricesMap.has(price.cardId)) {
        pricesMap.set(price.cardId, []);
      }
      pricesMap.get(price.cardId)!.push(price);
    }

    return {
      set: null,
      cards: cards.map(card => {
        const collectionItem = collectionMap.get(card.id);
        return {
          card: {
            ...card,
            cardMarketPrices: pricesMap.get(card.id) || [],
          },
          quantity: collectionItem?.quantity || 0,
          foilQuantity: collectionItem?.foilQuantity || 0,
          wishQuantity: collectionItem?.wishQuantity || 0,
          wishFoilQuantity: collectionItem?.wishFoilQuantity || 0,
          tradeQuantity: collectionItem?.tradeQuantity || 0,
          tradeFoilQuantity: collectionItem?.tradeFoilQuantity || 0,
          ownedViaReprint: 0,
        };
      }),
    };
  }

  /**
   * Get all cards from a chapter with user's collection quantities
   * Optimized: only select fields needed by frontend
   */
  async getChapterCards(userId: string, setCode: string, considerReprints: boolean = false, includeAlternateVersions: boolean = false) {
    // With alternate versions, promos/enchanted/etc. of the same card are pooled too,
    // including versions printed in this same chapter
    const poolAlternateVersions = considerReprints && includeAlternateVersions;
    // Get set information from Redis cache
    const set = await ReferenceDataCacheService.getSetByCodeWithTranslations(setCode);

    // Get all cards in this chapter from Redis cache
    const cachedCards = await CardCacheService.getCardsBySetCode(setCode);

    // Transform cached cards to expected format with translations as array
    const cards = cachedCards.map(cachedCard => this.mapCachedCard(cachedCard));

    // Sort cards: non-SPECIAL cards first by number, then SPECIAL cards by number
    cards.sort((a, b) => {
      const aIsSpecial = a.rarity === CardRarity.SPECIAL;
      const bIsSpecial = b.rarity === CardRarity.SPECIAL;

      // If one is SPECIAL and the other isn't, SPECIAL goes to the end
      if (aIsSpecial && !bIsSpecial) return 1;
      if (!aIsSpecial && bIsSpecial) return -1;

      // Otherwise, sort by number
      return a.number - b.number;
    });

    // Get user's collection and prices for these cards
    const cardIds = cards.map(card => card.id);
    const [userCollection, cardMarketPrices] = await Promise.all([
      prisma.userCardCollection.findMany({
        where: {
          userId,
          cardId: { in: cardIds },
        },
      }),
      prisma.cardMarketPrice.findMany({
        where: {
          cardId: { in: cardIds },
        },
      }),
    ]);

    // Create maps for quick lookup
    const collectionMap = new Map(
      userCollection.map(item => [item.cardId, item])
    );
    const pricesMap = new Map<string, typeof cardMarketPrices>();
    for (const price of cardMarketPrices) {
      if (!pricesMap.has(price.cardId)) {
        pricesMap.set(price.cardId, []);
      }
      pricesMap.get(price.cardId)!.push(price);
    }

    // Build reprint ownership map if considerReprints is enabled
    // Maps fullName (lowercase) -> total owned via OTHER chapters (not this one),
    // or via every version (this chapter included) when alternate versions are pooled
    const reprintOwnershipMap = new Map<string, number>();

    if (considerReprints) {
      const isEligible = (rarity: string) => isReprintGroupEligible(rarity, poolAlternateVersions);
      const isCounted = (cardSetCode: string) => poolAlternateVersions || cardSetCode !== setCode;

      // Get fullNames of reprint-eligible cards in this chapter (lowercase for case-insensitive matching)
      const fullNamesToFind: string[] = [];
      for (const card of cards) {
        if (!isEligible(card.rarity)) continue;
        const enTranslation = card.translations.find(t => t.language === 'en');
        if (enTranslation?.fullName) {
          fullNamesToFind.push(enTranslation.fullName.toLowerCase());
        }
      }

      if (fullNamesToFind.length > 0) {
        // Find all cards with matching fullNames across ALL sets (case-insensitive)
        // Use raw query for case-insensitive IN clause
        const reprintTranslations = await prisma.$queryRaw<Array<{
          cardId: string;
          fullName: string;
          cardSetCode: string;
          cardRarity: string;
        }>>`
          SELECT ct."cardId", ct."fullName", c."setCode" as "cardSetCode", c."rarity" as "cardRarity"
          FROM "CardTranslation" ct
          JOIN "Card" c ON ct."cardId" = c.id
          WHERE ct.language = 'en'
          AND LOWER(ct."fullName") IN (${Prisma.join(fullNamesToFind)})
        `;

        // Get card IDs for reprints (excluding current set, unless alternate versions are pooled)
        const reprintCardIds = reprintTranslations
          .filter(t => isCounted(t.cardSetCode) && isEligible(t.cardRarity))
          .map(t => t.cardId);

        if (reprintCardIds.length > 0) {
          // Get user's collection for reprint cards
          const reprintCollection = await prisma.userCardCollection.findMany({
            where: {
              userId,
              cardId: { in: reprintCardIds },
            },
          });

          const reprintCollectionMap = new Map(
            reprintCollection.map(item => [item.cardId, item])
          );

          // Build the ownership map
          for (const t of reprintTranslations) {
            if (!isCounted(t.cardSetCode)) continue;
            if (!isEligible(t.cardRarity)) continue;

            const collectionItem = reprintCollectionMap.get(t.cardId);
            if (!collectionItem) continue;

            const owned = collectionItem.quantity + collectionItem.foilQuantity;
            const fullNameLower = t.fullName.toLowerCase();
            const currentTotal = reprintOwnershipMap.get(fullNameLower) || 0;
            reprintOwnershipMap.set(fullNameLower, currentTotal + owned);
          }
        }
      }
    }

    // Build response with collection info and set data
    return {
      set,
      cards: cards.map(card => {
        const collectionItem = collectionMap.get(card.id);

        // Calculate ownedViaReprint if considerReprints is enabled
        let ownedViaReprint = 0;
        if (considerReprints) {
          const enTranslation = card.translations.find(t => t.language === 'en');
          if (enTranslation?.fullName) {
            const groupOwned = reprintOwnershipMap.get(enTranslation.fullName.toLowerCase()) || 0;
            // The pooled total includes this card's own copies: keep only the other versions
            ownedViaReprint = poolAlternateVersions
              ? Math.max(0, groupOwned - (collectionItem?.quantity || 0) - (collectionItem?.foilQuantity || 0))
              : groupOwned;
          }
        }

        return {
          card: {
            ...card,
            cardMarketPrices: pricesMap.get(card.id) || [],
          },
          quantity: collectionItem?.quantity || 0,
          foilQuantity: collectionItem?.foilQuantity || 0,
          wishQuantity: collectionItem?.wishQuantity || 0,
          wishFoilQuantity: collectionItem?.wishFoilQuantity || 0,
          tradeQuantity: collectionItem?.tradeQuantity || 0,
          tradeFoilQuantity: collectionItem?.tradeFoilQuantity || 0,
          ownedViaReprint,
        };
      }),
    };
  }

  /**
   * Check if a user's collection is public
   */
  async isCollectionPublic(userId: string): Promise<boolean> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { isPublicCollection: true },
    });
    return user?.isPublicCollection || false;
  }

  /**
   * Get public collection stats (only if collection is public)
   */
  async getPublicCollectionStats(userId: string, filters: CollectionFilters, language: string = 'fr') {
    const isPublic = await this.isCollectionPublic(userId);
    if (!isPublic) {
      throw new Error('Collection is not public');
    }
    return this.getCollectionStats(userId, filters, language);
  }

  /**
   * Get public chapter cards (only if collection is public)
   */
  async getPublicChapterCards(userId: string, setCode: string, considerReprints: boolean = false, includeAlternateVersions: boolean = false) {
    const isPublic = await this.isCollectionPublic(userId);
    if (!isPublic) {
      throw new Error('Collection is not public');
    }
    return this.getChapterCards(userId, setCode, considerReprints, includeAlternateVersions);
  }

  /**
   * Get every card (all chapters) with a public collection's quantities (only if collection is public)
   */
  async getPublicAllCollectionCards(userId: string) {
    const isPublic = await this.isCollectionPublic(userId);
    if (!isPublic) {
      throw new Error('Collection is not public');
    }
    return this.getAllCollectionCards(userId);
  }

  /**
   * Get public user collection (only if collection is public)
   */
  async getPublicUserCollection(userId: string) {
    const isPublic = await this.isCollectionPublic(userId);
    if (!isPublic) {
      throw new Error('Collection is not public');
    }
    return this.getUserCollection(userId);
  }

  // Redis cache key for special cards sections (without user collection data)
  private static readonly SPECIAL_CARDS_CACHE_KEY = 'collection:special-cards-sections';
  private static readonly SPECIAL_CARDS_CACHE_TTL = 86400; // 24 hours

  /**
   * Get all special/promo cards grouped by section (variant: P1, P2, C1, D23, etc.)
   * Includes all cards that belong to a promo section based on cardIdentifier
   * Example: "24A/P2 FR 7" belongs to P2 section even though variant is "A"
   *
   * Optimized with Redis caching for card sections (user collection merged separately)
   */
  async getSpecialCards(userId: string) {
    // Get cached sections (card data without user collection)
    const cachedSections = await this.getCachedSpecialCardSections();

    // Collect all card IDs from sections
    const cardIds: string[] = [];
    for (const section of cachedSections) {
      for (const cardData of section.cards) {
        cardIds.push(cardData.card.id);
      }
    }

    // Get user's collection and prices for these cards
    const [userCollection, cardMarketPrices] = await Promise.all([
      prisma.userCardCollection.findMany({
        where: {
          userId,
          cardId: { in: cardIds },
        },
      }),
      prisma.cardMarketPrice.findMany({
        where: {
          cardId: { in: cardIds },
        },
      }),
    ]);

    // Create maps for quick lookup
    const collectionMap = new Map(
      userCollection.map(item => [item.cardId, item])
    );
    const pricesMap = new Map<string, typeof cardMarketPrices>();
    for (const price of cardMarketPrices) {
      if (!pricesMap.has(price.cardId)) {
        pricesMap.set(price.cardId, []);
      }
      pricesMap.get(price.cardId)!.push(price);
    }

    // Merge user collection data with cached sections
    const sectionsWithCollection = cachedSections.map(section => ({
      section: section.section,
      cards: section.cards.map(cardData => {
        const collectionItem = collectionMap.get(cardData.card.id);
        return {
          card: {
            ...cardData.card,
            cardMarketPrices: pricesMap.get(cardData.card.id) || [],
          },
          quantity: collectionItem?.quantity || 0,
          foilQuantity: collectionItem?.foilQuantity || 0,
          wishQuantity: collectionItem?.wishQuantity || 0,
          wishFoilQuantity: collectionItem?.wishFoilQuantity || 0,
          tradeQuantity: collectionItem?.tradeQuantity || 0,
          tradeFoilQuantity: collectionItem?.tradeFoilQuantity || 0,
        };
      }),
    }));

    return sectionsWithCollection;
  }

  /**
   * Get cached special card sections (without user collection data)
   * Builds cache if not exists
   */
  private async getCachedSpecialCardSections(): Promise<Array<{ section: string; cards: Array<{ card: any }> }>> {
    // Try to get from Redis cache
    try {
      const cached = await redisClient.get(CollectionService.SPECIAL_CARDS_CACHE_KEY);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (error) {
      console.error('[CollectionService] Error reading special cards cache:', error);
    }

    // Build sections from CardCacheService
    const sections = await this.buildSpecialCardSections();

    // Cache the result
    try {
      await redisClient.setEx(
        CollectionService.SPECIAL_CARDS_CACHE_KEY,
        CollectionService.SPECIAL_CARDS_CACHE_TTL,
        JSON.stringify(sections)
      );
    } catch (error) {
      console.error('[CollectionService] Error caching special cards:', error);
    }

    return sections;
  }

  /**
   * Build special card sections from CardCacheService
   * This is the expensive operation that we cache
   */
  private async buildSpecialCardSections(): Promise<Array<{ section: string; cards: Array<{ card: any }> }>> {
    // Get all cards from cache (already loaded at server startup)
    const allCachedCards = await CardCacheService.getAllCards();

    // Filter for variant cards with the same conditions as before
    // For SPECIAL rarity, include cards with hasNonFoil OR hasFoil
    const variantCards = allCachedCards.filter(card => {
      if (!card.variant) return false;

      if (card.rarity === CardRarity.SPECIAL) {
        // SPECIAL cards: only those with hasNonFoil or hasFoil
        return card.hasNonFoil || card.hasFoil;
      }
      // Other rarities: all cards with variant
      return true;
    });

    // Filter cards that have a promo section in their cardIdentifier
    // Promo sections: P1, P2, P3, C1, D23, Q1, Q2, etc.
    const promoCards = variantCards.filter(card => {
      // CachedCard has translations as Record<string, CachedCardTranslation>
      // Fallback to any available translation if preferred language is missing
      const translation = card.translations['fr'] || card.translations['en'] || Object.values(card.translations)[0];
      if (!translation?.cardIdentifier) return false;

      return extractPromoSection(translation.cardIdentifier) !== null;
    });

    const cards = promoCards.sort((a, b) => {
      // Sort by variant, then setCode, then number
      if (a.variant !== b.variant) {
        return (a.variant || '').localeCompare(b.variant || '');
      }
      if (a.setCode !== b.setCode) {
        return a.setCode.localeCompare(b.setCode);
      }
      return a.number - b.number;
    });

    // Group cards by section (extracted from cardIdentifier)
    const cardsBySection = new Map<string, any[]>();

    for (const card of cards) {
      // Try to find a translation to extract the section (prefer FR, fallback to EN or any)
      // CachedCard has translations as Record<string, CachedCardTranslation>
      const translation = card.translations['fr'] || card.translations['en'] || Object.values(card.translations)[0];
      let section = (translation?.cardIdentifier && extractPromoSection(translation.cardIdentifier)) || 'OTHER';

      // Fallback to variant if no section found in cardIdentifier
      if (section === 'OTHER' && card.variant) {
        section = card.variant.toUpperCase();
      }

      // Convert CachedCard translations (Record) to array format expected by frontend
      const translationsArray = Object.values(card.translations);

      const cardData = {
        card: {
          ...card,
          translations: translationsArray,
        },
      };

      if (!cardsBySection.has(section)) {
        cardsBySection.set(section, []);
      }
      cardsBySection.get(section)!.push(cardData);
    }

    // Sort cards within each section by card number (ascending), then by variant
    for (const [section, sectionCards] of cardsBySection.entries()) {
      sectionCards.sort((a, b) => {
        // First sort by number
        if (a.card.number !== b.card.number) {
          return a.card.number - b.card.number;
        }
        // If same number, sort by variant (e.g., 24 before 24A, 24A before 24B)
        const variantA = a.card.variant || '';
        const variantB = b.card.variant || '';
        return variantA.localeCompare(variantB);
      });
    }

    // Convert map to array and sort sections
    const sections = Array.from(cardsBySection.entries())
      .map(([section, cards]) => ({
        section,
        cards,
      }))
      .sort((a, b) => {
        // Sort sections alphabetically
        return a.section.localeCompare(b.section);
      });

    return sections;
  }

  /**
   * Invalidate special cards cache (call after card import)
   */
  static async invalidateSpecialCardsCache(): Promise<void> {
    try {
      await redisClient.del(CollectionService.SPECIAL_CARDS_CACHE_KEY);
      console.log('[CollectionService] Special cards cache invalidated');
    } catch (error) {
      console.error('[CollectionService] Error invalidating special cards cache:', error);
    }
  }

  /**
   * Invalidate collection stats cache for multiple users (e.g. after an admin
   * migrates card references between users' collections)
   */
  static async invalidateStatsCacheForUsers(userIds: string[]): Promise<void> {
    const uniqueUserIds = [...new Set(userIds)];
    await Promise.all(uniqueUserIds.map(async (userId) => {
      const keys = await redisClient.keys(`collection:stats:${userId}:*`);
      if (keys.length > 0) {
        await redisClient.del(keys);
      }
    }));
  }

  /**
   * Get public special cards (only if collection is public)
   */
  async getPublicSpecialCards(userId: string) {
    const isPublic = await this.isCollectionPublic(userId);
    if (!isPublic) {
      throw new Error('Collection is not public');
    }
    return this.getSpecialCards(userId);
  }

  /**
   * Load all sets into a cache for fast lookup
   * Returns maps for setCode → setCode and setNumber → setCode
   */
  private async loadSetCache(): Promise<{
    byCode: Map<string, string>;
    byNumber: Map<number, string>;
  }> {
    const sets = await prisma.set.findMany({
      select: { setCode: true, number: true },
    });

    const byCode = new Map<string, string>();
    const byNumber = new Map<number, string>();

    for (const set of sets) {
      byCode.set(set.setCode, set.setCode);
      if (set.number !== null) {
        byNumber.set(set.number, set.setCode);
      }
    }

    return { byCode, byNumber };
  }

  /**
   * Load all cards into a cache for fast lookup
   * Returns a map with key "setCode:number:variant" → cardId
   * Uses Redis cache to avoid reloading during concurrent imports
   */
  private async loadCardCache(): Promise<Map<string, string>> {
    // Check Redis cache first
    const cached = await redisClient.get(CARD_CACHE_KEY);
    if (cached) {
      return new Map(JSON.parse(cached));
    }

    const cards = await prisma.card.findMany({
      select: { id: true, setCode: true, number: true, variant: true },
    });

    const cache = new Map<string, string>();

    // Process in chunks to avoid blocking event loop
    for (let i = 0; i < cards.length; i += 1000) {
      const chunk = cards.slice(i, i + 1000);
      for (const card of chunk) {
        const variant = card.variant || '';
        const key = `${card.setCode}:${card.number}:${variant}`;
        cache.set(key, card.id);
      }
      // Yield to event loop between chunks
      if (i + 1000 < cards.length) {
        await new Promise(resolve => setImmediate(resolve));
      }
    }

    // Cache in Redis for 5 minutes
    await redisClient.setEx(CARD_CACHE_KEY, CACHE_TTL, JSON.stringify([...cache]));

    return cache;
  }

  /**
   * Load all card translations for name lookup
   * Returns a map with normalized fullName (lowercase) → cardId
   * Uses Redis cache to avoid reloading during concurrent imports
   */
  private async loadTranslationCache(): Promise<Map<string, string>> {
    // Check Redis cache first
    const cached = await redisClient.get(TRANSLATION_CACHE_KEY);
    if (cached) {
      return new Map(JSON.parse(cached));
    }

    const translations = await prisma.cardTranslation.findMany({
      select: { cardId: true, fullName: true },
    });

    const cache = new Map<string, string>();

    // Process in chunks to avoid blocking event loop
    for (let i = 0; i < translations.length; i += 1000) {
      const chunk = translations.slice(i, i + 1000);
      for (const t of chunk) {
        if (t.fullName) {
          // Normalize: lowercase and replace curly quotes
          const normalized = t.fullName
            .toLowerCase()
            .replace(/['']/g, "'")
            .replace(/[""]/g, '"');
          // Only store first match (in case of duplicates)
          if (!cache.has(normalized)) {
            cache.set(normalized, t.cardId);
          }
        }
      }
      // Yield to event loop between chunks
      if (i + 1000 < translations.length) {
        await new Promise(resolve => setImmediate(resolve));
      }
    }

    // Cache in Redis for 5 minutes
    await redisClient.setEx(TRANSLATION_CACHE_KEY, CACHE_TTL, JSON.stringify([...cache]));

    return cache;
  }

  /**
   * Maps a set identifier using cached data
   */
  private mapSetIdentifierWithCache(
    setIdentifier: string,
    setCache: { byCode: Map<string, string>; byNumber: Map<number, string> }
  ): string {
    // Normalize: remove leading zeros from pure numbers
    let normalized = setIdentifier.toString();
    if (/^\d+$/.test(normalized)) {
      normalized = parseInt(normalized, 10).toString();
    }

    // First, try as setCode (direct match)
    if (setCache.byCode.has(normalized)) {
      return setCache.byCode.get(normalized)!;
    }

    // If not found, try as set number
    const setNumber = parseInt(normalized, 10);
    if (!isNaN(setNumber) && setCache.byNumber.has(setNumber)) {
      return setCache.byNumber.get(setNumber)!;
    }

    // Return normalized identifier as fallback
    return normalized;
  }

  /**
   * Maps a set identifier (number or code) to the actual setCode in database
   * Handles cases where CSV uses set numbers instead of set codes
   * Example: "7" might be set number 7 (gateway1) or setCode "7" (expansion 7)
   */
  private async mapSetIdentifierToSetCode(setIdentifier: string): Promise<string> {
    // Normalize: remove leading zeros from pure numbers
    let normalized = setIdentifier.toString();
    if (/^\d+$/.test(normalized)) {
      normalized = parseInt(normalized, 10).toString();
    }

    // First, try as setCode (direct match)
    const byCode = await prisma.set.findUnique({
      where: { setCode: normalized },
      select: { setCode: true },
    });

    if (byCode) {
      return byCode.setCode;
    }

    // If not found, try as set number
    const setNumber = parseInt(normalized, 10);
    if (!isNaN(setNumber)) {
      const byNumber = await prisma.set.findFirst({
        where: { number: setNumber },
        select: { setCode: true },
      });

      if (byNumber) {
        return byNumber.setCode;
      }
    }

    // Return normalized identifier as fallback
    return normalized;
  }

  /**
   * Preview collection import (optimized with batch loading)
   * Counts how many cards would be imported and returns IDs of failed cards
   */
  async previewImport(userId: string, format: string, data: any[]) {
    // Invalidate lookup caches before preview to ensure fresh data
    await Promise.all([
      redisClient.del(CARD_CACHE_KEY),
      redisClient.del(TRANSLATION_CACHE_KEY),
    ]);

    let totalSuccess = 0;
    let totalQuantity = 0;
    const failedIds: string[] = [];

    if (format === 'json') {
      // JSON format: [{ id, quantity, foilQuantity }, ...]
      // Batch load: get all card IDs that exist
      const idsToCheck = data
        .filter(item => item.quantity !== 0 || item.foilQuantity !== 0)
        .map(item => item.id)
        .filter(Boolean);

      const existingCards = await prisma.card.findMany({
        where: { id: { in: idsToCheck } },
        select: { id: true },
      });

      const existingCardIds = new Set(existingCards.map(c => c.id));

      for (const item of data) {
        const { id, quantity, foilQuantity } = item;

        // Skip if both quantities are 0
        if (quantity === 0 && foilQuantity === 0) {
          continue;
        }

        if (existingCardIds.has(id)) {
          totalSuccess++;
          totalQuantity += (quantity || 0) + (foilQuantity || 0);
        } else {
          failedIds.push(id?.toString() || 'unknown');
        }
      }
    } else if (format === 'csv') {
      // CSV format: [{ name, setCode, number, variant, quantity, foilQuantity }, ...]
      // Batch load all caches upfront
      const [setCache, cardCache, translationCache] = await Promise.all([
        this.loadSetCache(),
        this.loadCardCache(),
        this.loadTranslationCache(),
      ]);

      // Track unique cardIds for deduplication (multiple CSV lines can map to the same card)
      const seenCardIds = new Map<string, number>();

      for (const item of data) {
        const { name, setCode, number, variant, quantity, foilQuantity } = item;

        // Skip if both quantities are 0
        if (quantity === 0 && foilQuantity === 0) {
          continue;
        }

        // Validate that we have setCode and number
        if (!setCode || number === undefined || number === null) {
          const variantStr = variant ? `${variant}` : '';
          failedIds.push(`${setCode || 'unknown'}-${number !== undefined ? number : 'unknown'}${variantStr}`);
          continue;
        }

        // Map set identifier to actual setCode using cache
        const normalizedSetCode = this.mapSetIdentifierWithCache(setCode, setCache);
        const cardNumber = parseInt(number.toString(), 10);
        const normalizedVariant = (variant !== undefined && variant !== null && variant !== '') ? variant : '';

        // Try to find card in cache
        let cardId: string | undefined;

        // First, try with exact variant match
        const key = `${normalizedSetCode}:${cardNumber}:${normalizedVariant}`;
        cardId = cardCache.get(key);

        // If not found and we have a name, try searching by name
        if (!cardId && name) {
          const normalizedName = name
            .toLowerCase()
            .replace(/['']/g, "'")
            .replace(/[""]/g, '"');
          cardId = translationCache.get(normalizedName);
        }

        if (cardId) {
          const qty = (quantity || 0) + (foilQuantity || 0);
          seenCardIds.set(cardId, (seenCardIds.get(cardId) || 0) + qty);
        } else {
          const variantStr = variant ? `${variant}` : '';
          failedIds.push(`${normalizedSetCode}-${number}${variantStr}`);
        }
      }

      totalSuccess = seenCardIds.size;
      totalQuantity = Array.from(seenCardIds.values()).reduce((a, b) => a + b, 0);
    } else {
      throw new Error('Invalid format. Must be "json" or "csv"');
    }

    return {
      totalSuccess,
      totalQuantity,
      failedIds,
    };
  }

  /**
   * Confirm and execute collection import (optimized with batch loading)
   * Searches for cards using cached data and imports them
   */
  async confirmImport(userId: string, mode: 'merge' | 'replace', format: string, data: any[]) {
    // Invalidate lookup caches before import to ensure fresh data
    await Promise.all([
      this.invalidateStatsCache(userId),
      redisClient.del(CARD_CACHE_KEY),
      redisClient.del(TRANSLATION_CACHE_KEY),
    ]);

    // If replace mode, clear the collection first
    if (mode === 'replace') {
      await prisma.userCardCollection.deleteMany({
        where: { userId },
      });
    }

    const updates: Array<{ userId: string; cardId: string; quantity: number; foilQuantity: number }> = [];

    if (format === 'json') {
      // JSON format: [{ id, quantity, foilQuantity }, ...]
      // Batch load: get all card IDs that exist
      const idsToCheck = data
        .filter(item => item.quantity !== 0 || item.foilQuantity !== 0)
        .map(item => item.id)
        .filter(Boolean);

      const existingCards = await prisma.card.findMany({
        where: { id: { in: idsToCheck } },
        select: { id: true },
      });

      const existingCardIds = new Set(existingCards.map(c => c.id));

      // Process in chunks to avoid blocking event loop
      for (let i = 0; i < data.length; i += 500) {
        const chunk = data.slice(i, i + 500);
        for (const item of chunk) {
          const { id, quantity, foilQuantity } = item;

          // Skip if both quantities are 0
          if (quantity === 0 && foilQuantity === 0) {
            continue;
          }

          if (existingCardIds.has(id)) {
            updates.push({
              userId,
              cardId: id,
              quantity: quantity || 0,
              foilQuantity: foilQuantity || 0,
            });
          }
        }
        // Yield to event loop between chunks
        if (i + 500 < data.length) {
          await new Promise(resolve => setImmediate(resolve));
        }
      }
    } else if (format === 'csv') {
      // CSV format: [{ name, setCode, number, variant, quantity, foilQuantity }, ...]
      // Batch load all caches upfront
      const [setCache, cardCache, translationCache] = await Promise.all([
        this.loadSetCache(),
        this.loadCardCache(),
        this.loadTranslationCache(),
      ]);

      // Process in chunks to avoid blocking event loop
      for (let i = 0; i < data.length; i += 500) {
        const chunk = data.slice(i, i + 500);
        for (const item of chunk) {
          const { name, setCode, number, variant, quantity, foilQuantity } = item;

          // Validate quantities are numbers
          if (typeof quantity !== 'number' || typeof foilQuantity !== 'number') {
            continue;
          }

          // Validate quantities are non-negative
          if (quantity < 0 || foilQuantity < 0) {
            continue;
          }

          // Skip if both quantities are 0
          if (quantity === 0 && foilQuantity === 0) {
            continue;
          }

          // Validate that we have setCode and number
          if (!setCode || number === undefined || number === null) {
            continue;
          }

          // Map set identifier to actual setCode using cache
          const normalizedSetCode = this.mapSetIdentifierWithCache(setCode, setCache);
          const cardNumber = parseInt(number.toString(), 10);
          const normalizedVariant = (variant !== undefined && variant !== null && variant !== '') ? variant : '';

          // Try to find card in cache
          let cardId: string | undefined;

          // First, try with exact variant match
          const key = `${normalizedSetCode}:${cardNumber}:${normalizedVariant}`;
          cardId = cardCache.get(key);

          // If not found and we have a name, try searching by name
          if (!cardId && name) {
            const normalizedName = name
              .toLowerCase()
              .replace(/['']/g, "'")
              .replace(/[""]/g, '"');
            cardId = translationCache.get(normalizedName);
          }

          if (cardId) {
            updates.push({
              userId,
              cardId,
              quantity: quantity || 0,
              foilQuantity: foilQuantity || 0,
            });
          }
        }
        // Yield to event loop between chunks
        if (i + 500 < data.length) {
          await new Promise(resolve => setImmediate(resolve));
        }
      }
    } else {
      throw new Error('Invalid format. Must be "json" or "csv"');
    }

    // Deduplicate: aggregate by cardId (sum quantities when multiple CSV lines map to the same card)
    const deduped = new Map<string, { userId: string; cardId: string; quantity: number; foilQuantity: number }>();
    for (const update of updates) {
      const existing = deduped.get(update.cardId);
      if (existing) {
        existing.quantity += update.quantity;
        existing.foilQuantity += update.foilQuantity;
      } else {
        deduped.set(update.cardId, { ...update });
      }
    }
    // Fix copies imported in a finish the card doesn't exist in (e.g. Enchanted listed as non-foil)
    const importedCards = await CardCacheService.getCardsByIds([...deduped.keys()]);
    for (const card of importedCards) {
      const update = deduped.get(card.id);
      if (update) {
        Object.assign(update, sanitizeFinishQuantities(card, update.quantity, update.foilQuantity, 'move-or-drop'));
      }
    }
    const finalUpdates = Array.from(deduped.values());

    // Use transaction for better performance - batch in smaller chunks to reduce CPU spikes
    const BATCH_SIZE = 30; // Smaller batches for less CPU pressure
    const BATCH_DELAY_MS = 300; // Longer delay between batches to free event loop

    for (let i = 0; i < finalUpdates.length; i += BATCH_SIZE) {
      const batch = finalUpdates.slice(i, i + BATCH_SIZE);
      await prisma.$transaction(
        batch.map(update =>
          prisma.userCardCollection.upsert({
            where: {
              userId_cardId: {
                userId: update.userId,
                cardId: update.cardId,
              },
            },
            update: {
              quantity: update.quantity,
              foilQuantity: update.foilQuantity,
            },
            create: update,
          })
        )
      );

      // Add delay between batches to prevent CPU spikes and allow other requests to be processed
      if (i + BATCH_SIZE < finalUpdates.length) {
        await new Promise(resolve => setTimeout(resolve, BATCH_DELAY_MS));
      }
    }

    // Invalidate stats cache after import to reflect new data
    await this.invalidateStatsCache(userId);

    return {
      success: true,
      imported: finalUpdates.length,
    };
  }

  /**
   * Invalidate all stats cache entries for a user
   */
  private async invalidateStatsCache(userId: string): Promise<void> {
    const pattern = `collection:stats:${userId}:*`;
    const keys = await redisClient.keys(pattern);
    if (keys.length > 0) {
      await redisClient.del(keys);
    }
  }
}

export const collectionService = new CollectionService();
