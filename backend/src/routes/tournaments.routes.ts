import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { TournamentService } from '../services/tournament/TournamentService';
import { TournamentMatchService } from '../services/tournament/TournamentMatchService';
import { TournamentMatchIncidentService } from '../services/tournament/TournamentMatchIncidentService';
import { TournamentStandingsService } from '../services/tournament/TournamentStandingsService';
import { TournamentHistoryService } from '../services/tournament/TournamentHistoryService';
import { TournamentSocketService } from '../services/tournament/TournamentSocketService';
import { MatchChatService } from '../services/tournament/MatchChatService';
import { RateLimitService } from '../services/RateLimitService';
import { UploadService } from '../services/upload/UploadService';
import { upload } from '../config/multer';
import { authenticate, optionalAuthenticate, AuthRequest } from '../middleware/auth';
import { MatchResultType, TournamentRole } from '@prisma/client';
import { sanitizeNestedUsers } from '../utils/userSanitizer';
import { getDeckVisibility, sanitizeParticipantDeck } from '../utils/tournamentDeckVisibility';
import { getStandingsVisibility } from '../utils/tournamentStandingsVisibility';

const router = Router();

// ============================================
// ERROR HANDLING UTILITIES
// ============================================

// Mapping of error codes to HTTP status codes
const ERROR_STATUS_MAP: Record<string, number> = {
  // 404 Not Found
  TOURNAMENT_NOT_FOUND: 404,
  DECK_NOT_FOUND: 404,
  PARTICIPANT_NOT_FOUND: 404,

  // 403 Forbidden
  UNAUTHORIZED: 403,
  FORBIDDEN: 403,
  NO_PERMISSION: 403,
  ONLY_ADMIN_CAN_CANCEL_ONGOING: 403,

  // 400 Bad Request - Tournament state
  TOURNAMENT_NOT_PUBLISHED: 400,
  TOURNAMENT_ALREADY_STARTED: 400,
  TOURNAMENT_NOT_ONGOING: 400,
  TOURNAMENT_ALREADY_COMPLETED: 400,
  CANNOT_CANCEL_START_WITH_ROUNDS: 400,
  MAX_PLAYERS_BELOW_APPROVED_COUNT: 400,

  // 400 Bad Request - Registration
  TOURNAMENT_FULL: 400,
  ALREADY_REGISTERED: 400,
  NOT_REGISTERED: 400,
  DECK_REQUIRED: 400,
  COLORS_REQUIRED: 400,
  DECK_FORMAT_MISMATCH: 400,
  STREAM_URL_REQUIRED: 400,

  // 400 Bad Request - Participants
  PARTICIPANT_NOT_PENDING: 400,
  PARTICIPANT_NOT_APPROVED: 400,
  ONLY_PLAYERS_CAN_BE_WAITLISTED: 400,

  // 400 Bad Request - Manual participants
  MANUAL_PARTICIPANTS_NOT_ALLOWED: 400,
  PSEUDO_REQUIRED: 400,
  PSEUDO_TOO_LONG: 400,
  DUPLICATE_PSEUDO_IN_REQUEST: 400,
  PSEUDO_ALREADY_EXISTS: 400,
  TOO_MANY_COLORS: 400,
  INVALID_COLORS: 400,

  // 400 Bad Request - Check-in
  CHECKIN_NOT_ENABLED: 400,
  CHECKIN_NOT_OPEN: 400,
  ALREADY_CHECKED_IN: 400,
  NOT_CHECKED_IN: 400,
  MANUAL_CHECKIN_NOT_ALLOWED: 400,
  DECK_NOT_REQUIRED: 400,
  DECK_ID_REQUIRED: 400,
  INVALID_DECK_FORMAT: 400,
  INVALID_DECK: 400,

  // 400 Bad Request - Match Chat
  MATCH_NOT_FOUND: 404,
  NOT_A_PLAYER_IN_MATCH: 403,
  MATCH_NOT_ACTIVE: 400,
  INVALID_MESSAGE_CONTENT: 400,
};

/**
 * Centralized error handler for tournament routes
 * @param error - The error object
 * @param res - Express response object
 * @param customMessages - Optional mapping to customize error messages (e.g., 'UNAUTHORIZED' -> 'UNAUTHORIZED_TOURNAMENT_UPDATE')
 */
function handleTournamentError(
  error: any,
  res: Response,
  customMessages?: Record<string, string>
): Response {
  // Handle Zod validation errors
  if (error.name === 'ZodError') {
    return res.status(400).json({ error: 'INVALID_DATA', details: error.errors });
  }

  const errorCode = error.message;
  const status = ERROR_STATUS_MAP[errorCode] || 500;
  const message = customMessages?.[errorCode] || errorCode;

  return res.status(status).json({ error: message });
}

// Validation schemas
// Whitelist of allowed image hosting domains for security
const ALLOWED_IMAGE_DOMAINS = [
  'imgur.com',
  'i.imgur.com',
  'cdn.discordapp.com',
  'media.discordapp.net',
  'images.unsplash.com',
  'cloudinary.com',
  'res.cloudinary.com',
  'imagekit.io',
  'ik.imagekit.io',
  'githubusercontent.com',
  'placehold.co',
];

const imageUrlSchema = z.string().url().refine(
  (url) => {
    try {
      const urlObj = new URL(url);
      // Check if domain is in whitelist
      return ALLOWED_IMAGE_DOMAINS.some(domain =>
        urlObj.hostname === domain || urlObj.hostname.endsWith(`.${domain}`)
      );
    } catch {
      return false;
    }
  },
  {
    message: 'URL d\'image doit provenir d\'un service autorisé (imgur, Discord, Unsplash, Cloudinary, ImageKit, GitHub)',
  }
);

