"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.collectionService = exports.CollectionService = void 0;
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
class CollectionService {
    /**
     * Get user's collection
     */
    async getUserCollection(userId) {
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
    async updateCardQuantity(userId, cardId, quantity, foilQuantity) {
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
    async getCollectionStats(userId, filters, language = 'fr') {
        const { foilMode = 'all', collectionMode = 'master', playsetQuantity = 4, showMode = 'all', query, colors, rarities, types, costs, } = filters;
        // Standard rarities (non-foil progress bar)
        const standardRarities = [
            client_1.CardRarity.COMMON,
            client_1.CardRarity.UNCOMMON,
            client_1.CardRarity.RARE,
            client_1.CardRarity.SUPER_RARE,
            client_1.CardRarity.LEGENDARY,
        ];
        // Special rarities (foil + special progress bar)
        const specialRarities = [
            client_1.CardRarity.EPIC,
            client_1.CardRarity.ENCHANTED,
            client_1.CardRarity.ICONIC,
            client_1.CardRarity.SPECIAL,
        ];
        // Build card filters
        const cardFilters = {};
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
            }
            else if (hasTenPlus) {
                cardFilters.cost = { gte: 10 };
            }
            else if (normalCosts.length > 0) {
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
            if (aIsQ && !bIsQ)
                return 1;
            if (!aIsQ && bIsQ)
                return -1;
            // Otherwise, sort by number
            return a.number - b.number;
        });
        // Get user's collection
        const userCollection = await prisma.userCardCollection.findMany({
            where: { userId },
            include: { card: true },
        });
        // Create a map for quick lookup
        const collectionMap = new Map(userCollection.map(item => [item.cardId, item]));
        // Calculate stats for each set
        const stats = [];
        for (const set of sets) {
            const setTranslation = set.translations[0];
            if (!setTranslation)
                continue;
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
                if (!collectionItem)
                    continue;
                const requiredQuantity = collectionMode === 'master' ? 1 : playsetQuantity;
                if (foilMode === 'all') {
                    if (collectionItem.quantity + collectionItem.foilQuantity >= requiredQuantity) {
                        standardOwned++;
                    }
                }
                else if (foilMode === 'foil') {
                    if (collectionItem.foilQuantity >= requiredQuantity) {
                        standardOwned++;
                    }
                }
                else { // non-foil
                    if (collectionItem.quantity >= requiredQuantity) {
                        standardOwned++;
                    }
                }
            }
            for (const card of allSpecialCards) {
                const collectionItem = collectionMap.get(card.id);
                if (!collectionItem)
                    continue;
                const requiredQuantity = collectionMode === 'master' ? 1 : playsetQuantity;
                if (foilMode === 'all') {
                    if (collectionItem.quantity + collectionItem.foilQuantity >= requiredQuantity) {
                        specialOwned++;
                    }
                }
                else if (foilMode === 'foil') {
                    if (collectionItem.foilQuantity >= requiredQuantity) {
                        specialOwned++;
                    }
                }
                else { // non-foil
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
        }
        else if (showMode === 'missing') {
            // Show only sets where we're missing at least one card
            return stats.filter(stat => (stat.standardOwned < stat.standardTotal) ||
                (stat.specialOwned < stat.specialTotal));
        }
        else {
            // 'all' or undefined: show all sets
            return stats;
        }
    }
    /**
     * Get card with user's collection info
     */
    async getCardWithCollectionInfo(userId, cardId) {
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
    async getChapterCards(userId, setCode) {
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
            const aIsSpecial = a.rarity === client_1.CardRarity.SPECIAL;
            const bIsSpecial = b.rarity === client_1.CardRarity.SPECIAL;
            // If one is SPECIAL and the other isn't, SPECIAL goes to the end
            if (aIsSpecial && !bIsSpecial)
                return 1;
            if (!aIsSpecial && bIsSpecial)
                return -1;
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
        const collectionMap = new Map(userCollection.map(item => [item.cardId, item]));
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
    async isCollectionPublic(userId) {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { isPublicCollection: true },
        });
        return user?.isPublicCollection || false;
    }
    /**
     * Get public collection stats (only if collection is public)
     */
    async getPublicCollectionStats(userId, filters, language = 'fr') {
        const isPublic = await this.isCollectionPublic(userId);
        if (!isPublic) {
            throw new Error('Collection is not public');
        }
        return this.getCollectionStats(userId, filters, language);
    }
    /**
     * Get public chapter cards (only if collection is public)
     */
    async getPublicChapterCards(userId, setCode) {
        const isPublic = await this.isCollectionPublic(userId);
        if (!isPublic) {
            throw new Error('Collection is not public');
        }
        return this.getChapterCards(userId, setCode);
    }
    /**
     * Get public user collection (only if collection is public)
     */
    async getPublicUserCollection(userId) {
        const isPublic = await this.isCollectionPublic(userId);
        if (!isPublic) {
            throw new Error('Collection is not public');
        }
        return this.getUserCollection(userId);
    }
    /**
     * Maps a set identifier (number or code) to the actual setCode in database
     * Handles cases where CSV uses set numbers instead of set codes
     * Example: "7" might be set number 7 (gateway1) or setCode "7" (expansion 7)
     */
    async mapSetIdentifierToSetCode(setIdentifier) {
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
    async previewImport(userId, format, data) {
        let totalSuccess = 0;
        const failedIds = [];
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
                }
                else {
                    failedIds.push(id?.toString() || 'unknown');
                }
            }
        }
        else if (format === 'csv') {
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
                let whereClause = {
                    setCode: normalizedSetCode,
                    number: cardNumber,
                };
                if (variant !== undefined && variant !== null && variant !== '') {
                    whereClause.variant = variant;
                }
                else {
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
                }
                else {
                    const variantStr = variant ? `${variant}` : '';
                    failedIds.push(`${normalizedSetCode}-${number}${variantStr}`);
                }
            }
        }
        else {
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
    async confirmImport(userId, mode, format, data) {
        // If replace mode, clear the collection first
        if (mode === 'replace') {
            await prisma.userCardCollection.deleteMany({
                where: { userId },
            });
        }
        const updates = [];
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
        }
        else if (format === 'csv') {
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
                let whereClause = {
                    setCode: normalizedSetCode,
                    number: cardNumber,
                };
                if (variant !== undefined && variant !== null && variant !== '') {
                    whereClause.variant = variant;
                }
                else {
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
                }
                else {
                    // Card not found - log for debugging
                    const variantStr = variant ? `${variant}` : '';
                    console.warn(`[CSV Import] Card not found: Set ${normalizedSetCode} #${number}${variantStr}`);
                }
            }
        }
        else {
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
        await prisma.$transaction(updates.map(update => prisma.userCardCollection.upsert({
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
        })));
        return {
            success: true,
            imported: updates.length,
        };
    }
}
exports.CollectionService = CollectionService;
exports.collectionService = new CollectionService();
//# sourceMappingURL=CollectionService.js.map