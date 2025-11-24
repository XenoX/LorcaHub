import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { TournamentService } from '../services/tournament/TournamentService';
import { TournamentMatchService } from '../services/tournament/TournamentMatchService';
import { TournamentMatchIncidentService } from '../services/tournament/TournamentMatchIncidentService';
import { TournamentStandingsService } from '../services/tournament/TournamentStandingsService';
import { TournamentHistoryService } from '../services/tournament/TournamentHistoryService';
import { authenticate, optionalAuthenticate, AuthRequest } from '../middleware/auth';
import { MatchResultType } from '@prisma/client';
import { sanitizeNestedUsers } from '../utils/userSanitizer';

const router = Router();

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
  format: z.enum(['CORE', 'INFINITY']),
  proxiesAllowed: z.boolean().optional().default(false),
  streamUrl: z.string().url().optional(),
  isPublic: z.boolean().optional().default(true),
  organizedBy: z.string().max(100).optional(),
  timezone: z.string().min(1).max(100),
  imageUrl: imageUrlSchema.optional().nullable(),
  tournamentOrganizerId: z.string().optional(),
  headJudgeId: z.string().optional(),
  structure: z.enum(['SWISS', 'SINGLE_ELIMINATION', 'HYBRID']).optional().default('SWISS'),
  numberOfRounds: z.number().int().min(1).max(15).optional(),
  matchFormat: z.enum(['BO1', 'BO3', 'BO5']).optional().default('BO3'),
  roundDurationMinutes: z.number().int().min(1).max(600).optional(),
  requireDeckRegistration: z.boolean().optional().default(true),
  requireApproval: z.boolean().optional().default(false),
  topCutSize: z.number().int().min(4).max(64).optional().refine(
    (n) => !n || (n & (n - 1)) === 0,
    { message: 'Top Cut size must be a power of 2 (4, 8, 16, 32, 64)' }
  ),
  topCutMatchFormat: z.enum(['BO1', 'BO3', 'BO5']).optional(),
  thirdPlaceMatch: z.boolean().optional().default(true),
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
  format: z.enum(['CORE', 'INFINITY']).optional(),
  proxiesAllowed: z.boolean().optional(),
  streamUrl: z.string().url().optional().nullable(),
  isPublic: z.boolean().optional(),
  organizedBy: z.string().max(100).optional().nullable(),
  timezone: z.string().min(1).max(100).optional(),
  imageUrl: imageUrlSchema.optional().nullable(),
  tournamentOrganizerId: z.string().optional().nullable(),
  headJudgeId: z.string().optional().nullable(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ONGOING', 'COMPLETED', 'CANCELLED']).optional(),
  structure: z.enum(['SWISS', 'SINGLE_ELIMINATION', 'HYBRID']).optional(),
  numberOfRounds: z.number().int().min(1).max(15).optional().nullable(),
  matchFormat: z.enum(['BO1', 'BO3', 'BO5']).optional(),
  roundDurationMinutes: z.number().int().min(1).max(600).optional().nullable(),
  requireDeckRegistration: z.boolean().optional(),
  requireApproval: z.boolean().optional(),
  topCutSize: z.number().int().min(4).max(64).optional().nullable().refine(
    (n) => !n || (n & (n - 1)) === 0,
    { message: 'Top Cut size must be a power of 2 (4, 8, 16, 32, 64)' }
  ),
  topCutMatchFormat: z.enum(['BO1', 'BO3', 'BO5']).optional().nullable(),
  thirdPlaceMatch: z.boolean().optional(),
  checkInEnabled: z.boolean().optional(),
  checkInStartMinutes: z.number().int().min(0).max(1440).optional(),
  checkInEndMinutes: z.number().int().min(0).max(1440).optional(),
});

const registerParticipantSchema = z.object({
  role: z.enum(['PLAYER', 'JUDGE', 'STREAMER']),
  deckId: z.string().optional(),
  streamUrl: z.string().url().optional(),
  notes: z.string().max(500).optional(),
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
    res.status(500).json({ error: error.message });
  }
});

// Protected route: Get user's tournaments with roles
router.get('/my', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const tournaments = await TournamentService.getMyTournaments(userId);
    res.json(sanitizeNestedUsers(tournaments));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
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
    res.status(500).json({ error: error.message });
  }
});

