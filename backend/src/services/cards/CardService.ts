import { prisma } from '../../config/database';
import { redisClient } from '../../config/redis';
import { CardCacheService, CachedCard, CachedCardTranslation } from './CardCacheService';
import { CardPriceCacheService, CachedCardMarketPrice } from './CardPriceCacheService';
import { PopularCardsService } from './PopularCardsService';

function parseSearchQuery(query: string): { phrases: string[], words: string[] } {
  const phrases: string[] = [];
  const words: string[] = [];

  // Extract quoted phrases
  const remaining = query.replace(/"([^"]+)"/g, (_, phrase) => {
    phrases.push(phrase.toLowerCase().trim());
    return '';
  });

  // Extract individual words from remaining text
  remaining.split(/\s+/).filter(w => w.length > 0).forEach(w => {
    words.push(w.toLowerCase());
  });

  return { phrases, words };
}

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
    language?: string,
    prices?: CachedCardMarketPrice[]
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
      cardMarketPrices: prices || [],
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
    license?: string | string[];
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
    sortBy?: 'set' | 'name' | 'cost' | 'color' | 'popularity';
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
      license,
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
    const needsPostFiltering = selectedColors.length > 0 || searchQuery || searchKeyword || subtype || license || includeSongs || bicolorOnly || sortBy === 'name' || sortBy === 'color' || sortBy === 'popularity';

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

      // Post-filter: text search in translations AND subtypes AND artists
      if (searchQuery) {
        const { phrases, words } = parseSearchQuery(searchQuery);

        filteredCards = filteredCards.filter(card => {
          if (searchMode === 'name') {
            // Search only in card names - all query words/phrases must be present
            return card.translations.some((trans: any) => {
              const nameText = `${trans.name} ${trans.fullName}`.toLowerCase();
              return phrases.every(p => nameText.includes(p))
                  && words.every(w => nameText.includes(w));
            });
          } else {
            // Full search: search in name, fullName, text, subtypes, and artists
            const artistsText = card.artists?.join(' ').toLowerCase() || '';
            const matchesTranslation = card.translations.some((trans: any) => {
              const fullText = `${trans.name} ${trans.fullName} ${trans.text}`.toLowerCase();
              const subtypesText = trans.subtypes?.join(' ').toLowerCase() || '';
              return phrases.every(p => fullText.includes(p) || subtypesText.includes(p) || artistsText.includes(p))
                  && words.every(w => fullText.includes(w) || subtypesText.includes(w) || artistsText.includes(w));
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

      // Post-filter: license filter (filter cards by story/franchise)
      if (license) {
        const licenses = Array.isArray(license) ? license : [license];
        if (licenses.length > 0) {
          filteredCards = filteredCards.filter(card => {
            // Check if the card's story matches any of the selected licenses
            return card.translations.some((trans: any) => {
              const cardStory = trans.story?.toLowerCase() || '';
              return licenses.some(selectedLicense =>
                cardStory === selectedLicense.toLowerCase()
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
      } else if (sortBy === 'popularity') {
        // Sort by popularity (deck count) using PopularCardsService cache
        const popularityMap = await PopularCardsService.getPopularityMap(format as 'CORE' | 'INFINITY' | 'ALL' | undefined);
        filteredCards.sort((a: any, b: any) => {
          const aPop = popularityMap.get(a.id) || 0;
          const bPop = popularityMap.get(b.id) || 0;
          if (aPop !== bPop) {
            return sortDirection === 'asc' ? aPop - bPop : bPop - aPop;
          }
          // Tiebreaker: newest set first, then card number
          const aSetNum = parseInt(a.setCode, 10) || 0;
          const bSetNum = parseInt(b.setCode, 10) || 0;
          if (aSetNum !== bSetNum) return bSetNum - aSetNum;
          return a.number - b.number;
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
          type: card.type,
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

  /**
   * Search cards using Redis cache only (no database queries)
   * This is the optimized version that filters all cards in memory
   */
  static async searchCardsFromCache(params: {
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
    license?: string | string[];
    includeSongs?: boolean;
    format?: 'CORE' | 'INFINITY';
    strengthOperator?: 'min' | 'max' | 'equal';
    strengthValue?: number;
    willpowerOperator?: 'min' | 'max' | 'equal';
    willpowerValue?: number;
    loreOperator?: 'min' | 'max' | 'equal';
    loreValue?: number;
    limit?: number;
    offset?: number;
    sortOrder?: 'ASC' | 'DESC';
    sortBy?: 'set' | 'name' | 'cost' | 'color' | 'popularity';
    searchMode?: 'name' | 'full';
    deduplicate?: boolean;
    minimal?: boolean;
    ownedCardIds?: string[];
  }): Promise<{ cards: any[]; total: number; limit: number; offset: number }> {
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
      license,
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
      ownedCardIds,
    } = params;

    // Create a Set for fast owned card lookup
    const ownedCardIdsSet = ownedCardIds ? new Set(ownedCardIds) : undefined;

    // Get all cards from cache
    const allCachedCards = await CardCacheService.getAllCards();

    if (allCachedCards.length === 0) {
      console.log('[CardService] Cache is empty, falling back to database');
      return this.searchCards(params);
    }

    // Prepare filter values
    const selectedColors = color ? (Array.isArray(color) ? color : [color]) : [];
    const selectedTypes = type ? (Array.isArray(type) ? type : [type]) : [];
    const selectedRarities = rarity ? (Array.isArray(rarity) ? rarity : [rarity]) : [];
    const selectedCosts = cost !== undefined ? (Array.isArray(cost) ? cost : [cost]) : [];
    const selectedSetCodes = setCode ? (Array.isArray(setCode) ? setCode : [setCode]) : [];
    const selectedSetTypes = setType ? (Array.isArray(setType) ? setType : [setType]) : [];
    const selectedSubtypes = subtype ? (Array.isArray(subtype) ? subtype : [subtype]) : [];
    const selectedLicenses = license ? (Array.isArray(license) ? license : [license]) : [];
    const searchQuery = query?.toLowerCase();
    const searchKeyword = keyword?.toLowerCase();
    const sortDirection = sortOrder.toLowerCase() as 'asc' | 'desc';

    // Filter cards in memory
    let filteredCards = allCachedCards.filter((card) => {
      // Owned cards filter (must be checked first for efficiency)
      if (ownedCardIdsSet && !ownedCardIdsSet.has(card.id)) return false;

      // Format filter
      if (format === 'CORE' && !card.coreAllowed) return false;
      if (format === 'INFINITY' && !card.infinityAllowed) return false;

      // Color filter
      if (selectedColors.length > 0) {
        if (bicolorOnly) {
          if (selectedColors.length === 1) {
            if (!(card.colors.length === 2 && card.colors.some(c => selectedColors.includes(c)))) return false;
          } else {
            if (!(card.colors.length === 2 && card.colors.every(c => selectedColors.includes(c)))) return false;
          }
        } else {
          if (!(card.colors.length > 0 && card.colors.every(c => selectedColors.includes(c)))) return false;
        }
      } else if (bicolorOnly) {
        if (card.colors.length !== 2) return false;
      }

      // Type filter (with song handling)
      if (includeSongs && selectedTypes.length > 0) {
        const cardIsSong = card.type === 'ACTION' && Object.values(card.translations).some(
          t => t.subtypes?.some(s => s.toLowerCase() === 'song')
        );
        if (!selectedTypes.includes(card.type) && !cardIsSong) return false;
      } else if (includeSongs) {
        const cardIsSong = card.type === 'ACTION' && Object.values(card.translations).some(
          t => t.subtypes?.some(s => s.toLowerCase() === 'song')
        );
        if (!cardIsSong) return false;
      } else if (selectedTypes.length > 0) {
        if (!selectedTypes.includes(card.type)) return false;
      }

      // Rarity filter
      if (selectedRarities.length > 0 && !selectedRarities.includes(card.rarity)) return false;

      // Cost filter
      if (selectedCosts.length > 0 && !selectedCosts.includes(card.cost)) return false;

      // Inkwell filter
      if (inkwell !== undefined && card.inkwell !== inkwell) return false;

      // Set code filter
      if (selectedSetCodes.length > 0 && !selectedSetCodes.includes(card.setCode)) return false;

      // Set type filter (using setType from cached card)
      if (selectedSetTypes.length > 0 && !selectedSetTypes.includes(card.setType)) return false;

      // Numeric filters
      if (strengthOperator && strengthValue !== undefined) {
        if (card.strength === null) return false;
        if (strengthOperator === 'min' && card.strength < strengthValue) return false;
        if (strengthOperator === 'max' && card.strength > strengthValue) return false;
        if (strengthOperator === 'equal' && card.strength !== strengthValue) return false;
      }

      if (willpowerOperator && willpowerValue !== undefined) {
        if (card.willpower === null) return false;
        if (willpowerOperator === 'min' && card.willpower < willpowerValue) return false;
        if (willpowerOperator === 'max' && card.willpower > willpowerValue) return false;
        if (willpowerOperator === 'equal' && card.willpower !== willpowerValue) return false;
      }

      if (loreOperator && loreValue !== undefined) {
        if (card.lore === null) return false;
        if (loreOperator === 'min' && card.lore < loreValue) return false;
        if (loreOperator === 'max' && card.lore > loreValue) return false;
        if (loreOperator === 'equal' && card.lore !== loreValue) return false;
      }

      // Text search in translations and artists
      if (searchQuery) {
        const { phrases, words } = parseSearchQuery(searchQuery);
        const artistsText = card.artists?.join(' ').toLowerCase() || '';
        const matchesSearch = Object.values(card.translations).some((trans) => {
          if (searchMode === 'name') {
            const nameText = `${trans.name} ${trans.fullName}`.toLowerCase();
            return phrases.every(p => nameText.includes(p))
                && words.every(w => nameText.includes(w));
          } else {
            const fullText = `${trans.name} ${trans.fullName} ${trans.text}`.toLowerCase();
            const subtypesText = trans.subtypes?.join(' ').toLowerCase() || '';
            return phrases.every(p => fullText.includes(p) || subtypesText.includes(p) || artistsText.includes(p))
                && words.every(w => fullText.includes(w) || subtypesText.includes(w) || artistsText.includes(w));
          }
        });
        if (!matchesSearch) return false;
      }

      // Keyword search
      if (searchKeyword) {
        const matchesKeyword = Object.values(card.translations).some((trans) => {
          const keywordsText = trans.keywordAbilities?.join(' ').toLowerCase() || '';
          return keywordsText.includes(searchKeyword);
        });
        if (!matchesKeyword) return false;
      }

      // Subtype filter
      if (selectedSubtypes.length > 0) {
        const matchesSubtype = Object.values(card.translations).some((trans) => {
          const cardSubtypes = trans.subtypes || [];
          return selectedSubtypes.every(selectedSub =>
            cardSubtypes.some(cardSub => cardSub.toLowerCase() === selectedSub.toLowerCase())
          );
        });
        if (!matchesSubtype) return false;
      }

      // License filter (matches story field)
      if (selectedLicenses.length > 0) {
        const matchesLicense = Object.values(card.translations).some((trans) => {
          const cardStory = trans.story?.toLowerCase() || '';
          return selectedLicenses.some(selectedLicense =>
            cardStory === selectedLicense.toLowerCase()
          );
        });
        if (!matchesLicense) return false;
      }

      return true;
    });

    let total = filteredCards.length;

    // Deduplicate if requested
    if (deduplicate) {
      const uniqueCards = new Map<string, CachedCard>();
      filteredCards.forEach((card) => {
        const translation = card.translations[language] || card.translations['en'] || Object.values(card.translations)[0];
        if (translation) {
          const fullNameKey = translation.fullName.toLowerCase();
          const existing = uniqueCards.get(fullNameKey);
          if (!existing || card.setCode > existing.setCode) {
            uniqueCards.set(fullNameKey, card);
          }
        }
      });
      filteredCards = Array.from(uniqueCards.values());
      total = filteredCards.length;
    }

    // Sort cards
    const collator = new Intl.Collator(language, { sensitivity: 'base' });

    if (sortBy === 'name') {
      filteredCards.sort((a, b) => {
        const aName = (a.translations[language] || a.translations['en'] || Object.values(a.translations)[0])?.fullName || '';
        const bName = (b.translations[language] || b.translations['en'] || Object.values(b.translations)[0])?.fullName || '';
        const comparison = collator.compare(aName, bName);
        return sortDirection === 'asc' ? comparison : -comparison;
      });
    } else if (sortBy === 'color') {
      const colorOrder: Record<string, number> = {
        'Amber': 1, 'Amethyst': 2, 'Emerald': 3, 'Ruby': 4, 'Sapphire': 5, 'Steel': 6,
      };
      filteredCards.sort((a, b) => {
        const aOrder = colorOrder[a.colors[0]] || 999;
        const bOrder = colorOrder[b.colors[0]] || 999;
        if (aOrder !== bOrder) {
          return sortDirection === 'asc' ? aOrder - bOrder : bOrder - aOrder;
        }
        const aName = (a.translations[language] || a.translations['en'] || Object.values(a.translations)[0])?.fullName || '';
        const bName = (b.translations[language] || b.translations['en'] || Object.values(b.translations)[0])?.fullName || '';
        return collator.compare(aName, bName);
      });
    } else if (sortBy === 'cost') {
      filteredCards.sort((a, b) => {
        const costDiff = sortDirection === 'asc' ? a.cost - b.cost : b.cost - a.cost;
        if (costDiff !== 0) return costDiff;
        const setDiff = sortDirection === 'asc' ? a.setNumber - b.setNumber : b.setNumber - a.setNumber;
        if (setDiff !== 0) return setDiff;
        return sortDirection === 'asc' ? a.number - b.number : b.number - a.number;
      });
    } else if (sortBy === 'popularity') {
      // Sort by popularity (deck count) using PopularCardsService cache
      const popularityMap = await PopularCardsService.getPopularityMap(format as 'CORE' | 'INFINITY' | 'ALL' | undefined);
      filteredCards.sort((a, b) => {
        const aPop = popularityMap.get(a.id) || 0;
        const bPop = popularityMap.get(b.id) || 0;
        if (aPop !== bPop) {
          return sortDirection === 'asc' ? aPop - bPop : bPop - aPop;
        }
        // Tiebreaker: newest set first, then card number
        if (a.setNumber !== b.setNumber) return b.setNumber - a.setNumber;
        return a.number - b.number;
      });
    } else {
      // Default: sort by set (setNumber, then card number)
      filteredCards.sort((a, b) => {
        const setDiff = sortDirection === 'asc' ? a.setNumber - b.setNumber : b.setNumber - a.setNumber;
        if (setDiff !== 0) return setDiff;
        return sortDirection === 'asc' ? a.number - b.number : b.number - a.number;
      });
    }

    // Paginate
    const paginatedCards = filteredCards.slice(offset, offset + limit);

    // Get prices for paginated cards in batch (only if not minimal mode)
    let pricesMap: Map<string, CachedCardMarketPrice[]> = new Map();
    if (!minimal) {
      const cardIds = paginatedCards.map(c => c.id);
      pricesMap = await CardPriceCacheService.getPricesByCardIds(cardIds);
    }

    // Transform to API format
    const processedCards = paginatedCards.map((card) => {
      const requestedLangTranslation = card.translations[language];
      const englishTranslation = card.translations['en'];
      const primaryTranslation = requestedLangTranslation || englishTranslation || Object.values(card.translations)[0];

      if (minimal) {
        return {
          id: card.id,
          type: card.type,
          colors: card.colors,
          translations: primaryTranslation ? [{
            imageUrl: primaryTranslation.imageUrl,
            fullName: primaryTranslation.fullName,
          }] : [],
        };
      }

      return this.transformCachedCardToApiFormat(card, language, pricesMap.get(card.id) || undefined);
    });

    return { cards: processedCards, total, limit, offset };
  }

  static async getCardById(cardId: string, language?: string) {
    // Try to get from cache first
    const cachedCard = await CardCacheService.getCardById(cardId);

    if (cachedCard) {
      // Get prices from separate price cache
      const prices = await CardPriceCacheService.getPricesByCardId(cardId);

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
          ...this.transformCachedCardToApiFormat(cachedCard, undefined, prices || undefined),
          availableLanguages,
        };
      }

      // Return with specific language
      return this.transformCachedCardToApiFormat(cachedCard, language, prices || undefined);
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
        // Get prices for all cards in batch
        const cardIds = cachedCards.map(c => c.id);
        const pricesMap = await CardPriceCacheService.getPricesByCardIds(cardIds);

        // Transform and filter by language, sort by set number then card number
        return cachedCards
          .map(card => this.transformCachedCardToApiFormat(card, language, pricesMap.get(card.id) || undefined))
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
   * Uses Redis cache exclusively (no database queries)
   */
  static async getCardReprints(cardId: string, language = 'en') {
    // Get the card from cache
    const cachedCard = await CardCacheService.getCardById(cardId);
    if (!cachedCard) {
      return [];
    }

    // Always use English fullName for searching to find all versions
    const englishTranslation = cachedCard.translations['en'];
    const fullName = englishTranslation?.fullName;
    if (!fullName) {
      return [];
    }

    const fullNameLower = fullName.toLowerCase();

    // Get all cards from cache and find reprints (same fullName, case-insensitive)
    const allCards = await CardCacheService.getAllCards();
    const reprints = allCards
      .filter((card) => {
        // Check if any translation has matching fullName
        return Object.values(card.translations).some(
          (t) => t.fullName.toLowerCase() === fullNameLower
        );
      })
      .sort((a, b) => {
        // Sort by setNumber then card number
        if (a.setNumber !== b.setNumber) return a.setNumber - b.setNumber;
        return a.number - b.number;
      });

    // Return card info with ID, image, and fullName for direct use
    return reprints.map((card) => {
      const cardTranslation = card.translations[language] || card.translations['en'] || Object.values(card.translations)[0];
      return {
        id: card.id,
        setCode: card.setCode,
        number: card.number,
        variant: card.variant,
        hasNonFoil: card.hasNonFoil,
        hasFoil: card.hasFoil,
        imageUrl: cardTranslation?.imageUrl || card.imageUrl,
        fullName: cardTranslation?.fullName || fullName,
      };
    });
  }

  /**
   * Get card popularity index
   * Returns how many decks contain this card (and its reprints)
   * Only counts non-official decks with matching colors
   * Uses Redis cache for card data (deck counts require DB)
   */
  static async getCardPopularity(cardId: string) {
    // Get card data from cache
    const cachedCard = await CardCacheService.getCardById(cardId);
    if (!cachedCard) {
      return { deckCount: 0, totalDecks: 0, percentage: 0 };
    }

    const translation = cachedCard.translations['en'];
    const fullName = translation?.fullName;
    if (!fullName) {
      return { deckCount: 0, totalDecks: 0, percentage: 0 };
    }

    const cardColors = cachedCard.colors;
    const coreAllowed = cachedCard.coreAllowed;

    // Determine which deck format to count against:
    // - CORE cards: count against valid CORE decks
    // - INFINITY-only cards: count against valid INFINITY decks
    const targetDeckFormat = coreAllowed ? 'CORE' : 'INFINITY';

    // Find all reprints from cache (cards with the same fullName)
    const fullNameLower = fullName.toLowerCase();
    const allCards = await CardCacheService.getAllCards();
    const reprintCardIds = allCards
      .filter((card) => {
        return Object.values(card.translations).some(
          (t) => t.fullName.toLowerCase() === fullNameLower
        );
      })
      .map((card) => card.id);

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
      format: targetDeckFormat,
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
   * Searches for multiple cards using Redis cache for deck import optimization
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
        .replace(/[''\u2018\u2019\u201A\u201B\u2032\u2035]/g, "'")  // Normalize apostrophes
        .replace(/[""\u201C\u201D\u201E\u201F\u2033\u2036]/g, '"')  // Normalize quotes
        .toLowerCase()
        .trim(),
      quantity: c.quantity,
    }));

    // Get unique normalized names for lookup
    const uniqueNames = new Set(normalizedNames.map(n => n.normalized));

    // Get all cards from cache
    const allCachedCards = await CardCacheService.getAllCards();

    // Build index: normalized fullName -> cards
    const cardsByName = new Map<string, CachedCard[]>();
    for (const card of allCachedCards) {
      // Check all translations for matching fullName
      for (const trans of Object.values(card.translations)) {
        const normalizedFullName = trans.fullName
          .replace(/\u00A0/g, ' ')
          .replace(/[''\u2018\u2019\u201A\u201B\u2032\u2035]/g, "'")
          .replace(/[""\u201C\u201D\u201E\u201F\u2033\u2036]/g, '"')
          .toLowerCase()
          .trim();
        if (uniqueNames.has(normalizedFullName)) {
          if (!cardsByName.has(normalizedFullName)) {
            cardsByName.set(normalizedFullName, []);
          }
          // Only add card once per fullName
          const existing = cardsByName.get(normalizedFullName)!;
          if (!existing.find(c => c.id === card.id)) {
            existing.push(card);
          }
        }
      }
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

      // Sort cards by priority
      const sortedCards = [...matches].sort((a, b) => {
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

        // Prefer higher setNumber (more recent)
        if (a.setNumber !== b.setNumber) {
          return b.setNumber - a.setNumber;
        }

        // Prefer lower card number
        return a.number - b.number;
      });

      const bestCard = sortedCards[0];
      const cardTranslation = bestCard.translations[language] || bestCard.translations['en'] || Object.values(bestCard.translations)[0];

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
          translations: cardTranslation ? [cardTranslation] : [],
        },
        found: true,
      };
    });

    return results;
  }

  /**
   * Batch search cards by setCode and number (e.g., "1-1" for set 1, card 1)
   * Used for deck import from external sites using the setCode-number format
   */
  static async searchCardsBySetCodeAndNumber(
    cards: Array<{ setCode: string; number: number; quantity: number }>,
    language = 'en'
  ): Promise<Array<{
    setCode: string;
    number: number;
    quantity: number;
    card: any | null;
    found: boolean;
  }>> {
    // Get all cards from cache
    const allCachedCards = await CardCacheService.getAllCards();

    // Build index: "setCode-number" -> CachedCard (prefer non-variant cards)
    const cardsByKey = new Map<string, CachedCard>();
    for (const card of allCachedCards) {
      const key = `${card.setCode}-${card.number}`;
      const existing = cardsByKey.get(key);
      // Prefer non-variant cards
      if (!existing || (existing.variant && !card.variant)) {
        cardsByKey.set(key, card);
      }
    }

    // Resolve each requested card
    const results = cards.map(({ setCode, number, quantity }) => {
      const key = `${setCode}-${number}`;
      const cachedCard = cardsByKey.get(key);

      if (!cachedCard) {
        return {
          setCode,
          number,
          quantity,
          card: null,
          found: false,
        };
      }

      const cardTranslation = cachedCard.translations[language] || cachedCard.translations['en'] || Object.values(cachedCard.translations)[0];

      return {
        setCode,
        number,
        quantity,
        card: {
          id: cachedCard.id,
          globalId: cachedCard.globalId,
          setCode: cachedCard.setCode,
          number: cachedCard.number,
          colors: cachedCard.colors,
          rarity: cachedCard.rarity,
          type: cachedCard.type,
          cost: cachedCard.cost,
          variant: cachedCard.variant,
          coreAllowed: cachedCard.coreAllowed,
          translations: cardTranslation ? [cardTranslation] : [],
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
        // Get prices for all cards in batch
        const pricesMap = await CardPriceCacheService.getPricesByCardIds(uniqueIds);
        return cachedCards.map(card => this.transformCachedCardToApiFormat(card, language, pricesMap.get(card.id) || undefined));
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

    // 1. Get the base name from the requesting card (from cache)
    const cachedCard = await CardCacheService.getCardById(cardId);
    if (!cachedCard) {
      return { coreCards: [], otherCards: [] };
    }

    const translation = cachedCard.translations[language] || cachedCard.translations['en'];
    const baseName = translation?.name;
    const fullName = translation?.fullName;
    if (!baseName || !fullName) {
      return { coreCards: [], otherCards: [] };
    }

    const baseNameLower = baseName.toLowerCase();
    const fullNameLower = fullName.toLowerCase();

    // 2. Find all CHARACTER cards with the same base name from cache
    // Exclude reprints (cards with the same fullName - those are the same card with different rarity)
    const allCards = await CardCacheService.getAllCards();
    const alterTargets = allCards
      .filter((card) => {
        // Must be CHARACTER type and not the requesting card
        if (card.type !== 'CHARACTER' || card.id === cardId) return false;

        // Check if this card is a reprint (same fullName) - exclude reprints
        const isReprint = Object.values(card.translations).some(
          (t) => t.fullName.toLowerCase() === fullNameLower
        );
        if (isReprint) return false;

        // Check if any translation has matching base name (character name)
        return Object.values(card.translations).some(
          (t) => t.name.toLowerCase() === baseNameLower
        );
      })
      .sort((a, b) => {
        // Sort by setNumber then card number
        if (a.setNumber !== b.setNumber) return a.setNumber - b.setNumber;
        return a.number - b.number;
      });

    // 3. Deduplicate by fullName: prefer expansion cards and higher rarity
    const RARITY_ORDER: Record<string, number> = {
      ENCHANTED: 6, LEGENDARY: 5, SUPER_RARE: 4, RARE: 3, UNCOMMON: 2, COMMON: 1, SPECIAL: 0,
    };

    const deduplicatedTargets = (() => {
      const seen = new Map<string, CachedCard>();

      for (const card of alterTargets) {
        const cardTranslation = card.translations[language] || card.translations['en'];
        const cardFullName = cardTranslation?.fullName?.toLowerCase();
        if (!cardFullName) continue;

        const existing = seen.get(cardFullName);
        if (!existing) {
          seen.set(cardFullName, card);
          continue;
        }

        // Prefer expansion over other set types (promo, quest, etc.)
        const isExpansion = card.setType === 'expansion';
        const existingIsExpansion = existing.setType === 'expansion';

        if (isExpansion && !existingIsExpansion) {
          seen.set(cardFullName, card);
        } else if (!isExpansion && existingIsExpansion) {
          // Keep existing
        } else {
          // Same set type category: prefer higher rarity
          const cardRarity = RARITY_ORDER[card.rarity] ?? 0;
          const existingRarity = RARITY_ORDER[existing.rarity] ?? 0;
          if (cardRarity > existingRarity) {
            seen.set(cardFullName, card);
          }
        }
      }

      return Array.from(seen.values());
    })();

    // 4. Group by CORE/non-CORE
    const coreCards: Array<{ id: string; setCode: string; number: number; variant: string | null }> = [];
    const otherCards: Array<{ id: string; setCode: string; number: number; variant: string | null }> = [];

    for (const card of deduplicatedTargets) {
      const cardInfo = {
        id: card.id,
        setCode: card.setCode,
        number: card.number,
        variant: card.variant,
      };

      if (card.coreAllowed) {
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
   * Get all individually banned cards (not set rotation bans)
   */
  static async getBannedCards(language: string = 'en'): Promise<Array<{
    id: string;
    number: number;
    setCode: string;
    rarity: string;
    imageUrl: string;
    coreAllowed: boolean;
    coreBannedSince: string | null;
    infinityAllowed: boolean;
    infinityBannedSince: string | null;
    name: string;
    version: string | null;
    fullName: string;
  }>> {
    const allCards = await CardCacheService.getAllCards();

    return allCards
      .filter(card => card.coreBannedSince !== null || card.infinityBannedSince !== null)
      .map(card => {
        const translation = card.translations[language] || card.translations['en'];
        return {
          id: card.id,
          number: card.number,
          setCode: card.setCode,
          rarity: card.rarity,
          imageUrl: translation?.imageUrl || card.imageUrl,
          coreAllowed: card.coreAllowed,
          coreBannedSince: card.coreBannedSince,
          infinityAllowed: card.infinityAllowed,
          infinityBannedSince: card.infinityBannedSince,
          name: translation?.name || '',
          version: translation?.version || null,
          fullName: translation?.fullName || '',
        };
      });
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
