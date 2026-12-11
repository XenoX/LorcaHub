import { Router, Response, Request } from 'express';
import { z } from 'zod';
import { DeckService } from '../services/deck/DeckService';
import { parseDeckKind } from '../utils/deckKind';
import { parseDeckListFormat } from '../utils/deckListFormat';
import { DeckValidator } from '../services/deck/DeckValidator';
import { DeckCollectionService } from '../services/deck/DeckCollectionService';
import { DeckPlaySessionService } from '../services/deckPlay/DeckPlaySessionService';
import { DeckPlayStatsService } from '../services/deckPlay/DeckPlayStatsService';
import { DuelTrackingService } from '../services/deckPlay/DuelTrackingService';
import { RateLimitService } from '../services/RateLimitService';
import { authenticate, optionalAuthenticate, AuthRequest } from '../middleware/auth';
import { mutationLimiter } from '../middleware/rateLimiter';
import { isValidYoutubeUrl } from '../utils/youtubeValidator';
import { env } from '../config/env';
import { prisma } from '../config/database';

const router = Router();

// Validation schemas
const createDeckSchema = z.object({
  name: z.string().min(1).max(60),
  description: z.string().max(500).optional(),
  youtubeUrl: z.string().optional().refine(
    (url) => !url || isValidYoutubeUrl(url),
    { message: 'Invalid YouTube URL' }
  ),
  format: z.enum(['INFINITY', 'CORE']),
  colors: z.array(z.string()).optional().default([]),
  archetypes: z.array(z.string()).optional().default([]),
  isPublic: z.boolean().optional().default(false),
  sharedWithTeam: z.boolean().optional().default(true),
  kind: z.enum(['DECK', 'LIST']).optional().default('DECK'),
});

// Public route: Get total deck count (for homepage stats)
router.get('/count', async (_req: Request, res: Response) => {
  try {
    const count = await prisma.deck.count();
    res.json({ count });
  } catch (error) {
    console.error('Error fetching deck count:', error);
    res.status(500).json({ error: 'Failed to fetch deck count' });
  }
});

