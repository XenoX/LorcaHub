"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const database_1 = require("../config/database");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Search users by username or discordUsername
router.get('/search', auth_1.authenticate, async (req, res) => {
    try {
        const { query } = req.query;
        if (!query || typeof query !== 'string' || query.length < 2) {
            return res.json([]);
        }
        const searchQuery = query.toLowerCase().trim();
        const users = await database_1.prisma.user.findMany({
            where: {
                OR: [
                    {
                        username: {
                            contains: searchQuery,
                            mode: 'insensitive',
                        },
                    },
                    {
                        discordUsername: {
                            contains: searchQuery,
                            mode: 'insensitive',
                        },
                    },
                ],
            },
            select: {
                id: true,
                username: true,
                discordUsername: true,
                avatar: true,
            },
            take: 10,
        });
        const results = users.map((user) => ({
            id: user.id,
            displayName: user.username || user.discordUsername || 'Unknown User',
            username: user.username,
            discordUsername: user.discordUsername,
            avatar: user.avatar,
        }));
        res.json(results);
    }
    catch (error) {
        console.error('Error searching users:', error);
        res.status(500).json({ error: 'Failed to search users' });
    }
});
// Get public user profile (must come before /:userId to avoid matching conflict)
router.get('/:userId/public-profile', async (req, res) => {
    try {
        const { userId } = req.params;
        const user = await database_1.prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                username: true,
                discordUsername: true,
                discordId: true,
                avatar: true,
                isPublicCollection: true,
                createdAt: true,
            },
        });
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        // Calculate displayName (same logic as AuthService)
        const displayName = user.username || user.discordUsername || 'Unknown User';
        // Determine auth provider
        const authProvider = user.discordId ? 'discord' : 'email';
        res.json({
            id: user.id,
            displayName,
            avatar: user.avatar,
            isPublicCollection: user.isPublicCollection,
            createdAt: user.createdAt,
            authProvider,
        });
    }
    catch (error) {
        console.error('Error fetching public user profile:', error);
        res.status(500).json({ error: 'Failed to fetch user profile' });
    }
});
// Get user by ID (for autocomplete)
router.get('/:userId', auth_1.authenticate, async (req, res) => {
    try {
        const { userId } = req.params;
        const user = await database_1.prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                username: true,
                discordUsername: true,
                avatar: true,
            },
        });
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        const result = {
            id: user.id,
            displayName: user.username || user.discordUsername || 'Unknown User',
            username: user.username,
            discordUsername: user.discordUsername,
            avatar: user.avatar,
        };
        res.json(result);
    }
    catch (error) {
        console.error('Error fetching user:', error);
        res.status(500).json({ error: 'Failed to fetch user' });
    }
});
// Get user personal data (GDPR - Right to data portability)
router.get('/me/personal-data', auth_1.authenticate, async (req, res) => {
    try {
        const userId = req.user.id;
        // Fetch all user data
        const user = await database_1.prisma.user.findUnique({
            where: { id: userId },
            include: {
                decks: {
                    include: {
                        deckCards: {
                            include: {
                                card: {
                                    select: {
                                        globalId: true,
                                        translations: {
                                            where: {
                                                language: 'en',
                                            },
                                            select: {
                                                name: true,
                                            },
                                            take: 1,
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
                collection: {
                    include: {
                        card: {
                            select: {
                                globalId: true,
                                translations: {
                                    where: {
                                        language: 'en',
                                    },
                                    select: {
                                        name: true,
                                    },
                                    take: 1,
                                },
                            },
                        },
                    },
                },
                deckLikes: {
                    include: {
                        deck: {
                            select: {
                                id: true,
                                name: true,
                            },
                        },
                    },
                },
                teamMemberships: {
                    include: {
                        team: {
                            select: {
                                id: true,
                                name: true,
                                tag: true,
                                tagNumber: true,
                                description: true,
                                location: true,
                                isRecruiting: true,
                                createdAt: true,
                                creatorId: true,
                            },
                        },
                    },
                },
            },
        });
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        // Format data for export
        const personalData = {
            // Account information
            account: {
                id: user.id,
                username: user.username,
                discordId: user.discordId,
                discordUsername: user.discordUsername,
                email: user.email,
                avatar: user.avatar,
                preferredLanguage: user.preferredLanguage,
                isPublicCollection: user.isPublicCollection,
                createdAt: user.createdAt,
                updatedAt: user.updatedAt,
            },
            // Decks created
            decks: user.decks.map((deck) => ({
                id: deck.id,
                name: deck.name,
                description: deck.description,
                colors: deck.colors,
                format: deck.format,
                isPublic: deck.isPublic,
                createdAt: deck.createdAt,
                updatedAt: deck.updatedAt,
                cards: deck.deckCards.map((dc) => ({
                    cardId: dc.card.globalId,
                    cardName: dc.card.translations[0]?.name || 'Unknown',
                    quantity: dc.quantity,
                })),
            })),
            // Collection
            collection: user.collection.map((uc) => ({
                cardId: uc.card.globalId,
                cardName: uc.card.translations[0]?.name || 'Unknown',
                quantity: uc.quantity,
                foilQuantity: uc.foilQuantity,
                addedAt: uc.createdAt,
                updatedAt: uc.updatedAt,
            })),
            // Liked decks
            likedDecks: user.deckLikes.map((like) => ({
                deckId: like.deck.id,
                deckName: like.deck.name,
                likedAt: like.createdAt,
            })),
            // Teams
            teams: user.teamMemberships.map((membership) => ({
                id: membership.team.id,
                name: membership.team.name,
                tag: membership.team.tag,
                tagNumber: membership.team.tagNumber,
                description: membership.team.description,
                location: membership.team.location,
                isRecruiting: membership.team.isRecruiting,
                isCreator: membership.team.creatorId === userId,
                joinedAt: membership.joinedAt,
                teamCreatedAt: membership.team.createdAt,
            })),
            // Export metadata
            exportedAt: new Date().toISOString(),
            exportVersion: '1.1',
        };
        res.json(personalData);
    }
    catch (error) {
        console.error('Error exporting personal data:', error);
        res.status(500).json({ error: 'Failed to export personal data' });
    }
});
// Delete user account (GDPR - Right to erasure)
router.delete('/me', auth_1.authenticate, async (req, res) => {
    try {
        const userId = req.user.id;
        // Delete user data in transaction
        await database_1.prisma.$transaction(async (tx) => {
            // Delete deck likes
            await tx.deckLike.deleteMany({
                where: { userId },
            });
            // Delete user collection
            await tx.userCardCollection.deleteMany({
                where: { userId },
            });
            // Delete deck cards for user's decks
            const userDecks = await tx.deck.findMany({
                where: { userId },
                select: { id: true },
            });
            const deckIds = userDecks.map((deck) => deck.id);
            if (deckIds.length > 0) {
                await tx.deckCard.deleteMany({
                    where: { deckId: { in: deckIds } },
                });
                // Delete likes on user's decks
                await tx.deckLike.deleteMany({
                    where: { deckId: { in: deckIds } },
                });
            }
            // Delete user decks
            await tx.deck.deleteMany({
                where: { userId },
            });
            // Delete user rankings
            await tx.userRanking.deleteMany({
                where: { userId },
            });
            // Finally, delete the user account
            await tx.user.delete({
                where: { id: userId },
            });
        });
        res.json({ message: 'Account deleted successfully' });
    }
    catch (error) {
        console.error('Error deleting account:', error);
        res.status(500).json({ error: 'Failed to delete account' });
    }
});
exports.default = router;
//# sourceMappingURL=users.routes.js.map