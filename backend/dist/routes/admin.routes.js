"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const auth_1 = require("../middleware/auth");
const admin_1 = require("../middleware/admin");
const AdminUserService_1 = require("../services/admin/AdminUserService");
const AdminDeckService_1 = require("../services/admin/AdminDeckService");
const AdminAnalyticsService_1 = require("../services/admin/AdminAnalyticsService");
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
const router = express_1.default.Router();
// All admin routes require authentication and moderator role
router.use(auth_1.authenticate, admin_1.requireModerator);
// ============================================
// USERS
// ============================================
/**
 * GET /api/admin/users
 * Get paginated list of users with optional filters
 */
router.get('/users', async (req, res) => {
    try {
        const { search, role, page, limit } = req.query;
        const result = await AdminUserService_1.AdminUserService.getAllUsers({
            search: search,
            role: role,
            page: page ? parseInt(page) : undefined,
            limit: limit ? parseInt(limit) : undefined,
        });
        res.json(result);
    }
    catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({ error: 'Failed to fetch users' });
    }
});
/**
 * GET /api/admin/users/stats
 * Get global user statistics
 */
router.get('/users/stats', async (req, res) => {
    try {
        const stats = await AdminUserService_1.AdminUserService.getUserStats();
        res.json(stats);
    }
    catch (error) {
        console.error('Error fetching user stats:', error);
        res.status(500).json({ error: 'Failed to fetch user stats' });
    }
});
/**
 * GET /api/admin/users/activity
 * Get user registration activity over time
 */
router.get('/users/activity', async (req, res) => {
    try {
        const { days } = req.query;
        const activity = await AdminUserService_1.AdminUserService.getUserActivity(days ? parseInt(days) : undefined);
        res.json(activity);
    }
    catch (error) {
        console.error('Error fetching user activity:', error);
        res.status(500).json({ error: 'Failed to fetch user activity' });
    }
});
/**
 * GET /api/admin/users/:id
 * Get detailed information about a specific user
 */
router.get('/users/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const user = await AdminUserService_1.AdminUserService.getUserById(id);
        res.json(user);
    }
    catch (error) {
        console.error('Error fetching user:', error);
        if (error.message === 'User not found') {
            return res.status(404).json({ error: 'User not found' });
        }
        res.status(500).json({ error: 'Failed to fetch user' });
    }
});
// ============================================
// DECKS
// ============================================
/**
 * GET /api/admin/decks
 * Get paginated list of decks with optional filters
 */
router.get('/decks', async (req, res) => {
    try {
        const { search, format, colors, isPublic, isOfficial, page, limit } = req.query;
        const result = await AdminDeckService_1.AdminDeckService.getAllDecks({
            search: search,
            format: format,
            colors: colors ? colors.split(',') : undefined,
            isPublic: isPublic === 'true' ? true : isPublic === 'false' ? false : undefined,
            isOfficial: isOfficial === 'true' ? true : isOfficial === 'false' ? false : undefined,
            page: page ? parseInt(page) : undefined,
            limit: limit ? parseInt(limit) : undefined,
        });
        res.json(result);
    }
    catch (error) {
        console.error('Error fetching decks:', error);
        res.status(500).json({ error: 'Failed to fetch decks' });
    }
});
/**
 * GET /api/admin/decks/stats
 * Get global deck statistics
 */
router.get('/decks/stats', async (req, res) => {
    try {
        const stats = await AdminDeckService_1.AdminDeckService.getDeckStats();
        res.json(stats);
    }
    catch (error) {
        console.error('Error fetching deck stats:', error);
        res.status(500).json({ error: 'Failed to fetch deck stats' });
    }
});
/**
 * GET /api/admin/decks/most-liked
 * Get most liked decks
 */
router.get('/decks/most-liked', async (req, res) => {
    try {
        const { limit } = req.query;
        const decks = await AdminDeckService_1.AdminDeckService.getMostLikedDecks(limit ? parseInt(limit) : undefined);
        res.json(decks);
    }
    catch (error) {
        console.error('Error fetching most liked decks:', error);
        res.status(500).json({ error: 'Failed to fetch most liked decks' });
    }
});
/**
 * GET /api/admin/decks/:id
 * Get detailed information about a specific deck
 */
router.get('/decks/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const deck = await AdminDeckService_1.AdminDeckService.getDeckById(id);
        res.json(deck);
    }
    catch (error) {
        console.error('Error fetching deck:', error);
        if (error.message === 'Deck not found') {
            return res.status(404).json({ error: 'Deck not found' });
        }
        res.status(500).json({ error: 'Failed to fetch deck' });
    }
});
// ============================================
// ANALYTICS
// ============================================
/**
 * GET /api/admin/analytics
 * Get global statistics for admin dashboard
 */
router.get('/analytics', async (req, res) => {
    try {
        const stats = await AdminAnalyticsService_1.AdminAnalyticsService.getGlobalStats();
        res.json(stats);
    }
    catch (error) {
        console.error('Error fetching analytics:', error);
        res.status(500).json({ error: 'Failed to fetch analytics' });
    }
});
/**
 * GET /api/admin/analytics/user-growth
 * Get user registration growth over time
 */
