import express from 'express';
import { authenticate } from '../middleware/auth';
import { requireModerator, requireAdmin } from '../middleware/admin';
import { AdminUserService } from '../services/admin/AdminUserService';
import { AdminDeckService } from '../services/admin/AdminDeckService';
import { AdminCardService, CardStillReferencedError } from '../services/admin/AdminCardService';
import { AdminErrataService, InvalidCardIdsError } from '../services/admin/AdminErrataService';
import { AdminAnalyticsService } from '../services/admin/AdminAnalyticsService';
import { AdminDuelService } from '../services/admin/AdminDuelService';
import { AdminReportService } from '../services/admin/AdminReportService';
import { AdminCardMarketUrlService } from '../services/admin/AdminCardMarketUrlService';
import { CardCacheService } from '../services/cards/CardCacheService';
import { CardPriceCacheService } from '../services/cards/CardPriceCacheService';
import { ReferenceDataCacheService } from '../services/cards/ReferenceDataCacheService';
import { PopularCardsService } from '../services/cards/PopularCardsService';
import { CollectionService } from '../services/collection/CollectionService';
import { DuelCleanupService } from '../services/duel/DuelCleanupService';
import { UpdateSocketService } from '../services/update/UpdateSocketService';
import { StatisticsService } from '../services/statistics/StatisticsService';
import type { AuthRequest } from '../middleware/auth';
import { PrismaClient } from '@prisma/client';
import { loreCounterRoomStore } from '../services/loreCounter/LoreCounterRoomStore';
import { getSocketInstance } from '../config/socketInstance';
import { env } from '../config/env';
import { normalizeCardMarketUrl } from '../utils/cardDataNormalizers';
import { resolveProductId, fetchPricesForProduct } from '../services/cardmarket/CardMarketJSONService';
import { Prisma, CardType, CardRarity, ErrataTextType } from '@prisma/client';
import { z } from 'zod';
import { upload } from '../config/multer';

const isDev = env.NODE_ENV === 'development';

const prisma = new PrismaClient();

const router = express.Router();

// ============================================
// LORE COUNTER (Development only, local access only, no auth required)
// These routes MUST be defined BEFORE the auth middleware
// ============================================

/**
 * Middleware to check if request is from localhost and in dev mode
 */
const devLocalOnly = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (!isDev) {
    return res.status(404).json({ error: 'Not found' });
  }

  const ip = req.ip || req.connection.remoteAddress || '';
  const isLocal = ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1' || ip === 'localhost';

  if (!isLocal) {
    return res.status(403).json({ error: 'This endpoint is only accessible from localhost' });
  }
  next();
};

/**
 * GET /api/admin/lore-counter/rooms
 * Get all active lore counter rooms (local only)
 */
router.get('/lore-counter/rooms', devLocalOnly, async (req: express.Request, res) => {
  try {
    const stats = loreCounterRoomStore.getStats();
    const rooms: any[] = [];

    const allRooms = (loreCounterRoomStore as any).rooms as Map<string, any>;

    for (const [roomId, room] of allRooms.entries()) {
      rooms.push({
        id: roomId,
        createdAt: room.createdAt,
        lastActivityAt: room.lastActivityAt,
        creatorSocketId: room.creatorSocketId,
        participantCount: room.participants.size,
        participants: Array.from(room.participants.values()).map((p: any) => ({
          socketId: p.socketId,
          role: p.role,
          displayName: p.displayName,
          joinedAt: p.joinedAt,
        })),
        state: {
          player1: room.state.player1,
          player2: room.state.player2,
        },
      });
    }

    res.json({
      stats,
      rooms,
    });
  } catch (error) {
    console.error('Error fetching lore counter rooms:', error);
    res.status(500).json({ error: 'Failed to fetch lore counter rooms' });
  }
});

/**
 * GET /api/admin/lore-counter/rooms/:roomId
 * Get details of a specific lore counter room (local only)
 */
router.get('/lore-counter/rooms/:roomId', devLocalOnly, async (req: express.Request, res) => {
  try {
    const { roomId } = req.params;
    const room = await loreCounterRoomStore.getRoom(roomId);

    if (!room) {
      return res.status(404).json({ error: 'Room not found' });
    }

    const serialized = loreCounterRoomStore.serializeRoomForClient(room);
    res.json({
      ...serialized,
      createdAt: room.createdAt,
      lastActivityAt: room.lastActivityAt,
    });
  } catch (error) {
    console.error('Error fetching lore counter room:', error);
    res.status(500).json({ error: 'Failed to fetch lore counter room' });
  }
});

/**
 * POST /api/admin/lore-counter/rooms/:roomId/kick
 * Kick a user from a lore counter room (local only)
 */