const createTournamentSchema = z.object({
  name: z.string().min(1).max(100),
  startDate: z.string().datetime(),
  endDate: z.string().datetime().optional(),
  playType: z.enum(['REMOTE', 'PHYSICAL']),
  location: z.string().max(500).optional(),
  description: z.string().max(5000).optional(),
  maxPlayers: z.number().int().min(2).max(1000),
  entryFee: z.number().min(0).optional(),
  format: z.enum(['CORE', 'INFINITY', 'UNRESTRICTED']),
  proxiesAllowed: z.boolean().optional().default(false),
  allowedProxySets: z.array(z.string()).optional().default([]),
  streamUrl: z.string().url().optional(),
  isPublic: z.boolean().optional().default(true),
  publicDecklists: z.boolean().optional().default(false),
  organizedBy: z.string().max(100).optional(),
  timezone: z.string().min(1).max(100),
  imageUrl: imageUrlSchema.optional().nullable(),
  structure: z.enum(['SWISS', 'SINGLE_ELIMINATION', 'HYBRID']).optional().default('SWISS'),
  numberOfRounds: z.number().int().min(1).max(15).optional(),
  matchFormat: z.enum(['BO1', 'BO3', 'BO5']).optional().default('BO3'),
  roundDurationMinutes: z.number().int().min(1).max(600).optional(),
  requireDeckRegistration: z.boolean().optional().default(true),
  requireColors: z.boolean().optional().default(false),
  publicColors: z.boolean().optional().default(false),
  requireDecklistExternal: z.boolean().optional().default(false),
  requireApproval: z.boolean().optional().default(false),
  topCutSize: z.number().int().min(4).max(64).optional().refine(
    (n) => !n || (n & (n - 1)) === 0,
    { message: 'Top Cut size must be a power of 2 (4, 8, 16, 32, 64)' }
  ),
  topCutMatchFormat: z.enum(['BO1', 'BO3', 'BO5']).optional(),
  topCutRoundDurationMinutes: z.number().int().min(1).max(600).optional(),
  thirdPlaceMatch: z.boolean().optional().default(true),
  isInterTeam: z.boolean().optional().default(false),
  checkInEnabled: z.boolean().optional().default(true),
  checkInStartMinutes: z.number().int().min(0).max(1440).optional().default(60),
  checkInEndMinutes: z.number().int().min(0).max(1440).optional().default(0),
});

const updateTournamentSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional().nullable(),
  playType: z.enum(['REMOTE', 'PHYSICAL']).optional(),
  location: z.string().max(500).optional().nullable(),
  description: z.string().max(5000).optional().nullable(),
  maxPlayers: z.number().int().min(2).max(1000).optional(),
  entryFee: z.number().min(0).optional(),
  format: z.enum(['CORE', 'INFINITY', 'UNRESTRICTED']).optional(),
  proxiesAllowed: z.boolean().optional(),
  allowedProxySets: z.array(z.string()).optional(),
  streamUrl: z.string().url().optional().nullable(),
  isPublic: z.boolean().optional(),
  publicDecklists: z.boolean().optional(),
  publicStandings: z.boolean().optional(),
  liveStandings: z.boolean().optional(),
  organizedBy: z.string().max(100).optional().nullable(),
  timezone: z.string().min(1).max(100).optional(),
  imageUrl: imageUrlSchema.optional().nullable(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ONGOING', 'COMPLETED', 'CANCELLED']).optional(),
  structure: z.enum(['SWISS', 'SINGLE_ELIMINATION', 'HYBRID']).optional(),
  numberOfRounds: z.number().int().min(1).max(15).optional().nullable(),
  matchFormat: z.enum(['BO1', 'BO3', 'BO5']).optional(),
  roundDurationMinutes: z.number().int().min(1).max(600).optional().nullable(),
  requireDeckRegistration: z.boolean().optional(),
  requireColors: z.boolean().optional(),
  publicColors: z.boolean().optional(),
  requireDecklistExternal: z.boolean().optional(),
  requireApproval: z.boolean().optional(),
  topCutSize: z.number().int().min(4).max(64).optional().nullable().refine(
    (n) => !n || (n & (n - 1)) === 0,
    { message: 'Top Cut size must be a power of 2 (4, 8, 16, 32, 64)' }
  ),
  topCutMatchFormat: z.enum(['BO1', 'BO3', 'BO5']).optional().nullable(),
  topCutRoundDurationMinutes: z.number().int().min(1).max(600).optional().nullable(),
  thirdPlaceMatch: z.boolean().optional(),
  isInterTeam: z.boolean().optional(),
  checkInEnabled: z.boolean().optional(),
  checkInStartMinutes: z.number().int().min(0).max(1440).optional(),
  checkInEndMinutes: z.number().int().min(0).max(1440).optional(),
});

const registerParticipantSchema = z.object({
  role: z.enum(['PLAYER', 'STREAMER']),
  deckId: z.string().optional(),
  colors: z.array(z.enum(['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'])).optional(),
  streamUrl: z.string().url().optional(),
  notes: z.string().max(500).optional(),
});

// Public route: Get total tournament count (for homepage stats)
router.get('/count', async (_req: AuthRequest, res: Response) => {
  try {
    const count = await prisma.tournament.count();
    res.json({ count });
  } catch (error) {
    console.error('Error fetching tournament count:', error);
    res.status(500).json({ error: 'Failed to fetch tournament count' });
  }
});

