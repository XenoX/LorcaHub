import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { TeamService } from '../services/team/TeamService';
import { DeckService } from '../services/deck/DeckService';
import { parseDeckKind } from '../utils/deckKind';
import { DeckFolderService, DeckFolderScope } from '../services/deck/DeckFolderService';
import { folderNameSchema, setDeckFoldersSchema, sendDeckFolderError } from './deckFolders.routes';
import { mutationLimiter } from '../middleware/rateLimiter';
import { authenticate, optionalAuthenticate, AuthRequest } from '../middleware/auth';
import { upload } from '../config/multer';
import { UploadService } from '../services/upload/UploadService';

const router = Router();

// Validation schemas
const createTeamSchema = z.object({
  name: z.string().min(1).max(50),
  tag: z.string().min(1).max(4).toUpperCase(),
  shortDescription: z.string().max(100).optional(),
  description: z.string().max(5000).optional(), // HTML can be much longer than plain text (1000 chars text ~ 5000 chars HTML)
  location: z.string().max(200).optional(),
  locationLat: z.coerce.number().min(-90).max(90).optional(), // coerce to handle Prisma Decimal serialized as string
  locationLng: z.coerce.number().min(-180).max(180).optional(), // coerce to handle Prisma Decimal serialized as string
  countryCode: z.string().max(2).optional(),
  isRecruiting: z.boolean().optional().default(true),
  isPrivate: z.boolean().optional(),
});

const updateTeamSchema = z.object({
  name: z.string().min(1).max(50).optional(),
  tag: z.string().min(1).max(4).toUpperCase().optional(),
  shortDescription: z.string().max(100).optional(),
  description: z.string().max(5000).optional(), // HTML can be much longer than plain text (1000 chars text ~ 5000 chars HTML)
  location: z.string().max(200).optional(),
  locationLat: z.coerce.number().min(-90).max(90).optional(), // coerce to handle Prisma Decimal serialized as string
  locationLng: z.coerce.number().min(-180).max(180).optional(), // coerce to handle Prisma Decimal serialized as string
  countryCode: z.string().max(2).optional(),
  isRecruiting: z.boolean().optional(),
  isPrivate: z.boolean().optional(),
});

const applyToTeamSchema = z.object({
  message: z.string().max(500).optional(),
  answers: z.array(z.object({
    questionId: z.string(),
    answer: z.string().max(1000),
  })).optional(),
});

const createQuestionSchema = z.object({
  text: z.string().min(1).max(500),
  isRequired: z.boolean().optional(),
});

const updateQuestionSchema = z.object({
  text: z.string().min(1).max(500).optional(),
  isRequired: z.boolean().optional(),
});

const reorderQuestionsSchema = z.object({
  questions: z.array(z.object({
    id: z.string(),
    order: z.number().int().min(0),
  })),
});

const createInviteSchema = z.object({
  expiresAt: z.string().datetime().optional().nullable(),
});

const updateInviteSchema = z.object({
  expiresAt: z.string().datetime().nullable(),
});

const assignRoleSchema = z.object({
  role: z.enum(['RECRUITER', 'MODERATOR', 'ADMINISTRATOR', 'MEMBER']),
});

const transferOwnershipSchema = z.object({
  newOwnerUserId: z.string().min(1),
});

// Public route: Get total team count (for homepage stats)
router.get('/count', async (_req: AuthRequest, res: Response) => {
  try {
    const count = await prisma.team.count();
    res.json({ count });
  } catch (error) {
    console.error('Error fetching team count:', error);
    res.status(500).json({ error: 'Failed to fetch team count' });
  }
});