router.get('/analytics/user-growth', async (req, res) => {
    try {
        const { days } = req.query;
        const growth = await AdminAnalyticsService_1.AdminAnalyticsService.getUserGrowth(days ? parseInt(days) : undefined);
        res.json(growth);
    }
    catch (error) {
        console.error('Error fetching user growth:', error);
        res.status(500).json({ error: 'Failed to fetch user growth' });
    }
});
/**
 * GET /api/admin/analytics/deck-growth
 * Get deck creation growth over time
 */
router.get('/analytics/deck-growth', async (req, res) => {
    try {
        const { days } = req.query;
        const growth = await AdminAnalyticsService_1.AdminAnalyticsService.getDeckGrowth(days ? parseInt(days) : undefined);
        res.json(growth);
    }
    catch (error) {
        console.error('Error fetching deck growth:', error);
        res.status(500).json({ error: 'Failed to fetch deck growth' });
    }
});
/**
 * GET /api/admin/analytics/popular-cards
 * Get most popular cards (used in decks)
 */
router.get('/analytics/popular-cards', async (req, res) => {
    try {
        const { limit } = req.query;
        const cards = await AdminAnalyticsService_1.AdminAnalyticsService.getPopularCards(limit ? parseInt(limit) : undefined);
        res.json(cards);
    }
    catch (error) {
        console.error('Error fetching popular cards:', error);
        res.status(500).json({ error: 'Failed to fetch popular cards' });
    }
});
/**
 * GET /api/admin/analytics/format-distribution
 * Get format distribution (INFINITY vs CORE)
 */
router.get('/analytics/format-distribution', async (req, res) => {
    try {
        const distribution = await AdminAnalyticsService_1.AdminAnalyticsService.getFormatDistribution();
        res.json(distribution);
    }
    catch (error) {
        console.error('Error fetching format distribution:', error);
        res.status(500).json({ error: 'Failed to fetch format distribution' });
    }
});
/**
 * GET /api/admin/analytics/color-distribution
 * Get color distribution in decks
 */
router.get('/analytics/color-distribution', async (req, res) => {
    try {
        const distribution = await AdminAnalyticsService_1.AdminAnalyticsService.getColorDistribution();
        res.json(distribution);
    }
    catch (error) {
        console.error('Error fetching color distribution:', error);
        res.status(500).json({ error: 'Failed to fetch color distribution' });
    }
});
/**
 * GET /api/admin/analytics/team-stats
 * Get team statistics
 */
router.get('/analytics/team-stats', async (req, res) => {
    try {
        const stats = await AdminAnalyticsService_1.AdminAnalyticsService.getTeamStats();
        res.json(stats);
    }
    catch (error) {
        console.error('Error fetching team stats:', error);
        res.status(500).json({ error: 'Failed to fetch team stats' });
    }
});
/**
 * GET /api/admin/analytics/recent-activity
 * Get recent activity across the platform
 */
router.get('/analytics/recent-activity', async (req, res) => {
    try {
        const { limit } = req.query;
        const activity = await AdminAnalyticsService_1.AdminAnalyticsService.getRecentActivity(limit ? parseInt(limit) : undefined);
        res.json(activity);
    }
    catch (error) {
        console.error('Error fetching recent activity:', error);
        res.status(500).json({ error: 'Failed to fetch recent activity' });
    }
});
// ============================================
// TOURNAMENTS
// ============================================
/**
 * GET /api/admin/tournaments
 * Get all tournaments without filters (admin only)
 */
router.get('/tournaments', async (req, res) => {
    try {
        const { query, format, playType, status, limit, offset } = req.query;
        const filters = {};
        if (query) {
            filters.name = {
                contains: query,
                mode: 'insensitive',
            };
        }
        if (format) {
            filters.format = format;
        }
        if (playType) {
            filters.playType = playType;
        }
        if (status) {
            filters.status = status;
        }
        const [tournaments, total] = await Promise.all([
            prisma.tournament.findMany({
                where: filters,
                take: limit ? parseInt(limit) : 20,
                skip: offset ? parseInt(offset) : 0,
                orderBy: { createdAt: 'desc' },
                include: {
                    creator: {
                        select: {
                            id: true,
                            username: true,
                            discordUsername: true,
                            avatar: true,
                        },
                    },
                    _count: {
                        select: {
                            participants: {
                                where: {
                                    role: 'PLAYER',
                                    status: 'APPROVED',
                                },
                            },
                        },
                    },
                },
            }),
            prisma.tournament.count({ where: filters }),
        ]);
        // Map to include approvedPlayers count
        const result = tournaments.map((tournament) => ({
            ...tournament,
            approvedPlayers: tournament._count.participants,
        }));
        res.json({ tournaments: result, total });
    }
    catch (error) {
        console.error('Error fetching tournaments:', error);
        res.status(500).json({ error: 'Failed to fetch tournaments' });
    }
});
exports.default = router;
//# sourceMappingURL=admin.routes.js.map