// Public route: Get tournaments list with filters (with optional authentication)
router.get('/', optionalAuthenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { query, format, playType, status, location, limit, offset } = req.query;

    const result = await TournamentService.getTournaments({
      query: query as string,
      format: format as 'CORE' | 'INFINITY' | undefined,
      playType: playType as 'REMOTE' | 'PHYSICAL' | undefined,
      status: status as string,
      location: location as string,
      limit: limit ? parseInt(limit as string) : 20,
      offset: offset ? parseInt(offset as string) : 0,
      userId: req.user?.id,
    });

    res.json(sanitizeNestedUsers(result));
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Protected route: Get user's tournaments with roles
router.get('/my', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const tournaments = await TournamentService.getMyTournaments(userId);
    res.json(sanitizeNestedUsers(tournaments));
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Public route: Get tournament status only (lightweight polling endpoint)
router.get('/:id/status', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const tournament = await prisma.tournament.findUnique({
      where: { id },
      select: { status: true },
    });

    if (!tournament) {
      return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
    }

    res.json({ status: tournament.status });
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Public route: Get tournament broadcast message only (lightweight polling endpoint)
router.get('/:id/broadcast', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const broadcastMessage = await TournamentService.getBroadcastMessage(id);

    res.json({ broadcastMessage });
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Protected route: Update tournament broadcast message (creator, TO, admin only)
router.put('/:id/broadcast', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { broadcastMessage } = req.body;
    const userId = req.userId!;

    // Get tournament to check permissions
    const tournament = await prisma.tournament.findUnique({
      where: { id },
      select: {
        creatorId: true,
        staff: {
          where: { userId, roles: { has: TournamentRole.ADMIN } },
        },
      },
    });

    if (!tournament) {
      return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
    }

    // Check if user is creator, staff admin, or LH admin
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });

    const isCreator = tournament.creatorId === userId;
    const isStaffAdmin = tournament.staff.length > 0;
    const isLHAdmin = user?.role === 'ADMIN';

    if (!isCreator && !isStaffAdmin && !isLHAdmin) {
      return res.status(403).json({ error: 'NO_PERMISSION' });
    }

    // Update broadcast message (null to clear it)
    await TournamentService.updateBroadcastMessage(id, broadcastMessage || null);

    res.json({ success: true });
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Helper function for ordinal numbers
function getOrdinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

// Public route: Export JSON for completed tournaments (API for external sites)
// Using regex to match .json extension (Express doesn't handle dot in params well)
router.get('/:id/:slug([^/]+\\.json)', async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  // slug is ignored, used only for SEO-friendly URLs

  try {
    const tournament = await prisma.tournament.findUnique({
      where: { id },
      include: {
        standings: {
          include: {
            participant: {
              include: {
                user: { select: { username: true, discordUsername: true } },
                tournamentDeck: {
                  include: {
                    cards: {
                      include: {
                        card: {
                          include: {
                            translations: { where: { language: 'en' } }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          },
          orderBy: [
            { finalPlacement: { sort: 'asc', nulls: 'last' } },
            { matchPoints: 'desc' },
            { omwPercent: 'desc' },
            { gwPercent: 'desc' },
            { ogwPercent: 'desc' }
          ]
        }
      }
    });

    if (!tournament || tournament.status !== 'COMPLETED') {
      return res.status(404).json({ error: 'Tournament not found or not completed' });
    }

    // Format response
    const response = {
      tournament: {
        id: tournament.id,
        name: tournament.name,
        date: tournament.startDate,
        format: tournament.format,
        structure: tournament.structure,
        playerCount: tournament.standings.length
      },
      standings: tournament.standings
        .filter(s => s.participant)
        .map((standing, index) => {
          const participant = standing.participant!;
          const deck = participant.tournamentDeck;
          const playerName = participant.isManual
            ? (participant.pseudo || 'Unknown')
            : (participant.user?.username || participant.user?.discordUsername || 'Unknown');
          const rank = standing.finalPlacement || index + 1;

          // Format decklist as text (only if deck exists)
          const deckData = deck ? {
            name: `${playerName} - ${getOrdinal(rank)} Place`,
            format: deck.format,
            colors: deck.colors,
            cardCount: deck.cards.filter(c => !c.isSideboard).reduce((sum, c) => sum + c.quantity, 0),
            cards: deck.cards
              .filter(c => !c.isSideboard)
              .map(c => {
                const enTranslation = c.card.translations[0];
                return `${c.quantity} ${enTranslation?.fullName || 'Unknown'}`;
              })
              .join('\n')
          } : null;

          return {
            rank,
            player: playerName,
            matchRecord: `${standing.matchWins}-${standing.matchLosses}-${standing.matchDraws}`,
            deck: deckData
          };
        })
    };

    res.json(response);
  } catch (error) {
    console.error('Error exporting tournament:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Public route: Get tournament by ID (with optional authentication)
router.get('/:id', optionalAuthenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    const tournament = await TournamentService.getTournamentById(id, userId);

    if (!tournament) {
      return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
    }

    res.json(sanitizeNestedUsers(tournament));
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Protected route: Create tournament
router.post('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    // Check daily rate limit
    const rateCheck = await RateLimitService.checkDailyLimit(req.user!.id, 'tournament');
    if (!rateCheck.allowed) {
      return res.status(429).json({
        error: 'Daily tournament creation limit reached',
        current: rateCheck.current,
        limit: rateCheck.limit,
      });
    }

    const validatedData = createTournamentSchema.parse(req.body);
    const userId = req.user!.id;

    const tournament = await TournamentService.createTournament(userId, validatedData);

    res.status(201).json(tournament);
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'INVALID_DATA', details: error.errors });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Protected route: Update tournament (creator/TO only)
router.patch('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const validatedData = updateTournamentSchema.parse(req.body);
    const userId = req.user!.id;

    const tournament = await TournamentService.updateTournament(id, userId, validatedData);

    res.json(tournament);
  } catch (error: any) {
    return handleTournamentError(error, res, { UNAUTHORIZED: 'UNAUTHORIZED_TOURNAMENT_UPDATE' });
  }
});

// Protected route: Delete tournament (creator only)
router.delete('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    await TournamentService.deleteTournament(id, userId);

    res.json({ success: true });
  } catch (error: any) {
    return handleTournamentError(error, res, { UNAUTHORIZED: 'UNAUTHORIZED_TOURNAMENT_DELETE' });
  }
});

// ============================================
// BANNER UPLOAD
// ============================================

// Protected route: Upload tournament banner (creator/TO/admin only)
router.post('/:id/banner', authenticate, upload.single('banner'), async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    // Get tournament to check permissions
    const tournament = await prisma.tournament.findUnique({
      where: { id },
      select: {
        creatorId: true,
        staff: {
          where: { userId, roles: { has: TournamentRole.ADMIN } },
        },
        imageUrl: true,
      },
    });

    if (!tournament) {
      return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
    }

    // Check if user is creator, staff admin, or LH admin
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });

    const isCreator = tournament.creatorId === userId;
    const isStaffAdmin = tournament.staff.length > 0;
    const isLHAdmin = user?.role === 'ADMIN';

    if (!isCreator && !isStaffAdmin && !isLHAdmin) {
      return res.status(403).json({ error: 'NO_PERMISSION' });
    }

    // Check if file was uploaded
    if (!req.file) {
      return res.status(400).json({ error: 'NO_FILE_UPLOADED' });
    }

    // Delete old banner if it's a local file
    if (tournament.imageUrl) {
      await UploadService.deleteTournamentBanner(tournament.imageUrl);
    }

    // Process and save banner
    const bannerUrl = await UploadService.processTournamentBanner(req.file);

    // Update tournament with new banner URL
    const updatedTournament = await prisma.tournament.update({
      where: { id },
      data: { imageUrl: bannerUrl },
    });

    res.json(updatedTournament);
  } catch (error: any) {
    console.error('Error uploading tournament banner:', error);
    res.status(400).json({ error: error.message });
  }
});

// Protected route: Delete tournament banner (creator/staff admin/LH admin only)
router.delete('/:id/banner', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    // Get tournament to check permissions
    const tournament = await prisma.tournament.findUnique({
      where: { id },
      select: {
        creatorId: true,
        staff: {
          where: { userId, roles: { has: TournamentRole.ADMIN } },
        },
        imageUrl: true,
      },
    });

    if (!tournament) {
      return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
    }

    // Check if user is creator, staff admin, or LH admin
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });

    const isCreator = tournament.creatorId === userId;
    const isStaffAdmin = tournament.staff.length > 0;
    const isLHAdmin = user?.role === 'ADMIN';

    if (!isCreator && !isStaffAdmin && !isLHAdmin) {
      return res.status(403).json({ error: 'NO_PERMISSION' });
    }

    // Delete banner file if it's a local file
    if (tournament.imageUrl) {
      await UploadService.deleteTournamentBanner(tournament.imageUrl);
    }

    // Update tournament to remove banner URL
    const updatedTournament = await prisma.tournament.update({
      where: { id },
      data: { imageUrl: null },
    });

    res.json(updatedTournament);
  } catch (error: any) {
    console.error('Error deleting tournament banner:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Protected route: Register for tournament
router.post('/:id/register', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const validatedData = registerParticipantSchema.parse(req.body);
    const userId = req.user!.id;

    const participant = await TournamentService.registerParticipant(id, userId, validatedData);

    res.status(201).json(participant);
  } catch (error: any) {
    return handleTournamentError(error, res);
  }
});

// Protected route: Withdraw from tournament
router.post('/:id/withdraw', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    await TournamentService.withdrawParticipant(id, userId);

    res.json({ success: true });
  } catch (error: any) {
    return handleTournamentError(error, res);
  }
});

// Protected route: Get non-checked-in players (for warning before start)
router.get('/:id/non-checked-in-players', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const players = await TournamentService.getNonCheckedInPlayers(id);
    res.json(players);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Protected route: Start tournament (creator/TO only)
router.post('/:id/start', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    const tournament = await TournamentService.startTournament(id, userId);

    res.json(tournament);
  } catch (error: any) {
    return handleTournamentError(error, res, { UNAUTHORIZED: 'UNAUTHORIZED_START_TOURNAMENT' });
  }
});

// Protected route: Cancel tournament start (revert to PUBLISHED)
router.post('/:id/cancel-start', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    const tournament = await TournamentService.cancelTournamentStart(id, userId);

    res.json(tournament);
  } catch (error: any) {
    return handleTournamentError(error, res);
  }
});

