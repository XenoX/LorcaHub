"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdminUserService = void 0;
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
class AdminUserService {
    /**
     * Get paginated list of users with filters
     */
    static async getAllUsers(filters = {}) {
        const { search, role, page = 1, limit = 50 } = filters;
        const skip = (page - 1) * limit;
        // Build where clause
        const where = {};
        if (search) {
            where.OR = [
                { username: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } },
                { discordUsername: { contains: search, mode: 'insensitive' } },
            ];
        }
        if (role) {
            where.role = role;
        }
        // Get users with counts
        const [users, total] = await Promise.all([
            prisma.user.findMany({
                where,
                select: {
                    id: true,
                    username: true,
                    email: true,
                    discordId: true,
                    discordUsername: true,
                    avatar: true,
                    role: true,
                    preferredLanguage: true,
                    isPublicCollection: true,
                    createdAt: true,
                    _count: {
                        select: {
                            decks: true,
                            deckLikes: true,
                            collection: true,
                            teamMemberships: true,
                        },
                    },
                },
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
            }),
            prisma.user.count({ where }),
        ]);
        return {
            users: users.map(user => ({
                ...user,
                displayName: user.username || user.discordUsername || 'User',
                stats: {
                    decksCount: user._count.decks,
                    likesCount: user._count.deckLikes,
                    collectionCount: user._count.collection,
                    teamsCount: user._count.teamMemberships,
                },
                _count: undefined,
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
     * Get detailed user information by ID
     */
    static async getUserById(userId) {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: {
                decks: {
                    select: {
                        id: true,
                        name: true,
                        format: true,
                        colors: true,
                        isPublic: true,
                        isOfficial: true,
                        createdAt: true,
                        _count: {
                            select: {
                                likes: true,
                            },
                        },
                    },
                    orderBy: { createdAt: 'desc' },
                    take: 10,
                },
                teamMemberships: {
                    include: {
                        team: {
                            select: {
                                id: true,
                                name: true,
                                tag: true,
                                tagNumber: true,
                            },
                        },
                    },
                },
                _count: {
                    select: {
                        decks: true,
                        deckLikes: true,
                        collection: true,
                        teamMemberships: true,
                    },
                },
            },
        });
        if (!user) {
            throw new Error('User not found');
        }
        return {
            ...user,
            displayName: user.username || user.discordUsername || 'User',
            stats: {
                decksCount: user._count.decks,
                likesCount: user._count.deckLikes,
                collectionCount: user._count.collection,
                teamsCount: user._count.teamMemberships,
            },
        };
    }
    /**
     * Get global user statistics
     */
    static async getUserStats() {
        const [totalUsers, totalAdmins, totalModerators, recentUsers, usersWithDecks, usersWithTeams,] = await Promise.all([
            prisma.user.count(),
            prisma.user.count({ where: { role: 'ADMIN' } }),
            prisma.user.count({ where: { role: 'MODERATOR' } }),
            prisma.user.count({
                where: {
                    createdAt: {
                        gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
                    },
                },
            }),
            prisma.user.count({
                where: {
                    decks: {
                        some: {},
                    },
                },
            }),
            prisma.user.count({
                where: {
                    teamMemberships: {
                        some: {},
                    },
                },
            }),
        ]);
        return {
            total: totalUsers,
            admins: totalAdmins,
            moderators: totalModerators,
            recentRegistrations: recentUsers,
            usersWithDecks,
            usersWithTeams,
        };
    }
    /**
     * Get recent user activity (registrations over time)
     */
    static async getUserActivity(days = 30) {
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
        const activityByDate = {};
        users.forEach(user => {
            const date = user.createdAt.toISOString().split('T')[0];
            activityByDate[date] = (activityByDate[date] || 0) + 1;
        });
        return Object.entries(activityByDate).map(([date, count]) => ({
            date,
            count,
        }));
    }
}
exports.AdminUserService = AdminUserService;
//# sourceMappingURL=AdminUserService.js.map