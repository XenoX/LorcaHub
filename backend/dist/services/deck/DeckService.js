"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeckService = void 0;
const database_1 = require("../../config/database");
const client_1 = require("@prisma/client");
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
        // Check access permissions
        if (userId && deck.userId !== userId && !deck.isPublic) {
            // Check if user is ADMIN or MODERATOR
            const user = await database_1.prisma.user.findUnique({
                where: { id: userId },
                select: { role: true },
            });
            // Only allow access if user is ADMIN or MODERATOR
            if (!user || (user.role !== client_1.UserRole.ADMIN && user.role !== client_1.UserRole.MODERATOR)) {
                return null;
            }
        }
        return deck;
    }
    static async getUserDecks(userId, format, colors, archetypes, offset = 0, limit = 20) {
        const where = { userId };
        if (format) {
            where.format = format;
            where.isValid = true; // Only show valid decks when filtering by format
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
            where.isValid = true; // Only show valid decks when filtering by format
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
            where.isValid = true; // Only show valid decks when filtering by format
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
        // Check if card already in main deck (not sideboard)
        const existingDeckCard = await database_1.prisma.deckCard.findUnique({
            where: {
                deckId_cardId_isSideboard: {
                    deckId,
                    cardId,
                    isSideboard: false,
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
            // Create new deck card (main deck, not sideboard)
            deckCard = await database_1.prisma.deckCard.create({
                data: {
                    deckId,
                    cardId,
                    quantity,
                    isSideboard: false,
                },
            });
        }
        // Get updated deck with all cards
        const updatedDeck = await this.getDeckById(deckId);
        if (updatedDeck) {
            // Calculate new format based on main deck cards only
            const mainDeckCards = updatedDeck.deckCards.filter(dc => !dc.isSideboard);
            const newFormat = this.calculateDeckFormat(mainDeckCards);
            // Validate deck (only main deck cards)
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
                deckId_cardId_isSideboard: {
                    deckId,
                    cardId,
                    isSideboard: false,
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
            // Calculate new format based on main deck cards only
            const mainDeckCards = updatedDeck.deckCards.filter(dc => !dc.isSideboard);
            const newFormat = this.calculateDeckFormat(mainDeckCards);
            // Validate deck (only main deck cards)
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
            where.isValid = true; // Only show valid decks when filtering by format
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
        // For official decks, we need custom sorting: Starter Deck first, then others, all in DESC order
        let decks;
        if (showOnlyOfficial) {
            // Get ALL official decks first (no pagination yet)
            const allDecks = await database_1.prisma.deck.findMany({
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
            });
            // Sort: Starter Deck first (DESC by set number), then others (DESC alphabetically)
            const sortedDecks = allDecks.sort((a, b) => {
                const aIsStarter = a.name.includes('Starter Deck');
                const bIsStarter = b.name.includes('Starter Deck');
                // If one is a Starter Deck and the other is not, Starter Deck comes first
                if (aIsStarter && !bIsStarter)
                    return -1;
                if (!aIsStarter && bIsStarter)
                    return 1;
                // Both are Starter Decks, sort by set number DESC
                if (aIsStarter && bIsStarter) {
                    // Extract set number from "S{number} Starter Deck" format
                    const aMatch = a.name.match(/S(\d+)/);
                    const bMatch = b.name.match(/S(\d+)/);
                    if (aMatch && bMatch) {
                        const aSetNum = parseInt(aMatch[1]);
                        const bSetNum = parseInt(bMatch[1]);
                        return bSetNum - aSetNum; // DESC order
                    }
                }
                // Both are non-Starter Decks, sort alphabetically DESC
                return b.name.localeCompare(a.name);
            });
            // Apply pagination manually
            decks = sortedDecks.slice(offset, offset + limit);
        }
        else {
            // Community decks: regular pagination with likes sorting
            decks = await database_1.prisma.deck.findMany({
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
        }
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
        // Copy all cards from the original deck (including sideboard)
        if (originalDeck.deckCards.length > 0) {
            await database_1.prisma.deckCard.createMany({
                data: originalDeck.deckCards.map(dc => ({
                    deckId: newDeck.id,
                    cardId: dc.cardId,
                    quantity: dc.quantity,
                    isSideboard: dc.isSideboard,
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
    /**
     * Move a card from main deck to sideboard
     * Removes the card from main deck and adds it to sideboard with same quantity
     */
    static async moveCardToSideboard(deckId, cardId, quantity = 1) {
        // Check if card is in main deck
        const mainDeckCard = await database_1.prisma.deckCard.findUnique({
            where: {
                deckId_cardId_isSideboard: {
                    deckId,
                    cardId,
                    isSideboard: false,
                },
            },
        });
        if (!mainDeckCard) {
            throw new Error('Card not in main deck');
        }
        if (quantity > mainDeckCard.quantity) {
            throw new Error('Not enough cards in main deck');
        }
        // Check sideboard limit (15 cards total)
        const sideboardCards = await database_1.prisma.deckCard.findMany({
            where: {
                deckId,
                isSideboard: true,
            },
        });
        const currentSideboardCount = sideboardCards.reduce((sum, dc) => sum + dc.quantity, 0);
        if (currentSideboardCount + quantity > 15) {
            throw new Error('Sideboard limit is 15 cards');
        }
        // Check if card already in sideboard
        const sideboardCard = await database_1.prisma.deckCard.findUnique({
            where: {
                deckId_cardId_isSideboard: {
                    deckId,
                    cardId,
                    isSideboard: true,
                },
            },
        });
        // Remove or reduce quantity from main deck
        if (quantity < mainDeckCard.quantity) {
            await database_1.prisma.deckCard.update({
                where: { id: mainDeckCard.id },
                data: { quantity: mainDeckCard.quantity - quantity },
            });
        }
        else {
            await database_1.prisma.deckCard.delete({
                where: { id: mainDeckCard.id },
            });
        }
        // Add or increase quantity in sideboard
        if (sideboardCard) {
            await database_1.prisma.deckCard.update({
                where: { id: sideboardCard.id },
                data: { quantity: sideboardCard.quantity + quantity },
            });
        }
        else {
            await database_1.prisma.deckCard.create({
                data: {
                    deckId,
                    cardId,
                    quantity,
                    isSideboard: true,
                },
            });
        }
        // Update deck validity and format
        const updatedDeck = await this.getDeckById(deckId);
        if (updatedDeck) {
            const mainDeckCards = updatedDeck.deckCards.filter(dc => !dc.isSideboard);
            const newFormat = this.calculateDeckFormat(mainDeckCards);
            const isValid = DeckValidator_1.DeckValidator.validateDeck(updatedDeck);
            await database_1.prisma.deck.update({
                where: { id: deckId },
                data: { format: newFormat, isValid },
            });
        }
        return true;
    }
    /**
     * Move a card from sideboard to main deck
     * Removes the card from sideboard and adds it to main deck with same quantity
     */
    static async moveCardToDeck(deckId, cardId, quantity = 1) {
        // Check if card is in sideboard
        const sideboardCard = await database_1.prisma.deckCard.findUnique({
            where: {
                deckId_cardId_isSideboard: {
                    deckId,
                    cardId,
                    isSideboard: true,
                },
            },
        });
        if (!sideboardCard) {
            throw new Error('Card not in sideboard');
        }
        if (quantity > sideboardCard.quantity) {
            throw new Error('Not enough cards in sideboard');
        }
        // Check if card already in main deck
        const mainDeckCard = await database_1.prisma.deckCard.findUnique({
            where: {
                deckId_cardId_isSideboard: {
                    deckId,
                    cardId,
                    isSideboard: false,
                },
            },
        });
        // Remove or reduce quantity from sideboard
        if (quantity < sideboardCard.quantity) {
            await database_1.prisma.deckCard.update({
                where: { id: sideboardCard.id },
                data: { quantity: sideboardCard.quantity - quantity },
            });
        }
        else {
            await database_1.prisma.deckCard.delete({
                where: { id: sideboardCard.id },
            });
        }
        // Add or increase quantity in main deck
        if (mainDeckCard) {
            await database_1.prisma.deckCard.update({
                where: { id: mainDeckCard.id },
                data: { quantity: mainDeckCard.quantity + quantity },
            });
        }
        else {
            await database_1.prisma.deckCard.create({
                data: {
                    deckId,
                    cardId,
                    quantity,
                    isSideboard: false,
                },
            });
        }
        // Update deck validity and format
        const updatedDeck = await this.getDeckById(deckId);
        if (updatedDeck) {
            const mainDeckCards = updatedDeck.deckCards.filter(dc => !dc.isSideboard);
            const newFormat = this.calculateDeckFormat(mainDeckCards);
            const isValid = DeckValidator_1.DeckValidator.validateDeck(updatedDeck);
            await database_1.prisma.deck.update({
                where: { id: deckId },
                data: { format: newFormat, isValid },
            });
        }
        return true;
    }
    /**
     * Get a tournament deck snapshot by ID
     * Used by judges/admins to view player decklists
     */
    static async getTournamentDeckById(tournamentDeckId, language = 'en') {
        const tournamentDeck = await database_1.prisma.tournamentDeck.findUnique({
            where: { id: tournamentDeckId },
            include: {
                cards: {
                    include: {
                        card: {
                            include: {
                                translations: true,
                                cardMarketPrices: true,
                            },
                        },
                    },
                },
                tournamentParticipant: {
                    include: {
                        tournament: true,
                    },
                },
            },
        });
        if (!tournamentDeck) {
            return null;
        }
        // Transform TournamentDeck to DeckWithCards format expected by frontend
        // We need to flatten the translations into the card object
        return {
            id: tournamentDeck.id,
            name: tournamentDeck.name,
            format: tournamentDeck.format,
            colors: tournamentDeck.colors,
            archetypes: [],
            isValid: tournamentDeck.isValid,
            isPublic: false,
            description: null,
            youtubeUrl: null,
            userId: tournamentDeck.tournamentParticipant?.userId || '',
            createdAt: tournamentDeck.createdAt,
            updatedAt: tournamentDeck.createdAt,
            cards: tournamentDeck.cards.map((tc) => {
                // Get translation in requested language (or English, or first available)
                const requestedTranslation = tc.card.translations?.find(t => t.language === language);
                const enTranslation = tc.card.translations?.find(t => t.language === 'en');
                const translation = requestedTranslation || enTranslation || tc.card.translations?.[0];
                return {
                    id: tc.id,
                    deckId: tournamentDeck.id,
                    cardId: tc.cardId,
                    quantity: tc.quantity,
                    isSideboard: tc.isSideboard,
                    card: {
                        ...tc.card,
                        // Flatten translation fields into card object
                        name: translation?.name || 'Unknown Card',
                        version: translation?.version || null,
                        fullName: translation?.fullName || '',
                        text: translation?.text || '',
                        flavorText: translation?.flavorText || null,
                        story: translation?.story || null,
                    },
                };
            }),
            deckCards: tournamentDeck.cards.map((tc) => {
                // Get translation in requested language (or English, or first available)
                const requestedTranslation = tc.card.translations?.find(t => t.language === language);
                const enTranslation = tc.card.translations?.find(t => t.language === 'en');
                const translation = requestedTranslation || enTranslation || tc.card.translations?.[0];
                return {
                    id: tc.id,
                    deckId: tournamentDeck.id,
                    cardId: tc.cardId,
                    quantity: tc.quantity,
                    isSideboard: tc.isSideboard,
                    card: {
                        ...tc.card,
                        // Flatten translation fields into card object
                        name: translation?.name || 'Unknown Card',
                        version: translation?.version || null,
                        fullName: translation?.fullName || '',
                        text: translation?.text || '',
                        flavorText: translation?.flavorText || null,
                        story: translation?.story || null,
                    },
                };
            }),
        };
    }
}
exports.DeckService = DeckService;
//# sourceMappingURL=DeckService.js.map