// Public route: Get tournament broadcast message only (lightweight polling endpoint)
router.get('/:id/broadcast', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const broadcastMessage = await TournamentService.getBroadcastMessage(id);

    res.json({ broadcastMessage });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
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
        tournamentOrganizerId: true,
      },
    });

    if (!tournament) {
      return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
    }

    // Check if user is creator, TO, or admin
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });

    const isCreator = tournament.creatorId === userId;
    const isTO = tournament.tournamentOrganizerId === userId;
    const isAdmin = user?.role === 'ADMIN';

    if (!isCreator && !isTO && !isAdmin) {
      return res.status(403).json({ error: 'NO_PERMISSION' });
    }

    // Update broadcast message (null to clear it)
    await TournamentService.updateBroadcastMessage(id, broadcastMessage || null);

    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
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
    res.status(500).json({ error: error.message });
  }
});

// Protected route: Create tournament
router.post('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const validatedData = createTournamentSchema.parse(req.body);
    const userId = req.user!.id;

    const tournament = await TournamentService.createTournament(userId, validatedData);

    res.status(201).json(tournament);
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'INVALID_DATA', details: error.errors });
    }
    res.status(500).json({ error: error.message });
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
    if (error.message === 'TOURNAMENT_NOT_FOUND') {
      return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
    }
    if (error.message === 'UNAUTHORIZED') {
      return res.status(403).json({ error: 'UNAUTHORIZED_TOURNAMENT_UPDATE' });
    }
    if (error.message === 'TOURNAMENT_ALREADY_STARTED') {
      return res.status(400).json({ error: 'TOURNAMENT_ALREADY_STARTED' });
    }
    if (error.message === 'MAX_PLAYERS_BELOW_APPROVED_COUNT') {
      return res.status(400).json({ error: 'MAX_PLAYERS_BELOW_APPROVED_COUNT' });
    }
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'INVALID_DATA', details: error.errors });
    }
    res.status(500).json({ error: error.message });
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
    if (error.message === 'TOURNAMENT_NOT_FOUND') {
      return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
    }
    if (error.message === 'UNAUTHORIZED') {
      return res.status(403).json({ error: 'UNAUTHORIZED_TOURNAMENT_DELETE' });
    }
    if (error.message === 'TOURNAMENT_ALREADY_STARTED') {
      return res.status(400).json({ error: 'TOURNAMENT_ALREADY_STARTED' });
    }
    res.status(500).json({ error: error.message });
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
    if (error.message === 'TOURNAMENT_NOT_FOUND') {
      return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
    }
    if (error.message === 'TOURNAMENT_NOT_PUBLISHED') {
      return res.status(400).json({ error: 'TOURNAMENT_NOT_PUBLISHED' });
    }
    if (error.message === 'TOURNAMENT_FULL') {
      return res.status(400).json({ error: 'TOURNAMENT_FULL' });
    }
    if (error.message === 'ALREADY_REGISTERED') {
      return res.status(400).json({ error: 'ALREADY_REGISTERED' });
    }
    if (error.message === 'DECK_REQUIRED') {
      return res.status(400).json({ error: 'DECK_REQUIRED' });
    }
    if (error.message === 'DECK_NOT_FOUND') {
      return res.status(404).json({ error: 'DECK_NOT_FOUND' });
    }
    if (error.message === 'DECK_FORMAT_MISMATCH') {
      return res.status(400).json({ error: 'DECK_FORMAT_MISMATCH' });
    }
    if (error.message === 'STREAM_URL_REQUIRED') {
      return res.status(400).json({ error: 'STREAM_URL_REQUIRED' });
    }
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'INVALID_DATA', details: error.errors });
    }
    res.status(500).json({ error: error.message });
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
    if (error.message === 'TOURNAMENT_NOT_FOUND') {
      return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
    }
    if (error.message === 'NOT_REGISTERED') {
      return res.status(400).json({ error: 'NOT_REGISTERED' });
    }
    if (error.message === 'TOURNAMENT_ALREADY_STARTED') {
      return res.status(400).json({ error: 'TOURNAMENT_ALREADY_STARTED' });
    }
    res.status(500).json({ error: error.message });
  }
});

