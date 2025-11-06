"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdminAnalyticsService = void 0;
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
class AdminAnalyticsService {
    /**
     * Get global statistics for admin dashboard
     */
    static async getGlobalStats() {
        const [totalUsers, totalDecks, totalTeams, totalTournaments, totalCards, totalLikes, recentUsers, recentDecks, recentTeams, recentTournaments,] = await Promise.all([
            // User stats
            prisma.user.count(),
            // Deck stats
            prisma.deck.count(),
            // Team stats
            prisma.team.count(),
            // Tournament stats
            prisma.tournament.count(),
            // Card stats
            prisma.card.count(),
            // Total likes
            prisma.deckLike.count(),
            // Recent activity (last 7 days)
            prisma.user.count({
                where: {
                    createdAt: {
                        gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
                    },
                },
            }),
            prisma.deck.count({
                where: {
                    createdAt: {
                        gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
                    },
                },
            }),
            prisma.team.count({
                where: {
                    createdAt: {
                        gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
                    },
                },
            }),
            prisma.tournament.count({
                where: {
                    createdAt: {
                        gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
                    },
                },
            }),
        ]);
        return {
            overview: {
                totalUsers,
                totalDecks,
                totalTeams,
                totalTournaments,
                totalCards,
                totalLikes,
            },
            recentActivity: {
                newUsersLast7Days: recentUsers,
                newDecksLast7Days: recentDecks,
                newTeamsLast7Days: recentTeams,
                newTournamentsLast7Days: recentTournaments,
            },
        };
    }
    /**
     * Get user growth over time
     */
    static async getUserGrowth(days = 30) {
        const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
        const users = await prisma.user.findMany({
            where: {
                createdAt: {
                    gte: startDate,
                },
            },
            select: {
                createdAt: true,
            },
            orderBy: {
                createdAt: 'asc',
            },
        });
        // Group by date
        const growthByDate = {};
        users.forEach(user => {
            const date = user.createdAt.toISOString().split('T')[0];
            growthByDate[date] = (growthByDate[date] || 0) + 1;
        });
        return Object.entries(growthByDate).map(([date, count]) => ({
            date,
            count,
        }));
    }
    /**
     * Get deck creation over time
     */
    static async getDeckGrowth(days = 30) {
        const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
        const decks = await prisma.deck.findMany({
            where: {
                createdAt: {
                    gte: startDate,
                },
            },
            select: {
                createdAt: true,
            },
            orderBy: {
                createdAt: 'asc',
            },
        });
        // Group by date
        const growthByDate = {};
        decks.forEach(deck => {
            const date = deck.createdAt.toISOString().split('T')[0];
            growthByDate[date] = (growthByDate[date] || 0) + 1;
        });
        return Object.entries(growthByDate).map(([date, count]) => ({
            date,
            count,
        }));
    }
    /**
     * Get most popular cards (used in decks)
     */
    static async getPopularCards(limit = 10) {
        const cards = await prisma.deckCard.groupBy({
            by: ['cardId'],
            _count: {
                deckId: true,
            },
            orderBy: {
                _count: {
                    deckId: 'desc',
                },
            },
            take: limit,
        });
        // Get card details
        const cardIds = cards.map(c => c.cardId);
        const cardDetails = await prisma.card.findMany({
            where: {
                id: {
                    in: cardIds,
                },
            },
            include: {
                translations: {
                    where: { language: 'en' },
                },
            },
        });
        // Map cards with their usage count
        return cards.map(card => {
            const details = cardDetails.find(c => c.id === card.cardId);
            const translation = details?.translations[0];
            return {
                cardId: card.cardId,
                name: translation?.name || 'Unknown',
                imageUrl: details?.imageUrl,
                usageCount: card._count.deckId,
                setCode: details?.setCode,
                number: details?.number,
                rarity: details?.rarity,
                colors: details?.colors,
            };
        });
    }
    /**
     * Get format distribution
     */
    static async getFormatDistribution() {
        const [infinityCount, coreCount] = await Promise.all([
            prisma.deck.count({ where: { format: 'INFINITY' } }),
            prisma.deck.count({ where: { format: 'CORE' } }),
        ]);
        return {
            INFINITY: infinityCount,
            CORE: coreCount,
        };
    }
    /**
     * Get color distribution in decks
     */
    static async getColorDistribution() {
        const decks = await prisma.deck.findMany({
            select: {
                colors: true,
            },
        });
        const colorCount = {};
        decks.forEach(deck => {
            deck.colors.forEach(color => {
                colorCount[color] = (colorCount[color] || 0) + 1;
            });
        });
        return Object.entries(colorCount)
            .map(([color, count]) => ({ color, count }))
            .sort((a, b) => b.count - a.count);
    }
    /**
     * Get team statistics
     */
    static async getTeamStats() {
        const [totalTeams, totalMembers, averageTeamSize] = await Promise.all([
            prisma.team.count(),
            prisma.teamMember.count(),
            prisma.teamMember.groupBy({
                by: ['teamId'],
                _count: {
                    userId: true,
                },
            }).then(teams => {
                if (teams.length === 0)
                    return 0;
                const total = teams.reduce((sum, team) => sum + team._count.userId, 0);
                return Math.round((total / teams.length) * 10) / 10; // Round to 1 decimal
            }),
        ]);
        return {
            totalTeams,
            totalMembers,
            averageTeamSize,
        };
    }
    /**
     * Get recent activity log
     */
    static async getRecentActivity(limit = 20) {
        const itemsPerType = Math.ceil(limit / 4);
        const [recentUsers, recentDecks, recentTeams, recentTournaments] = await Promise.all([
            prisma.user.findMany({
                take: itemsPerType,
                orderBy: { createdAt: 'desc' },
                select: {
                    id: true,
                    username: true,
                    discordUsername: true,
                    createdAt: true,
                },
            }),
            prisma.deck.findMany({
                take: itemsPerType,
                orderBy: { createdAt: 'desc' },
                select: {
                    id: true,
                    name: true,
                    createdAt: true,
                    user: {
                        select: {
                            username: true,
                            discordUsername: true,
                        },
                    },
                },
            }),
            prisma.team.findMany({
                take: itemsPerType,
                orderBy: { createdAt: 'desc' },
                select: {
                    id: true,
                    name: true,
                    tag: true,
                    createdAt: true,
                },
            }),
            prisma.tournament.findMany({
                take: itemsPerType,
                orderBy: { createdAt: 'desc' },
                select: {
                    id: true,
                    name: true,
                    createdAt: true,
                    creator: {
                        select: {
                            username: true,
                            discordUsername: true,
                        },
                    },
                },
            }),
        ]);
        // Combine and sort all activities
        const activities = [
            ...recentUsers.map(user => ({
                type: 'user_created',
                id: user.id,
                description: `New user: ${user.username || user.discordUsername || 'User'}`,
                timestamp: user.createdAt,
            })),
            ...recentDecks.map(deck => ({
                type: 'deck_created',
                id: deck.id,
                description: `New deck: "${deck.name}" by ${deck.user.username || deck.user.discordUsername || 'User'}`,
                timestamp: deck.createdAt,
            })),
            ...recentTeams.map(team => ({
                type: 'team_created',
                id: team.id,
                description: `New team: ${team.name} [${team.tag}]`,
                timestamp: team.createdAt,
            })),
            ...recentTournaments.map(tournament => ({
                type: 'tournament_created',
                id: tournament.id,
                description: `New tournament: "${tournament.name}" by ${tournament.creator.username || tournament.creator.discordUsername || 'User'}`,
                timestamp: tournament.createdAt,
            })),
        ];
        return activities
            .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
            .slice(0, limit);
    }
}
exports.AdminAnalyticsService = AdminAnalyticsService;
//# sourceMappingURL=AdminAnalyticsService.js.map