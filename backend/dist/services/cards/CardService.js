"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CardService = void 0;
const database_1 = require("../../config/database");
const redis_1 = require("../../config/redis");
class CardService {
    static CACHE_TTL = 3600; // 1 hour
    static buildNumericFilter(operator, value) {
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
    static async searchCards(params) {
        const { query, language = 'en', color, bicolorOnly = false, type, rarity, cost, inkwell, setCode, subtype, includeSongs, format, strengthOperator, strengthValue, willpowerOperator, willpowerValue, loreOperator, loreValue, limit = 50, offset = 0, sortOrder = 'ASC', sortBy = 'set', searchMode = 'full', deduplicate = false, } = params;
        const where = {};
        // Format legality
        if (format === 'CORE') {
            where.coreAllowed = true;
        }
        else if (format === 'INFINITY') {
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
            const typeConditions = [];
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
            }
            else {
                where.OR = typeConditions;
            }
        }
        else if (includeSongs) {
            // Only SONG selected: ACTION with Song subtype
            where.type = 'ACTION';
            where.subtypes = { has: 'Song' };
        }
        else if (type) {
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
        const sortDirection = sortOrder.toLowerCase();
        // Build orderBy clause based on sortBy parameter
        const orderByClause = sortBy === 'cost'
            ? [{ cost: sortDirection }, { setCode: sortDirection }, { number: sortDirection }]
            : [{ setCode: sortDirection }, { number: sortDirection }];
        // Determine if we need post-filtering (Prisma doesn't support these filters natively)
        // Also need post-filtering for 'name' and 'color' sorts (JS-based)
        const needsPostFiltering = selectedColors.length > 0 || searchQuery || bicolorOnly || sortBy === 'name' || sortBy === 'color';
        let filteredCards;
        let total;
        if (needsPostFiltering) {
            // When we need post-filtering, we MUST fetch ALL cards that match the base filters
            // because the cards we're looking for might be anywhere in the database
            // (they're sorted by setCode/number, not by search relevance)
            const allCards = await database_1.prisma.card.findMany({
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
                            return card.colors.length === 2 && card.colors.some((cardColor) => selectedColors.includes(cardColor));
                        }
                        else {
                            return card.colors.length === 2 && card.colors.every((cardColor) => selectedColors.includes(cardColor));
                        }
                    }
                    // Normal behavior: all card colors must be in selected colors
                    return card.colors.length > 0 && card.colors.every((cardColor) => selectedColors.includes(cardColor));
                });
            }
            else if (bicolorOnly) {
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
                        return card.translations.some((trans) => {
                            const nameText = `${trans.name} ${trans.fullName}`.toLowerCase();
                            return queryWords.every(word => nameText.includes(word));
                        });
                    }
                    else {
                        // Full search: search in name, fullName, text, and subtypes
                        const matchesTranslation = card.translations.some((trans) => {
                            const fullText = `${trans.name} ${trans.fullName} ${trans.text}`.toLowerCase();
                            return queryWords.every(word => fullText.includes(word));
                        });
                        const subtypesText = card.subtypes?.join(' ').toLowerCase() || '';
                        const matchesSubtype = queryWords.every(word => subtypesText.includes(word));
                        return matchesTranslation || matchesSubtype;
                    }
                });
            }
            total = filteredCards.length;
            // Remove duplicates: keep only the card with the highest setCode for each fullName
            // Only if deduplicate is explicitly requested (e.g., for card mention suggestions)
            if (deduplicate) {
                // Use lowercase comparison to handle case-insensitive duplicates
                const uniqueCards = new Map();
                filteredCards.forEach((card) => {
                    const translation = card.translations.find((t) => t.language === language) || card.translations[0];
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
            if (sortBy === 'name') {
                // Sort by card name (fullName) alphabetically
                filteredCards.sort((a, b) => {
                    const aName = (a.translations.find((t) => t.language === language) || a.translations[0])?.fullName || '';
                    const bName = (b.translations.find((t) => t.language === language) || b.translations[0])?.fullName || '';
                    const comparison = aName.localeCompare(bName, language);
                    return sortDirection === 'asc' ? comparison : -comparison;
                });
            }
            else if (sortBy === 'color') {
                // Define color order: Amber, Amethyst, Emerald, Ruby, Sapphire, Steel
                const colorOrder = {
                    'Amber': 1,
                    'Amethyst': 2,
                    'Emerald': 3,
                    'Ruby': 4,
                    'Sapphire': 5,
                    'Steel': 6,
                };
                // Sort by first color in the card's colors array
                filteredCards.sort((a, b) => {
                    const aFirstColor = a.colors[0] || '';
                    const bFirstColor = b.colors[0] || '';
                    const aOrder = colorOrder[aFirstColor] || 999;
                    const bOrder = colorOrder[bFirstColor] || 999;
                    if (aOrder !== bOrder) {
                        return sortDirection === 'asc' ? aOrder - bOrder : bOrder - aOrder;
                    }
                    // Secondary sort by name
                    const aName = (a.translations.find((t) => t.language === language) || a.translations[0])?.fullName || '';
                    const bName = (b.translations.find((t) => t.language === language) || b.translations[0])?.fullName || '';
                    return aName.localeCompare(bName, language);
                });
            }
        }
        else {
            // No post-filtering needed: use efficient database pagination
            const cards = await database_1.prisma.card.findMany({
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
            total = await database_1.prisma.card.count({ where });
        }
        // Apply pagination AFTER filtering (only if we did post-filtering)
        // If we didn't do post-filtering, Prisma already paginated the results
        const paginatedCards = needsPostFiltering
            ? filteredCards.slice(offset, offset + limit)
            : filteredCards;
        // Post-process to ensure requested language comes first, fallback to English if not available
        const processedCards = paginatedCards.map(card => {
            const requestedLangTranslation = card.translations.find((t) => t.language === language);
            const englishTranslation = card.translations.find((t) => t.language === 'en');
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
    static async getCardById(cardId, language = 'en') {
        // Try cache first
        const cacheKey = `card:${cardId}:${language}`;
        const cached = await redis_1.redisClient.get(cacheKey);
        if (cached) {
            return JSON.parse(cached);
        }
        // Fetch from database
        const card = await database_1.prisma.card.findUnique({
            where: { id: cardId },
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
        });
        if (!card) {
            return null;
        }
        // Cache result
        await redis_1.redisClient.setEx(cacheKey, this.CACHE_TTL, JSON.stringify(card));
        return card;
    }
    static async getCardByGlobalId(globalId, language = 'en') {
        // Try cache first
        const cacheKey = `card:global:${globalId}:${language}`;
        const cached = await redis_1.redisClient.get(cacheKey);
        if (cached) {
            return JSON.parse(cached);
        }
        // Fetch from database
        const card = await database_1.prisma.card.findUnique({
            where: { globalId },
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
        });
        if (!card) {
            return null;
        }
        // Cache result
        await redis_1.redisClient.setEx(cacheKey, this.CACHE_TTL, JSON.stringify(card));
        return card;
    }
    static async getAllCards(language = 'en') {
        return database_1.prisma.card.findMany({
            include: {
                translations: {
                    where: { language },
                },
                cardMarketPrices: true,
            },
            orderBy: [{ setCode: 'asc' }, { number: 'asc' }],
        });
    }
    /**
     * Get all reprints of a card (cards with the same fullName)
     * Returns array of {setCode, number} for each reprint
     */
    static async getCardReprints(cardId, language = 'en') {
        // Get the card and its fullName
        const card = await database_1.prisma.card.findUnique({
            where: { id: cardId },
            include: {
                translations: {
                    where: { language },
                },
            },
        });
        if (!card || !card.translations[0]) {
            return [];
        }
        const fullName = card.translations[0].fullName;
        // Find all cards with the same fullName
        const reprints = await database_1.prisma.cardTranslation.findMany({
            where: {
                fullName,
                language,
            },
            include: {
                card: {
                    select: {
                        setCode: true,
                        number: true,
                        variant: true,
                    },
                },
            },
            orderBy: {
                card: {
                    setCode: 'asc',
                },
            },
        });
        // Return unique set/number/variant combinations
        return reprints.map((r) => ({
            setCode: r.card.setCode,
            number: r.card.number,
            variant: r.card.variant,
        }));
    }
}
exports.CardService = CardService;
//# sourceMappingURL=CardService.js.map