// Public route: Get public decks (no authentication required, but optional)
router.get('/public', optionalAuthenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { format, colors, archetypes, showOnlyLiked, showOnlyOfficial, offset, limit, sortBy, sortOrder, cardSearch, kind, language = 'en' } = req.query;

    const userId = req.userId;

    // Parse array parameters
    const colorArray = colors ? (Array.isArray(colors) ? colors : [colors]) as string[] : undefined;
    const archetypeArray = archetypes ? (Array.isArray(archetypes) ? archetypes : [archetypes]) as string[] : undefined;

    // Parse cardSearch parameter (JSON stringified array)
    let cardSearchFilters;
    try {
      cardSearchFilters = cardSearch ? JSON.parse(cardSearch as string) : undefined;
    } catch {
      return res.status(400).json({ error: 'Invalid cardSearch parameter' });
    }

    // Validate sort parameters
    const validSortBy = sortBy === 'createdAt' || sortBy === 'updatedAt' ? sortBy : undefined;
    const validSortOrder = sortOrder === 'asc' || sortOrder === 'desc' ? sortOrder : 'desc';

    const result = await DeckService.getPublicDecks(
      parseDeckListFormat(format),
      userId,
      colorArray,
      archetypeArray,
      showOnlyLiked === 'true',
      showOnlyOfficial === 'true' ? true : showOnlyOfficial === 'false' ? false : undefined,
      offset ? parseInt(offset as string) : 0,
      limit ? parseInt(limit as string) : 20,
      validSortBy,
      validSortOrder,
      cardSearchFilters,
      language as string,
      parseDeckKind(kind)
    );

    res.json(result);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all team decks for the user (aggregated from all teams) - for infinite scroll
// Must be BEFORE /:id to avoid being captured as a deck ID
router.get('/team-decks', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { format, colors, archetypes, offset, limit, sortBy, sortOrder, cardSearch, folderId, kind, language = 'en' } = req.query;

    // Parse array parameters
    const colorArray = colors ? (Array.isArray(colors) ? colors : [colors]) as string[] : undefined;
    const archetypeArray = archetypes ? (Array.isArray(archetypes) ? archetypes : [archetypes]) as string[] : undefined;

    // Parse cardSearch parameter (JSON stringified array)
    let cardSearchFilters;
    try {
      cardSearchFilters = cardSearch ? JSON.parse(cardSearch as string) : undefined;
    } catch {
      return res.status(400).json({ error: 'Invalid cardSearch parameter' });
    }

    // Validate sort parameters
    const validSortBy = sortBy === 'createdAt' || sortBy === 'updatedAt' ? sortBy : 'updatedAt';
    const validSortOrder = sortOrder === 'asc' || sortOrder === 'desc' ? sortOrder : 'desc';

    const result = await DeckService.getAllTeamDecksForUser(
      req.userId!,
      {
        format: parseDeckListFormat(format),
        colors: colorArray,
        archetypes: archetypeArray,
        offset: offset ? parseInt(offset as string) : 0,
        limit: limit ? parseInt(limit as string) : 20,
        sortBy: validSortBy,
        sortOrder: validSortOrder,
        cardSearchFilters,
        language: language as string,
        folderId: typeof folderId === 'string' && folderId ? folderId : undefined,
        kind: parseDeckKind(kind),
      }
    );

    res.json(result);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user's decks containing a specific card
router.get('/by-card/:cardId', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { cardId } = req.params;
    const decks = await DeckService.getUserDecksByCard(req.userId!, cardId);
    res.json({ decks });
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Public route: Get deck by ID (no authentication required)
router.get('/:id', optionalAuthenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { language = 'en' } = req.query;

    const deck = await DeckService.getDeckById(id, req.userId, language as string);

    if (!deck) {
      return res.status(404).json({ error: 'Deck not found' });
    }

    res.json(deck);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Public route: Get user's public decks (no authentication required)
router.get('/user/:userId/public', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { format, colors, archetypes, offset, limit, sortBy, sortOrder, cardSearch, kind, language = 'en' } = req.query;

    // Parse array parameters
    const colorArray = colors ? (Array.isArray(colors) ? colors : [colors]) as string[] : undefined;
    const archetypeArray = archetypes ? (Array.isArray(archetypes) ? archetypes : [archetypes]) as string[] : undefined;

    // Parse cardSearch parameter (JSON stringified array)
    let cardSearchFilters;
    try {
      cardSearchFilters = cardSearch ? JSON.parse(cardSearch as string) : undefined;
    } catch {
      return res.status(400).json({ error: 'Invalid cardSearch parameter' });
    }

    // Validate sort parameters
    const validSortBy = sortBy === 'createdAt' || sortBy === 'updatedAt' || sortBy === 'likes' ? sortBy : undefined;
    const validSortOrder = sortOrder === 'asc' || sortOrder === 'desc' ? sortOrder : 'desc';

    // Get only public decks for this user
    const result = await DeckService.getUserPublicDecks(
      userId,
      parseDeckListFormat(format),
      offset ? parseInt(offset as string) : 0,
      limit ? parseInt(limit as string) : 20,
      colorArray,
      archetypeArray,
      validSortBy,
      validSortOrder,
      cardSearchFilters,
      language as string,
      parseDeckKind(kind)
    );

    res.json(result);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Public route: Get user's liked decks (no authentication required)
router.get('/user/:userId/likes', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { format, offset, limit, kind } = req.query;

    // Get public decks liked by this user
    const result = await DeckService.getUserLikedDecks(
      userId,
      parseDeckListFormat(format),
      offset ? parseInt(offset as string) : 0,
      limit ? parseInt(limit as string) : 20,
      parseDeckKind(kind)
    );

    res.json(result);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get tournament deck snapshot (public if tournament completed, restricted otherwise)
router.get('/tournament/:tournamentDeckId', async (req: Request, res: Response) => {
  try {
    const { tournamentDeckId } = req.params;
    const { language } = req.query;

    // Try to get userId from token if present (optional authentication)
    const token = req.headers.authorization?.replace('Bearer ', '');
    let userId: string | undefined;

    if (token) {
      try {
        const jwt = require('jsonwebtoken');
        const decoded = jwt.verify(token, env.JWT_SECRET) as { userId: string };
        userId = decoded.userId;
      } catch (e) {
        // Token invalid or expired, continue without userId
      }
    }

    // Fetch the tournament deck with participant and tournament info
    const tournamentDeck = await DeckService.getTournamentDeckById(tournamentDeckId, language as string);

    if (!tournamentDeck) {
      return res.status(404).json({ error: 'Tournament deck not found' });
    }

    // Get the tournament participant and tournament to verify permissions
    const participant = await prisma.tournamentParticipant.findUnique({
      where: { tournamentDeckId },
      include: {
        tournament: true,
        user: true,
      },
    });

    if (!participant || !participant.tournament) {
      return res.status(404).json({ error: 'Tournament not found' });
    }

    const tournament = participant.tournament;
    const isTournamentCompleted = tournament.status === 'COMPLETED';
    const isPublicDecklists = tournament.publicDecklists;

    // If tournament is completed or publicDecklists is enabled, allow public access
    if (isTournamentCompleted || isPublicDecklists) {
      return res.json(tournamentDeck);
    }

    // Tournament not completed and decklists not public - check if user has special permission
    if (!userId) {
      return res.status(403).json({ error: 'You do not have permission to view this deck' });
    }

    // Check if user is the owner of this deck
    const isOwnDeck = participant.userId === userId;

    // If it's the user's own deck, allow access
    if (isOwnDeck) {
      return res.json(tournamentDeck);
    }

    // Check if user has permission to view this deck
    // Only judges (HEAD_JUDGE or JUDGE) can view participant decks during an active tournament
    const staffEntry = await prisma.tournamentStaff.findFirst({
      where: {
        tournamentId: tournament.id,
        userId: userId,
      },
    });

    const isStaffJudge = staffEntry &&
      (staffEntry.roles.includes('HEAD_JUDGE') || staffEntry.roles.includes('JUDGE'));

    if (!isStaffJudge) {
      return res.status(403).json({ error: 'You do not have permission to view this deck' });
    }

    res.json(tournamentDeck);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ============= PUBLIC SHARED SESSIONS ROUTES (no authentication) =============

/**
 * GET /api/decks/shared/:shareToken
 * Get deck info by share token (public)
 */
router.get('/shared/:shareToken', async (req: Request, res: Response) => {
  try {
    const { shareToken } = req.params;

    const deck = await DeckService.getDeckBySessionsShareToken(shareToken);
    if (!deck) {
      return res.status(404).json({ error: 'Invalid share token' });
    }

    res.json(deck);
  } catch (error: any) {
    console.error('Error fetching deck by share token:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/decks/shared/:shareToken/sessions
 * Get all sessions by share token (public)
 */
router.get('/shared/:shareToken/sessions', async (req: Request, res: Response) => {
  try {
    const { shareToken } = req.params;

    const sessions = await DeckPlaySessionService.getSessionsByShareToken(shareToken);
    res.json(sessions);
  } catch (error: any) {
    console.error('Error fetching sessions by share token:', error);
    if (error.message === 'Invalid share token') {
      return res.status(404).json({ error: 'Invalid share token' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/decks/shared/:shareToken/sessions/:sessionId
 * Get a single session by share token (public)
 */
router.get('/shared/:shareToken/sessions/:sessionId', async (req: Request, res: Response) => {
  try {
    const { shareToken, sessionId } = req.params;

    const session = await DeckPlaySessionService.getSessionByShareToken(sessionId, shareToken);
    res.json(session);
  } catch (error: any) {
    console.error('Error fetching session by share token:', error);
    if (error.message === 'Invalid share token' || error.message === 'Session not found') {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/decks/shared/:shareToken/sessions/:sessionId/stats
 * Get session stats by share token (public)
 */
router.get('/shared/:shareToken/sessions/:sessionId/stats', async (req: Request, res: Response) => {
  try {
    const { shareToken, sessionId } = req.params;

    const stats = await DeckPlayStatsService.getSessionStatsByShareToken(sessionId, shareToken);
    res.json(stats);
  } catch (error: any) {
    console.error('Error fetching session stats by share token:', error);
    if (error.message === 'Invalid share token' || error.message === 'Session not found') {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/decks/shared/:shareToken/sessions/:sessionId/diff
 * Get deck diff for a session by share token (public)
 */
router.get('/shared/:shareToken/sessions/:sessionId/diff', async (req: Request, res: Response) => {
  try {
    const { shareToken, sessionId } = req.params;

    const diff = await DeckPlaySessionService.getDeckDiffByShareToken(sessionId, shareToken);
    res.json(diff);
  } catch (error: any) {
    console.error('Error fetching deck diff by share token:', error);
    if (error.message === 'Invalid share token' || error.message === 'Session not found') {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/decks/shared/:shareToken/stats/global
 * Get global stats by share token (public)
 */
router.get('/shared/:shareToken/stats/global', async (req: Request, res: Response) => {
  try {
    const { shareToken } = req.params;

    const stats = await DeckPlayStatsService.getGlobalStatsByShareToken(shareToken);
    res.json(stats);
  } catch (error: any) {
    console.error('Error fetching global stats by share token:', error);
    if (error.message === 'Invalid share token') {
      return res.status(404).json({ error: 'Invalid share token' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// All other deck routes require authentication
router.use(authenticate);

const addCardSchema = z.object({
  cardId: z.string(),
  quantity: z.number().min(1).max(99).default(1),
  isSideboard: z.boolean().optional().default(false),
});

// Create deck
router.post('/', mutationLimiter, async (req: AuthRequest, res: Response) => {
  try {
    // Check daily rate limit
    const rateCheck = await RateLimitService.checkDailyLimit(req.userId!, 'deck');
    if (!rateCheck.allowed) {
      return res.status(429).json({
        error: 'Daily deck creation limit reached',
        current: rateCheck.current,
        limit: rateCheck.limit,
      });
    }

    const { name, description, youtubeUrl, format, colors, archetypes, isPublic, sharedWithTeam, kind } = createDeckSchema.parse(req.body);

    const deck = await DeckService.createDeck(req.userId!, name, format, colors, archetypes, isPublic, description, youtubeUrl, sharedWithTeam, kind);

    res.status(201).json(deck);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Get user's decks
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const { format, colors, archetypes, offset, limit, sortBy, sortOrder, cardSearch, folderId, kind, language = 'en' } = req.query;

    // Parse array parameters
    const colorArray = colors ? (Array.isArray(colors) ? colors : [colors]) as string[] : undefined;
    const archetypeArray = archetypes ? (Array.isArray(archetypes) ? archetypes : [archetypes]) as string[] : undefined;

    // Parse cardSearch parameter (JSON stringified array)
    let cardSearchFilters;
    try {
      cardSearchFilters = cardSearch ? JSON.parse(cardSearch as string) : undefined;
    } catch {
      return res.status(400).json({ error: 'Invalid cardSearch parameter' });
    }

    // Validate sort parameters
    const validSortBy = sortBy === 'createdAt' || sortBy === 'updatedAt' ? sortBy : 'updatedAt';
    const validSortOrder = sortOrder === 'asc' || sortOrder === 'desc' ? sortOrder : 'desc';

    const result = await DeckService.getUserDecks(
      req.userId!,
      parseDeckListFormat(format),
      colorArray,
      archetypeArray,
      offset ? parseInt(offset as string) : 0,
      limit ? parseInt(limit as string) : 20,
      validSortBy,
      validSortOrder,
      cardSearchFilters,
      language as string,
      typeof folderId === 'string' && folderId ? folderId : undefined,
      parseDeckKind(kind)
    );

    res.json(result);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update deck
router.patch('/:id', mutationLimiter, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { name, description, youtubeUrl, colors, archetypes, isPublic, sharedWithTeam } = req.body;
    if (req.body.kind !== undefined && !parseDeckKind(req.body.kind)) {
      return res.status(400).json({ error: 'Invalid kind' });
    }
    const kind = parseDeckKind(req.body.kind);

    // Validate YouTube URL if provided
    if (youtubeUrl && !isValidYoutubeUrl(youtubeUrl)) {
      return res.status(400).json({ error: 'Invalid YouTube URL' });
    }

    // Verify ownership
    const existingDeck = await DeckService.getDeckById(id, req.userId);
    if (!existingDeck) {
      return res.status(404).json({ error: 'Deck not found' });
    }
    if (existingDeck.user.id !== req.userId) {
      return res.status(403).json({ error: 'Not authorized to modify this deck' });
    }

    const deck = await DeckService.updateDeck(id, name, colors, archetypes, isPublic, description, youtubeUrl, sharedWithTeam, kind);

    res.json(deck);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Delete all user decks
router.delete('/', mutationLimiter, async (req: AuthRequest, res: Response) => {
  try {
    const count = await DeckService.deleteAllUserDecks(req.userId!);

    res.json({ success: true, count });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Delete deck
router.delete('/:id', mutationLimiter, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    await DeckService.deleteDeck(id, req.userId!);

    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Add card to deck
router.post('/:id/cards', mutationLimiter, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { cardId, quantity, isSideboard } = addCardSchema.parse(req.body);

    // Verify ownership
    const deck = await DeckService.getDeckById(id, req.userId);
    if (!deck) {
      return res.status(404).json({ error: 'Deck not found' });
    }
    if (deck.user.id !== req.userId) {
      return res.status(403).json({ error: 'Not authorized to modify this deck' });
    }

    await DeckService.addCardToDeck(id, cardId, quantity, isSideboard);

    // Return updated deck
    const updatedDeck = await DeckService.getDeckById(id, req.userId);

    res.json(updatedDeck);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * Batch add cards to deck
 * Used for deck import to add multiple cards in a single request
 * Body: { cards: [{ cardId: string, quantity: number, isSideboard?: boolean }] }
 */
router.post('/:id/cards/batch', mutationLimiter, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { cards } = req.body;

    if (!Array.isArray(cards) || cards.length === 0) {
      return res.status(400).json({ error: 'cards array is required' });
    }

    if (cards.length > 100) {
      return res.status(400).json({ error: 'Maximum 100 cards per batch' });
    }

    // Verify ownership
    const deck = await DeckService.getDeckById(id, req.userId);
    if (!deck) {
      return res.status(404).json({ error: 'Deck not found' });
    }
    if (deck.user.id !== req.userId) {
      return res.status(403).json({ error: 'Not authorized to modify this deck' });
    }

    // Add all cards in batch
    await DeckService.addCardsToDeckBatch(id, cards);

    // Return updated deck
    const updatedDeck = await DeckService.getDeckById(id, req.userId);

    res.json(updatedDeck);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Remove card from deck
router.delete('/:id/cards/:cardId', mutationLimiter, async (req: AuthRequest, res: Response) => {
  try {
    const { id, cardId } = req.params;
    const { quantity, isSideboard } = req.query;

    // Verify ownership
    const deck = await DeckService.getDeckById(id, req.userId);
    if (!deck) {
      return res.status(404).json({ error: 'Deck not found' });
    }
    if (deck.user.id !== req.userId) {
      return res.status(403).json({ error: 'Not authorized to modify this deck' });
    }

    await DeckService.removeCardFromDeck(
      id,
      cardId,
      quantity ? parseInt(quantity as string) : undefined,
      isSideboard === 'true'
    );

    // Return updated deck
    const updatedDeck = await DeckService.getDeckById(id, req.userId);

    res.json(updatedDeck);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Move card to sideboard
router.post('/:id/cards/:cardId/move-to-sideboard', mutationLimiter, async (req: AuthRequest, res: Response) => {
  try {
    const { id, cardId } = req.params;
    const { quantity } = req.body;

    // Verify ownership
    const deck = await DeckService.getDeckById(id, req.userId);
    if (!deck) {
      return res.status(404).json({ error: 'Deck not found' });
    }
    if (deck.user.id !== req.userId) {
      return res.status(403).json({ error: 'Not authorized to modify this deck' });
    }

    await DeckService.moveCardToSideboard(
      id,
      cardId,
      quantity || 1
    );

    // Return updated deck
    const updatedDeck = await DeckService.getDeckById(id, req.userId);

    res.json(updatedDeck);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Move card from sideboard to main deck
router.post('/:id/cards/:cardId/move-to-deck', mutationLimiter, async (req: AuthRequest, res: Response) => {
  try {
    const { id, cardId } = req.params;
    const { quantity } = req.body;

    // Verify ownership
    const deck = await DeckService.getDeckById(id, req.userId);
    if (!deck) {
      return res.status(404).json({ error: 'Deck not found' });
    }
    if (deck.user.id !== req.userId) {
      return res.status(403).json({ error: 'Not authorized to modify this deck' });
    }

    await DeckService.moveCardToDeck(
      id,
      cardId,
      quantity || 1
    );

    // Return updated deck
    const updatedDeck = await DeckService.getDeckById(id, req.userId);

    res.json(updatedDeck);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Reorder deck cards (custom sort)
router.patch('/:id/reorder', mutationLimiter, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { cardOrders } = req.body;

    if (!Array.isArray(cardOrders)) {
      return res.status(400).json({ error: 'cardOrders must be an array' });
    }

    await DeckService.reorderDeckCards(id, req.userId!, cardOrders);

    // Return updated deck
    const updatedDeck = await DeckService.getDeckById(id, req.userId);

    res.json(updatedDeck);
  } catch (error: any) {
    if (error.message === 'Deck not found') {
      return res.status(404).json({ error: error.message });
    }
    if (error.message === 'You do not own this deck') {
      return res.status(403).json({ error: error.message });
    }
    res.status(400).json({ error: error.message });
  }
});

// Clear custom positions for deck cards
router.delete('/:id/positions', mutationLimiter, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    await DeckService.clearDeckCardPositions(id, req.userId!);

    // Return updated deck
    const updatedDeck = await DeckService.getDeckById(id, req.userId);

    res.json(updatedDeck);
  } catch (error: any) {
    if (error.message === 'Deck not found') {
      return res.status(404).json({ error: error.message });
    }
    if (error.message === 'You do not own this deck') {
      return res.status(403).json({ error: error.message });
    }
    res.status(400).json({ error: error.message });
  }
});

// Duplicate deck
router.post('/:id/duplicate', mutationLimiter, async (req: AuthRequest, res: Response) => {
  try {
    // Check daily rate limit
    const rateCheck = await RateLimitService.checkDailyLimit(req.userId!, 'deck');
    if (!rateCheck.allowed) {
      return res.status(429).json({
        error: 'Daily deck creation limit reached',
        current: rateCheck.current,
        limit: rateCheck.limit,
      });
    }

    const { id } = req.params;

    const newDeck = await DeckService.duplicateDeck(id, req.userId!);

    res.status(201).json(newDeck);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Validate deck
router.get('/:id/validate', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const deck = await DeckService.getDeckById(id, req.userId);

    if (!deck) {
      return res.status(404).json({ error: 'Deck not found' });
    }

    const isValid = DeckValidator.validateDeck(deck);
    const errors = DeckValidator.getDeckValidationErrors(deck);

    res.json({ isValid, errors });
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Toggle like on deck
router.post('/:id/like', mutationLimiter, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const result = await DeckService.toggleLike(id, req.userId!);

    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Get likes count for a deck
router.get('/:id/likes/count', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const count = await DeckService.getLikesCount(id);

    res.json({ count });
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/decks/:id/collection-stats
 * Get collection stats for a specific deck
 * Shows how many cards the user owns vs how many the deck requires
 */
router.get('/:id/collection-stats', async (req: AuthRequest, res: Response) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;

    const stats = await DeckCollectionService.getDeckCollectionStats(req.userId, id);

    res.json(stats);
  } catch (error: any) {
    if (error.message === 'Deck not found') {
      return res.status(404).json({ error: 'Deck not found' });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ============================================
// DECK PLAY TRACKING ROUTES
// ============================================

/**
 * GET /api/decks/:deckId/sessions
 * Get all sessions for a deck
 */
router.get('/:deckId/sessions', async (req: AuthRequest, res: Response) => {
  try {
    const { deckId } = req.params;
    const userId = req.user!.id;

    const sessions = await DeckPlaySessionService.getSessions(deckId, userId);
    res.json(sessions);
  } catch (error: any) {
    console.error('Error fetching sessions:', error);
    if (error.message === 'Deck not found') {
      return res.status(404).json({ error: 'Deck not found' });
    }
    if (error.message === 'You do not own this deck') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/decks/:deckId/sessions/duel-auto
 * Get or create a duel session for today (auto-created session)
 */
router.post('/:deckId/sessions/duel-auto', mutationLimiter, async (req: AuthRequest, res: Response) => {
  try {
    const { deckId } = req.params;
    const userId = req.user!.id;

    const session = await DuelTrackingService.getOrCreateDuelSession(deckId, userId);
    res.status(session.isNew ? 201 : 200).json(session);
  } catch (error: any) {
    console.error('Error getting/creating duel session:', error);
    if (error.message === 'Deck not found') {
      return res.status(404).json({ error: 'Deck not found' });
    }
    if (error.message === 'You do not own this deck') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/decks/:deckId/sessions
 * Create a new session
 */
router.post('/:deckId/sessions', mutationLimiter, async (req: AuthRequest, res: Response) => {
  try {
    const { deckId } = req.params;
    const userId = req.user!.id;
    const { name, description } = req.body;

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return res.status(400).json({ error: 'Session name is required' });
    }

    const session = await DeckPlaySessionService.createSession(deckId, userId, {
      name: name.trim(),
      description: description?.trim(),
    });

    res.status(201).json(session);
  } catch (error: any) {
    console.error('Error creating session:', error);
    if (error.message === 'Deck not found') {
      return res.status(404).json({ error: 'Deck not found' });
    }
    if (error.message === 'You do not own this deck') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/decks/:deckId/stats/global
 * Get global stats across sessions
 * Body: { sessionIds?: string[] }
 */
router.post('/:deckId/stats/global', async (req: AuthRequest, res: Response) => {
  try {
    const { deckId } = req.params;
    const userId = req.user!.id;
    const { sessionIds } = req.body;

    if (sessionIds && !Array.isArray(sessionIds)) {
      return res.status(400).json({ error: 'sessionIds must be an array' });
    }

    const stats = await DeckPlayStatsService.getGlobalStats(deckId, userId, sessionIds);
    res.json(stats);
  } catch (error: any) {
    console.error('Error fetching global stats:', error);
    if (error.message === 'Deck not found') {
      return res.status(404).json({ error: 'Deck not found' });
    }
    if (error.message === 'You do not own this deck') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/decks/:deckId/sessions/share
 * Generate or get existing share token for sessions
 */
router.post('/:deckId/sessions/share', mutationLimiter, async (req: AuthRequest, res: Response) => {
  try {
    const { deckId } = req.params;
    const userId = req.user!.id;

    const token = await DeckService.generateSessionsShareToken(deckId, userId);
    res.json({ token });
  } catch (error: any) {
    console.error('Error generating sessions share token:', error);
    if (error.message === 'Deck not found') {
      return res.status(404).json({ error: 'Deck not found' });
    }
    if (error.message === 'You do not own this deck') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * DELETE /api/decks/:deckId/sessions/share
 * Revoke share token for sessions
 */
router.delete('/:deckId/sessions/share', mutationLimiter, async (req: AuthRequest, res: Response) => {
  try {
    const { deckId } = req.params;
    const userId = req.user!.id;

    await DeckService.revokeSessionsShareToken(deckId, userId);
    res.json({ success: true });
  } catch (error: any) {
    console.error('Error revoking sessions share token:', error);
    if (error.message === 'Deck not found') {
      return res.status(404).json({ error: 'Deck not found' });
    }
    if (error.message === 'You do not own this deck') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Set the deck's key card (shown in deck lists); null = automatic choice
router.put('/:id/key-card', mutationLimiter, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { cardId } = req.body ?? {};

    if (cardId !== null && typeof cardId !== 'string') {
      return res.status(400).json({ error: 'cardId must be a string or null' });
    }

    const result = await DeckService.setKeyCard(id, req.userId!, cardId);
    res.json(result);
  } catch (error: any) {
    if (error.message === 'Deck not found') {
      return res.status(404).json({ error: error.message });
    }
    if (error.message === 'Not authorized to modify this deck') {
      return res.status(403).json({ error: error.message });
    }
    res.status(400).json({ error: error.message });
  }
});

// Choose the deck's Coconut card (Format Coconut), or clear it with null
router.put('/:id/coconut', mutationLimiter, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { coconutKey } = req.body ?? {};

    if (coconutKey !== null && typeof coconutKey !== 'string') {
      return res.status(400).json({ error: 'coconutKey must be a string or null' });
    }

    const result = await DeckService.setCoconut(id, req.userId!, coconutKey);
    res.json(result);
  } catch (error: any) {
    if (error.message === 'Deck not found') {
      return res.status(404).json({ error: error.message });
    }
    if (error.message === 'Not authorized to modify this deck') {
      return res.status(403).json({ error: error.message });
    }
    res.status(400).json({ error: error.message });
  }
});

export default router;
