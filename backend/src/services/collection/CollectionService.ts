import { PrismaClient, CardRarity } from '@prisma/client';

const prisma = new PrismaClient();

export interface CollectionFilters {
  foilMode?: 'all' | 'foil' | 'non-foil';
  collectionMode?: 'master' | 'play';
  playsetQuantity?: number;
  query?: string;
  colors?: string[];
  rarities?: CardRarity[];
  types?: string[];
  costs?: number[];
}

export interface SetCollectionStats {
  setCode: string;
  setNumber: number;
  setName: string;
  releaseDate: string | null;

  // Progress bar 1: Non-foil standard cards (COMMON, UNCOMMON, RARE, SUPER_RARE, LEGENDARY)
  standardOwned: number;
  standardTotal: number;

  // Progress bar 2: Foil + special cards (EPIC, ENCHANTED, ICONIC, SPECIAL)
  specialOwned: number;
  specialTotal: number;

  // Flag if this set matches search/filters
  isActive: boolean;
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
    // If both quantities are 0, delete the entry
    if (quantity === 0 && foilQuantity === 0) {
      await prisma.userCardCollection.deleteMany({
        where: {
          userId,
          cardId,
        },
      });
      return null;
    }

    // Otherwise, upsert
    return prisma.userCardCollection.upsert({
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
      },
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
   * Get collection statistics by set with filters
   */
  async getCollectionStats(userId: string, filters: CollectionFilters, language: string = 'fr') {
    const {
      foilMode = 'all',
      collectionMode = 'master',
      playsetQuantity = 4,
      query,
      colors,
      rarities,
      types,
      costs,
    } = filters;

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

    // Get user's collection
    const userCollection = await prisma.userCardCollection.findMany({
      where: { userId },
      include: { card: true },
    });

    // Create a map for quick lookup
    const collectionMap = new Map(
      userCollection.map(item => [item.cardId, item])
    );

    // Calculate stats for each set
    const stats: SetCollectionStats[] = [];

    for (const set of sets) {
      const setTranslation = set.translations[0];
      if (!setTranslation) continue;

      // Get all cards in this set
      const allStandardCards = await prisma.card.findMany({
        where: {
          setCode: set.setCode,
          rarity: { in: standardRarities },
          ...cardFilters,
        },
      });

      const allSpecialCards = await prisma.card.findMany({
        where: {
          setCode: set.setCode,
          rarity: { in: specialRarities },
          ...cardFilters,
        },
      });

      // Calculate owned counts based on filters
      let standardOwned = 0;
      let specialOwned = 0;

      for (const card of allStandardCards) {
        const collectionItem = collectionMap.get(card.id);
        if (!collectionItem) continue;

        const requiredQuantity = collectionMode === 'master' ? 1 : playsetQuantity;

        if (foilMode === 'all') {
          if (collectionItem.quantity + collectionItem.foilQuantity >= requiredQuantity) {
            standardOwned++;
          }
        } else if (foilMode === 'foil') {
          if (collectionItem.foilQuantity >= requiredQuantity) {
            standardOwned++;
          }
        } else { // non-foil
          if (collectionItem.quantity >= requiredQuantity) {
            standardOwned++;
          }
        }
      }

      for (const card of allSpecialCards) {
        const collectionItem = collectionMap.get(card.id);
        if (!collectionItem) continue;

        const requiredQuantity = collectionMode === 'master' ? 1 : playsetQuantity;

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
        releaseDate: set.releaseDate?.toISOString() || null,
        standardOwned,
        standardTotal,
        specialOwned,
        specialTotal,
        isActive,
      });
    }

    return stats;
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
    };
  }

  /**
   * Get all cards from a chapter with user's collection quantities
   */
  async getChapterCards(userId: string, setCode: string) {
    // Get set information with translations
    const set = await prisma.set.findUnique({
      where: { setCode },
      include: {
        translations: true,
      },
    });

    // Get all cards in this chapter
    const cards = await prisma.card.findMany({
      where: { setCode },
      include: {
        translations: true,
      },
      orderBy: {
        number: 'asc',
      },
    });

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

    // Get user's collection for these cards
    const cardIds = cards.map(card => card.id);
    const userCollection = await prisma.userCardCollection.findMany({
      where: {
        userId,
        cardId: { in: cardIds },
      },
    });

    // Create a map for quick lookup
    const collectionMap = new Map(
      userCollection.map(item => [item.cardId, item])
    );

    // Build response with collection info and set data
    return {
      set,
      cards: cards.map(card => {
        const collectionItem = collectionMap.get(card.id);
        return {
          card,
          quantity: collectionItem?.quantity || 0,
          foilQuantity: collectionItem?.foilQuantity || 0,
        };
      }),
    };
  }
}

export const collectionService = new CollectionService();