// Protected route: Cancel tournament (creator only, ADMIN for ongoing)
router.post('/:id/cancel', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;
    const userRole = req.user!.role;

    const tournament = await TournamentService.cancelTournament(id, userId, userRole);

    res.json(tournament);
  } catch (error: any) {
    return handleTournamentError(error, res, {
      UNAUTHORIZED: 'UNAUTHORIZED_CANCEL_TOURNAMENT',
      ONLY_ADMIN_CAN_CANCEL_ONGOING: 'ONLY_ADMIN_CAN_CANCEL_ONGOING_TOURNAMENT',
    });
  }
});

// Protected route: Get tournament participants (creator/TO/Head Judge only)
router.get('/:id/participants', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    const participants = await TournamentService.getParticipants(id, userId);

    res.json(sanitizeNestedUsers(participants));
  } catch (error: any) {
    return handleTournamentError(error, res, { UNAUTHORIZED: 'UNAUTHORIZED_VIEW_PARTICIPANTS' });
  }
});

// Validation schema for checking pseudos against existing users
const checkPseudosSchema = z.object({
  pseudos: z.array(z.string().min(1).max(50)).min(1).max(100),
});

// Protected route: Check if pseudos match existing users (creator/TO only)
router.post('/:id/check-pseudos', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;
    const validatedData = checkPseudosSchema.parse(req.body);

    const matches = await TournamentService.checkPseudosAgainstUsers(
      id,
      userId,
      validatedData.pseudos
    );

    res.json(matches);
  } catch (error: any) {
    return handleTournamentError(error, res);
  }
});

// Validation schema for manual participants
const addManualParticipantsSchema = z.object({
  participants: z.array(
    z.object({
      pseudo: z.string().min(1).max(50),
      colors: z.array(z.enum(['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'])).optional(),
      userId: z.string().optional(), // Link to existing user instead of creating manual participant
    })
  ).min(1).max(100),
});

// Protected route: Add manual participants (creator/TO only, when requireDeckRegistration=false)
router.post('/:id/manual-participants', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;
    const validatedData = addManualParticipantsSchema.parse(req.body);

    const participants = await TournamentService.addManualParticipants(
      id,
      userId,
      validatedData.participants
    );

    res.status(201).json(participants);
  } catch (error: any) {
    return handleTournamentError(error, res);
  }
});

// Protected route: Approve participant (creator/TO only)
router.post('/:id/participants/:participantId/approve', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id, participantId } = req.params;
    const { overwriteStreamUrl } = req.body;
    const userId = req.user!.id;

    const participant = await TournamentService.approveParticipant(id, participantId, userId, overwriteStreamUrl);

    res.json(participant);
  } catch (error: any) {
    return handleTournamentError(error, res, { UNAUTHORIZED: 'UNAUTHORIZED_APPROVE_PARTICIPANT' });
  }
});

// Protected route: Reject participant (creator/TO only)
router.post('/:id/participants/:participantId/reject', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id, participantId } = req.params;
    const userId = req.user!.id;

    const participant = await TournamentService.rejectParticipant(id, participantId, userId);

    res.json(participant);
  } catch (error: any) {
    return handleTournamentError(error, res, { UNAUTHORIZED: 'UNAUTHORIZED_REJECT_PARTICIPANT' });
  }
});

// Protected route: Waitlist participant (creator/TO/ADMIN only, PUBLISHED tournaments only)
router.post('/:id/participants/:participantId/waitlist', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id, participantId } = req.params;
    const userId = req.user!.id;

    const participant = await TournamentService.waitlistParticipant(id, participantId, userId);

    res.json(participant);
  } catch (error: any) {
    return handleTournamentError(error, res, { UNAUTHORIZED: 'UNAUTHORIZED_WAITLIST_PARTICIPANT' });
  }
});

// Protected route: Remove participant (creator/TO only)
router.delete('/:id/participants/:participantId', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id, participantId } = req.params;
    const userId = req.user!.id;

    await TournamentService.removeParticipant(id, participantId, userId);

    res.json({ success: true });
  } catch (error: any) {
    return handleTournamentError(error, res, { UNAUTHORIZED: 'UNAUTHORIZED_REMOVE_PARTICIPANT' });
  }
});

// ============================================
// CHECK-IN ROUTES
// ============================================

// Protected route: Player check-in
router.post('/:id/checkin', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;
    const { deckId } = req.body;

    const participant = await TournamentService.checkIn(id, userId, deckId);

    res.json(participant);
  } catch (error: any) {
    return handleTournamentError(error, res);
  }
});

// Protected route: Admin manual check-in (only if deck not required)
router.post('/:id/participants/:participantId/manual-checkin', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id, participantId } = req.params;
    const adminId = req.user!.id;

    const participant = await TournamentService.adminCheckIn(id, participantId, adminId);

    res.json(participant);
  } catch (error: any) {
    return handleTournamentError(error, res);
  }
});

