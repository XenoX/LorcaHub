import express from 'express';
import { authenticate } from '../middleware/auth';
import { requireModerator } from '../middleware/admin';
import { AdminUserService } from '../services/admin/AdminUserService';
import { AdminDeckService } from '../services/admin/AdminDeckService';
import { AdminAnalyticsService } from '../services/admin/AdminAnalyticsService';
import { AdminReportService } from '../services/admin/AdminReportService';
import type { AuthRequest } from '../middleware/auth';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const router = express.Router();

// All admin routes require authentication and moderator role
router.use(authenticate, requireModerator);

// ============================================
// USERS
// ============================================

/**
 * GET /api/admin/users
 * Get paginated list of users with optional filters
 */
router.get('/users', async (req: AuthRequest, res) => {
  try {
    const { search, role, page, limit } = req.query;

    const result = await AdminUserService.getAllUsers({
      search: search as string,
      role: role as 'USER' | 'MODERATOR' | 'ADMIN',
      page: page ? parseInt(page as string) : undefined,
      limit: limit ? parseInt(limit as string) : undefined,
    });

    res.json(result);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

/**
 * GET /api/admin/users/stats
 * Get global user statistics
 */
router.get('/users/stats', async (req: AuthRequest, res) => {
  try {
    const stats = await AdminUserService.getUserStats();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching user stats:', error);
    res.status(500).json({ error: 'Failed to fetch user stats' });
  }
});

/**
 * GET /api/admin/users/activity
 * Get user registration activity over time
 */
router.get('/users/activity', async (req: AuthRequest, res) => {
  try {
    const { days } = req.query;
    const activity = await AdminUserService.getUserActivity(
      days ? parseInt(days as string) : undefined
    );
    res.json(activity);
  } catch (error) {
    console.error('Error fetching user activity:', error);
    res.status(500).json({ error: 'Failed to fetch user activity' });
  }
});

/**
 * GET /api/admin/users/:id
 * Get detailed information about a specific user
 */
router.get('/users/:id', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const user = await AdminUserService.getUserById(id);
    res.json(user);
  } catch (error: any) {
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
router.get('/decks', async (req: AuthRequest, res) => {
  try {
    const { search, format, colors, isPublic, isOfficial, sortBy, sortOrder, page, limit } = req.query;

    const result = await AdminDeckService.getAllDecks({
      search: search as string,
      format: format as any,
      colors: colors ? (colors as string).split(',') : undefined,
      isPublic: isPublic === 'true' ? true : isPublic === 'false' ? false : undefined,
      isOfficial: isOfficial === 'true' ? true : isOfficial === 'false' ? false : undefined,
      sortBy: sortBy as 'createdAt' | 'sessions' | 'matches' | undefined,
      sortOrder: sortOrder as 'asc' | 'desc' | undefined,
      page: page ? parseInt(page as string) : undefined,
      limit: limit ? parseInt(limit as string) : undefined,
    });

    res.json(result);
  } catch (error) {
    console.error('Error fetching decks:', error);
    res.status(500).json({ error: 'Failed to fetch decks' });
  }
});

/**
 * GET /api/admin/decks/stats
 * Get global deck statistics
 */
router.get('/decks/stats', async (req: AuthRequest, res) => {
  try {
    const stats = await AdminDeckService.getDeckStats();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching deck stats:', error);
    res.status(500).json({ error: 'Failed to fetch deck stats' });
  }
});

/**
 * GET /api/admin/decks/most-liked
 * Get most liked decks
 */
router.get('/decks/most-liked', async (req: AuthRequest, res) => {
  try {
    const { limit } = req.query;
    const decks = await AdminDeckService.getMostLikedDecks(
      limit ? parseInt(limit as string) : undefined
    );
    res.json(decks);
  } catch (error) {
    console.error('Error fetching most liked decks:', error);
    res.status(500).json({ error: 'Failed to fetch most liked decks' });
  }
});

/**
 * GET /api/admin/decks/:id
 * Get detailed information about a specific deck
 */
router.get('/decks/:id', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const deck = await AdminDeckService.getDeckById(id);
    res.json(deck);
  } catch (error: any) {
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
router.get('/analytics', async (req: AuthRequest, res) => {
  try {
    const stats = await AdminAnalyticsService.getGlobalStats();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching analytics:', error);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

/**
 * GET /api/admin/analytics/user-growth
 * Get user registration growth over time
 */
router.get('/analytics/user-growth', async (req: AuthRequest, res) => {
  try {
    const { days } = req.query;
    const growth = await AdminAnalyticsService.getUserGrowth(
      days ? parseInt(days as string) : undefined
    );
    res.json(growth);
  } catch (error) {
    console.error('Error fetching user growth:', error);
    res.status(500).json({ error: 'Failed to fetch user growth' });
  }
});

/**
 * GET /api/admin/analytics/deck-growth
 * Get deck creation growth over time
 */
router.get('/analytics/deck-growth', async (req: AuthRequest, res) => {
  try {
    const { days } = req.query;
    const growth = await AdminAnalyticsService.getDeckGrowth(
      days ? parseInt(days as string) : undefined
    );
    res.json(growth);
  } catch (error) {
    console.error('Error fetching deck growth:', error);
    res.status(500).json({ error: 'Failed to fetch deck growth' });
  }
});

/**
 * GET /api/admin/analytics/popular-cards
 * Get most popular cards (used in decks)
 */
router.get('/analytics/popular-cards', async (req: AuthRequest, res) => {
  try {
    const { limit } = req.query;
    const cards = await AdminAnalyticsService.getPopularCards(
      limit ? parseInt(limit as string) : undefined
    );
    res.json(cards);
  } catch (error) {
    console.error('Error fetching popular cards:', error);
    res.status(500).json({ error: 'Failed to fetch popular cards' });
  }
});

/**
 * GET /api/admin/analytics/format-distribution
 * Get format distribution (INFINITY vs CORE)
 */
router.get('/analytics/format-distribution', async (req: AuthRequest, res) => {
  try {
    const distribution = await AdminAnalyticsService.getFormatDistribution();
    res.json(distribution);
  } catch (error) {
    console.error('Error fetching format distribution:', error);
    res.status(500).json({ error: 'Failed to fetch format distribution' });
  }
});

/**
 * GET /api/admin/analytics/color-distribution
 * Get color distribution in decks
 */
router.get('/analytics/color-distribution', async (req: AuthRequest, res) => {
  try {
    const distribution = await AdminAnalyticsService.getColorDistribution();
    res.json(distribution);
  } catch (error) {
    console.error('Error fetching color distribution:', error);
    res.status(500).json({ error: 'Failed to fetch color distribution' });
  }
});

/**
 * GET /api/admin/analytics/team-stats
 * Get team statistics
 */
router.get('/analytics/team-stats', async (req: AuthRequest, res) => {
  try {
    const stats = await AdminAnalyticsService.getTeamStats();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching team stats:', error);
    res.status(500).json({ error: 'Failed to fetch team stats' });
  }
});

/**
 * GET /api/admin/analytics/recent-activity
 * Get recent activity across the platform
 */
router.get('/analytics/recent-activity', async (req: AuthRequest, res) => {
  try {
    const { limit } = req.query;
    const activity = await AdminAnalyticsService.getRecentActivity(
      limit ? parseInt(limit as string) : undefined
    );
    res.json(activity);
  } catch (error) {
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
router.get('/tournaments', async (req: AuthRequest, res) => {
  try {
    const { query, format, playType, status, sortBy, sortOrder, limit, offset } = req.query;

    const filters: any = {};

    if (query) {
      filters.name = {
        contains: query as string,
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

    // Build orderBy clause
    let orderBy: any = { createdAt: 'desc' };
    if (sortBy === 'startDate') {
      orderBy = { startDate: sortOrder === 'asc' ? 'asc' : 'desc' };
    } else if (sortBy === 'createdAt') {
      orderBy = { createdAt: sortOrder === 'asc' ? 'asc' : 'desc' };
    }

    const [tournaments, total] = await Promise.all([
      prisma.tournament.findMany({
        where: filters,
        take: limit ? parseInt(limit as string) : 20,
        skip: offset ? parseInt(offset as string) : 0,
        orderBy,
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
  } catch (error) {
    console.error('Error fetching tournaments:', error);
    res.status(500).json({ error: 'Failed to fetch tournaments' });
  }
});

// ============================================
// REPORTS
// ============================================

/**
 * GET /api/admin/reports/stats
 * Récupère les statistiques des signalements
 */
router.get('/reports/stats', async (req: AuthRequest, res) => {
  try {
    const stats = await AdminReportService.getReportStats();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching report stats:', error);
    res.status(500).json({ error: 'Failed to fetch report stats' });
  }
});

/**
 * GET /api/admin/reports
 * Liste paginée des signalements avec filtres
 */
router.get('/reports', async (req: AuthRequest, res) => {
  try {
    const { status, type, search, startDate, endDate, page, limit } = req.query;

    const result = await AdminReportService.getReports({
      status: status as any,
      type: type as any,
      search: search as string,
      startDate: startDate ? new Date(startDate as string) : undefined,
      endDate: endDate ? new Date(endDate as string) : undefined,
      page: page ? parseInt(page as string) : undefined,
      limit: limit ? parseInt(limit as string) : undefined,
    });

    res.json(result);
  } catch (error) {
    console.error('Error fetching reports:', error);
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
});

/**
 * GET /api/admin/reports/:id
 * Récupère un signalement par son ID
 */
router.get('/reports/:id', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const report = await AdminReportService.getReportById(id);
    res.json(report);
  } catch (error: any) {
    console.error('Error fetching report:', error);
    res.status(error.message === 'Report not found' ? 404 : 500).json({
      error: error.message
    });
  }
});

/**
 * PUT /api/admin/reports/:id/resolve
 * Résoudre un signalement
 */
router.put('/reports/:id/resolve', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { note } = req.body;
    const userId = req.user!.id;

    const report = await AdminReportService.resolveReport(id, userId, note);
    res.json({
      message: 'Report resolved successfully',
      report,
    });
  } catch (error: any) {
    console.error('Error resolving report:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * PUT /api/admin/reports/:id/dismiss
 * Rejeter un signalement
 */
router.put('/reports/:id/dismiss', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { note } = req.body;
    const userId = req.user!.id;

    const report = await AdminReportService.dismissReport(id, userId, note);
    res.json({
      message: 'Report dismissed successfully',
      report,
    });
  } catch (error: any) {
    console.error('Error dismissing report:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * PUT /api/admin/reports/:id/under-review
 * Marquer un signalement comme en cours de révision
 */
router.put('/reports/:id/under-review', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const report = await AdminReportService.markUnderReview(id);
    res.json({
      message: 'Report marked as under review',
      report,
    });
  } catch (error: any) {
    console.error('Error marking report under review:', error);
    res.status(400).json({ error: error.message });
  }
});

export default router;
