"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeckCollectionService = void 0;
const database_1 = require("../../config/database");
class DeckCollectionService {
    /**
     * Get collection stats for a specific deck
     * Returns how many cards the user owns vs how many the deck requires
     * Takes into account reprints (same fullName, different sets)
     */
    static async getDeckCollectionStats(userId, deckId) {
        // Get the deck with all its cards and their translations
        const deck = await database_1.prisma.deck.findUnique({
            where: { id: deckId },
            include: {
                deckCards: {
                    include: {
                        card: {
                            include: {
                                translations: true,
                            },
                        },
                    },
                },
            },
        });
        if (!deck) {
            throw new Error('Deck not found');
        }
        // Build a map of cardId -> fullName (using English translation as reference)
        const cardFullNames = new Map();
        for (const deckCard of deck.deckCards) {
            const enTranslation = deckCard.card.translations.find(t => t.language === 'en') || deckCard.card.translations[0];
            if (enTranslation) {
                cardFullNames.set(deckCard.cardId, enTranslation.fullName);
            }
        }
        // Get all reprints for each card in the deck
        // Find all cards that have the same fullName as any card in the deck
        const fullNamesToFind = Array.from(new Set(cardFullNames.values()));
        const allReprintTranslations = await database_1.prisma.cardTranslation.findMany({
            where: {
                fullName: {
                    in: fullNamesToFind,
                },
                language: 'en', // Use English as reference
            },
            select: {
                cardId: true,
                fullName: true,
            },
        });
        // Build a map of fullName -> array of cardIds (original + reprints)
        const fullNameToCardIds = new Map();
        for (const translation of allReprintTranslations) {
            const existing = fullNameToCardIds.get(translation.fullName) || [];
            existing.push(translation.cardId);
            fullNameToCardIds.set(translation.fullName, existing);
        }
        // Get all possible cardIds (including reprints)
        const allCardIds = new Set();
        for (const cardIds of fullNameToCardIds.values()) {
            cardIds.forEach(id => allCardIds.add(id));
        }
        // Get user's collection for all these cards (original + reprints)
        const userCollection = await database_1.prisma.userCardCollection.findMany({
            where: {
                userId,
                cardId: {
                    in: Array.from(allCardIds),
                },
            },
        });
        // Create a map of fullName -> total quantities owned (summing reprints)
        const fullNameQuantities = new Map();
        for (const uc of userCollection) {
            // Find which fullName this cardId belongs to
            for (const [fullName, cardIds] of fullNameToCardIds.entries()) {
                if (cardIds.includes(uc.cardId)) {
                    const existing = fullNameQuantities.get(fullName) || { quantity: 0, foilQuantity: 0 };
                    existing.quantity += uc.quantity;
                    existing.foilQuantity += uc.foilQuantity;
                    fullNameQuantities.set(fullName, existing);
                    break;
                }
            }
        }
        // Calculate stats for each card in the deck
        const cards = [];
        let totalOwned = 0;
        let totalRequired = 0;
        for (const deckCard of deck.deckCards) {
            const fullName = cardFullNames.get(deckCard.cardId);
            const collection = fullName ? fullNameQuantities.get(fullName) : undefined;
            const quantityOwned = collection ? collection.quantity : 0;
            const foilQuantityOwned = collection ? collection.foilQuantity : 0;
            const totalPossessed = quantityOwned + foilQuantityOwned;
            const quantityInDeck = deckCard.quantity;
            cards.push({
                cardId: deckCard.cardId,
                quantityInDeck,
                quantityOwned,
                foilQuantityOwned,
            });
            // For percentage calculation: count min(possessed, required)
            totalOwned += Math.min(totalPossessed, quantityInDeck);
            totalRequired += quantityInDeck;
        }
        const percentage = totalRequired > 0 ? Math.round((totalOwned / totalRequired) * 100) : 0;
        return {
            cards,
            totalOwned,
            totalRequired,
            percentage,
        };
    }
    /**
     * Calculate collection percentage for a single deck
     * Used for list views where we just need the percentage
     */
    static async calculateDeckCollectionPercentage(userId, deckId) {
        const stats = await this.getDeckCollectionStats(userId, deckId);
        return stats.percentage;
    }
    /**
     * Calculate collection percentage for multiple decks
     * Returns a map of deckId -> percentage
     * Takes into account reprints (same fullName, different sets)
     */
    static async calculateMultipleDeckPercentages(userId, deckIds) {
        if (deckIds.length === 0) {
            return new Map();
        }
        // Get all decks with their cards and translations
        const decks = await database_1.prisma.deck.findMany({
            where: {
                id: { in: deckIds },
            },
            include: {
                deckCards: {
                    include: {
                        card: {
                            include: {
                                translations: true,
                            },
                        },
                    },
                },
            },
        });
        // Build a map of cardId -> fullName for all cards in all decks
        const cardFullNames = new Map();
        for (const deck of decks) {
            for (const deckCard of deck.deckCards) {
                if (!cardFullNames.has(deckCard.cardId)) {
                    const enTranslation = deckCard.card.translations.find(t => t.language === 'en') || deckCard.card.translations[0];
                    if (enTranslation) {
                        cardFullNames.set(deckCard.cardId, enTranslation.fullName);
                    }
                }
            }
        }
        // Get all reprints for all cards in all decks
        const fullNamesToFind = Array.from(new Set(cardFullNames.values()));
        const allReprintTranslations = await database_1.prisma.cardTranslation.findMany({
            where: {
                fullName: {
                    in: fullNamesToFind,
                },
                language: 'en',
            },
            select: {
                cardId: true,
                fullName: true,
            },
        });
        // Build a map of fullName -> array of cardIds (original + reprints)
        const fullNameToCardIds = new Map();
        for (const translation of allReprintTranslations) {
            const existing = fullNameToCardIds.get(translation.fullName) || [];
            existing.push(translation.cardId);
            fullNameToCardIds.set(translation.fullName, existing);
        }
        // Get all possible cardIds (including reprints)
        const allCardIds = new Set();
        for (const cardIds of fullNameToCardIds.values()) {
            cardIds.forEach(id => allCardIds.add(id));
        }
        // Get user's collection for all these cards (original + reprints)
        const userCollection = await database_1.prisma.userCardCollection.findMany({
            where: {
                userId,
                cardId: { in: Array.from(allCardIds) },
            },
        });
        // Create a map of fullName -> total quantities owned (summing reprints)
        const fullNameQuantities = new Map();
        for (const uc of userCollection) {
            // Find which fullName this cardId belongs to
            for (const [fullName, cardIds] of fullNameToCardIds.entries()) {
                if (cardIds.includes(uc.cardId)) {
                    const existing = fullNameQuantities.get(fullName) || { quantity: 0, foilQuantity: 0 };
                    existing.quantity += uc.quantity;
                    existing.foilQuantity += uc.foilQuantity;
                    fullNameQuantities.set(fullName, existing);
                    break;
                }
            }
        }
        // Calculate percentage for each deck
        const percentages = new Map();
        for (const deck of decks) {
            let totalOwned = 0;
            let totalRequired = 0;
            for (const deckCard of deck.deckCards) {
                const fullName = cardFullNames.get(deckCard.cardId);
                const collection = fullName ? fullNameQuantities.get(fullName) : undefined;
                const totalPossessed = collection
                    ? collection.quantity + collection.foilQuantity
                    : 0;
                totalOwned += Math.min(totalPossessed, deckCard.quantity);
                totalRequired += deckCard.quantity;
            }
            const percentage = totalRequired > 0 ? Math.round((totalOwned / totalRequired) * 100) : 0;
            percentages.set(deck.id, percentage);
        }
        return percentages;
    }
}
exports.DeckCollectionService = DeckCollectionService;
//# sourceMappingURL=DeckCollectionService.js.map