// Protected route: Admin cancel check-in
router.post('/:id/participants/:participantId/cancel-checkin', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id, participantId } = req.params;
    const adminId = req.user!.id;

    const participant = await TournamentService.cancelCheckIn(id, participantId, adminId);

    res.json(participant);
  } catch (error: any) {
    return handleTournamentError(error, res);
  }
});

// Protected route: Update staff notes on a participant
router.patch('/:id/participants/:participantId/staff-notes', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id, participantId } = req.params;
    const userId = req.user!.id;
    const { staffNotes } = req.body;

    // Validate staffNotes length
    if (staffNotes !== null && staffNotes !== undefined && typeof staffNotes === 'string' && staffNotes.length > 500) {
      return res.status(400).json({ error: 'Staff notes must be 500 characters or less' });
    }

    const participant = await TournamentService.updateStaffNotes(id, participantId, userId, staffNotes ?? null);

    res.json(participant);
  } catch (error: any) {
    return handleTournamentError(error, res);
  }
});

// Protected route: Player update deck during check-in phase
// deckId can be null to remove the deck (only allowed before check-in period)
router.patch('/:id/checkin-deck', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;
    const { deckId } = req.body;

    // deckId can be null/undefined to remove the deck
    const participant = await TournamentService.updateCheckInDeck(id, userId, deckId || null);

    res.json(participant);
  } catch (error: any) {
    return handleTournamentError(error, res);
  }
});

// Protected route: Player update colors (for tournaments with requireColors)
router.patch('/:id/participant-colors', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;
    const { colors } = req.body;

    // Validate colors array
    const validColors = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];
    if (!Array.isArray(colors) || !colors.every(c => validColors.includes(c))) {
      return res.status(400).json({ error: 'Invalid colors' });
    }

    const participant = await TournamentService.updateParticipantColors(id, userId, colors);

    res.json(participant);
  } catch (error: any) {
    return handleTournamentError(error, res);
  }
});

// ============================================
// TOURNAMENT MATCH SYSTEM ROUTES
// ============================================

// Générer une nouvelle ronde
router.post('/:id/rounds', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.userId!;

    const round = await TournamentMatchService.generateRound(id, userId);
    res.status(201).json(round);
  } catch (error: any) {
    res.status(error.message === 'UNAUTHORIZED' ? 403 : 400).json({ error: error.message });
  }
});

// Démarrer le Top Cut (mode Hybride uniquement)
router.post('/:id/start-top-cut', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.userId!;
    const result = await TournamentMatchService.startTopCut(id, userId);
    res.status(200).json(result);
  } catch (error: any) {
    res.status(error.message === 'UNAUTHORIZED' ? 403 : 400).json({ error: error.message });
  }
});

// Annuler le Top Cut (mode Hybride uniquement) : supprime les rondes d'élimination
router.post('/:id/cancel-top-cut', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.userId!;
    const result = await TournamentMatchService.cancelTopCut(id, userId);
    res.status(200).json(result);
  } catch (error: any) {
    res.status(error.message === 'UNAUTHORIZED' ? 403 : 400).json({ error: error.message });
  }
});

// Terminer un tournoi
router.post('/:id/complete', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.userId!;
    const result = await TournamentMatchService.completeTournament(id, userId);
    res.status(200).json(result);
  } catch (error: any) {
    res.status(error.message === 'UNAUTHORIZED' ? 403 : 400).json({ error: error.message });
  }
});

// Récupérer toutes les rondes d'un tournoi
router.get('/:id/rounds', optionalAuthenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const rounds = await TournamentService.getRounds(id, req.userId);
    res.json(sanitizeNestedUsers(rounds));
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Récupérer une ronde spécifique avec ses matchs
router.get('/:id/rounds/:roundId', optionalAuthenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id, roundId } = req.params;

    const round = await TournamentService.getRoundWithMatches(id, roundId, req.userId);
    if (!round) {
      return res.status(404).json({ error: 'Round not found' });
    }
    res.json(round);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Publier une ronde
router.post('/:id/rounds/:roundId/publish', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id, roundId } = req.params;
    const userId = req.userId!;

    await TournamentMatchService.publishRound(roundId, id, userId);
    res.json({ success: true });
  } catch (error: any) {
    res.status(error.message === 'UNAUTHORIZED' ? 403 : 400).json({ error: error.message });
  }
});

// Démarrer le timer d'une ronde (créateur, TO, Head Judge, ADMIN)
router.post('/:id/rounds/:roundId/start-timer', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id, roundId } = req.params;
    const userId = req.userId!;

    // Vérifier les permissions
    const tournament = await prisma.tournament.findUnique({
      where: { id },
      select: {
        creatorId: true,
        staff: {
          where: { userId },
        },
      },
    });

    if (!tournament) {
      return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });

    const isCreator = tournament.creatorId === userId;
    const isStaff = tournament.staff.length > 0;
    const isLHAdmin = user?.role === 'ADMIN';

    if (!isCreator && !isStaff && !isLHAdmin) {
      return res.status(403).json({ error: 'NO_PERMISSION' });
    }

    const result = await TournamentMatchService.startRoundTimer(roundId, id, userId);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Ajuster le timer global d'une ronde (créateur, TO ADMIN, Head Judge, ADMIN LH)
const timerAdjustmentSchema = z.object({
  minutes: z.number().int().min(-60).max(60).refine(v => v !== 0, 'Adjustment must be non-zero'),
});

router.post('/:id/rounds/:roundId/timer-adjustment', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id, roundId } = req.params;
    const userId = req.userId!;
    const { minutes } = timerAdjustmentSchema.parse(req.body);

    // Vérifier les permissions
    const tournament = await prisma.tournament.findUnique({
      where: { id },
      select: {
        creatorId: true,
        staff: {
          where: { userId },
        },
      },
    });

    if (!tournament) {
      return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });

    const isCreator = tournament.creatorId === userId;
    const isStaffAdmin = tournament.staff.some(s => s.roles.includes('ADMIN'));
    const isStaffHeadJudge = tournament.staff.some(s => s.roles.includes('HEAD_JUDGE'));
    const isLHAdmin = user?.role === 'ADMIN';

    if (!isCreator && !isStaffAdmin && !isStaffHeadJudge && !isLHAdmin) {
      return res.status(403).json({ error: 'NO_PERMISSION' });
    }

    const result = await TournamentMatchService.adjustRoundTimer(roundId, id, userId, minutes);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Supprimer une ronde
