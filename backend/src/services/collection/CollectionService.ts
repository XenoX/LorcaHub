import { PrismaClient, CardRarity } from '@prisma/client';

const prisma = new PrismaClient();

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
      showMode = 'all',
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

      // For SPECIAL rarity cards, filter based on foilMode:
      // - 'all': all cards (hasNonFoil OR hasFoil)
      // - 'foil': only cards with hasFoil = true
      // - 'non-foil': only cards with hasNonFoil = true
      // For other special rarities (EPIC, ENCHANTED, ICONIC), count all
      let specialCardFilters: any = {
        setCode: set.setCode,
        OR: [
          // Other special rarities: all cards
          {
            rarity: { in: [CardRarity.EPIC, CardRarity.ENCHANTED, CardRarity.ICONIC] },
            ...cardFilters,
          },
        ],
      };

      // Add SPECIAL card filter based on foilMode
      if (foilMode === 'all') {
        // Include all SPECIAL cards (with hasNonFoil OR hasFoil)
        specialCardFilters.OR.push({
          rarity: CardRarity.SPECIAL,
          OR: [
            { hasNonFoil: true },
            { hasFoil: true },
          ],
          ...cardFilters,
        });
      } else if (foilMode === 'foil') {
        // Only SPECIAL cards with foil version
        specialCardFilters.OR.push({
          rarity: CardRarity.SPECIAL,
          hasFoil: true,
          ...cardFilters,
        });
      } else { // 'non-foil'
        // Only SPECIAL cards with non-foil version
        specialCardFilters.OR.push({
          rarity: CardRarity.SPECIAL,
          hasNonFoil: true,
          ...cardFilters,
        });
      }

      const allSpecialCards = await prisma.card.findMany({
        where: specialCardFilters,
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
        setType: set.type,
        releaseDate: set.releaseDate?.toISOString() || null,
        prereleaseDate: set.prereleaseDate?.toISOString() || null,
        coreAllowed: set.coreAllowed,
        standardOwned,
        standardTotal,
        specialOwned,
        specialTotal,
        isActive,
      });
    }

    // Filter sets based on showMode
    if (showMode === 'owned') {
      // Show only sets where we own at least one card
      return stats.filter(stat => stat.standardOwned > 0 || stat.specialOwned > 0);
    } else if (showMode === 'missing') {
      // Show only sets where we're missing at least one card
      return stats.filter(stat =>
        (stat.standardOwned < stat.standardTotal) ||
        (stat.specialOwned < stat.specialTotal)
      );
    } else {
      // 'all' or undefined: show all sets
      return stats;
    }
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
        cardMarketPrices: true,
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
  async getPublicChapterCards(userId: string, setCode: string) {
    const isPublic = await this.isCollectionPublic(userId);
    if (!isPublic) {
      throw new Error('Collection is not public');
    }
    return this.getChapterCards(userId, setCode);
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

  /**
   * Get all special/promo cards grouped by section (variant: P1, P2, C1, D23, etc.)
   * Includes all cards that belong to a promo section based on cardIdentifier
   * Example: "24A/P2 FR 7" belongs to P2 section even though variant is "A"
   */
  async getSpecialCards(userId: string) {
    // Get all cards with translations to check cardIdentifier
    // For SPECIAL rarity, include cards with hasNonFoil OR hasFoil
    const allCards = await prisma.card.findMany({
      where: {
        variant: {
          not: null,
        },
        OR: [
          // SPECIAL cards: only those with hasNonFoil or hasFoil
          {
            rarity: CardRarity.SPECIAL,
            OR: [
              { hasNonFoil: true },
              { hasFoil: true },
            ],
          },
          // Other rarities: all cards
          {
            rarity: {
              not: CardRarity.SPECIAL,
            },
          },
        ],
      },
      include: {
        translations: true,
        cardMarketPrices: true,
        set: {
          include: {
            translations: true,
          },
        },
      },
    });

    // Filter cards that have a promo section in their cardIdentifier
    // Promo sections: P1, P2, P3, C1, D23, Q1, Q2, etc.
    const promoCards = allCards.filter(card => {
      const frTranslation = card.translations.find(t => t.language === 'fr');
      if (!frTranslation?.cardIdentifier) return false;

      // Check if cardIdentifier contains a promo section
      // Formats:
      // - "24A/P2 FR 7" -> P2
      // - "1/P1 EN 1" -> P1
      // - "1TFC EN 1/P1" -> P1 (early format)
      // - "1/31 FR Q1" -> Q1
      const hasPromoSection =
        /\/[PC]\d+(\s|$)/.test(frTranslation.cardIdentifier) || // P1, P2, C1, etc. (with / before)
        /\s[QD]\d+$/.test(frTranslation.cardIdentifier) ||       // Q1, Q2, D23, etc. at the end
        /\sD23$/.test(frTranslation.cardIdentifier);             // D23 specifically

      return hasPromoSection;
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

    // Group cards by section (extracted from cardIdentifier)
    const cardsBySection = new Map<string, any[]>();

    for (const card of cards) {
      // Extract section from cardIdentifier (e.g., "24A/P2 FR 7" -> "P2")
      let section = 'OTHER';

      // Try to find a French translation to extract the section
      const frTranslation = card.translations.find(t => t.language === 'fr');
      if (frTranslation?.cardIdentifier) {
        // cardIdentifier formats:
        // - "24A/P2 FR 7" -> section is P2 (after /)
        // - "1/31 FR Q1" -> section is Q1 (at the end)
        // - "1TFC EN 1/P1" -> section is P1 (after /)

        // First try to match section at the end (for Q1, Q2, etc.)
        const endMatch = frTranslation.cardIdentifier.match(/\s([A-Z][A-Z0-9]*)$/);
        if (endMatch) {
          section = endMatch[1]; // Extract "Q1", "Q2", etc.
        } else {
          // Otherwise try to match section after / (for P1, P2, C1, D23, etc.)
          // Matches: /P1, /P2, /C1, /D23 (with optional space or end of string after)
          const slashMatch = frTranslation.cardIdentifier.match(/\/([A-Z][A-Z0-9]*)(\s|$)/);
          if (slashMatch) {
            section = slashMatch[1]; // Extract "P1", "P2", "C1", "D23", etc.
          }
        }
      }

      // Fallback to variant if no section found in cardIdentifier
      if (section === 'OTHER' && card.variant) {
        section = card.variant.toUpperCase();
      }

      const collectionItem = collectionMap.get(card.id);

      const cardWithCollection = {
        card,
        quantity: collectionItem?.quantity || 0,
        foilQuantity: collectionItem?.foilQuantity || 0,
      };

      if (!cardsBySection.has(section)) {
        cardsBySection.set(section, []);
      }
      cardsBySection.get(section)!.push(cardWithCollection);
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
   * Preview collection import
   * Counts how many cards would be imported and returns IDs of failed cards
   */
  async previewImport(userId: string, format: string, data: any[]) {
    let totalSuccess = 0;
    const failedIds: string[] = [];

    if (format === 'json') {
      // JSON format: [{ id, quantity, foilQuantity }, ...]
      for (const item of data) {
        const { id, quantity, foilQuantity } = item;

        // Skip if both quantities are 0
        if (quantity === 0 && foilQuantity === 0) {
          continue;
        }

        // Find by card ID
        const card = await prisma.card.findUnique({
          where: { id },
          select: { id: true },
        });

        if (card) {
          totalSuccess++;
        } else {
          failedIds.push(id?.toString() || 'unknown');
        }
      }
    } else if (format === 'csv') {
      // CSV format: [{ name, setCode, number, variant, quantity, foilQuantity }, ...]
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

        // Map set identifier to actual setCode (handles both set numbers and set codes)
        const normalizedSetCode = await this.mapSetIdentifierToSetCode(setCode);

        // Search card by setCode, number, and variant (unique combination)
        const cardNumber = parseInt(number.toString(), 10);

        // First, try with exact variant match
        let whereClause: any = {
          setCode: normalizedSetCode,
          number: cardNumber,
        };

        if (variant !== undefined && variant !== null && variant !== '') {
          whereClause.variant = variant;
        } else {
          whereClause.variant = ''; // Empty string for cards without variant
        }

        let card = await prisma.card.findFirst({
          where: whereClause,
          select: { id: true },
        });

        // If not found and we had a variant, try without variant (fallback)
        // This handles cases like "8-30p2" where p2 doesn't exist but "8-30" does
        if (!card && variant) {
          card = await prisma.card.findFirst({
            where: {
              setCode: normalizedSetCode,
              number: cardNumber,
              variant: '', // Empty string for cards without variant
            },
            select: { id: true },
          });
        }

        // If still not found and we have a name, try searching by name in all languages
        // This handles cases where Dreamborn uses different numbering than official API
        if (!card && name) {
          // Normalize apostrophes: replace curly quotes (', ', ", ") with straight quotes (', ")
          const normalizedName = name
            .replace(/['']/g, "'") // Replace curly single quotes with straight apostrophe
            .replace(/[""]/g, '"'); // Replace curly double quotes with straight quotes

          const cardByName = await prisma.cardTranslation.findFirst({
            where: {
              fullName: {
                equals: normalizedName,
                mode: 'insensitive', // Case-insensitive search
              },
            },
            select: { cardId: true },
          });

          if (cardByName) {
            card = { id: cardByName.cardId };
          }
        }

        if (card) {
          totalSuccess++;
        } else {
          const variantStr = variant ? `${variant}` : '';
          failedIds.push(`${normalizedSetCode}-${number}${variantStr}`);
        }
      }
    } else {
      throw new Error('Invalid format. Must be "json" or "csv"');
    }

    return {
      totalSuccess,
      failedIds,
    };
  }

  /**
   * Confirm and execute collection import
   * Searches for cards again and imports them
   */
  async confirmImport(userId: string, mode: 'merge' | 'replace', format: string, data: any[]) {
    // If replace mode, clear the collection first
    if (mode === 'replace') {
      await prisma.userCardCollection.deleteMany({
        where: { userId },
      });
    }

    const updates: Array<{ userId: string; cardId: string; quantity: number; foilQuantity: number }> = [];

    if (format === 'json') {
      // JSON format: [{ id, quantity, foilQuantity }, ...]
      for (const item of data) {
        const { id, quantity, foilQuantity } = item;

        // Skip if both quantities are 0
        if (quantity === 0 && foilQuantity === 0) {
          continue;
        }

        // Find by card ID
        const card = await prisma.card.findUnique({
          where: { id },
          select: { id: true },
        });

        if (card) {
          updates.push({
            userId,
            cardId: card.id,
            quantity: quantity || 0,
            foilQuantity: foilQuantity || 0,
          });
        }
      }
    } else if (format === 'csv') {
      // CSV format: [{ name, setCode, number, variant, quantity, foilQuantity }, ...]
      for (const item of data) {
        const { name, setCode, number, variant, quantity, foilQuantity } = item;

        // Validate quantities are numbers
        if (typeof quantity !== 'number' || typeof foilQuantity !== 'number') {
          console.error(`[CSV Import Error] Invalid quantity types for ${setCode}-${number}: quantity=${typeof quantity}, foilQuantity=${typeof foilQuantity}`);
          continue;
        }

        // Validate quantities are non-negative
        if (quantity < 0 || foilQuantity < 0) {
          console.error(`[CSV Import Error] Negative quantities for ${setCode}-${number}: quantity=${quantity}, foilQuantity=${foilQuantity}`);
          continue;
        }

        // Skip if both quantities are 0
        if (quantity === 0 && foilQuantity === 0) {
          continue;
        }

        // Validate that we have setCode and number
        if (!setCode || number === undefined || number === null) {
          console.error(`[CSV Import Error] Missing setCode or number: setCode=${setCode}, number=${number}`);
          continue;
        }

        // Map set identifier to actual setCode (handles both set numbers and set codes)
        const normalizedSetCode = await this.mapSetIdentifierToSetCode(setCode);
        const cardNumber = parseInt(number.toString(), 10);

        // First, try with exact variant match
        let whereClause: any = {
          setCode: normalizedSetCode,
          number: cardNumber,
        };

        if (variant !== undefined && variant !== null && variant !== '') {
          whereClause.variant = variant;
        } else {
          whereClause.variant = ''; // Empty string for cards without variant
        }

        let card = await prisma.card.findFirst({
          where: whereClause,
          select: { id: true, setCode: true, number: true, variant: true },
        });

        // If not found and we had a variant, try without variant (fallback)
        // This handles cases like "8-30p2" where p2 doesn't exist but "8-30" does
        if (!card && variant) {
          card = await prisma.card.findFirst({
            where: {
              setCode: normalizedSetCode,
              number: cardNumber,
              variant: null,
            },
            select: { id: true, setCode: true, number: true, variant: true },
          });
        }

        // If still not found and we have a name, try searching by name in all languages
        // This handles cases where Dreamborn uses different numbering than official API
        if (!card && name) {
          // Normalize apostrophes: replace curly quotes (', ', ", ") with straight quotes (', ")
          const normalizedName = name
            .replace(/['']/g, "'") // Replace curly single quotes with straight apostrophe
            .replace(/[""]/g, '"'); // Replace curly double quotes with straight quotes

          const cardByName = await prisma.cardTranslation.findFirst({
            where: {
              fullName: {
                equals: normalizedName,
                mode: 'insensitive', // Case-insensitive search
              },
            },
            select: {
              cardId: true,
              card: {
                select: {
                  id: true,
                  setCode: true,
                  number: true,
                  variant: true,
                }
              }
            },
          });

          if (cardByName && cardByName.card) {
            card = cardByName.card;
            console.log(`[CSV Import] Found card by name: "${normalizedName}" (original: "${name}") → ${card.setCode} #${card.number}`);
          }
        }

        if (card) {
          const normalQuantity = quantity || 0;
          const foilQty = foilQuantity || 0;

          // Debug logging for CSV imports
          const variantStr = card.variant ? `${card.variant}` : '';
          console.log(`[CSV Import] Set ${card.setCode} #${card.number}${variantStr}: Importing quantity=${normalQuantity}, foilQuantity=${foilQty}`);

          updates.push({
            userId,
            cardId: card.id,
            quantity: normalQuantity,
            foilQuantity: foilQty,
          });
        } else {
          // Card not found - log for debugging
          const variantStr = variant ? `${variant}` : '';
          console.warn(`[CSV Import] Card not found: Set ${normalizedSetCode} #${number}${variantStr}`);
        }
      }
    } else {
      throw new Error('Invalid format. Must be "json" or "csv"');
    }

    // Debug: Log what we're about to save
    if (format === 'csv' && updates.length > 0) {
      console.log(`[CSV Import] About to save ${updates.length} cards to database`);
      // Log first 3 for debugging
      updates.slice(0, 3).forEach((u, i) => {
        console.log(`  [${i}] CardId: ${u.cardId}, quantity: ${u.quantity}, foilQuantity: ${u.foilQuantity}`);
      });
    }

    // Use transaction for better performance
    await prisma.$transaction(
      updates.map(update =>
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

    return {
      success: true,
      imported: updates.length,
    };
  }
}

export const collectionService = new CollectionService();
