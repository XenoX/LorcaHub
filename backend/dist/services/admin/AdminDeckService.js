"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdminDeckService = void 0;
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
class AdminDeckService {
    /**
     * Get paginated list of decks with filters
     */
    static async getAllDecks(filters = {}) {
        const { search, format, colors, isPublic, isOfficial, page = 1, limit = 50 } = filters;
        const skip = (page - 1) * limit;
        // Build where clause
        const where = {};
        if (search) {
            where.OR = [
                { name: { contains: search, mode: 'insensitive' } },
                {
                    user: {
                        OR: [
                            { username: { contains: search, mode: 'insensitive' } },
                            { discordUsername: { contains: search, mode: 'insensitive' } },
                        ],
                    },
                },
            ];
        }
        if (format) {
            where.format = format;
        }
        if (colors && colors.length > 0) {
            where.colors = { hasSome: colors };
        }
        if (isPublic !== undefined) {
            where.isPublic = isPublic;
        }
        if (isOfficial !== undefined) {
            where.isOfficial = isOfficial;
        }
        // Get decks with counts
        const [decks, total] = await Promise.all([
            prisma.deck.findMany({
                where,
                select: {
                    id: true,
                    name: true,
                    description: true,
                    format: true,
                    colors: true,
                    archetypes: true,
                    isPublic: true,
                    isOfficial: true,
                    createdAt: true,
                    updatedAt: true,
                    user: {
                        select: {
                            id: true,
                            username: true,
                            discordUsername: true,
                            avatar: true,
                        },
                    },
                    _count: {
                        select: {
                            likes: true,
                            deckCards: true,
                        },
                    },
                },
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
            }),
            prisma.deck.count({ where }),
        ]);
        return {
            decks: decks.map(deck => ({
                ...deck,
                authorDisplayName: deck.user.username || deck.user.discordUsername || 'User',
                stats: {
                    likesCount: deck._count.likes,
                    cardsCount: deck._count.deckCards,
                },
                _count: undefined,
                user: undefined,
            })),
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        };
    }
    /**
     * Get detailed deck information by ID
     */
    static async getDeckById(deckId) {
        const deck = await prisma.deck.findUnique({
            where: { id: deckId },
            include: {
                user: {
                    select: {
                        id: true,
                        username: true,
                        email: true,
                        discordUsername: true,
                        avatar: true,
                        role: true,
                    },
                },
                deckCards: {
                    include: {
                        card: {
                            include: {
                                translations: {
                                    where: { language: 'en' },
                                },
                            },
                        },
                    },
                },
                likes: {
                    select: {
                        userId: true,
                        createdAt: true,
                    },
                    take: 10,
                    orderBy: { createdAt: 'desc' },
                },
                _count: {
                    select: {
                        likes: true,
                        deckCards: true,
                    },
                },
            },
        });
        if (!deck) {
            throw new Error('Deck not found');
        }
        return {
            ...deck,
            authorDisplayName: deck.user.username || deck.user.discordUsername || 'User',
            stats: {
                likesCount: deck._count.likes,
                cardsCount: deck._count.deckCards,
            },
        };
    }
    /**
     * Get global deck statistics
     */
    static async getDeckStats() {
        const [totalDecks, publicDecks, officialDecks, infinityDecks, coreDecks, recentDecks, totalLikes,] = await Promise.all([
            prisma.deck.count(),
            prisma.deck.count({ where: { isPublic: true } }),
            prisma.deck.count({ where: { isOfficial: true } }),
            prisma.deck.count({ where: { format: 'INFINITY' } }),
            prisma.deck.count({ where: { format: 'CORE' } }),
            prisma.deck.count({
                where: {
                    createdAt: {
                        gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
                    },
                },
            }),
            prisma.deckLike.count(),
        ]);
        return {
            total: totalDecks,
            public: publicDecks,
            official: officialDecks,
            infinity: infinityDecks,
            core: coreDecks,
            recentlyCreated: recentDecks,
            totalLikes,
        };
    }
    /**
     * Get most liked decks
     */
    static async getMostLikedDecks(limit = 10) {
        const decks = await prisma.deck.findMany({
            where: { isPublic: true },
            select: {
                id: true,
                name: true,
                format: true,
                colors: true,
                isOfficial: true,
                user: {
                    select: {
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
            orderBy: {
                likes: {
                    _count: 'desc',
                },
            },
            take: limit,
        });
        return decks.map(deck => ({
            ...deck,
            authorDisplayName: deck.user.username || deck.user.discordUsername || 'User',
            likesCount: deck._count.likes,
            _count: undefined,
            user: undefined,
        }));
    }
}
exports.AdminDeckService = AdminDeckService;
//# sourceMappingURL=AdminDeckService.js.map