// Protected route: Get non-checked-in players (for warning before start)
router.get('/:id/non-checked-in-players', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const players = await TournamentService.getNonCheckedInPlayers(id);
    res.json(players);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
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
    if (error.message === 'TOURNAMENT_NOT_FOUND') {
      return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
    }
    if (error.message === 'UNAUTHORIZED') {
      return res.status(403).json({ error: 'UNAUTHORIZED_START_TOURNAMENT' });
    }
    if (error.message === 'TOURNAMENT_NOT_PUBLISHED') {
      return res.status(400).json({ error: 'TOURNAMENT_NOT_PUBLISHED' });
    }
    if (error.message === 'TOURNAMENT_ALREADY_STARTED') {
      return res.status(400).json({ error: 'TOURNAMENT_ALREADY_STARTED' });
    }
    res.status(500).json({ error: error.message });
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
    if (error.message === 'TOURNAMENT_NOT_FOUND') {
      return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
    }
    if (error.message === 'UNAUTHORIZED') {
      return res.status(403).json({ error: 'UNAUTHORIZED' });
    }
    if (error.message === 'TOURNAMENT_NOT_ONGOING') {
      return res.status(400).json({ error: 'TOURNAMENT_NOT_ONGOING' });
    }
    if (error.message === 'CANNOT_CANCEL_START_WITH_ROUNDS') {
      return res.status(400).json({ error: 'CANNOT_CANCEL_START_WITH_ROUNDS' });
    }
    res.status(500).json({ error: error.message });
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
    if (error.message === 'TOURNAMENT_NOT_FOUND') {
      return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
    }
    if (error.message === 'UNAUTHORIZED') {
      return res.status(403).json({ error: 'UNAUTHORIZED_CANCEL_TOURNAMENT' });
    }
    if (error.message === 'TOURNAMENT_ALREADY_COMPLETED') {
      return res.status(400).json({ error: 'TOURNAMENT_ALREADY_COMPLETED' });
    }
    if (error.message === 'ONLY_ADMIN_CAN_CANCEL_ONGOING') {
      return res.status(403).json({ error: 'ONLY_ADMIN_CAN_CANCEL_ONGOING_TOURNAMENT' });
    }
    res.status(500).json({ error: error.message });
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
    if (error.message === 'TOURNAMENT_NOT_FOUND') {
      return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
    }
    if (error.message === 'UNAUTHORIZED') {
      return res.status(403).json({ error: 'UNAUTHORIZED_VIEW_PARTICIPANTS' });
    }
    res.status(500).json({ error: error.message });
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
    if (error.message === 'TOURNAMENT_NOT_FOUND') {
      return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
    }
    if (error.message === 'UNAUTHORIZED') {
      return res.status(403).json({ error: 'UNAUTHORIZED_APPROVE_PARTICIPANT' });
    }
    if (error.message === 'PARTICIPANT_NOT_FOUND') {
      return res.status(404).json({ error: 'PARTICIPANT_NOT_FOUND' });
    }
    if (error.message === 'PARTICIPANT_NOT_PENDING') {
      return res.status(400).json({ error: 'PARTICIPANT_NOT_PENDING' });
    }
    if (error.message === 'TOURNAMENT_FULL') {
      return res.status(400).json({ error: 'TOURNAMENT_FULL' });
    }
    res.status(500).json({ error: error.message });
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
    if (error.message === 'TOURNAMENT_NOT_FOUND') {
      return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
    }
    if (error.message === 'UNAUTHORIZED') {
      return res.status(403).json({ error: 'UNAUTHORIZED_REJECT_PARTICIPANT' });
    }
    if (error.message === 'PARTICIPANT_NOT_FOUND') {
      return res.status(404).json({ error: 'PARTICIPANT_NOT_FOUND' });
    }
    if (error.message === 'PARTICIPANT_NOT_PENDING') {
      return res.status(400).json({ error: 'PARTICIPANT_NOT_PENDING' });
    }
    res.status(500).json({ error: error.message });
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
    if (error.message === 'TOURNAMENT_NOT_FOUND') {
      return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
    }
    if (error.message === 'TOURNAMENT_NOT_PUBLISHED') {
      return res.status(400).json({ error: 'TOURNAMENT_NOT_PUBLISHED' });
    }
    if (error.message === 'UNAUTHORIZED') {
      return res.status(403).json({ error: 'UNAUTHORIZED_WAITLIST_PARTICIPANT' });
    }
    if (error.message === 'PARTICIPANT_NOT_FOUND') {
      return res.status(404).json({ error: 'PARTICIPANT_NOT_FOUND' });
    }
    if (error.message === 'ONLY_PLAYERS_CAN_BE_WAITLISTED') {
      return res.status(400).json({ error: 'ONLY_PLAYERS_CAN_BE_WAITLISTED' });
    }
    if (error.message === 'PARTICIPANT_NOT_APPROVED') {
      return res.status(400).json({ error: 'PARTICIPANT_NOT_APPROVED' });
    }
    res.status(500).json({ error: error.message });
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
    if (error.message === 'TOURNAMENT_NOT_FOUND') {
      return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
    }
    if (error.message === 'UNAUTHORIZED') {
      return res.status(403).json({ error: 'UNAUTHORIZED_REMOVE_PARTICIPANT' });
    }
    if (error.message === 'PARTICIPANT_NOT_FOUND') {
      return res.status(404).json({ error: 'PARTICIPANT_NOT_FOUND' });
    }
    res.status(500).json({ error: error.message });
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
    if (error.message === 'TOURNAMENT_NOT_FOUND') {
      return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
    }
    if (error.message === 'TOURNAMENT_NOT_PUBLISHED') {
      return res.status(400).json({ error: 'TOURNAMENT_NOT_PUBLISHED' });
    }
    if (error.message === 'CHECKIN_NOT_ENABLED') {
      return res.status(400).json({ error: 'CHECKIN_NOT_ENABLED' });
    }
    if (error.message === 'CHECKIN_NOT_OPEN') {
      return res.status(400).json({ error: 'CHECKIN_NOT_OPEN' });
    }
    if (error.message === 'NOT_REGISTERED') {
      return res.status(400).json({ error: 'NOT_REGISTERED' });
    }
    if (error.message === 'ALREADY_CHECKED_IN') {
      return res.status(400).json({ error: 'ALREADY_CHECKED_IN' });
    }
    if (error.message === 'DECK_REQUIRED') {
      return res.status(400).json({ error: 'DECK_REQUIRED' });
    }
    if (error.message === 'DECK_NOT_FOUND') {
      return res.status(404).json({ error: 'DECK_NOT_FOUND' });
    }
    if (error.message === 'DECK_FORMAT_MISMATCH') {
      return res.status(400).json({ error: 'DECK_FORMAT_MISMATCH' });
    }
    res.status(500).json({ error: error.message });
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
    if (error.message === 'TOURNAMENT_NOT_FOUND') {
      return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
    }
    if (error.message === 'FORBIDDEN') {
      return res.status(403).json({ error: 'FORBIDDEN' });
    }
    if (error.message === 'TOURNAMENT_NOT_PUBLISHED') {
      return res.status(400).json({ error: 'TOURNAMENT_NOT_PUBLISHED' });
    }
    if (error.message === 'MANUAL_CHECKIN_NOT_ALLOWED') {
      return res.status(400).json({ error: 'MANUAL_CHECKIN_NOT_ALLOWED' });
    }
    if (error.message === 'PARTICIPANT_NOT_FOUND') {
      return res.status(404).json({ error: 'PARTICIPANT_NOT_FOUND' });
    }
    if (error.message === 'ALREADY_CHECKED_IN') {
      return res.status(400).json({ error: 'ALREADY_CHECKED_IN' });
    }
    res.status(500).json({ error: error.message });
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
    if (error.message === 'TOURNAMENT_NOT_FOUND') {
      return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
    }
    if (error.message === 'FORBIDDEN') {
      return res.status(403).json({ error: 'FORBIDDEN' });
    }
    if (error.message === 'TOURNAMENT_NOT_PUBLISHED') {
      return res.status(400).json({ error: 'TOURNAMENT_NOT_PUBLISHED' });
    }
    if (error.message === 'PARTICIPANT_NOT_FOUND') {
      return res.status(404).json({ error: 'PARTICIPANT_NOT_FOUND' });
    }
    if (error.message === 'NOT_CHECKED_IN') {
      return res.status(400).json({ error: 'NOT_CHECKED_IN' });
    }
    res.status(500).json({ error: error.message });
  }
});

