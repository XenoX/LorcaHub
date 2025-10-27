"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeckService = void 0;
const database_1 = require("../../config/database");
const DeckValidator_1 = require("./DeckValidator");
const DeckCollectionService_1 = require("./DeckCollectionService");
class DeckService {
    /**
     * Calculate deck format based on cards
     * If all cards are core-allowed, return CORE, otherwise INFINITY
     */
    static calculateDeckFormat(deckCards) {
        // If deck is empty, default to CORE
        if (deckCards.length === 0) {
            return 'CORE';
        }
        // If any card is not core-allowed, deck must be INFINITY
        const hasNonCoreCard = deckCards.some(dc => !dc.card.coreAllowed);
        return hasNonCoreCard ? 'INFINITY' : 'CORE';
    }
    static async createDeck(userId, name, format, colors = [], archetypes = [], isPublic = false, description, youtubeUrl) {
        const deck = await database_1.prisma.deck.create({
            data: {
                userId,
                name,
                description,
                youtubeUrl,
                format,
                colors,
                archetypes,
                isValid: false,
                isPublic,
            },
            include: {
                deckCards: {
                    include: {
                        card: {
                            include: {
                                translations: true,
                                cardMarketPrices: true,
                            },
                        },
                    },
                },
            },
        });
        return deck;
    }
    static async getDeckById(deckId, userId) {
        const deck = await database_1.prisma.deck.findUnique({
            where: { id: deckId },
            include: {
                deckCards: {
                    include: {
                        card: {
                            include: {
                                translations: true,
                                cardMarketPrices: true,
                            },
                        },
                    },
                },
                user: {
                    select: {
                        id: true,
                        username: true,
                        discordUsername: true,
                    },
                },
                _count: {
                    select: {
                        likes: true,
                    },
                },
                likes: userId ? {
                    where: {
                        userId,
                    },
                    select: {
                        id: true,
                    },
                } : false,
            },
        });
        if (!deck) {
            return null;
        }
        // Check ownership if userId provided
        if (userId && deck.userId !== userId && !deck.isPublic) {
            return null;
        }
        return deck;
    }
    static async getUserDecks(userId, format, colors, archetypes, offset = 0, limit = 20) {
        const where = { userId };
        if (format) {
            where.format = format;
        }
        // Filter by colors - hybrid approach
        if (colors && colors.length > 0) {
            // Sort colors to match the canonical order: Amber, Amethyst, Emerald, Ruby, Sapphire, Steel
            const colorOrder = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];
            const sortedColors = colors.sort((a, b) => colorOrder.indexOf(a) - colorOrder.indexOf(b));
            if (colors.length <= 2) {
                // Exclusive: exact match for 1-2 colors
                where.colors = {
                    equals: sortedColors,
                };
            }
            else {
                // Inclusive: at least one color matches for 3+ colors
                where.colors = {
                    hasSome: sortedColors,
                };
            }
        }
        // Filter by archetypes (at least one archetype must match)
        if (archetypes && archetypes.length > 0) {
            where.archetypes = {
                hasSome: archetypes,
            };
        }
        // Get total count for pagination
        const total = await database_1.prisma.deck.count({ where });
        // Get paginated decks
        const decks = await database_1.prisma.deck.findMany({
            where,
            include: {
                deckCards: {
                    include: {
                        card: {
                            include: {
                                translations: true,
                                cardMarketPrices: true,
                            },
                        },
                    },
                },
                _count: {
                    select: {
                        likes: true,
                    },
                },
                likes: {
                    where: {
                        userId,
                    },
                    select: {
                        id: true,
                    },
                },
            },
            orderBy: { updatedAt: 'desc' },
            skip: offset,
            take: limit,
        });
        // Add collection percentage for each deck
        const deckIds = decks.map((d) => d.id);
        const percentages = await DeckCollectionService_1.DeckCollectionService.calculateMultipleDeckPercentages(userId, deckIds);
        const decksWithPercentage = decks.map((deck) => ({
            ...deck,
            collectionPercentage: percentages.get(deck.id) ?? 0,
        }));
        return {
            decks: decksWithPercentage,
            total,
            hasMore: offset + decks.length < total,
        };
    }
    static async getUserPublicDecks(userId, format, offset = 0, limit = 20) {
        const where = {
            userId,
            isPublic: true,
            // Only show decks that have at least one card
            deckCards: {
                some: {},
            },
        };
        if (format) {
            where.format = format;
        }
        // Get total count for pagination
        const total = await database_1.prisma.deck.count({ where });
        // Get paginated decks
        const decks = await database_1.prisma.deck.findMany({
            where,
            include: {
                deckCards: {
                    include: {
                        card: {
                            include: {
                                translations: true,
                                cardMarketPrices: true,
                            },
                        },
                    },
                },
                user: {
                    select: {
                        id: true,
                        username: true,
                        discordUsername: true,
                    },
                },
                _count: {
                    select: {
                        likes: true,
                    },
                },
            },
            orderBy: { updatedAt: 'desc' },
            skip: offset,
            take: limit,
        });
        return {
            decks,
            total,
            hasMore: offset + decks.length < total,
        };
    }
    static async getUserLikedDecks(userId, format, offset = 0, limit = 20) {
        const where = {
            isPublic: true,
            // Only show decks that have at least one card
            deckCards: {
                some: {},
            },
            // Only show decks liked by this user
            likes: {
                some: {
                    userId,
                },
            },
        };
        if (format) {
            where.format = format;
        }
        // Get total count for pagination
        const total = await database_1.prisma.deck.count({ where });
        // Get paginated decks
        const decks = await database_1.prisma.deck.findMany({
            where,
            include: {
                deckCards: {
                    include: {
                        card: {
                            include: {
                                translations: true,
                                cardMarketPrices: true,
                            },
                        },
                    },
                },
                user: {
                    select: {
                        id: true,
                        username: true,
                        discordUsername: true,
                    },
                },
                _count: {
                    select: {
                        likes: true,
                    },
                },
            },
            orderBy: { updatedAt: 'desc' },
            skip: offset,
            take: limit,
        });
        return {
            decks,
            total,
            hasMore: offset + decks.length < total,
        };
    }
    static async addCardToDeck(deckId, cardId, quantity = 1) {
        // Get deck
        const deck = await database_1.prisma.deck.findUnique({
            where: { id: deckId },
            include: {
                deckCards: {
                    include: {
                        card: true,
                    },
                },
            },
        });
        if (!deck) {
            throw new Error('Deck not found');
        }
        // Check if card exists
        const card = await database_1.prisma.card.findUnique({
            where: { id: cardId },
        });
        if (!card) {
            throw new Error('Card not found');
        }
        // Check if card already in deck
        const existingDeckCard = await database_1.prisma.deckCard.findUnique({
            where: {
                deckId_cardId: {
                    deckId,
                    cardId,
                },
            },
        });
        let deckCard;
        if (existingDeckCard) {
            // Update quantity
            deckCard = await database_1.prisma.deckCard.update({
                where: { id: existingDeckCard.id },
                data: { quantity: existingDeckCard.quantity + quantity },
            });
        }
        else {
            // Create new deck card
            deckCard = await database_1.prisma.deckCard.create({
                data: {
                    deckId,
                    cardId,
                    quantity,
                },
            });
        }
        // Get updated deck with all cards
        const updatedDeck = await this.getDeckById(deckId);
        if (updatedDeck) {
            // Calculate new format based on cards
            const newFormat = this.calculateDeckFormat(updatedDeck.deckCards);
            // Validate deck
            const isValid = DeckValidator_1.DeckValidator.validateDeck(updatedDeck);
            // Update deck format and validity
            await database_1.prisma.deck.update({
                where: { id: deckId },
                data: {
                    format: newFormat,
                    isValid
                },
            });
        }
        return deckCard;
    }
    static async removeCardFromDeck(deckId, cardId, quantity) {
        const deckCard = await database_1.prisma.deckCard.findUnique({
            where: {
                deckId_cardId: {
                    deckId,
                    cardId,
                },
            },
        });
        if (!deckCard) {
            throw new Error('Card not in deck');
        }
        if (quantity && quantity < deckCard.quantity) {
            // Reduce quantity
            await database_1.prisma.deckCard.update({
                where: { id: deckCard.id },
                data: { quantity: deckCard.quantity - quantity },
            });
        }
        else {
            // Remove completely
            await database_1.prisma.deckCard.delete({
                where: { id: deckCard.id },
            });
        }
        // Get updated deck with all cards
        const updatedDeck = await this.getDeckById(deckId);
        if (updatedDeck) {
            // Calculate new format based on cards
            const newFormat = this.calculateDeckFormat(updatedDeck.deckCards);
            // Validate deck
            const isValid = DeckValidator_1.DeckValidator.validateDeck(updatedDeck);
            // Update deck format and validity
            await database_1.prisma.deck.update({
                where: { id: deckId },
                data: {
                    format: newFormat,
                    isValid
                },
            });
        }
        return true;
    }
    static async getPublicDecks(format, userId, colors, archetypes, showOnlyLiked, showOnlyOfficial, offset = 0, limit = 20) {
        const where = {
            isPublic: true,
            // Only show decks that have at least one card
            deckCards: {
                some: {},
            },
        };
        if (format) {
            where.format = format;
        }
        // Filter official/community decks
        if (showOnlyOfficial !== undefined) {
            where.isOfficial = showOnlyOfficial;
        }
        // Filter by colors - hybrid approach
        if (colors && colors.length > 0) {
            // Sort colors to match the canonical order: Amber, Amethyst, Emerald, Ruby, Sapphire, Steel
            const colorOrder = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];
            const sortedColors = colors.sort((a, b) => colorOrder.indexOf(a) - colorOrder.indexOf(b));
            if (colors.length <= 2) {
                // Exclusive: exact match for 1-2 colors
                where.colors = {
                    equals: sortedColors,
                };
            }
            else {
                // Inclusive: at least one color matches for 3+ colors
                where.colors = {
                    hasSome: sortedColors,
                };
            }
        }
        // Filter by archetypes (at least one archetype must match)
        if (archetypes && archetypes.length > 0) {
            where.archetypes = {
                hasSome: archetypes,
            };
        }
        // Filter by liked decks (only if user is logged in)
        if (showOnlyLiked && userId) {
            where.likes = {
                some: {
                    userId,
                },
            };
        }
        // Get total count for pagination
        const total = await database_1.prisma.deck.count({ where });
        // Get paginated decks
        const decks = await database_1.prisma.deck.findMany({
            where,
            include: {
                deckCards: {
                    include: {
                        card: {
                            include: {
                                translations: true,
                                cardMarketPrices: true,
                            },
                        },
                    },
                },
                user: {
                    select: {
                        id: true,
                        username: true,
                        discordUsername: true,
                    },
                },
                _count: {
                    select: {
                        likes: true,
                    },
                },
                likes: userId ? {
                    where: {
                        userId,
                    },
                    select: {
                        id: true,
                    },
                } : false,
            },
            orderBy: [
                {
                    likes: {
                        _count: 'desc',
                    },
                },
                {
                    createdAt: 'desc',
                },
            ],
            skip: offset,
            take: limit,
        });
        // Add collection percentage for each deck if user is logged in
        if (userId) {
            const deckIds = decks.map((d) => d.id);
            const percentages = await DeckCollectionService_1.DeckCollectionService.calculateMultipleDeckPercentages(userId, deckIds);
            const decksWithPercentage = decks.map((deck) => ({
                ...deck,
                collectionPercentage: percentages.get(deck.id) ?? 0,
            }));
            return {
                decks: decksWithPercentage,
                total,
                hasMore: offset + decks.length < total,
            };
        }
        return {
            decks,
            total,
            hasMore: offset + decks.length < total,
        };
    }
    static async updateDeck(deckId, name, colors, archetypes, isPublic, description, youtubeUrl) {
        const data = {};
        if (name !== undefined)
            data.name = name;
        if (description !== undefined)
            data.description = description;
        if (youtubeUrl !== undefined)
            data.youtubeUrl = youtubeUrl;
        if (colors !== undefined)
            data.colors = colors;
        if (archetypes !== undefined)
            data.archetypes = archetypes;
        if (isPublic !== undefined)
            data.isPublic = isPublic;
        return database_1.prisma.deck.update({
            where: { id: deckId },
            data,
            include: {
                deckCards: {
                    include: {
                        card: {
                            include: {
                                translations: true,
                                cardMarketPrices: true,
                            },
                        },
                    },
                },
            },
        });
    }
    static async deleteDeck(deckId, userId) {
        const deck = await database_1.prisma.deck.findUnique({
            where: { id: deckId },
        });
        if (!deck || deck.userId !== userId) {
            throw new Error('Deck not found or unauthorized');
        }
        await database_1.prisma.deck.delete({
            where: { id: deckId },
        });
        return true;
    }
    static async duplicateDeck(deckId, userId) {
        // Get the original deck with all its cards
        const originalDeck = await database_1.prisma.deck.findUnique({
            where: { id: deckId },
            include: {
                deckCards: {
                    include: {
                        card: true,
                    },
                },
            },
        });
        if (!originalDeck) {
            throw new Error('Deck not found');
        }
        // If the user is duplicating their own deck, add "Copy" to the name
        let newDeckName = originalDeck.name;
        if (originalDeck.userId === userId) {
            newDeckName = `${originalDeck.name} (Copie)`;
        }
        // Create the new deck (always private by default)
        const newDeck = await database_1.prisma.deck.create({
            data: {
                userId,
                name: newDeckName,
                format: originalDeck.format,
                colors: originalDeck.colors,
                archetypes: originalDeck.archetypes,
                isValid: originalDeck.isValid,
                isPublic: false, // Always private by default
            },
        });
        // Copy all cards from the original deck
        if (originalDeck.deckCards.length > 0) {
            await database_1.prisma.deckCard.createMany({
                data: originalDeck.deckCards.map(dc => ({
                    deckId: newDeck.id,
                    cardId: dc.cardId,
                    quantity: dc.quantity,
                })),
            });
        }
        // Return the new deck with all its cards
        return this.getDeckById(newDeck.id, userId);
    }
    static async toggleLike(deckId, userId) {
        // Check if the deck exists and is public
        const deck = await database_1.prisma.deck.findUnique({
            where: { id: deckId },
        });
        if (!deck) {
            throw new Error('Deck not found');
        }
        if (!deck.isPublic) {
            throw new Error('Cannot like a private deck');
        }
        // Check if user already liked this deck
        const existingLike = await database_1.prisma.deckLike.findUnique({
            where: {
                deckId_userId: {
                    deckId,
                    userId,
                },
            },
        });
        if (existingLike) {
            // Unlike: delete the like
            await database_1.prisma.deckLike.delete({
                where: { id: existingLike.id },
            });
            return { liked: false };
        }
        else {
            // Like: create a new like
            await database_1.prisma.deckLike.create({
                data: {
                    deckId,
                    userId,
                },
            });
            return { liked: true };
        }
    }
    static async getLikesCount(deckId) {
        const count = await database_1.prisma.deckLike.count({
            where: { deckId },
        });
        return count;
    }
    static async isLikedByUser(deckId, userId) {
        const like = await database_1.prisma.deckLike.findUnique({
            where: {
                deckId_userId: {
                    deckId,
                    userId,
                },
            },
        });
        return !!like;
    }
}
exports.DeckService = DeckService;
//# sourceMappingURL=DeckService.js.map