router.post('/lore-counter/rooms/:roomId/kick', devLocalOnly, async (req: express.Request, res) => {
  try {
    const { roomId } = req.params;
    const { displayName, socketId } = req.body;

    if (!displayName && !socketId) {
      return res.status(400).json({ error: 'Either displayName or socketId is required' });
    }

    const room = await loreCounterRoomStore.getRoom(roomId);
    if (!room) {
      return res.status(404).json({ error: 'Room not found' });
    }

    let participantToKick: any = null;
    let participantSocketId: string | null = null;

    for (const [sid, participant] of room.participants.entries()) {
      if (socketId && sid === socketId) {
        participantToKick = participant;
        participantSocketId = sid;
        break;
      }
      if (displayName && participant.displayName === displayName) {
        participantToKick = participant;
        participantSocketId = sid;
        break;
      }
    }

    if (!participantToKick || !participantSocketId) {
      return res.status(404).json({ error: 'Participant not found in room' });
    }

    const io = getSocketInstance();
    const loreCounterNamespace = io.of('/lore-counter');

    const roomDeleted = loreCounterRoomStore.leaveRoom(roomId, participantSocketId);

    loreCounterNamespace.to(participantSocketId).emit('loreCounter:kicked', {
      reason: 'Kicked by administrator',
    });

    const kickedSocket = loreCounterNamespace.sockets.get(participantSocketId);
    if (kickedSocket) {
      kickedSocket.leave(`loreCounter:${roomId}`);
    }

    if (!roomDeleted) {
      loreCounterNamespace.to(`loreCounter:${roomId}`).emit('loreCounter:participantLeft', {
        socketId: participantSocketId,
        role: participantToKick.role,
        displayName: participantToKick.displayName,
      });
    }

    console.log(`[Admin] Kicked ${participantToKick.displayName} from room ${roomId}`);

    res.json({
      message: `Successfully kicked ${participantToKick.displayName} from room ${roomId}`,
      roomDeleted,
      kickedParticipant: {
        displayName: participantToKick.displayName,
        role: participantToKick.role,
      },
    });
  } catch (error) {
    console.error('Error kicking user from lore counter room:', error);
    res.status(500).json({ error: 'Failed to kick user from room' });
  }
});

/**
 * POST /api/admin/lore-counter/rooms/:roomId/disconnect
 * Force disconnect a user from a room (simulates network disconnection for testing auto-reconnect)
 */
router.post('/lore-counter/rooms/:roomId/disconnect', devLocalOnly, async (req: express.Request, res) => {
  try {
    const { roomId } = req.params;
    const { displayName, socketId } = req.body;

    if (!displayName && !socketId) {
      return res.status(400).json({ error: 'Either displayName or socketId is required' });
    }

    const room = await loreCounterRoomStore.getRoom(roomId);
    if (!room) {
      return res.status(404).json({ error: 'Room not found' });
    }

    let participantToDisconnect: any = null;
    let participantSocketId: string | null = null;

    for (const [sid, participant] of room.participants.entries()) {
      if (socketId && sid === socketId) {
        participantToDisconnect = participant;
        participantSocketId = sid;
        break;
      }
      if (displayName && participant.displayName === displayName) {
        participantToDisconnect = participant;
        participantSocketId = sid;
        break;
      }
    }

    if (!participantToDisconnect || !participantSocketId) {
      return res.status(404).json({ error: 'Participant not found in room' });
    }

    const io = getSocketInstance();
    const loreCounterNamespace = io.of('/lore-counter');

    // Force disconnect the socket (this will trigger auto-reconnect on client)
    const socketToDisconnect = loreCounterNamespace.sockets.get(participantSocketId);
    if (socketToDisconnect) {
      socketToDisconnect.disconnect(true);
    }

    console.log(`[Admin] Force disconnected ${participantToDisconnect.displayName} from room ${roomId} (testing reconnect)`);

    res.json({
      message: `Successfully disconnected ${participantToDisconnect.displayName} from room ${roomId}`,
      participant: {
        displayName: participantToDisconnect.displayName,
        role: participantToDisconnect.role,
      },
    });
  } catch (error) {
    console.error('Error disconnecting user from lore counter room:', error);
    res.status(500).json({ error: 'Failed to disconnect user from room' });
  }
});

/**
 * DELETE /api/admin/lore-counter/rooms/:roomId
 * Close/delete a lore counter room (local only)
 */
router.delete('/lore-counter/rooms/:roomId', devLocalOnly, async (req: express.Request, res) => {
  try {
    const { roomId } = req.params;

    const room = await loreCounterRoomStore.getRoom(roomId);
    if (!room) {
      return res.status(404).json({ error: 'Room not found' });
    }

    const io = getSocketInstance();
    const loreCounterNamespace = io.of('/lore-counter');

    loreCounterNamespace.to(`loreCounter:${roomId}`).emit('loreCounter:roomClosed', {
      closedBy: 'Administrator',
    });

    loreCounterNamespace.in(`loreCounter:${roomId}`).socketsLeave(`loreCounter:${roomId}`);

    await loreCounterRoomStore.deleteRoom(roomId);

    console.log(`[Admin] Closed room ${roomId}`);

    res.json({
      message: `Successfully closed room ${roomId}`,
    });
  } catch (error) {
    console.error('Error closing lore counter room:', error);
    res.status(500).json({ error: 'Failed to close room' });
  }
});

// ============================================
// AUTHENTICATED ADMIN ROUTES
// All routes below require authentication and moderator role
// ============================================
router.use(authenticate, requireModerator);

// ============================================
// ROOM STATS (Lore Counter + Duel)
// ============================================

/**
 * GET /api/admin/room-stats
 * Get stats for active Lore Counter and Duel rooms
 */
router.get('/room-stats', async (req: AuthRequest, res) => {
  try {
    // Lore Counter stats (Redis)
    const loreCounterStats = await loreCounterRoomStore.getStats();

    // Duel room stats (database)
    const activeDuelRooms = await prisma.duelRoom.count({
      where: {
        status: {
          notIn: ['COMPLETED', 'ABANDONED'],
        },
      },
    });

    const duelRoomsByStatus = await prisma.duelRoom.groupBy({
      by: ['status'],
      _count: { status: true },
      where: {
        status: {
          notIn: ['COMPLETED', 'ABANDONED'],
        },
      },
    });

    res.json({
      loreCounter: {
        activeRooms: loreCounterStats.totalRooms,
        totalParticipants: loreCounterStats.totalParticipants,
      },
      duel: {
        activeRooms: activeDuelRooms,
        byStatus: duelRoomsByStatus.reduce((acc, item) => {
          acc[item.status] = item._count.status;
          return acc;
        }, {} as Record<string, number>),
      },
    });
  } catch (error) {
    console.error('Error fetching room stats:', error);
    res.status(500).json({ error: 'Failed to fetch room stats' });
  }
});