// Protected route: Player update deck during check-in phase
router.patch('/:id/checkin-deck', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;
    const { deckId } = req.body;

    if (!deckId) {
      return res.status(400).json({ error: 'DECK_ID_REQUIRED' });
    }

    const participant = await TournamentService.updateCheckInDeck(id, userId, deckId);

    res.json(participant);
  } catch (error: any) {
    if (error.message === 'TOURNAMENT_NOT_FOUND') {
      return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
    }
    if (error.message === 'TOURNAMENT_NOT_PUBLISHED') {
      return res.status(400).json({ error: 'TOURNAMENT_NOT_PUBLISHED' });
    }
    if (error.message === 'DECK_NOT_REQUIRED') {
      return res.status(400).json({ error: 'DECK_NOT_REQUIRED' });
    }
    if (error.message === 'CHECKIN_NOT_ENABLED') {
      return res.status(400).json({ error: 'CHECKIN_NOT_ENABLED' });
    }
    if (error.message === 'CHECKIN_NOT_OPEN') {
      return res.status(400).json({ error: 'CHECKIN_NOT_OPEN' });
    }
    if (error.message === 'NOT_REGISTERED') {
      return res.status(400).json({ error: 'NOT_REGISTERED' });
    }
    if (error.message === 'NOT_CHECKED_IN') {
      return res.status(400).json({ error: 'NOT_CHECKED_IN' });
    }
    if (error.message === 'DECK_NOT_FOUND') {
      return res.status(404).json({ error: 'DECK_NOT_FOUND' });
    }
    if (error.message === 'INVALID_DECK_FORMAT') {
      return res.status(400).json({ error: 'INVALID_DECK_FORMAT' });
    }
    if (error.message === 'INVALID_DECK') {
      return res.status(400).json({ error: 'INVALID_DECK' });
    }
    res.status(500).json({ error: error.message });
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
    res.status(400).json({ error: error.message });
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
    res.status(400).json({ error: error.message });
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
    res.status(400).json({ error: error.message });
  }
});

