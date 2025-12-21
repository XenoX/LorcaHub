import { prisma } from '../../config/database';
import { redisClient } from '../../config/redis';
import { CardCacheService, CachedCard, CachedCardTranslation } from './CardCacheService';

export class CardService {
  private static readonly BASE_CACHE_TTL = 3600; // 1 hour
  private static readonly ALTER_TARGETS_CACHE_PREFIX = 'alter-targets:';
  private static readonly ALTER_TARGETS_CACHE_TTL = 1209600; // 14 days

  // Get cache TTL with jitter to prevent cache stampede
  private static getCacheTTL(): number {
    const jitter = Math.floor(Math.random() * 600); // ±10 minutes
    return this.BASE_CACHE_TTL + jitter;
  }

  /**
   * Transform CachedCard to the format expected by API consumers
   * Converts translations from Record<string, Translation> to array format
   */
  private static transformCachedCardToApiFormat(
    cachedCard: CachedCard,
    language?: string
  ): any {
    // Convert translations record to array
    const translationsArray = Object.values(cachedCard.translations);

    // If language specified, filter and sort translations
    let orderedTranslations = translationsArray;
    if (language) {
      const langTranslation = cachedCard.translations[language];
      const enTranslation = cachedCard.translations['en'];
      orderedTranslations = langTranslation
        ? [langTranslation, ...(enTranslation && enTranslation !== langTranslation ? [enTranslation] : [])]
        : enTranslation
          ? [enTranslation]
          : translationsArray;
    }

    return {
      id: cachedCard.id,
      globalId: cachedCard.globalId,
      setCode: cachedCard.setCode,
      number: cachedCard.number,
      variant: cachedCard.variant,
      type: cachedCard.type,
      cost: cachedCard.cost,
      inkwell: cachedCard.inkwell,
      colors: cachedCard.colors,
      strength: cachedCard.strength,
      willpower: cachedCard.willpower,
      lore: cachedCard.lore,
      moveCost: cachedCard.moveCost,
      rarity: cachedCard.rarity,
      imageUrl: cachedCard.imageUrl,
      imageFoilUrl: cachedCard.imageFoilUrl,
      hasNonFoil: cachedCard.hasNonFoil,
      hasFoil: cachedCard.hasFoil,
      cardMarketUrl: cachedCard.cardMarketUrl,
      cardMarketProductId: cachedCard.cardMarketProductId,
      coreAllowed: cachedCard.coreAllowed,
      coreBannedSince: cachedCard.coreBannedSince ? new Date(cachedCard.coreBannedSince) : null,
      infinityAllowed: cachedCard.infinityAllowed,
      infinityBannedSince: cachedCard.infinityBannedSince ? new Date(cachedCard.infinityBannedSince) : null,
      artists: cachedCard.artists,
      createdAt: new Date(cachedCard.createdAt),
      updatedAt: new Date(cachedCard.updatedAt),
      translations: orderedTranslations,
      cardMarketPrices: cachedCard.cardMarketPrices || [],
    };
  }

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
    keyword?: string;
    language?: string;
    color?: string | string[];
    bicolorOnly?: boolean;
    type?: string | string[];
    rarity?: string | string[];
    cost?: number | number[];
    inkwell?: boolean;
    setCode?: string | string[];
    setType?: string | string[];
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
    sortBy?: 'set' | 'name' | 'cost' | 'color';
    // Search mode: 'name' to search only in card names, 'full' to search in all fields
    searchMode?: 'name' | 'full';
    // Deduplicate: remove duplicate card names, keeping only the most recent version (highest setCode)
    deduplicate?: boolean;
    // Minimal: return only essential fields for card list display (id, colors, imageUrl, fullName)
    minimal?: boolean;
  }) {
    const {
      query,
      keyword,
      language = 'en',
      color,
      bicolorOnly = false,
      type,
      rarity,
      cost,
      inkwell,
      setCode,
      setType,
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
      sortBy = 'set',
      searchMode = 'full',
      deduplicate = false,
      minimal = false,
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
    // Note: Song filtering is done in post-filtering since subtypes are in CardTranslation
    if (includeSongs && type) {
      // Si SONG est inclus avec d'autres types: include ACTION type for songs
      const types = Array.isArray(type) ? type : [type];
      const allTypes = [...types];
      if (!allTypes.includes('ACTION')) {
        allTypes.push('ACTION'); // Songs are ACTION cards
      }
      where.type = { in: allTypes };
    } else if (includeSongs) {
      // Only SONG selected: ACTION with Song subtype (subtype filter done in post-filtering)
      where.type = 'ACTION';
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

    // Filtres setType (filter by set type: expansion, quest, promo, etc.)
    if (setType) {
      const setTypes = Array.isArray(setType) ? setType : [setType];
      if (setTypes.length > 0) {
        where.set = {
          type: { in: setTypes },
        };
      }
    }

    // Note: subtypes filter is applied in post-filtering since it's a CardTranslation field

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
    const searchKeyword = keyword;

    const sortDirection = sortOrder.toLowerCase() as 'asc' | 'desc';

    // Build orderBy clause based on sortBy parameter
    // Use set.number (Int) instead of setCode (String) for proper numeric sorting
    const orderByClause: any = sortBy === 'cost'
      ? [{ cost: sortDirection }, { set: { number: sortDirection } }, { number: sortDirection }]
      : [{ set: { number: sortDirection } }, { number: sortDirection }];

    // Determine if we need post-filtering (Prisma doesn't support these filters natively)
    // Also need post-filtering for 'name' and 'color' sorts (JS-based)
    const needsPostFiltering = selectedColors.length > 0 || searchQuery || searchKeyword || subtype || includeSongs || bicolorOnly || sortBy === 'name' || sortBy === 'color';

    let filteredCards: any[];
    let total: number;

    if (needsPostFiltering) {
      // When we need post-filtering, we MUST fetch ALL cards that match the base filters
      // because the cards we're looking for might be anywhere in the database
      // (they're sorted by setCode/number, not by search relevance)
      const allCards = await prisma.card.findMany({
        where,
        include: {
          translations: {
            where: {
              OR: [
                { language },
                { language: 'en' },
              ],
            },
            orderBy: {
              language: language === 'en' ? 'asc' : 'desc',
            },
          },
          cardMarketPrices: true,
        },
        orderBy: orderByClause,
      });

      // Apply post-filters
      filteredCards = allCards;

      // Post-filter: keep only cards where ALL colors are in selectedColors
      if (selectedColors.length > 0) {
        filteredCards = filteredCards.filter(card => {
          if (bicolorOnly) {
            // Bicolor filter logic:
            // - With 1 color selected: show all bicolor cards containing that color
            // - With 2+ colors selected: both card colors must be in selected colors
            if (selectedColors.length === 1) {
              return card.colors.length === 2 && card.colors.some((cardColor: string) => selectedColors.includes(cardColor));
            } else {
              return card.colors.length === 2 && card.colors.every((cardColor: string) => selectedColors.includes(cardColor));
            }
          }
          // Normal behavior: all card colors must be in selected colors
          return card.colors.length > 0 && card.colors.every((cardColor: string) => selectedColors.includes(cardColor));
        });
      } else if (bicolorOnly) {
        // If bicolorOnly is true but no specific colors selected, show all bicolor cards
        filteredCards = filteredCards.filter(card => card.colors.length === 2);
      }

      // Post-filter: text search in translations AND subtypes
      if (searchQuery) {
        const queryLower = searchQuery.toLowerCase();
        // Split query into words for better matching
        const queryWords = queryLower.split(/\s+/).filter(word => word.length > 0);

        filteredCards = filteredCards.filter(card => {
          if (searchMode === 'name') {
            // Search only in card names - all query words must be present
            return card.translations.some((trans: any) => {
              const nameText = `${trans.name} ${trans.fullName}`.toLowerCase();
              return queryWords.every(word => nameText.includes(word));
            });
          } else {
            // Full search: search in name, fullName, text, and subtypes
            const matchesTranslation = card.translations.some((trans: any) => {
              const fullText = `${trans.name} ${trans.fullName} ${trans.text}`.toLowerCase();
              const subtypesText = trans.subtypes?.join(' ').toLowerCase() || '';
              return queryWords.every(word => fullText.includes(word) || subtypesText.includes(word));
            });
            return matchesTranslation;
          }
        });
      }

      // Post-filter: keyword search (search only in keywordAbilities array from translations)
      if (searchKeyword) {
        const keywordLower = searchKeyword.toLowerCase();
        filteredCards = filteredCards.filter(card => {
          // Search in keywordAbilities from the card's translations
          return card.translations.some((trans: any) => {
            const keywordsText = trans.keywordAbilities?.join(' ').toLowerCase() || '';
            return keywordsText.includes(keywordLower);
          });
        });
      }

      // Post-filter: subtype filter (filter cards that have ALL selected subtypes)
      if (subtype) {
        const subtypes = Array.isArray(subtype) ? subtype : [subtype];
        if (subtypes.length > 0) {
          filteredCards = filteredCards.filter(card => {
            // Check if the card has ALL selected subtypes in ANY of its translations
            return card.translations.some((trans: any) => {
              const cardSubtypes = trans.subtypes || [];
              // Card must have ALL selected subtypes
              return subtypes.every(selectedSubtype =>
                cardSubtypes.some((cardSubtype: string) =>
                  cardSubtype.toLowerCase() === selectedSubtype.toLowerCase()
                )
              );
            });
          });
        }
      }

      // Post-filter: song filter (filter cards that have 'Song' subtype)
      if (includeSongs) {
        const types = type ? (Array.isArray(type) ? type : [type]) : [];

        if (types.length > 0) {
          // Songs + other types: keep cards that match the types OR are songs
          filteredCards = filteredCards.filter(card => {
            const matchesType = types.includes(card.type);
            const isSong = card.type === 'ACTION' && card.translations.some((trans: any) => {
              const cardSubtypes = trans.subtypes || [];
              return cardSubtypes.some((s: string) => s.toLowerCase() === 'song');
            });
            return matchesType || isSong;
          });
        } else {
          // Only songs: filter to only cards with 'Song' subtype
          filteredCards = filteredCards.filter(card => {
            return card.translations.some((trans: any) => {
              const cardSubtypes = trans.subtypes || [];
              return cardSubtypes.some((s: string) => s.toLowerCase() === 'song');
            });
          });
        }
      }

      total = filteredCards.length;

      // Remove duplicates: keep only the card with the highest setCode for each fullName
      // Only if deduplicate is explicitly requested (e.g., for card mention suggestions)
      if (deduplicate) {
        // Use lowercase comparison to handle case-insensitive duplicates
        const uniqueCards = new Map<string, any>();
        filteredCards.forEach((card: any) => {
          const translation = card.translations.find((t: any) => t.language === language) || card.translations[0];
          if (translation) {
            const fullNameKey = translation.fullName.toLowerCase();
            const existing = uniqueCards.get(fullNameKey);

            // Keep the card with the highest setCode (most recent)
            if (!existing || card.setCode > existing.setCode) {
              uniqueCards.set(fullNameKey, card);
            }
          }
        });

        filteredCards = Array.from(uniqueCards.values());
        total = filteredCards.length;
      }

      // Apply custom sorting for 'name' and 'color' modes
      // Pre-create collator for optimized string comparison (avoids creating new collator per comparison)
      const collator = new Intl.Collator(language, { sensitivity: 'base' });

      if (sortBy === 'name') {
        // Sort by card name (fullName) alphabetically
        filteredCards.sort((a: any, b: any) => {
          const aName = (a.translations.find((t: any) => t.language === language) || a.translations[0])?.fullName || '';
          const bName = (b.translations.find((t: any) => t.language === language) || b.translations[0])?.fullName || '';
          const comparison = collator.compare(aName, bName);
          return sortDirection === 'asc' ? comparison : -comparison;
        });
      } else if (sortBy === 'color') {
        // Define color order: Amber, Amethyst, Emerald, Ruby, Sapphire, Steel
        const colorOrder: Record<string, number> = {
          'Amber': 1,
          'Amethyst': 2,
          'Emerald': 3,
          'Ruby': 4,
          'Sapphire': 5,
          'Steel': 6,
        };

        // Sort by first color in the card's colors array
        filteredCards.sort((a: any, b: any) => {
          const aFirstColor = a.colors[0] || '';
          const bFirstColor = b.colors[0] || '';
          const aOrder = colorOrder[aFirstColor] || 999;
          const bOrder = colorOrder[bFirstColor] || 999;

          if (aOrder !== bOrder) {
            return sortDirection === 'asc' ? aOrder - bOrder : bOrder - aOrder;
          }

          // Secondary sort by name using pre-created collator
          const aName = (a.translations.find((t: any) => t.language === language) || a.translations[0])?.fullName || '';
          const bName = (b.translations.find((t: any) => t.language === language) || b.translations[0])?.fullName || '';
          return collator.compare(aName, bName);
        });
      }
    } else {
      // No post-filtering needed: use efficient database pagination
      const cards = await prisma.card.findMany({
        where,
        include: {
          translations: {
            where: {
              OR: [
                { language },
                { language: 'en' },
              ],
            },
            orderBy: {
              language: language === 'en' ? 'asc' : 'desc',
            },
          },
          cardMarketPrices: true,
        },
        take: limit,
        skip: offset,
        orderBy: orderByClause,
      });

      filteredCards = cards;

      // Get total count from database
      total = await prisma.card.count({ where });
    }

    // Apply pagination AFTER filtering (only if we did post-filtering)
    // If we didn't do post-filtering, Prisma already paginated the results
    const paginatedCards = needsPostFiltering
      ? filteredCards.slice(offset, offset + limit)
      : filteredCards;

    // Post-process to ensure requested language comes first, fallback to English if not available
    const processedCards = paginatedCards.map(card => {
      const requestedLangTranslation = card.translations.find((t: any) => t.language === language);
      const englishTranslation = card.translations.find((t: any) => t.language === 'en');

      // Prioritize requested language, fallback to English
      const primaryTranslation = requestedLangTranslation || englishTranslation || card.translations[0];

      // Return minimal data if requested
      if (minimal) {
        return {
          id: card.id,
          colors: card.colors,
          translations: primaryTranslation ? [{
            imageUrl: primaryTranslation.imageUrl,
            fullName: primaryTranslation.fullName,
          }] : [],
        };
      }

      const orderedTranslations = primaryTranslation
        ? [primaryTranslation]
        : card.translations;

      return {
        ...card,
        translations: orderedTranslations,
      };
    });

    return { cards: processedCards, total, limit, offset };
  }

  static async getCardById(cardId: string, language?: string) {
    // Try to get from cache first
    const cachedCard = await CardCacheService.getCardById(cardId);

    if (cachedCard) {
      // If no language specified, return all translations with available languages
      if (!language) {
        const translationsArray = Object.values(cachedCard.translations);

        // Compute available languages by comparing image content hashes
        const extractImageHash = (url: string | null): string | null => {
          if (!url) return null;
          const match = url.match(/_([a-f0-9]{40})\.jpg$/);
          return match ? match[1] : url;
        };

        const englishTranslation = cachedCard.translations['en'];
        const englishImageHash = extractImageHash(englishTranslation?.imageUrl || null);

        const availableLanguages = translationsArray
          .filter(t => {
            if (t.language === 'en') return true;
            const translationHash = extractImageHash(t.imageUrl);
            return translationHash && translationHash !== englishImageHash;
          })
          .map(t => t.language)
          .sort();

        return {
          ...this.transformCachedCardToApiFormat(cachedCard),
          availableLanguages,
        };
      }

      // Return with specific language
      return this.transformCachedCardToApiFormat(cachedCard, language);
    }

    // Fallback: card not in cache, try database directly
    // This should rarely happen if cache is warmed up
    if (!language) {
      const card = await prisma.card.findUnique({
        where: { id: cardId },
        include: {
          translations: true,
          cardMarketPrices: true,
        },
      });

      if (!card) return null;

      const extractImageHash = (url: string | null): string | null => {
        if (!url) return null;
        const match = url.match(/_([a-f0-9]{40})\.jpg$/);
        return match ? match[1] : url;
      };

      const englishTranslation = card.translations.find(t => t.language === 'en');
      const englishImageHash = extractImageHash(englishTranslation?.imageUrl || null);

      const availableLanguages = card.translations
        .filter(t => {
          if (t.language === 'en') return true;
          const translationHash = extractImageHash(t.imageUrl);
          return translationHash && translationHash !== englishImageHash;
        })
        .map(t => t.language)
        .sort();

      return { ...card, availableLanguages };
    }

    const card = await prisma.card.findUnique({
      where: { id: cardId },
      include: {
        translations: {
          where: {
            OR: [{ language }, { language: 'en' }],
          },
        },
        cardMarketPrices: true,
      },
    });

    if (!card) return null;

    if (card.translations.length > 1) {
      card.translations.sort((a, b) => {
        if (a.language === language) return -1;
        if (b.language === language) return 1;
        return 0;
      });
    }

    return card;
  }

  static async getAllCards(language = 'en') {
    // Try to get from cache first
    try {
      const cachedCards = await CardCacheService.getAllCards();
      if (cachedCards.length > 0) {
        // Transform and filter by language, sort by set number then card number
        return cachedCards
          .map(card => this.transformCachedCardToApiFormat(card, language))
          .sort((a, b) => {
            const aSetNum = parseInt(a.setCode, 10) || 0;
            const bSetNum = parseInt(b.setCode, 10) || 0;
            if (aSetNum !== bSetNum) return aSetNum - bSetNum;
            return a.number - b.number;
          });
      }
    } catch (error) {
      console.error('[CardService] Cache error in getAllCards, falling back to DB:', error);
    }

    // Fallback to database
    return prisma.card.findMany({
      include: {
        translations: {
          where: { language },
        },
        cardMarketPrices: true,
      },
      orderBy: [{ set: { number: 'asc' } }, { number: 'asc' }],
    });
  }

  /**
   * Get all reprints of a card (cards with the same fullName)
   * Returns array of {setCode, number} for each reprint
   */
  static async getCardReprints(cardId: string, language = 'en') {
    // Try to get the card from cache first
    const cachedCard = await CardCacheService.getCardById(cardId);
    let fullName: string | null = null;

    if (cachedCard) {
      const translation = cachedCard.translations[language] || cachedCard.translations['en'];
      fullName = translation?.fullName || null;
    } else {
      // Fallback to DB
      const card = await prisma.card.findUnique({
        where: { id: cardId },
        include: {
          translations: {
            where: { language },
          },
        },
      });
      fullName = card?.translations[0]?.fullName || null;
    }

    if (!fullName) {
      return [];
    }

    // Find all cards with the same fullName (case-insensitive)
    const reprints = await prisma.cardTranslation.findMany({
      where: {
        fullName: {
          equals: fullName,
          mode: 'insensitive',
        },
        language,
      },
      include: {
        card: {
          select: {
            id: true,
            setCode: true,
            number: true,
            variant: true,
            hasNonFoil: true,
            hasFoil: true,
          },
        },
      },
      orderBy: {
        card: {
          setCode: 'asc',
        },
      },
    });

    // Return card info with ID, image, and fullName for direct use
    return reprints.map((r) => ({
      id: r.card.id,
      setCode: r.card.setCode,
      number: r.card.number,
      variant: r.card.variant,
      hasNonFoil: r.card.hasNonFoil,
      hasFoil: r.card.hasFoil,
      imageUrl: r.imageUrl,
      fullName: r.fullName,
    }));
  }

  /**
   * Get card popularity index
   * Returns how many decks contain this card (and its reprints)
   * Only counts non-official decks with matching colors
   */
  static async getCardPopularity(cardId: string) {
    // Try to get card data from cache first
    const cachedCard = await CardCacheService.getCardById(cardId);
    let fullName: string | null = null;
    let cardColors: string[] = [];
    let coreAllowed = true;

    if (cachedCard) {
      const translation = cachedCard.translations['en'];
      fullName = translation?.fullName || null;
      cardColors = cachedCard.colors;
      coreAllowed = cachedCard.coreAllowed;
    } else {
      // Fallback to DB
      const card = await prisma.card.findUnique({
        where: { id: cardId },
        include: {
          translations: {
            where: { language: 'en' },
            select: { fullName: true },
          },
        },
      });
      fullName = card?.translations[0]?.fullName || null;
      cardColors = card?.colors || [];
      coreAllowed = card?.coreAllowed ?? true;
    }

    if (!fullName) {
      return { deckCount: 0, totalDecks: 0, percentage: 0 };
    }

    // Determine which deck format to count against:
    // - CORE cards: count against valid CORE decks
    // - INFINITY-only cards: count against valid INFINITY decks
    const targetDeckFormat = coreAllowed ? 'CORE' : 'INFINITY';

    // Find all reprints (cards with the same fullName)
    const reprints = await prisma.cardTranslation.findMany({
      where: {
        fullName: {
          equals: fullName,
          mode: 'insensitive',
        },
        language: 'en',
      },
      select: {
        cardId: true,
      },
    });

    const reprintCardIds = reprints.map((r) => r.cardId);

    // Count decks containing this card or its reprints
    // Only count non-official, valid decks with matching format and at least one matching color
    const deckCount = await prisma.deck.count({
      where: {
        isOfficial: false,
        isValid: true,
        format: targetDeckFormat,
        colors: { hasSome: cardColors },
        deckCards: {
          some: {
            cardId: { in: reprintCardIds },
            isSideboard: false,
          },
        },
      },
    });

    // Count total decks with matching colors and format (for percentage calculation)
    const totalDecks = await prisma.deck.count({
      where: {
        isOfficial: false,
        isValid: true,
        format: targetDeckFormat,
        colors: { hasSome: cardColors },
      },
    });

    const percentage = totalDecks > 0 ? Math.round((deckCount / totalDecks) * 100) : 0;

    return {
      deckCount,
      totalDecks,
      percentage,
    };
  }

  /**
   * Get total card count (from cache if available)
   */
  static async getTotalCardCount() {
    // Try to get count from cache first
    try {
      const stats = await CardCacheService.getCacheStats();
      if (stats.isWarmedUp && stats.cardCount > 0) {
        return stats.cardCount;
      }
    } catch (error) {
      // Ignore cache errors, fall back to DB
    }

    return prisma.card.count();
  }

  /**
   * Batch search cards by full name
   * Searches for multiple cards in a single query for deck import optimization
   * Returns best match for each card name (prioritizing non-promo, common rarity, recent sets)
   */
  static async searchCardsByFullName(
    cards: Array<{ fullName: string; quantity: number }>,
    language = 'en'
  ): Promise<Array<{
    fullName: string;
    quantity: number;
    card: any | null;
    found: boolean;
  }>> {
    // Normalize all full names
    const normalizedNames = cards.map(c => ({
      original: c.fullName,
      normalized: c.fullName
        .replace(/\u00A0/g, ' ')  // Replace NBSP
        .toLowerCase()
        .trim(),
      quantity: c.quantity,
    }));

    // Get unique normalized names for query
    const uniqueNames = [...new Set(normalizedNames.map(n => n.normalized))];

    // Search for all cards with matching fullName in any language
    const languages = ['en', 'fr', 'de', 'it'];
    const allTranslations = await prisma.cardTranslation.findMany({
      where: {
        language: { in: languages },
        fullName: {
          in: uniqueNames,
          mode: 'insensitive',
        },
      },
      include: {
        card: {
          include: {
            translations: {
              where: { language },
            },
            set: true,
          },
        },
      },
    });

    // Group cards by normalized fullName
    const cardsByName = new Map<string, typeof allTranslations>();
    for (const translation of allTranslations) {
      const normalizedName = translation.fullName.toLowerCase().trim();
      if (!cardsByName.has(normalizedName)) {
        cardsByName.set(normalizedName, []);
      }
      cardsByName.get(normalizedName)!.push(translation);
    }

    // Rarity priority for selection (higher = better)
    const rarityPriority: Record<string, number> = {
      COMMON: 5,
      UNCOMMON: 4,
      RARE: 3,
      SUPER_RARE: 2,
      LEGENDARY: 1,
      ENCHANTED: 0,
      SPECIAL: 0,
      PROMO: 0,
      EPIC: 0,
      ICONIC: 0,
    };

    // Select best card for each requested name
    const results = normalizedNames.map(({ original, normalized, quantity }) => {
      const matches = cardsByName.get(normalized);

      if (!matches || matches.length === 0) {
        return {
          fullName: original,
          quantity,
          card: null,
          found: false,
        };
      }

      // Get unique cards (a card may have multiple translations)
      const uniqueCards = new Map<string, typeof matches[0]['card']>();
      for (const match of matches) {
        if (!uniqueCards.has(match.cardId)) {
          uniqueCards.set(match.cardId, match.card);
        }
      }

      // Sort cards by priority
      const sortedCards = Array.from(uniqueCards.values()).sort((a, b) => {
        // Prefer non-promo variants
        const aIsPromo = !!a.variant;
        const bIsPromo = !!b.variant;
        if (aIsPromo !== bIsPromo) {
          return aIsPromo ? 1 : -1;
        }

        // Prefer higher rarity priority (common first)
        const aRarity = rarityPriority[a.rarity] ?? -1;
        const bRarity = rarityPriority[b.rarity] ?? -1;
        if (aRarity !== bRarity) {
          return bRarity - aRarity;
        }

        // Prefer higher setCode (more recent)
        const aSetCode = parseInt(a.setCode, 10) || 0;
        const bSetCode = parseInt(b.setCode, 10) || 0;
        if (aSetCode !== bSetCode) {
          return bSetCode - aSetCode;
        }

        // Prefer lower card number
        return a.number - b.number;
      });

      const bestCard = sortedCards[0];

      // Format card response
      return {
        fullName: original,
        quantity,
        card: {
          id: bestCard.id,
          globalId: bestCard.globalId,
          setCode: bestCard.setCode,
          number: bestCard.number,
          colors: bestCard.colors,
          rarity: bestCard.rarity,
          type: bestCard.type,
          cost: bestCard.cost,
          variant: bestCard.variant,
          coreAllowed: bestCard.coreAllowed,
          translations: bestCard.translations,
        },
        found: true,
      };
    });

    return results;
  }

  /**
   * Get multiple cards by their IDs in a single query
   * Optimized for batch fetching (e.g., decklist display)
   */
  static async getCardsByIds(cardIds: string[], language = 'en') {
    if (cardIds.length === 0) {
      return [];
    }

    // Deduplicate IDs
    const uniqueIds = [...new Set(cardIds)];

    // Try to get from cache first
    try {
      const cachedCards = await CardCacheService.getCardsByIds(uniqueIds);
      if (cachedCards.length > 0) {
        return cachedCards.map(card => this.transformCachedCardToApiFormat(card, language));
      }
    } catch (error) {
      console.error('[CardService] Cache error in getCardsByIds, falling back to DB:', error);
    }

    // Fallback to database
    const cards = await prisma.card.findMany({
      where: {
        id: { in: uniqueIds },
      },
      include: {
        translations: {
          where: {
            OR: [
              { language },
              { language: 'en' },
            ],
          },
        },
      },
    });

    // Sort translations to put requested language first
    for (const card of cards) {
      if (card.translations.length > 1) {
        card.translations.sort((a, b) => {
          if (a.language === language) return -1;
          if (b.language === language) return 1;
          return 0;
        });
      }
    }

    return cards;
  }

  /**
   * Get all CHARACTER cards that can be targeted by a card with Alter ability
   * (cards with the same base name, excluding the requesting card itself)
   * Returns cards grouped by CORE/non-CORE legality
   */
  static async getAlterTargets(
    cardId: string,
    language = 'en'
  ): Promise<{
    coreCards: Array<{ id: string; setCode: string; number: number; variant: string | null }>;
    otherCards: Array<{ id: string; setCode: string; number: number; variant: string | null }>;
  }> {
    const cacheKey = `${this.ALTER_TARGETS_CACHE_PREFIX}${cardId}:${language}`;

    // Try to get from Redis cache first
    try {
      const cached = await redisClient.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (error) {
      console.error('[CardService] Redis cache read error for alter targets:', error);
    }

    // 1. Get the base name from the requesting card
    let baseName: string | null = null;

    // Try cache first
    const cachedCard = await CardCacheService.getCardById(cardId);
    if (cachedCard) {
      const translation = cachedCard.translations[language] || cachedCard.translations['en'];
      baseName = translation?.name || null;
    } else {
      // Fallback to DB
      const card = await prisma.card.findUnique({
        where: { id: cardId },
        include: {
          translations: {
            where: { language },
          },
        },
      });
      baseName = card?.translations[0]?.name || null;

      // If no translation in requested language, try English
      if (!baseName) {
        const cardWithEn = await prisma.card.findUnique({
          where: { id: cardId },
          include: {
            translations: {
              where: { language: 'en' },
            },
          },
        });
        baseName = cardWithEn?.translations[0]?.name || null;
      }
    }

    if (!baseName) {
      return { coreCards: [], otherCards: [] };
    }

    // 2. Find all CHARACTER cards with the same base name (case-insensitive)
    const alterTargets = await prisma.cardTranslation.findMany({
      where: {
        name: {
          equals: baseName,
          mode: 'insensitive',
        },
        language,
        card: {
          type: 'CHARACTER',
          id: { not: cardId }, // Exclude the requesting card
        },
      },
      include: {
        card: {
          select: {
            id: true,
            setCode: true,
            number: true,
            variant: true,
            coreAllowed: true,
          },
        },
      },
      orderBy: [{ card: { setCode: 'asc' } }, { card: { number: 'asc' } }],
    });

    // 3. Group by CORE/non-CORE
    const coreCards: Array<{ id: string; setCode: string; number: number; variant: string | null }> = [];
    const otherCards: Array<{ id: string; setCode: string; number: number; variant: string | null }> = [];

    for (const target of alterTargets) {
      const cardInfo = {
        id: target.card.id,
        setCode: target.card.setCode,
        number: target.card.number,
        variant: target.card.variant,
      };

      if (target.card.coreAllowed) {
        coreCards.push(cardInfo);
      } else {
        otherCards.push(cardInfo);
      }
    }

    const result = { coreCards, otherCards };

    // Cache the result
    try {
      await redisClient.setEx(cacheKey, this.ALTER_TARGETS_CACHE_TTL, JSON.stringify(result));
    } catch (error) {
      console.error('[CardService] Redis cache write error for alter targets:', error);
    }

    return result;
  }

  /**
   * Invalidate all alter targets cache entries
   * Called when cards are imported/updated
   */
  static async invalidateAlterTargetsCache(): Promise<{ keysDeleted: number }> {
    try {
      const keys = await redisClient.keys(`${this.ALTER_TARGETS_CACHE_PREFIX}*`);
      if (keys.length > 0) {
        await redisClient.del(keys);
      }
      return { keysDeleted: keys.length };
    } catch (error) {
      console.error('[CardService] Failed to invalidate alter targets cache:', error);
      return { keysDeleted: 0 };
    }
  }
}