router.delete('/:id/rounds/:roundId', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id, roundId } = req.params;
    const userId = req.userId!;
    const user = req.user;

    // Check permissions for deleting published rounds
    const tournament = await prisma.tournament.findUnique({
      where: { id },
      include: {
        staff: {
          where: { userId },
        },
      },
    });

    if (!tournament) {
      return res.status(404).json({ error: 'Tournament not found' });
    }

    const isCreator = tournament.creatorId === userId;
    const isStaffAdmin = tournament.staff.some(s => s.roles.includes('ADMIN'));
    const isStaffHeadJudge = tournament.staff.some(s => s.roles.includes('HEAD_JUDGE'));
    const isLHAdmin = user?.role === 'ADMIN';

    // Can delete published rounds: creator, staff admin, head judge, or LH admin
    const canDeletePublished = isCreator || isStaffAdmin || isStaffHeadJudge || isLHAdmin;

    if (!canDeletePublished) {
      return res.status(403).json({ error: 'UNAUTHORIZED' });
    }

    await TournamentMatchService.deleteRound(roundId, id, userId, canDeletePublished);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Récupérer tous les matchs d'un tournoi
router.get('/:id/matches', optionalAuthenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { roundId } = req.query;
    const userId = req.user?.id;

    const matches = await TournamentService.getMatches(id, roundId as string | undefined, userId);
    res.json(sanitizeNestedUsers(matches));
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Éditer un match (avant publication)
router.patch('/:id/matches/:matchId', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { matchId } = req.params;
    const userId = req.userId!;
    const { player1Id, player2Id, tableNumber } = req.body;

    await TournamentMatchService.editMatch(matchId, userId, {
      player1Id,
      player2Id,
      tableNumber,
    });
    res.json({ success: true });
  } catch (error: any) {
    res.status(error.message === 'UNAUTHORIZED' ? 403 : 400).json({ error: error.message });
  }
});

// Reporter un résultat de match
const reportResultSchema = z.object({
  resultType: z.enum([
    'WIN_1_0', 'WIN_2_0', 'WIN_2_1', 'WIN_3_0', 'WIN_3_1', 'WIN_3_2',
    'WIN_1_0_INCOMPLETE', 'WIN_1_1_INCOMPLETE', 'WIN_1_1_DRAW', // BO3 incomplets
    'WIN_1_0_INCOMPLETE_BO5', 'WIN_2_0_INCOMPLETE', 'WIN_2_1_INCOMPLETE', 'WIN_2_2_DRAW', // BO5 incomplets
    'DRAW', 'BYE', 'WIN_BY_FORFEIT'
  ]),
  winnerId: z.string().optional().nullable(),
});

router.post('/:id/matches/:matchId/result', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { matchId } = req.params;
    const userId = req.userId!;
    const { resultType, winnerId } = reportResultSchema.parse(req.body);

    await TournamentMatchService.reportResult(
      matchId,
      userId,
      resultType as MatchResultType,
      winnerId
    );
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Override un résultat (arbitres)
const overrideResultSchema = z.object({
  resultType: z.enum([
    'WIN_1_0', 'WIN_2_0', 'WIN_2_1', 'WIN_3_0', 'WIN_3_1', 'WIN_3_2',
    'WIN_1_0_INCOMPLETE', 'WIN_1_1_INCOMPLETE', 'WIN_1_1_DRAW', // BO3 incomplets
    'WIN_1_0_INCOMPLETE_BO5', 'WIN_2_0_INCOMPLETE', 'WIN_2_1_INCOMPLETE', 'WIN_2_2_DRAW', // BO5 incomplets
    'DRAW', 'BYE', 'WIN_BY_FORFEIT'
  ]),
  winnerId: z.string().nullable(),
  reason: z.string().optional(),
});

router.post('/:id/matches/:matchId/override', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { matchId } = req.params;
    const userId = req.userId!;
    const { resultType, winnerId, reason } = overrideResultSchema.parse(req.body);

    await TournamentMatchService.overrideResult(
      matchId,
      userId,
      resultType as MatchResultType,
      winnerId,
      reason
    );
    res.json({ success: true });
  } catch (error: any) {
    res.status(error.message === 'UNAUTHORIZED' ? 403 : 400).json({ error: error.message });
  }
});

// ============================================
// MATCH INCIDENTS
// ============================================

const createIncidentSchema = z.object({
  message: z.string().min(1).max(500),
});

// Créer un incident pour un match (joueur uniquement)
router.post('/:id/matches/:matchId/incidents', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id, matchId } = req.params;
    const userId = req.userId!;
    const { message } = createIncidentSchema.parse(req.body);

    const incident = await TournamentMatchIncidentService.createIncident(id, matchId, userId, message);
    res.json(incident);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Récupérer les incidents d'un match (admin/arbitre uniquement)
router.get('/:id/matches/:matchId/incidents', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id, matchId } = req.params;
    const userId = req.userId!;

    const incidents = await TournamentMatchIncidentService.getMatchIncidents(id, matchId, userId);
    res.json(sanitizeNestedUsers(incidents));
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Résoudre tous les incidents d'un match (admin/arbitre uniquement)
router.post('/:id/matches/:matchId/incidents/resolve', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id, matchId } = req.params;
    const userId = req.userId!;

    await TournamentMatchIncidentService.resolveMatchIncidents(id, matchId, userId);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Récupérer tous les incidents non résolus d'un tournoi (admin/arbitre uniquement)