// Récupérer toutes les rondes d'un tournoi
router.get('/:id/rounds', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const rounds = await TournamentService.getRounds(id);
    res.json(sanitizeNestedUsers(rounds));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Récupérer une ronde spécifique avec ses matchs
router.get('/:id/rounds/:roundId', async (req: AuthRequest, res: Response) => {
  try {
    const { roundId } = req.params;

    const round = await TournamentService.getRoundWithMatches(roundId);
    res.json(round);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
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
    res.status(400).json({ error: error.message });
  }
});

// Supprimer une ronde (seulement si non publiée)
router.delete('/:id/rounds/:roundId', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id, roundId } = req.params;
    const userId = req.userId!;

    await TournamentMatchService.deleteRound(roundId, id, userId);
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
    res.status(500).json({ error: error.message });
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
    res.status(400).json({ error: error.message });
  }
});

// Reporter un résultat de match
const reportResultSchema = z.object({
  resultType: z.enum(['WIN_1_0', 'WIN_2_0', 'WIN_2_1', 'WIN_3_0', 'WIN_3_1', 'WIN_3_2', 'DRAW', 'BYE', 'WIN_BY_FORFEIT']),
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
  resultType: z.enum(['WIN_1_0', 'WIN_2_0', 'WIN_2_1', 'WIN_3_0', 'WIN_3_1', 'WIN_3_2', 'DRAW', 'BYE', 'WIN_BY_FORFEIT']),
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
    res.status(400).json({ error: error.message });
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

    // Get all unresolved incidents for matches where user is a player
    const incidents = await prisma.tournamentMatchIncident.findMany({
      where: {
        match: {
          tournamentId: id,
          OR: [
            { player1Id: userId },
            { player2Id: userId }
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
// STANDINGS
// ============================================

// Récupérer le classement d'un tournoi
router.get('/:id/standings', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    // Get tournament status
    const tournament = await prisma.tournament.findUnique({
      where: { id },
      select: { status: true },
    });

    if (!tournament) {
      return res.status(404).json({ error: 'Tournament not found' });
    }

    const standings = await TournamentStandingsService.getStandings(id);

    // If tournament is not completed, remove tournamentDeck to prevent cheating
    if (tournament.status !== 'COMPLETED') {
      const sanitizedStandings = standings.map(standing => ({
        ...standing,
        participant: standing.participant ? {
          ...standing.participant,
          tournamentDeck: undefined,
        } : standing.participant,
      }));
      return res.json(sanitizeNestedUsers(sanitizedStandings));
    }

    res.json(sanitizeNestedUsers(standings));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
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
    res.status(500).json({ error: error.message });
  }
});

export default router;