// Public route: Get teams list with filters (optionalAuthenticate to show user's private team)
router.get('/', optionalAuthenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { query, isRecruiting, location, neLat, neLng, swLat, swLng, sortBy, sortOrder, limit, offset } = req.query;

    const result = await TeamService.getTeams({
      query: query as string,
      isRecruiting: isRecruiting === 'true' ? true : isRecruiting === 'false' ? false : undefined,
      location: location as string,
      neLat: neLat ? parseFloat(neLat as string) : undefined,
      neLng: neLng ? parseFloat(neLng as string) : undefined,
      swLat: swLat ? parseFloat(swLat as string) : undefined,
      swLng: swLng ? parseFloat(swLng as string) : undefined,
      sortBy: sortBy as 'default' | 'createdAt' | 'members' | undefined,
      sortOrder: sortOrder as 'asc' | 'desc' | undefined,
      limit: limit ? parseInt(limit as string) : 20,
      offset: offset ? parseInt(offset as string) : 0,
      userId: req.user?.id,
    });

    res.json(result);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Public route: Get team by ID (with optional authentication)
router.get('/:id', optionalAuthenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    // Get userId from token if present (optional authentication)
    const userId = req.user?.id;

    const team = await TeamService.getTeamById(id, userId);

    if (!team) {
      return res.status(404).json({ error: 'Team not found' });
    }

    res.json(team);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Protected route: Create team
router.post('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const validatedData = createTeamSchema.parse(req.body);
    const userId = req.user!.id;

    const team = await TeamService.createTeam(userId, validatedData);

    res.status(201).json(team);
  } catch (error: any) {
    if (error.message === 'USER_ALREADY_HAS_TEAM') {
      return res.status(400).json({ error: 'USER_ALREADY_HAS_TEAM' });
    }
    if (error.message === 'TAG_TOO_LONG') {
      return res.status(400).json({ error: 'TAG_TOO_LONG' });
    }
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'INVALID_DATA', details: error.errors });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Protected route: Update team (creator only)
router.patch('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const validatedData = updateTeamSchema.parse(req.body);
    const userId = req.user!.id;

    const team = await TeamService.updateTeam(id, userId, validatedData);

    res.json(team);
  } catch (error: any) {
    if (error.message === 'TEAM_NOT_FOUND') {
      return res.status(404).json({ error: 'TEAM_NOT_FOUND' });
    }
    if (error.message === 'UNAUTHORIZED') {
      return res.status(403).json({ error: 'UNAUTHORIZED_TEAM_UPDATE' });
    }
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'INVALID_DATA', details: error.errors });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Protected route: Delete team (creator only)
router.delete('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    await TeamService.deleteTeam(id, userId);

    res.json({ success: true });
  } catch (error: any) {
    if (error.message === 'TEAM_NOT_FOUND') {
      return res.status(404).json({ error: 'TEAM_NOT_FOUND' });
    }
    if (error.message === 'UNAUTHORIZED') {
      return res.status(403).json({ error: 'UNAUTHORIZED_TEAM_DELETE' });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Protected route: Apply to team
router.post('/:id/apply', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const validatedData = applyToTeamSchema.parse(req.body);
    const userId = req.user!.id;

    const application = await TeamService.applyToTeam(
      id,
      userId,
      validatedData.message,
      validatedData.answers
    );

    res.status(201).json(application);
  } catch (error: any) {
    if (error.message === 'TEAM_NOT_FOUND') {
      return res.status(404).json({ error: 'TEAM_NOT_FOUND' });
    }
    if (error.message === 'TEAM_NOT_RECRUITING') {
      return res.status(400).json({ error: 'TEAM_NOT_RECRUITING' });
    }
    if (error.message === 'ALREADY_MEMBER') {
      return res.status(400).json({ error: 'ALREADY_MEMBER' });
    }
    if (error.message === 'APPLICATION_COOLDOWN') {
      return res.status(400).json({ error: 'APPLICATION_COOLDOWN' });
    }
    if (error.message === 'MISSING_REQUIRED_ANSWER') {
      return res.status(400).json({ error: 'MISSING_REQUIRED_ANSWER' });
    }
    if (error.message === 'INVALID_QUESTION_ID') {
      return res.status(400).json({ error: 'INVALID_QUESTION_ID' });
    }
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'INVALID_DATA', details: error.errors });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Protected route: Get team applications (creator only)
router.get('/:id/applications', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    const applications = await TeamService.getTeamApplications(id, userId);

    res.json(applications);
  } catch (error: any) {
    if (error.message === 'TEAM_NOT_FOUND') {
      return res.status(404).json({ error: 'TEAM_NOT_FOUND' });
    }
    if (error.message === 'UNAUTHORIZED') {
      return res.status(403).json({ error: 'UNAUTHORIZED_VIEW_APPLICATIONS' });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Protected route: Accept application (creator only)
router.post('/:id/applications/:applicationId/accept', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id, applicationId } = req.params;
    const userId = req.user!.id;

    const result = await TeamService.acceptApplication(id, applicationId, userId);

    res.json(result);
  } catch (error: any) {
    if (error.message === 'TEAM_NOT_FOUND') {
      return res.status(404).json({ error: 'TEAM_NOT_FOUND' });
    }
    if (error.message === 'UNAUTHORIZED') {
      return res.status(403).json({ error: 'UNAUTHORIZED_ACCEPT_APPLICATION' });
    }
    if (error.message === 'APPLICATION_NOT_FOUND') {
      return res.status(404).json({ error: 'APPLICATION_NOT_FOUND' });
    }
    if (error.message === 'APPLICATION_NOT_PENDING') {
      return res.status(400).json({ error: 'APPLICATION_NOT_PENDING' });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Protected route: Reject application (creator only)
router.post('/:id/applications/:applicationId/reject', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id, applicationId } = req.params;
    const userId = req.user!.id;

    const result = await TeamService.rejectApplication(id, applicationId, userId);

    res.json(result);
  } catch (error: any) {
    if (error.message === 'TEAM_NOT_FOUND') {
      return res.status(404).json({ error: 'TEAM_NOT_FOUND' });
    }
    if (error.message === 'UNAUTHORIZED') {
      return res.status(403).json({ error: 'UNAUTHORIZED_REJECT_APPLICATION' });
    }
    if (error.message === 'APPLICATION_NOT_FOUND') {
      return res.status(404).json({ error: 'APPLICATION_NOT_FOUND' });
    }
    if (error.message === 'APPLICATION_NOT_PENDING') {
      return res.status(400).json({ error: 'APPLICATION_NOT_PENDING' });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Protected route: Remove member (MODERATOR+)
router.delete('/:id/members/:memberId', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id, memberId } = req.params;
    const userId = req.user!.id;

    await TeamService.removeMember(id, memberId, userId);

    res.json({ success: true });
  } catch (error: any) {
    if (error.message === 'TEAM_NOT_FOUND') {
      return res.status(404).json({ error: 'TEAM_NOT_FOUND' });
    }
    if (error.message === 'UNAUTHORIZED') {
      return res.status(403).json({ error: 'UNAUTHORIZED_REMOVE_MEMBER' });
    }
    if (error.message === 'MEMBER_NOT_FOUND') {
      return res.status(404).json({ error: 'MEMBER_NOT_FOUND' });
    }
    if (error.message === 'CANNOT_REMOVE_CREATOR') {
      return res.status(400).json({ error: 'CANNOT_REMOVE_CREATOR' });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Protected route: Assign role to member (ADMINISTRATOR+)
router.patch('/:id/members/:memberId/role', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id, memberId } = req.params;
    const validatedData = assignRoleSchema.parse(req.body);
    const userId = req.user!.id;

    const member = await TeamService.assignMemberRole(id, memberId, validatedData.role, userId);

    res.json(member);
  } catch (error: any) {
    if (error.message === 'TEAM_NOT_FOUND') {
      return res.status(404).json({ error: 'TEAM_NOT_FOUND' });
    }
    if (error.message === 'MEMBER_NOT_FOUND') {
      return res.status(404).json({ error: 'MEMBER_NOT_FOUND' });
    }
    if (error.message === 'NOT_A_MEMBER') {
      return res.status(403).json({ error: 'NOT_A_MEMBER' });
    }
    if (error.message === 'UNAUTHORIZED') {
      return res.status(403).json({ error: 'UNAUTHORIZED' });
    }
    if (
      error.message === 'CANNOT_ASSIGN_CREATOR_ROLE' ||
      error.message === 'CANNOT_MODIFY_CREATOR_ROLE' ||
      error.message === 'ONLY_CREATOR_CAN_ASSIGN_ADMIN' ||
      error.message === 'CANNOT_MANAGE_EQUAL_OR_HIGHER_ROLE' ||
      error.message === 'CANNOT_ASSIGN_EQUAL_OR_HIGHER_ROLE'
    ) {
      return res.status(403).json({ error: error.message });
    }
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'INVALID_DATA', details: error.errors });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Protected route: Leave team
router.post('/:id/leave', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    await TeamService.leaveTeam(id, userId);

    res.json({ success: true });
  } catch (error: any) {
    if (error.message === 'NOT_A_MEMBER') {
      return res.status(400).json({ error: 'NOT_A_MEMBER' });
    }
    if (error.message === 'CREATOR_CANNOT_LEAVE') {
      return res.status(400).json({ error: 'CREATOR_CANNOT_LEAVE' });
    }
    if (error.message === 'LEAVE_COOLDOWN') {
      return res.status(400).json({ error: 'LEAVE_COOLDOWN' });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Protected route: Transfer ownership (CREATOR only)
router.post('/:id/transfer-ownership', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const validatedData = transferOwnershipSchema.parse(req.body);
    const userId = req.user!.id;

    const team = await TeamService.transferOwnership(id, validatedData.newOwnerUserId, userId);

    res.json(team);
  } catch (error: any) {
    if (error.message === 'TEAM_NOT_FOUND') {
      return res.status(404).json({ error: 'TEAM_NOT_FOUND' });
    }
    if (error.message === 'ONLY_CREATOR_CAN_TRANSFER_OWNERSHIP') {
      return res.status(403).json({ error: 'ONLY_CREATOR_CAN_TRANSFER_OWNERSHIP' });
    }
    if (error.message === 'CANNOT_TRANSFER_TO_SELF') {
      return res.status(400).json({ error: 'CANNOT_TRANSFER_TO_SELF' });
    }
    if (error.message === 'NEW_OWNER_NOT_A_MEMBER') {
      return res.status(400).json({ error: 'NEW_OWNER_NOT_A_MEMBER' });
    }
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'INVALID_DATA', details: error.errors });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Protected route: Get existing invite (creator only)
router.get('/:id/invites', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    const invite = await TeamService.getTeamInvite(id, userId);

    if (!invite) {
      return res.status(404).json({ error: 'NO_INVITE_FOUND' });
    }

    res.json(invite);
  } catch (error: any) {
    if (error.message === 'TEAM_NOT_FOUND') {
      return res.status(404).json({ error: 'TEAM_NOT_FOUND' });
    }
    if (error.message === 'UNAUTHORIZED') {
      return res.status(403).json({ error: 'UNAUTHORIZED_VIEW_INVITE' });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Protected route: Create invite (creator only)
router.post('/:id/invites', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const validatedData = createInviteSchema.parse(req.body);
    const userId = req.user!.id;

    // Handle null (no expiration), undefined (default 7 days), or specific date
    const expiresAt = validatedData.expiresAt === null
      ? null
      : validatedData.expiresAt
        ? new Date(validatedData.expiresAt)
        : undefined;

    const invite = await TeamService.createInvite(id, userId, expiresAt);

    res.status(201).json(invite);
  } catch (error: any) {
    if (error.message === 'TEAM_NOT_FOUND') {
      return res.status(404).json({ error: 'TEAM_NOT_FOUND' });
    }
    if (error.message === 'UNAUTHORIZED') {
      return res.status(403).json({ error: 'UNAUTHORIZED_CREATE_INVITE' });
    }
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'INVALID_DATA', details: error.errors });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Protected route: Update invite expiration (RECRUITER+)
router.put('/:id/invites', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const validatedData = updateInviteSchema.parse(req.body);
    const userId = req.user!.id;

    const expiresAt = validatedData.expiresAt ? new Date(validatedData.expiresAt) : null;
    const invite = await TeamService.updateInvite(id, userId, expiresAt);

    res.json(invite);
  } catch (error: any) {
    if (error.message === 'TEAM_NOT_FOUND') {
      return res.status(404).json({ error: 'TEAM_NOT_FOUND' });
    }
    if (error.message === 'UNAUTHORIZED') {
      return res.status(403).json({ error: 'UNAUTHORIZED_UPDATE_INVITE' });
    }
    if (error.message === 'INVITE_NOT_FOUND') {
      return res.status(404).json({ error: 'INVITE_NOT_FOUND' });
    }
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'INVALID_DATA', details: error.errors });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Public route: Get invite information (with optional authentication)
router.get('/invites/:code', optionalAuthenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { code } = req.params;
    const userId = req.user?.id;

    const inviteInfo = await TeamService.getInviteInfo(code, userId);

    res.json(inviteInfo);
  } catch (error: any) {
    if (error.message === 'INVITE_NOT_FOUND') {
      return res.status(404).json({ error: 'INVITE_NOT_FOUND' });
    }
    if (error.message === 'INVITE_EXPIRED') {
      return res.status(400).json({ error: 'INVITE_EXPIRED' });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Protected route: Join via invite
router.post('/invites/:code/join', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { code } = req.params;
    const userId = req.user!.id;

    const member = await TeamService.joinViaInvite(code, userId);

    res.json(member);
  } catch (error: any) {
    if (error.message === 'INVITE_NOT_FOUND') {
      return res.status(404).json({ error: 'INVITE_NOT_FOUND' });
    }
    if (error.message === 'INVITE_EXPIRED') {
      return res.status(400).json({ error: 'INVITE_EXPIRED' });
    }
    if (error.message === 'ALREADY_MEMBER') {
      return res.status(400).json({ error: 'ALREADY_MEMBER' });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Protected route: Get user's teams
router.get('/user/me', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;

    const teams = await TeamService.getUserTeams(userId);

    res.json(teams);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Public route: Get user's teams by user ID
router.get('/user/:userId', async (req: AuthRequest, res: Response) => {
  try {
    const { userId } = req.params;

    const teams = await TeamService.getUserTeams(userId);

    // Hide private team details from public view, and the user's role (only for /user/me)
    const withoutRole = <T extends { myRole?: unknown }>({ myRole: _myRole, ...team }: T) => team;
    const sanitized = {
      createdTeam: teams.createdTeam?.isPrivate ? { isPrivate: true } : teams.createdTeam && withoutRole(teams.createdTeam),
      memberTeams: teams.memberTeams.map(team =>
        team.isPrivate ? { isPrivate: true } : withoutRole(team)
      ),
    };

    res.json(sanitized);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Upload team logo
router.post('/:id/logo', authenticate, upload.single('logo'), async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.userId!;

    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Upload logo and update team
    const team = await TeamService.uploadLogo(id, userId, req.file);

    res.json(team);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Delete team logo
router.delete('/:id/logo', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.userId!;

    const team = await TeamService.deleteLogo(id, userId);

    res.json(team);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Get team decks (members only) - with pagination and filters
router.get('/:id/decks', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id: teamId } = req.params;
    const userId = req.userId!;

    // Parse query params
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 12;
    const search = req.query.search as string | undefined;
    const colorsParam = req.query.colors as string | undefined;
    const colors = colorsParam ? colorsParam.split(',').filter(Boolean) : undefined;
    const folderId = (req.query.folderId as string | undefined) || undefined;
    const kind = parseDeckKind(req.query.kind);

    // Check if user is a member of the team
    const isMember = await TeamService.isTeamMember(teamId, userId);
    if (!isMember) {
      return res.status(403).json({ error: 'NOT_A_TEAM_MEMBER' });
    }

    // Get team decks with pagination and filters
    const result = await DeckService.getTeamDecks(teamId, userId, {
      page,
      limit,
      search,
      colors,
      folderId,
      kind,
    });

    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Unshare a deck from the team (MODERATOR+)
router.post('/:id/decks/:deckId/unshare', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id: teamId, deckId } = req.params;
    const userId = req.userId!;

    const result = await TeamService.unshareDeckFromTeam(teamId, deckId, userId);

    res.json(result);
  } catch (error: any) {
    if (error.message === 'TEAM_NOT_FOUND') {
      return res.status(404).json({ error: 'TEAM_NOT_FOUND' });
    }
    if (error.message === 'DECK_NOT_FOUND') {
      return res.status(404).json({ error: 'DECK_NOT_FOUND' });
    }
    if (error.message === 'UNAUTHORIZED') {
      return res.status(403).json({ error: 'UNAUTHORIZED' });
    }
    if (error.message === 'DECK_OWNER_NOT_IN_TEAM') {
      return res.status(400).json({ error: 'DECK_OWNER_NOT_IN_TEAM' });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// =====================
// Application Questions
// =====================

// Public route: Get team application questions
router.get('/:id/questions', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const questions = await TeamService.getTeamQuestions(id);

    res.json(questions);
  } catch (error: any) {
    if (error.message === 'TEAM_NOT_FOUND') {
      return res.status(404).json({ error: 'TEAM_NOT_FOUND' });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Protected route: Create application question (RECRUITER+)
router.post('/:id/questions', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const validatedData = createQuestionSchema.parse(req.body);
    const userId = req.user!.id;

    const question = await TeamService.createQuestion(id, userId, validatedData);

    res.status(201).json(question);
  } catch (error: any) {
    if (error.message === 'TEAM_NOT_FOUND') {
      return res.status(404).json({ error: 'TEAM_NOT_FOUND' });
    }
    if (error.message === 'UNAUTHORIZED') {
      return res.status(403).json({ error: 'UNAUTHORIZED' });
    }
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'INVALID_DATA', details: error.errors });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Protected route: Update application question (RECRUITER+)
router.patch('/:id/questions/:questionId', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id, questionId } = req.params;
    const validatedData = updateQuestionSchema.parse(req.body);
    const userId = req.user!.id;

    const question = await TeamService.updateQuestion(id, questionId, userId, validatedData);

    res.json(question);
  } catch (error: any) {
    if (error.message === 'TEAM_NOT_FOUND') {
      return res.status(404).json({ error: 'TEAM_NOT_FOUND' });
    }
    if (error.message === 'QUESTION_NOT_FOUND') {
      return res.status(404).json({ error: 'QUESTION_NOT_FOUND' });
    }
    if (error.message === 'UNAUTHORIZED') {
      return res.status(403).json({ error: 'UNAUTHORIZED' });
    }
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'INVALID_DATA', details: error.errors });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Protected route: Delete application question (RECRUITER+)
router.delete('/:id/questions/:questionId', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id, questionId } = req.params;
    const userId = req.user!.id;

    await TeamService.deleteQuestion(id, questionId, userId);

    res.json({ success: true });
  } catch (error: any) {
    if (error.message === 'TEAM_NOT_FOUND') {
      return res.status(404).json({ error: 'TEAM_NOT_FOUND' });
    }
    if (error.message === 'QUESTION_NOT_FOUND') {
      return res.status(404).json({ error: 'QUESTION_NOT_FOUND' });
    }
    if (error.message === 'UNAUTHORIZED') {
      return res.status(403).json({ error: 'UNAUTHORIZED' });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Protected route: Reorder application questions (RECRUITER+)
router.put('/:id/questions/reorder', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const validatedData = reorderQuestionsSchema.parse(req.body);
    const userId = req.user!.id;

    const questions = await TeamService.reorderQuestions(id, userId, validatedData.questions);

    res.json(questions);
  } catch (error: any) {
    if (error.message === 'TEAM_NOT_FOUND') {
      return res.status(404).json({ error: 'TEAM_NOT_FOUND' });
    }
    if (error.message === 'INVALID_QUESTION_IDS') {
      return res.status(400).json({ error: 'INVALID_QUESTION_IDS' });
    }
    if (error.message === 'UNAUTHORIZED') {
      return res.status(403).json({ error: 'UNAUTHORIZED' });
    }
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'INVALID_DATA', details: error.errors });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// =====================
// Team deck folders (visible to members, managed by MODERATOR+)
// =====================

const teamScope = (req: AuthRequest): DeckFolderScope => ({ type: 'team', teamId: req.params.id });

router.get('/:id/deck-folders', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    res.json(await DeckFolderService.listFolders(teamScope(req), req.userId!));
  } catch (error) {
    sendDeckFolderError(res, error);
  }
});

router.post('/:id/deck-folders', authenticate, mutationLimiter, async (req: AuthRequest, res: Response) => {
  try {
    const { name } = folderNameSchema.parse(req.body);
    res.status(201).json(await DeckFolderService.createFolder(teamScope(req), req.userId!, name));
  } catch (error) {
    sendDeckFolderError(res, error);
  }
});

router.put('/:id/deck-folders/decks/:deckId', authenticate, mutationLimiter, async (req: AuthRequest, res: Response) => {
  try {
    const { folderIds } = setDeckFoldersSchema.parse(req.body);
    res.json(await DeckFolderService.setDeckFolders(teamScope(req), req.userId!, req.params.deckId, folderIds));
  } catch (error) {
    sendDeckFolderError(res, error);
  }
});

router.patch('/:id/deck-folders/:folderId', authenticate, mutationLimiter, async (req: AuthRequest, res: Response) => {
  try {
    const { name } = folderNameSchema.parse(req.body);
    res.json(await DeckFolderService.renameFolder(teamScope(req), req.userId!, req.params.folderId, name));
  } catch (error) {
    sendDeckFolderError(res, error);
  }
});

router.delete('/:id/deck-folders/:folderId', authenticate, mutationLimiter, async (req: AuthRequest, res: Response) => {
  try {
    res.json(await DeckFolderService.deleteFolder(teamScope(req), req.userId!, req.params.folderId));
  } catch (error) {
    sendDeckFolderError(res, error);
  }
});

export default router;