router.get('/:id/incidents', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.userId!;

    const incidents = await TournamentMatchIncidentService.getTournamentIncidents(id, userId);
    res.json(sanitizeNestedUsers(incidents));
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Récupérer les IDs des matchs avec incidents pour un joueur
router.get('/:id/my-incidents', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.userId!;

    // Get user's participant ID for this tournament
    // (player1Id and player2Id are participantIds, not userIds)
    const participant = await prisma.tournamentParticipant.findFirst({
      where: { tournamentId: id, userId },
    });

    if (!participant) {
      res.json([]);
      return;
    }

    // Get all unresolved incidents for matches where user is a player
    const incidents = await prisma.tournamentMatchIncident.findMany({
      where: {
        match: {
          tournamentId: id,
          OR: [
            { player1Id: participant.id },
            { player2Id: participant.id }
          ]
        },
        resolved: false
      },
      select: {
        matchId: true
      }
    });

    // Return array of match IDs with incidents
    const matchIds = [...new Set(incidents.map(i => i.matchId))];
    res.json(matchIds);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// ============================================
// LORE COUNTERS
// ============================================

const updateLoreSchema = z.object({
  loreValue: z.number().int().min(0).max(9999),
});

// Mettre à jour le compteur de Lore du joueur
router.patch('/:id/matches/:matchId/lore', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { matchId } = req.params;
    const userId = req.userId!;
    const { loreValue } = updateLoreSchema.parse(req.body);

    const updatedMatch = await TournamentMatchService.updatePlayerLore(matchId, userId, loreValue);
    res.json(updatedMatch);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// ============================================
// TIME EXTENSION
// ============================================

const timeExtensionSchema = z.object({
  minutes: z.number().int().min(1).max(60),
});

// Ajouter une extension de temps à un match (créateur, TO, Head Judge, judges approuvés, ADMIN)
router.post('/:id/matches/:matchId/time-extension', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id, matchId } = req.params;
    const userId = req.userId!;
    const { minutes } = timeExtensionSchema.parse(req.body);

    // Vérifier les permissions
    const tournament = await prisma.tournament.findUnique({
      where: { id },
      select: {
        creatorId: true,
        staff: {
          where: { userId },
        },
      },
    });

    if (!tournament) {
      return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });

    const isCreator = tournament.creatorId === userId;
    const isStaff = tournament.staff.length > 0;
    const isLHAdmin = user?.role === 'ADMIN';

    if (!isCreator && !isStaff && !isLHAdmin) {
      return res.status(403).json({ error: 'NO_PERMISSION' });
    }

    const result = await TournamentMatchService.addTimeExtension(matchId, id, userId, minutes);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// ============================================
// MATCH CHAT
// ============================================

const sendMessageSchema = z.object({
  content: z.string().min(1).max(500),
});

// Get chat messages for a match
router.get('/:id/matches/:matchId/chat', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { matchId } = req.params;
    const userId = req.userId!;
    const limit = parseInt(req.query.limit as string) || 50;
    const before = req.query.before as string | undefined;

    const messages = await MatchChatService.getMessages(matchId, userId, limit, before);
    res.json(messages);
  } catch (error: any) {
    handleTournamentError(error, res);
  }
});

// Send a chat message
router.post('/:id/matches/:matchId/chat', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { matchId } = req.params;
    const userId = req.userId!;
    const { content } = sendMessageSchema.parse(req.body);

    const message = await MatchChatService.sendMessage(matchId, userId, content);
    res.status(201).json(message);
  } catch (error: any) {
    handleTournamentError(error, res);
  }
});

// ============================================
// STANDINGS
// ============================================

// Récupérer le classement d'un tournoi
router.get('/:id/standings', optionalAuthenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.userId;

    // Get tournament with staff info
    const tournament = await prisma.tournament.findUnique({
      where: { id },
      select: {
        status: true,
        publicDecklists: true,
        publicColors: true,
        publicStandings: true,
        liveStandings: true,
        creatorId: true,
        staff: userId ? {
          where: { userId },
        } : false,
      },
    });

    if (!tournament) {
      return res.status(404).json({ error: 'Tournament not found' });
    }

    // Hidden standings never leave the server, so they cannot be read from the network tab
    const isOrganizer = !!userId &&
      (tournament.creatorId === userId || tournament.staff.length > 0 || req.user?.role === 'ADMIN');
    const standingsVisibility = getStandingsVisibility(tournament, isOrganizer);
    if (standingsVisibility === 'HIDDEN') {
      return res.json([]);
    }

    const standings = await TournamentStandingsService.getStandings(id, standingsVisibility === 'LIVE');

    // Check if user is a staff judge
    const staffArray = tournament.staff as any[];
    const isStaffJudge = userId && staffArray && staffArray.some(
      (s: any) => s.roles?.includes('HEAD_JUDGE') || s.roles?.includes('JUDGE')
    );

    const visibility = getDeckVisibility(tournament, !!isStaffJudge);

    // Always strip staffNotes and notes, and hide deck info the user cannot see
    const sanitizedStandings = standings.map(standing => {
      if (!standing.participant) return standing;
      const { staffNotes, notes, ...participantRest } = standing.participant;
      return { ...standing, participant: sanitizeParticipantDeck(participantRest, visibility) };
    });

    res.json(sanitizeNestedUsers(sanitizedStandings));
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get team standings for tournaments (teams with 2+ participants)
router.get('/:id/team-standings', optionalAuthenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.userId;

    const tournament = await prisma.tournament.findUnique({
      where: { id },
      select: {
        structure: true,
        status: true,
        publicColors: true,
        publicDecklists: true,
        publicStandings: true,
        liveStandings: true,
        creatorId: true,
        staff: userId ? {
          where: { userId },
        } : false,
      },
    });

    if (!tournament) {
      return res.status(404).json({ error: 'Tournament not found' });
    }

    // Hidden standings never leave the server, so they cannot be read from the network tab
    const isOrganizer = !!userId &&
      (tournament.creatorId === userId || tournament.staff.length > 0 || req.user?.role === 'ADMIN');
    const standingsVisibility = getStandingsVisibility(tournament, isOrganizer);
    if (standingsVisibility === 'HIDDEN') {
      return res.json([]);
    }

    const teamStandings = await TournamentStandingsService.calculateTeamStandings(
      id,
      tournament.structure,
      standingsVisibility === 'LIVE'
    );

    // Check if user is a staff judge
    const staffArray = tournament.staff as any[];
    const isStaffJudge = userId && staffArray && staffArray.some(
      (s: any) => s.roles?.includes('HEAD_JUDGE') || s.roles?.includes('JUDGE')
    );

    const { canViewColors } = getDeckVisibility(tournament, !!isStaffJudge);

    // If user cannot view colors, remove deckColors from team standings
    if (!canViewColors) {
      const sanitizedTeamStandings = teamStandings.map(team => ({
        ...team,
        members: team.members.map(member => ({
          ...member,
          deckColors: null,
        })),
      }));
      return res.json(sanitizedTeamStandings);
    }

    res.json(teamStandings);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Force recalculate standings (TO, creator, head judge, admin only)
router.post('/:id/standings/recalculate', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.userId!;
    const userRole = req.user?.role;

    // Check permissions
    const tournament = await prisma.tournament.findUnique({
      where: { id },
      select: {
        creatorId: true,
        staff: {
          where: { userId },
        },
      },
    });

    if (!tournament) {
      return res.status(404).json({ error: 'Tournament not found' });
    }

    const isCreator = tournament.creatorId === userId;
    const isStaff = tournament.staff.length > 0;
    const isLHAdmin = userRole === 'ADMIN';

    if (!isCreator && !isStaff && !isLHAdmin) {
      return res.status(403).json({ error: 'UNAUTHORIZED' });
    }

    await TournamentStandingsService.recalculateAllStandings(id);

    // Notify all clients that standings have been updated
    TournamentSocketService.emitStandingsUpdated(id);

    res.json({ success: true });
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Drop un joueur
router.post('/:id/players/:participantId/drop', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id, participantId } = req.params;
    const userId = req.userId!;

    await TournamentMatchService.dropPlayer(id, participantId, userId);
    res.json({ success: true });
  } catch (error: any) {
    res.status(error.message === 'UNAUTHORIZED' ? 403 : 400).json({ error: error.message });
  }
});