/**
 * POST /api/admin/duel-rooms/cleanup
 * Clean up inactive duel rooms
 */
router.post('/duel-rooms/cleanup', async (req: AuthRequest, res) => {
  try {
    const result = await DuelCleanupService.cleanupInactiveRooms();
    res.json({
      message: `Cleaned up ${result.totalCleaned} inactive duel room(s)`,
      ...result,
    });
  } catch (error) {
    console.error('Error cleaning up duel rooms:', error);
    res.status(500).json({ error: 'Failed to cleanup duel rooms' });
  }
});

// ============================================
// USERS
// ============================================

/**
 * GET /api/admin/users
 * Get paginated list of users with optional filters
 */
router.get('/users', async (req: AuthRequest, res) => {
  try {
    const { search, role, page, limit, sortBy, sortOrder } = req.query;

    const result = await AdminUserService.getAllUsers({
      search: search as string,
      role: role as 'USER' | 'MODERATOR' | 'ADMIN',
      page: page ? parseInt(page as string) : undefined,
      limit: limit ? parseInt(limit as string) : undefined,
      sortBy: sortBy as 'decks' | 'collection' | 'wishlist' | 'tradelist' | 'createdAt',
      sortOrder: sortOrder as 'asc' | 'desc',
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
// CARDS
// ============================================

/**
 * GET /api/admin/cards
 * Get paginated list of cards with optional filters
 */
router.get('/cards', async (req: AuthRequest, res) => {
  try {
    const { query, setCode, colors, rarity, type, isCustom, page, limit } = req.query;

    const result = await AdminCardService.searchCards({
      query: query as string,
      setCode: setCode as string,
      colors: colors ? (colors as string).split(',') : undefined,
      rarity: rarity as string,
      type: type as string,
      isCustom: isCustom === 'true' ? true : isCustom === 'false' ? false : undefined,
      page: page ? parseInt(page as string) : undefined,
      limit: limit ? parseInt(limit as string) : undefined,
    });

    res.json(result);
  } catch (error) {
    console.error('Error fetching cards:', error);
    res.status(500).json({ error: 'Failed to fetch cards' });
  }
});

/**
 * GET /api/admin/cards/:id
 * Get detailed information about a specific card
 */
router.get('/cards/:id', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const card = await AdminCardService.getCardById(id);
    res.json(card);
  } catch (error: any) {
    console.error('Error fetching card:', error);
    if (error.message === 'Card not found') {
      return res.status(404).json({ error: 'Card not found' });
    }
    res.status(500).json({ error: 'Failed to fetch card' });
  }
});

/**
 * PATCH /api/admin/cards/:id/cardmarket
 * Update CardMarket URL and/or productId for a card (admin/moderator)
 */
const CARDMARKET_URL_REGEX = /^https:\/\/(www\.)?cardmarket\.com\/[a-z]{2}\/Lorcana\/Products\/Singles\/.+$/;

router.patch('/cards/:id/cardmarket', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { cardMarketUrl, cardMarketProductId } = req.body;

    // Validate URL if provided
    if (cardMarketUrl !== null && cardMarketUrl !== undefined) {
      if (typeof cardMarketUrl !== 'string' || !CARDMARKET_URL_REGEX.test(cardMarketUrl)) {
        return res.status(400).json({ error: 'Invalid CardMarket URL format' });
      }
    }

    // Validate productId if provided
    if (cardMarketProductId !== null && cardMarketProductId !== undefined) {
      if (typeof cardMarketProductId !== 'number' || !Number.isInteger(cardMarketProductId) || cardMarketProductId <= 0) {
        return res.status(400).json({ error: 'Invalid CardMarket product ID' });
      }
    }

    // Check card exists (include EN translation for product ID resolution)
    const card = await prisma.card.findUnique({
      where: { id },
      include: {
        translations: {
          where: { language: 'en' },
          select: { fullName: true },
        },
      },
    });
    if (!card) {
      return res.status(404).json({ error: 'Card not found' });
    }

    const normalizedUrl = cardMarketUrl !== undefined
      ? normalizeCardMarketUrl(cardMarketUrl)
      : undefined;

    // Auto-resolve productId if URL is provided but productId is not
    let resolvedProductId = cardMarketProductId;
    if (normalizedUrl && resolvedProductId === undefined) {
      const fullNameEn = card.translations[0]?.fullName;
      if (fullNameEn) {
        try {
          resolvedProductId = await resolveProductId({
            fullNameEn,
            setCode: card.setCode,
            variant: card.variant,
            cardMarketUrl: normalizedUrl,
          });
          console.log(`[Admin CardMarket] Resolved productId ${resolvedProductId} for card ${id}`);
        } catch (err) {
          console.warn(`[Admin CardMarket] Failed to resolve productId for card ${id}:`, err);
        }
      }
    }

    const updateData: any = {};
    if (normalizedUrl !== undefined) updateData.cardMarketUrl = normalizedUrl;
    if (resolvedProductId !== undefined) updateData.cardMarketProductId = resolvedProductId;
    updateData.cardMarketUrlSetByUserId = null; // Admin override

    const updated = await prisma.card.update({
      where: { id },
      data: updateData,
    });

    // If productId is set, fetch and store prices
    const finalProductId = updated.cardMarketProductId;
    let pricesFetched = false;
    if (finalProductId) {
      try {
        const prices = await fetchPricesForProduct(finalProductId);
        if (prices) {
          const languages = ['en', 'fr', 'de', 'it'];
          for (const lang of languages) {
            await prisma.cardMarketPrice.upsert({
              where: { cardId_language: { cardId: id, language: lang } },
              create: {
                cardId: id,
                language: lang,
                productId: finalProductId,
                sell: prices.sell !== null ? new Prisma.Decimal(prices.sell) : null,
                low: prices.low !== null ? new Prisma.Decimal(prices.low) : null,
                lowExPlus: prices.lowExPlus !== null ? new Prisma.Decimal(prices.lowExPlus) : null,
                lowFoil: prices.lowFoil !== null ? new Prisma.Decimal(prices.lowFoil) : null,
                avg: prices.avg !== null ? new Prisma.Decimal(prices.avg) : null,
                trend: prices.trend !== null ? new Prisma.Decimal(prices.trend) : null,
                trendFoil: prices.trendFoil !== null ? new Prisma.Decimal(prices.trendFoil) : null,
                lastUpdated: new Date(),
              },
              update: {
                productId: finalProductId,
                sell: prices.sell !== null ? new Prisma.Decimal(prices.sell) : null,
                low: prices.low !== null ? new Prisma.Decimal(prices.low) : null,
                lowExPlus: prices.lowExPlus !== null ? new Prisma.Decimal(prices.lowExPlus) : null,
                lowFoil: prices.lowFoil !== null ? new Prisma.Decimal(prices.lowFoil) : null,
                avg: prices.avg !== null ? new Prisma.Decimal(prices.avg) : null,
                trend: prices.trend !== null ? new Prisma.Decimal(prices.trend) : null,
                trendFoil: prices.trendFoil !== null ? new Prisma.Decimal(prices.trendFoil) : null,
                lastUpdated: new Date(),
              },
            });
          }
          await CardPriceCacheService.reloadCache();
          pricesFetched = true;
        }
      } catch (err) {
        console.error(`[Admin CardMarket] Failed to fetch prices for product ${finalProductId}:`, err);
      }
    }

    // Refresh Redis cache
    await CardCacheService.refreshCardInCache(id);

    res.json({
      id: updated.id,
      cardMarketUrl: updated.cardMarketUrl,
      cardMarketProductId: updated.cardMarketProductId,
      pricesFetched,
    });
  } catch (error) {
    console.error('Error updating CardMarket data:', error);
    res.status(500).json({ error: 'Failed to update CardMarket data' });
  }
});

// ============================================
// CUSTOM CARDS CRUD
// ============================================

const cardTranslationSchema = z.object({
  name: z.string().min(1),
  version: z.string().nullable().optional(),
  text: z.string(),
  flavorText: z.string().nullable().optional(),
  story: z.string().nullable().optional(),
  cardIdentifier: z.string().nullable().optional(),
  subtypes: z.array(z.string()).optional(),
  keywordAbilities: z.array(z.string()).optional(),
  abilities: z.array(z.string()).optional(),
});

const createCardSchema = z.object({
  setCode: z.string().min(1),
  number: z.number().int().min(1),
  variant: z.string().nullable().optional(),
  type: z.nativeEnum(CardType),
  cost: z.number().int().min(0),
  inkwell: z.boolean(),
  colors: z.array(z.string()).min(1),
  rarity: z.nativeEnum(CardRarity),
  strength: z.number().int().nullable().optional(),
  willpower: z.number().int().nullable().optional(),
  lore: z.number().int().nullable().optional(),
  moveCost: z.number().int().nullable().optional(),
  coreAllowed: z.boolean().optional(),
  hasNonFoil: z.boolean().optional(),
  hasFoil: z.boolean().optional(),
  cardMarketUrl: z.string().nullable().optional(),
  cardMarketProductId: z.number().int().nullable().optional(),
  artists: z.array(z.string()),
  translations: z.record(z.string(), cardTranslationSchema).refine(
    (t) => 'en' in t,
    { message: 'English translation is required' }
  ),
});

/**
 * POST /api/admin/cards
 * Create a new custom card (moderator+)
 */
router.post('/cards', async (req: AuthRequest, res) => {
  try {
    const parsed = createCardSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Validation failed', details: parsed.error.issues });
    }

    const card = await AdminCardService.createCard(parsed.data);
    res.status(201).json(card);
  } catch (error: any) {
    console.error('Error creating card:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PUT /api/admin/cards/:id
 * Update a custom card (moderator+)
 */
router.put('/cards/:id', async (req: AuthRequest, res) => {
  try {
    const parsed = createCardSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Validation failed', details: parsed.error.issues });
    }

    const card = await AdminCardService.updateCard(req.params.id, parsed.data);
    res.json(card);
  } catch (error: any) {
    console.error('Error updating card:', error);
    if (error.message === 'Cannot edit imported cards') {
      return res.status(403).json({ error: error.message });
    }
    if (error.message === 'Card not found') {
      return res.status(404).json({ error: error.message });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/admin/cards/:id/image
 * Upload an image for a custom card (moderator+)
 */
router.post('/cards/:id/image', upload.single('image'), async (req: AuthRequest, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
    }

    const { language } = req.body;
    if (!language) {
      return res.status(400).json({ error: 'Language is required' });
    }

    const imageUrl = await AdminCardService.uploadCardImage(req.params.id, language, req.file.buffer);
    res.json({ imageUrl });
  } catch (error: any) {
    console.error('Error uploading card image:', error);
    if (error.message === 'Cannot upload images for imported cards') {
      return res.status(403).json({ error: error.message });
    }
    if (error.message === 'Card not found') {
      return res.status(404).json({ error: error.message });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

const deleteCardSchema = z.object({
  targetCardId: z.string().min(1).optional(),
});

/**
 * DELETE /api/admin/cards/:id
 * Delete a custom card, optionally migrating references to a replacement official card (moderator+)
 */
router.delete('/cards/:id', async (req: AuthRequest, res) => {
  try {
    const parsed = deleteCardSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return res.status(400).json({ error: 'Validation failed', details: parsed.error.issues });
    }

    const result = await AdminCardService.deleteCard(req.params.id, parsed.data.targetCardId);
    res.json({ message: 'Card deleted successfully', migratedTo: result.migratedTo });
  } catch (error: any) {
    if (error instanceof CardStillReferencedError) {
      return res.status(409).json({
        error: error.message,
        code: 'CARD_STILL_REFERENCED',
        references: error.references,
      });
    }
    console.error('Error deleting card:', error);
    if (error.message === 'Cannot delete imported cards') {
      return res.status(403).json({ error: error.message });
    }
    if (error.message === 'Card not found') {
      return res.status(404).json({ error: error.message });
    }
    if (
      error.message === 'Replacement card not found' ||
      error.message === 'Replacement card must be an official (non-custom) card' ||
      error.message === 'Replacement card must be different from the card being deleted'
    ) {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Internal server error' });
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
 * GET /api/admin/analytics/monthly-growth
 * Get monthly growth statistics for users, decks, and teams
 */
router.get('/analytics/monthly-growth', async (req: AuthRequest, res) => {
  try {
    const { months } = req.query;
    const growth = await AdminAnalyticsService.getMonthlyGrowth(
      months ? parseInt(months as string) : undefined
    );
    res.json(growth);
  } catch (error) {
    console.error('Error fetching monthly growth:', error);
    res.status(500).json({ error: 'Failed to fetch monthly growth' });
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

/**
 * GET /api/admin/analytics/language-distribution
 * Get language distribution among users
 */
router.get('/analytics/language-distribution', async (req: AuthRequest, res) => {
  try {
    const distribution = await AdminAnalyticsService.getLanguageDistribution();
    res.json(distribution);
  } catch (error) {
    console.error('Error fetching language distribution:', error);
    res.status(500).json({ error: 'Failed to fetch language distribution' });
  }
});

// ============================================
// DUELS
// ============================================

/**
 * GET /api/admin/duels
 * Get paginated list of all duels
 */
router.get('/duels', async (req: AuthRequest, res) => {
  try {
    const { page, limit, status, format, matchFormat, sortBy, sortOrder } = req.query;
    const duels = await AdminDuelService.getAllDuels({
      page: page ? parseInt(page as string) : undefined,
      limit: limit ? parseInt(limit as string) : undefined,
      status: status as any,
      format: format as any,
      matchFormat: matchFormat as any,
      sortBy: sortBy as 'createdAt' | 'status' | undefined,
      sortOrder: sortOrder as 'asc' | 'desc' | undefined,
    });
    res.json(duels);
  } catch (error) {
    console.error('Error fetching duels:', error);
    res.status(500).json({ error: 'Failed to fetch duels' });
  }
});

/**
 * POST /api/admin/duels/:id/close
 * Close/abandon a duel room (admin only)
 */
router.post('/duels/:id/close', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const result = await AdminDuelService.closeDuelRoom(id);
    console.log(`[Admin] Duel room ${id} closed by ${req.user?.username}`);
    res.json(result);
  } catch (error: any) {
    console.error('Error closing duel room:', error);
    if (error.message === 'Duel room not found') {
      return res.status(404).json({ error: error.message });
    }
    if (error.message === 'Room is already closed') {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Failed to close duel room' });
  }
});

// ============================================
// TEAMS
// ============================================

/**
 * GET /api/admin/teams
 * Get all teams including private ones (admin/moderator only)
 */
router.get('/teams', async (req: AuthRequest, res) => {
  try {
    const { query, isRecruiting, sortBy, sortOrder, limit, offset } = req.query;

    const where: any = {};

    if (query) {
      where.OR = [
        { name: { contains: query as string, mode: 'insensitive' } },
        { tag: { contains: query as string, mode: 'insensitive' } },
      ];
    }

    if (isRecruiting === 'true') {
      where.isRecruiting = true;
    } else if (isRecruiting === 'false') {
      where.isRecruiting = false;
    }

    let orderBy: any = { createdAt: 'desc' };
    if (sortBy === 'members') {
      orderBy = { members: { _count: sortOrder === 'asc' ? 'asc' : 'desc' } };
    } else if (sortBy === 'createdAt') {
      orderBy = { createdAt: sortOrder === 'asc' ? 'asc' : 'desc' };
    }

    const takeLimit = limit ? parseInt(limit as string) : 20;
    const skipOffset = offset ? parseInt(offset as string) : 0;

    const [teams, total] = await Promise.all([
      prisma.team.findMany({
        where,
        take: takeLimit,
        skip: skipOffset,
        orderBy,
        select: {
          id: true,
          name: true,
          tag: true,
          tagNumber: true,
          description: true,
          shortDescription: true,
          logoUrl: true,
          isPrivate: true,
          isRecruiting: true,
          createdAt: true,
          creator: {
            select: {
              id: true,
              username: true,
              discordUsername: true,
            },
          },
          _count: {
            select: { members: true },
          },
        },
      }),
      prisma.team.count({ where }),
    ]);

    res.json({ teams, total, limit: takeLimit, offset: skipOffset });
  } catch (error) {
    console.error('Error fetching teams (admin):', error);
    res.status(500).json({ error: 'Failed to fetch teams' });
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

// ============================================
// CARDMARKET URL MODERATION
// ============================================

/**
 * GET /api/admin/cardmarket-url-changes/stats
 * Get CardMarket URL change statistics
 */
router.get('/cardmarket-url-changes/stats', async (req: AuthRequest, res) => {
  try {
    const stats = await AdminCardMarketUrlService.getUrlChangeStats();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching CardMarket URL change stats:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

/**
 * GET /api/admin/cardmarket-url-changes
 * Get paginated list of CardMarket URL changes
 */
router.get('/cardmarket-url-changes', async (req: AuthRequest, res) => {
  try {
    const { status, search, page, limit } = req.query;

    const result = await AdminCardMarketUrlService.getUrlChanges({
      status: status as any,
      search: search as string,
      page: page ? parseInt(page as string) : undefined,
      limit: limit ? parseInt(limit as string) : undefined,
    });

    res.json(result);
  } catch (error) {
    console.error('Error fetching CardMarket URL changes:', error);
    res.status(500).json({ error: 'Failed to fetch changes' });
  }
});

/**
 * PUT /api/admin/cardmarket-url-changes/:id/approve
 * Approve a pending CardMarket URL change
 */
router.put('/cardmarket-url-changes/:id/approve', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    const change = await AdminCardMarketUrlService.approveChange(id, userId);
    res.json({ message: 'Change approved', change });
  } catch (error: any) {
    console.error('Error approving CardMarket URL change:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * PUT /api/admin/cardmarket-url-changes/:id/revert
 * Revert a pending CardMarket URL change
 */
router.put('/cardmarket-url-changes/:id/revert', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    const change = await AdminCardMarketUrlService.revertChange(id, userId);
    res.json({ message: 'Change reverted', change });
  } catch (error: any) {
    console.error('Error reverting CardMarket URL change:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * PATCH /api/admin/users/:id/cardmarket-ban
 * Toggle CardMarket ban for a user (admin only)
 */
router.patch('/users/:id/cardmarket-ban', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { banned } = req.body;

    if (typeof banned !== 'boolean') {
      return res.status(400).json({ error: 'banned must be a boolean' });
    }

    const user = await AdminCardMarketUrlService.toggleCardMarketBan(id, banned);
    res.json({ message: `CardMarket ban ${banned ? 'enabled' : 'disabled'}`, user });
  } catch (error: any) {
    console.error('Error toggling CardMarket ban:', error);
    res.status(400).json({ error: error.message });
  }
});

// ============================================
// CACHE
// ============================================

/**
 * GET /api/admin/cache/stats
 * Get Redis card cache statistics
 */
router.get('/cache/stats', async (req: AuthRequest, res) => {
  try {
    const stats = await CardCacheService.getCacheStats();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching cache stats:', error);
    res.status(500).json({ error: 'Failed to fetch cache stats' });
  }
});

/**
 * POST /api/admin/cache/reload
 * Reload the Redis card cache from database
 */
router.post('/cache/reload', requireAdmin, async (req: AuthRequest, res) => {
  try {
    console.log(`[Admin] Cache reload requested by ${req.user?.username}`);
    const result = await CardCacheService.reloadCache();

    // Invalidate special cards cache (it depends on card data)
    await CollectionService.invalidateSpecialCardsCache();

    // Invalidate and re-populate popular cards cache
    await PopularCardsService.invalidateCache();
    await PopularCardsService.warmupCache();

    if (result.success) {
      res.json({
        message: 'Cache reloaded successfully',
        stats: result.stats,
      });
    } else {
      res.status(500).json({
        error: 'Cache reload failed',
        stats: result.stats,
      });
    }
  } catch (error) {
    console.error('Error reloading cache:', error);
    res.status(500).json({ error: 'Failed to reload cache' });
  }
});

/**
 * GET /api/admin/cache/refdata/stats
 * Get Redis reference data cache statistics (Sets, Abilities, Subtypes)
 */
router.get('/cache/refdata/stats', async (req: AuthRequest, res) => {
  try {
    const stats = await ReferenceDataCacheService.getCacheStats();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching reference data cache stats:', error);
    res.status(500).json({ error: 'Failed to fetch reference data cache stats' });
  }
});

/**
 * POST /api/admin/cache/refdata/reload
 * Reload the Redis reference data cache (Sets, Abilities, Subtypes) from database
 */
router.post('/cache/refdata/reload', requireAdmin, async (req: AuthRequest, res) => {
  try {
    console.log(`[Admin] Reference data cache reload requested by ${req.user?.username}`);
    const result = await ReferenceDataCacheService.reloadCache();

    if (result.success) {
      res.json({
        message: 'Reference data cache reloaded successfully',
        stats: result.stats,
      });
    } else {
      res.status(500).json({
        error: 'Reference data cache reload failed',
        stats: result.stats,
      });
    }
  } catch (error) {
    console.error('Error reloading reference data cache:', error);
    res.status(500).json({ error: 'Failed to reload reference data cache' });
  }
});

/**
 * GET /api/admin/cache/popular-cards/stats
 * Get popular cards cache statistics
 */
router.get('/cache/popular-cards/stats', async (req: AuthRequest, res) => {
  try {
    const stats = await PopularCardsService.getCacheStats();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching popular cards cache stats:', error);
    res.status(500).json({ error: 'Failed to fetch popular cards cache stats' });
  }
});

/**
 * POST /api/admin/cache/popular-cards/invalidate
 * Invalidate the popular cards cache
 */
router.post('/cache/popular-cards/invalidate', requireAdmin, async (req: AuthRequest, res) => {
  try {
    console.log(`[Admin] Popular cards cache invalidation requested by ${req.user?.username}`);
    const result = await PopularCardsService.invalidateCache();
    res.json({
      message: 'Popular cards cache invalidated successfully',
      keysDeleted: result.keysDeleted,
    });
  } catch (error) {
    console.error('Error invalidating popular cards cache:', error);
    res.status(500).json({ error: 'Failed to invalidate popular cards cache' });
  }
});

/**
 * POST /api/admin/cache/popular-cards/reload
 * Reload the popular cards cache
 */
router.post('/cache/popular-cards/reload', requireAdmin, async (req: AuthRequest, res) => {
  try {
    console.log(`[Admin] Popular cards cache reload requested by ${req.user?.username}`);
    await PopularCardsService.invalidateCache();
    const result = await PopularCardsService.warmupCache();
    const stats = await PopularCardsService.getCacheStats();
    res.json({
      message: 'Popular cards cache reloaded successfully',
      ...result,
      stats,
    });
  } catch (error) {
    console.error('Error reloading popular cards cache:', error);
    res.status(500).json({ error: 'Failed to reload popular cards cache' });
  }
});

/**
 * GET /api/admin/cache/prices/stats
 * Get Redis card price cache statistics
 */
router.get('/cache/prices/stats', async (req: AuthRequest, res) => {
  try {
    const stats = await CardPriceCacheService.getCacheStats();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching price cache stats:', error);
    res.status(500).json({ error: 'Failed to fetch price cache stats' });
  }
});

/**
 * POST /api/admin/cache/prices/reload
 * Reload the Redis card price cache from database
 */
router.post('/cache/prices/reload', requireAdmin, async (req: AuthRequest, res) => {
  try {
    console.log(`[Admin] Price cache reload requested by ${req.user?.username}`);
    const result = await CardPriceCacheService.reloadCache();

    // Invalidate special cards cache (it depends on prices)
    await CollectionService.invalidateSpecialCardsCache();

    if (result.success) {
      res.json({
        message: 'Price cache reloaded successfully',
        stats: result.stats,
      });
    } else {
      res.status(500).json({
        error: 'Price cache reload failed',
        stats: result.stats,
      });
    }
  } catch (error) {
    console.error('Error reloading price cache:', error);
    res.status(500).json({ error: 'Failed to reload price cache' });
  }
});

// ============================================
// STATISTICS CACHE
// ============================================

/**
 * GET /api/admin/cache/statistics/stats
 * Get Redis statistics cache information
 */
router.get('/cache/statistics/stats', async (req: AuthRequest, res) => {
  try {
    const stats = await StatisticsService.getCacheStats();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching statistics cache stats:', error);
    res.status(500).json({ error: 'Failed to fetch statistics cache stats' });
  }
});

/**
 * POST /api/admin/cache/statistics/reload
 * Invalidate and reload the statistics cache
 */
router.post('/cache/statistics/reload', requireAdmin, async (req: AuthRequest, res) => {
  try {
    console.log(`[Admin] Statistics cache reload requested by ${req.user?.username}`);
    const result = await StatisticsService.reloadCache();
    const stats = await StatisticsService.getCacheStats();

    if (result.success) {
      res.json({
        message: 'Statistics cache reloaded successfully',
        keysDeleted: result.keysDeleted,
        keysCreated: result.keysCreated,
        stats,
      });
    } else {
      res.status(500).json({
        error: 'Statistics cache reload failed',
        stats,
      });
    }
  } catch (error) {
    console.error('Error reloading statistics cache:', error);
    res.status(500).json({ error: 'Failed to reload statistics cache' });
  }
});

// ============================================
// REFERENCE DATA
// ============================================

/**
 * GET /api/admin/refdata/sets
 * Get all sets with all translations
 */
router.get('/refdata/sets', async (req: AuthRequest, res) => {
  try {
    const sets = await ReferenceDataCacheService.getAllSetsWithAllTranslations();
    res.json(sets);
  } catch (error) {
    console.error('Error fetching sets reference data:', error);
    res.status(500).json({ error: 'Failed to fetch sets reference data' });
  }
});

/**
 * GET /api/admin/refdata/abilities
 * Get all abilities with all translations
 */
router.get('/refdata/abilities', async (req: AuthRequest, res) => {
  try {
    const abilities = await ReferenceDataCacheService.getAllAbilities();
    res.json(abilities);
  } catch (error) {
    console.error('Error fetching abilities reference data:', error);
    res.status(500).json({ error: 'Failed to fetch abilities reference data' });
  }
});

/**
 * GET /api/admin/refdata/subtypes
 * Get all subtypes with all translations
 */
router.get('/refdata/subtypes', async (req: AuthRequest, res) => {
  try {
    const subtypes = await ReferenceDataCacheService.getAllSubtypes();
    res.json(subtypes);
  } catch (error) {
    console.error('Error fetching subtypes reference data:', error);
    res.status(500).json({ error: 'Failed to fetch subtypes reference data' });
  }
});

/**
 * GET /api/admin/refdata/artists
 * Get all unique artist names for autocomplete
 */
router.get('/refdata/artists', async (req: AuthRequest, res) => {
  try {
    const artists = await AdminCardService.getUniqueArtists();
    res.json(artists);
  } catch (error) {
    console.error('Error fetching artists:', error);
    res.status(500).json({ error: 'Failed to fetch artists' });
  }
});

/**
 * GET /api/admin/refdata/stories
 * Get all unique story/license names for autocomplete
 */
router.get('/refdata/stories', async (req: AuthRequest, res) => {
  try {
    const language = (req.query.language as string) || 'en';
    const stories = await AdminCardService.getUniqueStories(language);
    res.json(stories);
  } catch (error) {
    console.error('Error fetching stories:', error);
    res.status(500).json({ error: 'Failed to fetch stories' });
  }
});

// ============================================
// APP UPDATE BROADCAST
// ============================================

/**
 * GET /api/admin/updates/clients-count
 * Get the number of clients connected to the updates socket
 */
router.get('/updates/clients-count', async (req: AuthRequest, res) => {
  try {
    const count = UpdateSocketService.getConnectedClientsCount();
    res.json({ count });
  } catch (error) {
    console.error('Error getting connected clients count:', error);
    res.status(500).json({ error: 'Failed to get connected clients count' });
  }
});

/**
 * POST /api/admin/broadcast-update
 * Broadcast an app update notification to all connected clients
 */
router.post('/broadcast-update', async (req: AuthRequest, res) => {
  try {
    console.log(`[Admin] App update broadcast requested by ${req.user?.username}`);
    UpdateSocketService.emitAppUpdate();
    res.json({
      message: 'Update notification broadcasted successfully',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error broadcasting update:', error);
    res.status(500).json({ error: 'Failed to broadcast update notification' });
  }
});

// ============================================
// ERRATA CRUD
// ============================================

const errataSchema = z.object({
  language: z.string().min(2).max(5),
  textType: z.nativeEnum(ErrataTextType),
  originalText: z.string().min(1),
  correctedText: z.string().min(1),
  isOfficial: z.boolean().optional().default(true),
  gameplayImpact: z.boolean().optional().default(false),
  sourceUrl: z.string().url().nullable().optional(),
  notes: z.string().nullable().optional(),
  cardIds: z.array(z.string().min(1)).min(1),
});

/**
 * GET /api/admin/errata
 * List/filter/paginate errata entries (moderator+)
 */
router.get('/errata', async (req: AuthRequest, res) => {
  try {
    const { language, setCode, colors, rarity, type, textType, isOfficial, gameplayImpact, page, limit } = req.query;

    const result = await AdminErrataService.list({
      language: language as string | undefined,
      setCode: setCode as string | undefined,
      colors: colors ? (Array.isArray(colors) ? (colors as string[]) : [colors as string]) : undefined,
      rarity: rarity as string | undefined,
      type: type as string | undefined,
      textType: textType as string | undefined,
      isOfficial: isOfficial === 'true' ? true : isOfficial === 'false' ? false : undefined,
      gameplayImpact: gameplayImpact === 'true' ? true : gameplayImpact === 'false' ? false : undefined,
      page: page ? parseInt(page as string) : undefined,
      limit: limit ? parseInt(limit as string) : undefined,
    });

    res.json(result);
  } catch (error) {
    console.error('Error listing errata:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/admin/errata/:id
 * Get a single errata entry (moderator+)
 */
router.get('/errata/:id', async (req: AuthRequest, res) => {
  try {
    const errata = await AdminErrataService.getById(req.params.id);
    res.json(errata);
  } catch (error: any) {
    if (error.message === 'Errata not found') {
      return res.status(404).json({ error: error.message });
    }
    console.error('Error fetching errata:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/admin/errata
 * Create a new errata entry (moderator+)
 */
router.post('/errata', async (req: AuthRequest, res) => {
  try {
    const parsed = errataSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Validation failed', details: parsed.error.issues });
    }

    const errata = await AdminErrataService.create(parsed.data);
    res.status(201).json(errata);
  } catch (error: any) {
    if (error instanceof InvalidCardIdsError) {
      return res.status(400).json({ error: error.message, missingIds: error.missingIds });
    }
    if (error.message === 'At least one card must be linked') {
      return res.status(400).json({ error: error.message });
    }
    console.error('Error creating errata:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PUT /api/admin/errata/:id
 * Update an errata entry (moderator+)
 */
router.put('/errata/:id', async (req: AuthRequest, res) => {
  try {
    const parsed = errataSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Validation failed', details: parsed.error.issues });
    }

    const errata = await AdminErrataService.update(req.params.id, parsed.data);
    res.json(errata);
  } catch (error: any) {
    if (error instanceof InvalidCardIdsError) {
      return res.status(400).json({ error: error.message, missingIds: error.missingIds });
    }
    if (error.message === 'Errata not found') {
      return res.status(404).json({ error: error.message });
    }
    if (error.message === 'At least one card must be linked') {
      return res.status(400).json({ error: error.message });
    }
    console.error('Error updating errata:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * DELETE /api/admin/errata/:id
 * Delete an errata entry (moderator+)
 */
router.delete('/errata/:id', async (req: AuthRequest, res) => {
  try {
    await AdminErrataService.delete(req.params.id);
    res.json({ message: 'Errata deleted successfully' });
  } catch (error: any) {
    if (error.message === 'Errata not found') {
      return res.status(404).json({ error: error.message });
    }
    console.error('Error deleting errata:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
