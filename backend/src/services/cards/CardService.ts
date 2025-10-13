import { prisma } from '../../config/database';
import { redisClient } from '../../config/redis';

export class CardService {
  private static readonly CACHE_TTL = 3600; // 1 hour

  private static buildNumericFilter(operator: 'min' | 'max' | 'equal', value: number) {
    switch (operator) {
      case 'min':
        return { gte: value };
      case 'max':
        return { lte: value };
      case 'equal':
        return { equals: value };
      default:
        return undefined;
    }
  }

  static async searchCards(params: {
    query?: string;
    language?: string;
    color?: string | string[];
    type?: string | string[];
    rarity?: string | string[];
    cost?: number | number[];
    inkwell?: boolean;
    setCode?: string | string[];
    subtype?: string | string[];
    includeSongs?: boolean;
    format?: 'INFINITY' | 'CORE';
    // Filtres numériques avancés
    strengthOperator?: 'min' | 'max' | 'equal';
    strengthValue?: number;
    willpowerOperator?: 'min' | 'max' | 'equal';
    willpowerValue?: number;
    loreOperator?: 'min' | 'max' | 'equal';
    loreValue?: number;
    limit?: number;
    offset?: number;
    sortOrder?: 'ASC' | 'DESC';
  }) {
    const {
      query,
      language = 'en',
      color,
      type,
      rarity,
      cost,
      inkwell,
      setCode,
      subtype,
      includeSongs,
      format,
      strengthOperator,
      strengthValue,
      willpowerOperator,
      willpowerValue,
      loreOperator,
      loreValue,
      limit = 50,
      offset = 0,
      sortOrder = 'ASC',
    } = params;

    const where: any = {};

    // Format legality
    if (format === 'CORE') {
      where.coreAllowed = true;
    } else if (format === 'INFINITY') {
      where.infinityAllowed = true;
    }

    // Filtres couleur - on filtre d'abord pour les cartes ayant au moins une couleur
    // Le filtre final sera appliqué après la requête
    const selectedColors = color ? (Array.isArray(color) ? color : [color]) : [];
    if (selectedColors.length > 0) {
      where.OR = selectedColors.map((c) => ({
        colors: { has: c },
      }));
    }

    // Filtres type avec gestion spéciale pour SONG
    if (includeSongs && type) {
      // Si SONG est inclus avec d'autres types: OR logic
      const types = Array.isArray(type) ? type : [type];
      const typeConditions: any[] = [];

      // Add normal type filters
      if (types.length > 0) {
        typeConditions.push({ type: { in: types } });
      }

      // Add SONG condition (ACTION with Song subtype)
      typeConditions.push({
        AND: [
          { type: 'ACTION' },
          { subtypes: { has: 'Song' } },
        ],
      });

      // Combine with OR if color OR already exists
      if (where.OR) {
        where.AND = where.AND || [];
        where.AND.push({ OR: typeConditions });
      } else {
        where.OR = typeConditions;
      }
    } else if (includeSongs) {
      // Only SONG selected: ACTION with Song subtype
      where.type = 'ACTION';
      where.subtypes = { has: 'Song' };
    } else if (type) {
      // Normal type filter without SONG
      const types = Array.isArray(type) ? type : [type];
      if (types.length > 0) {
        where.type = { in: types };
      }
    }

    // Filtres rareté
    if (rarity) {
      const rarities = Array.isArray(rarity) ? rarity : [rarity];
      if (rarities.length > 0) {
        where.rarity = { in: rarities };
      }
    }

    // Filtres coût
    if (cost !== undefined) {
      const costs = Array.isArray(cost) ? cost : [cost];
      if (costs.length > 0) {
        where.cost = { in: costs };
      }
    }

    // Filtre inkwell
    if (inkwell !== undefined) {
      where.inkwell = inkwell;
    }

    // Filtres setCode
    if (setCode) {
      const setCodes = Array.isArray(setCode) ? setCode : [setCode];
      if (setCodes.length > 0) {
        where.setCode = { in: setCodes };
      }
    }

    // Filtres subtype
    if (subtype) {
      const subtypes = Array.isArray(subtype) ? subtype : [subtype];
      if (subtypes.length > 0) {
        where.subtypes = { hasSome: subtypes };
      }
    }

    // Filtres numériques avancés
    if (strengthOperator && strengthValue !== undefined) {
      where.strength = this.buildNumericFilter(strengthOperator, strengthValue);
    }

    if (willpowerOperator && willpowerValue !== undefined) {
      where.willpower = this.buildNumericFilter(willpowerOperator, willpowerValue);
    }

    if (loreOperator && loreValue !== undefined) {
      where.lore = this.buildNumericFilter(loreOperator, loreValue);
    }

    // Store query for post-filtering (will search in translations AND subtypes)
    const searchQuery = query;

    const sortDirection = sortOrder.toLowerCase() as 'asc' | 'desc';

    // Note: Prisma doesn't support PostgreSQL array subset operator directly
    // So we need to post-filter. To compensate, we fetch more cards than needed
    // Also fetch more if we need to do text search post-filter
    const fetchMultiplier = (selectedColors.length > 0 || searchQuery) ? 10 : 1;
    const actualLimit = limit * fetchMultiplier;
    const actualOffset = offset * fetchMultiplier;

    const cards = await prisma.card.findMany({
      where,
      include: {
        translations: {
          where: {
            OR: [
              { language },
              { language: 'en' }, // Fallback to English
            ],
          },
          orderBy: {
            language: language === 'en' ? 'asc' : 'desc', // Prioritize requested language
          },
        },
      },
      take: actualLimit,
      skip: actualOffset,
      orderBy: [{ setCode: sortDirection }, { number: sortDirection }],
    });

    // Post-filter: keep only cards where ALL colors are in selectedColors
    // (Prisma doesn't support array subset operator directly)
    let filteredCards = cards;
    if (selectedColors.length > 0) {
      filteredCards = cards.filter(card => {
        // Every color of the card must be in selectedColors
        return card.colors.length > 0 && card.colors.every(cardColor => selectedColors.includes(cardColor));
      });
    }

    // Post-filter: text search in translations AND subtypes (partial match)
    if (searchQuery) {
      const queryLower = searchQuery.toLowerCase();
      filteredCards = filteredCards.filter(card => {
        // Check in translations
        const matchesTranslation = card.translations.some(trans =>
          trans.name.toLowerCase().includes(queryLower) ||
          trans.fullName.toLowerCase().includes(queryLower) ||
          trans.text.toLowerCase().includes(queryLower)
        );

        // Check in subtypes (partial match)
        const matchesSubtype = card.subtypes?.some(subtype =>
          subtype.toLowerCase().includes(queryLower)
        ) || false;

        return matchesTranslation || matchesSubtype;
      });
    }

    // Take only the requested limit after filtering
    filteredCards = filteredCards.slice(0, limit);

    // Count total with the same filter logic (approximate)
    const total = await prisma.card.count({ where });

    // Post-process to ensure requested language comes first, fallback to English if not available
    const processedCards = filteredCards.map(card => {
      const requestedLangTranslation = card.translations.find(t => t.language === language);
      const englishTranslation = card.translations.find(t => t.language === 'en');

      // Prioritize requested language, fallback to English
      const orderedTranslations = requestedLangTranslation
        ? [requestedLangTranslation]
        : englishTranslation
        ? [englishTranslation]
        : card.translations;

      return {
        ...card,
        translations: orderedTranslations,
      };
    });

    return { cards: processedCards, total, limit, offset };
  }

  static async getCardById(cardId: string, language = 'en') {
    // Try cache first
    const cacheKey = `card:${cardId}:${language}`;
    const cached = await redisClient.get(cacheKey);

    if (cached) {
      return JSON.parse(cached);
    }

    // Fetch from database
    const card = await prisma.card.findUnique({
      where: { id: cardId },
      include: {
        translations: {
          where: { language },
        },
      },
    });

    if (!card) {
      return null;
    }

    // Cache result
    await redisClient.setEx(cacheKey, this.CACHE_TTL, JSON.stringify(card));

    return card;
  }

  static async getAllCards(language = 'en') {
    return prisma.card.findMany({
      include: {
        translations: {
          where: { language },
        },
      },
      orderBy: [{ setCode: 'asc' }, { number: 'asc' }],
    });
  }
}