// Annuler le drop d'un joueur
router.post('/:id/players/:participantId/undrop', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id, participantId } = req.params;
    const userId = req.userId!;

    await TournamentMatchService.undropPlayer(id, participantId, userId);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Récupérer l'historique d'un tournoi
router.get('/:id/history', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const history = await TournamentHistoryService.getHistory(id);
    res.json(sanitizeNestedUsers(history));
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ============================================
// STAFF MANAGEMENT ROUTES
// ============================================

// Zod schema for staff management
const addStaffSchema = z.object({
  userId: z.string().min(1),
  roles: z.array(z.enum(['ADMIN', 'HEAD_JUDGE', 'JUDGE'])).min(1),
});

const updateStaffSchema = z.object({
  roles: z.array(z.enum(['ADMIN', 'HEAD_JUDGE', 'JUDGE'])).min(1),
});

// Get tournament staff
router.get('/:id/staff', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.userId!;

    // Check if user can manage tournament
    const [tournament, user] = await Promise.all([
      prisma.tournament.findUnique({
        where: { id },
        select: {
          creatorId: true,
          staff: {
            where: { userId, roles: { has: TournamentRole.ADMIN } },
          },
        },
      }),
      prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      }),
    ]);

    if (!tournament) {
      return res.status(404).json({ error: 'Tournament not found' });
    }

    const isLHAdmin = user?.role === 'ADMIN';
    const isCreator = tournament.creatorId === userId;
    const isStaffAdmin = tournament.staff.length > 0;

    if (!isLHAdmin && !isCreator && !isStaffAdmin) {
      return res.status(403).json({ error: 'Permission denied' });
    }

    // Fetch all staff members
    const staff = await prisma.tournamentStaff.findMany({
      where: { tournamentId: id },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
      },
      orderBy: [
        { createdAt: 'asc' },
      ],
    });

    res.json(sanitizeNestedUsers(staff));
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Add staff member to tournament
router.post('/:id/staff', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.userId!;

    const validatedData = addStaffSchema.parse(req.body);

    // Check if user can manage tournament
    const [tournament, user] = await Promise.all([
      prisma.tournament.findUnique({
        where: { id },
        select: {
          creatorId: true,
          staff: {
            where: { userId, roles: { has: TournamentRole.ADMIN } },
          },
        },
      }),
      prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      }),
    ]);

    if (!tournament) {
      return res.status(404).json({ error: 'Tournament not found' });
    }

    const isLHAdmin = user?.role === 'ADMIN';
    const isCreator = tournament.creatorId === userId;
    const isStaffAdmin = tournament.staff.length > 0;

    if (!isLHAdmin && !isCreator && !isStaffAdmin) {
      return res.status(403).json({ error: 'Permission denied' });
    }

    // Check if user to add exists
    const targetUser = await prisma.user.findUnique({
      where: { id: validatedData.userId },
    });

    if (!targetUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if user is already staff
    const existingStaff = await prisma.tournamentStaff.findUnique({
      where: {
        tournamentId_userId: {
          tournamentId: id,
          userId: validatedData.userId,
        },
      },
    });

    if (existingStaff) {
      return res.status(400).json({ error: 'User is already a staff member' });
    }

    // Create staff entry
    const staff = await prisma.tournamentStaff.create({
      data: {
        tournamentId: id,
        userId: validatedData.userId,
        roles: validatedData.roles as TournamentRole[],
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
      },
    });

    res.status(201).json(sanitizeNestedUsers(staff));
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.issues });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update staff member role
router.patch('/:id/staff/:staffId', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id, staffId } = req.params;
    const userId = req.userId!;

    const validatedData = updateStaffSchema.parse(req.body);

    // Check if user can manage tournament
    const [tournament, user] = await Promise.all([
      prisma.tournament.findUnique({
        where: { id },
        select: {
          creatorId: true,
          staff: {
            where: { userId, roles: { has: TournamentRole.ADMIN } },
          },
        },
      }),
      prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      }),
    ]);

    if (!tournament) {
      return res.status(404).json({ error: 'Tournament not found' });
    }

    const isLHAdmin = user?.role === 'ADMIN';
    const isCreator = tournament.creatorId === userId;
    const isStaffAdmin = tournament.staff.length > 0;

    if (!isLHAdmin && !isCreator && !isStaffAdmin) {
      return res.status(403).json({ error: 'Permission denied' });
    }

    // Check if staff entry exists
    const existingStaff = await prisma.tournamentStaff.findUnique({
      where: { id: staffId },
    });

    if (!existingStaff || existingStaff.tournamentId !== id) {
      return res.status(404).json({ error: 'Staff member not found' });
    }

    // Update staff roles
    const staff = await prisma.tournamentStaff.update({
      where: { id: staffId },
      data: {
        roles: validatedData.roles as TournamentRole[],
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
      },
    });

    res.json(sanitizeNestedUsers(staff));
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.issues });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Remove staff member from tournament
router.delete('/:id/staff/:staffId', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id, staffId } = req.params;
    const userId = req.userId!;

    // Check if user can manage tournament
    const [tournament, user] = await Promise.all([
      prisma.tournament.findUnique({
        where: { id },
        select: {
          creatorId: true,
          staff: {
            where: { userId, roles: { has: TournamentRole.ADMIN } },
          },
        },
      }),
      prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      }),
    ]);

    if (!tournament) {
      return res.status(404).json({ error: 'Tournament not found' });
    }

    const isLHAdmin = user?.role === 'ADMIN';
    const isCreator = tournament.creatorId === userId;
    const isStaffAdmin = tournament.staff.length > 0;

    if (!isLHAdmin && !isCreator && !isStaffAdmin) {
      return res.status(403).json({ error: 'Permission denied' });
    }

    // Check if staff entry exists
    const existingStaff = await prisma.tournamentStaff.findUnique({
      where: { id: staffId },
    });

    if (!existingStaff || existingStaff.tournamentId !== id) {
      return res.status(404).json({ error: 'Staff member not found' });
    }

    // Delete staff entry
    await prisma.tournamentStaff.delete({
      where: { id: staffId },
    });

    res.json({ success: true });
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
