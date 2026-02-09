import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Request, Response } from 'express';
import type { AuthRequest } from '../middleware/auth';

// Mock all service dependencies
const mockCreateDeck = vi.fn();
const mockToggleLike = vi.fn();

vi.mock('../services/deck/DeckService', () => ({
  DeckService: {
    getUserDecks: vi.fn().mockResolvedValue([]),
    getDeckById: vi.fn(),
    createDeck: (...args: any[]) => mockCreateDeck(...args),
    updateDeck: vi.fn(),
    deleteDeck: vi.fn(),
    duplicateDeck: vi.fn(),
    addCardToDeck: vi.fn(),
    removeCardFromDeck: vi.fn(),
    toggleLike: (...args: any[]) => mockToggleLike(...args),
    getLikesCount: vi.fn(),
    getPublicDecks: vi.fn(),
    validateDeck: vi.fn(),
    batchAddCards: vi.fn(),
    moveCardToSideboard: vi.fn(),
    moveCardToDeck: vi.fn(),
    reorderCards: vi.fn(),
    clearPositions: vi.fn(),
    getTeamDecks: vi.fn(),
    getUserPublicDecks: vi.fn(),
    getUserLikedDecks: vi.fn(),
    getDeckByShareToken: vi.fn(),
    getTournamentDeckSnapshot: vi.fn(),
  },
}));

vi.mock('../services/deck/DeckValidator', () => ({
  DeckValidator: { validateDeck: vi.fn().mockReturnValue(true) },
}));

vi.mock('../services/deck/DeckCollectionService', () => ({
  DeckCollectionService: { getCollectionStats: vi.fn() },
}));

vi.mock('../services/deckPlay/DeckPlaySessionService', () => ({
  DeckPlaySessionService: {
    getSessions: vi.fn(),
    createSession: vi.fn(),
    getOrCreateDuelSession: vi.fn(),
    generateShareToken: vi.fn(),
    revokeShareToken: vi.fn(),
    getSessionByShareToken: vi.fn(),
    getSessionsByShareToken: vi.fn(),
    getSessionByShareTokenAndId: vi.fn(),
    getSessionStatsByShareToken: vi.fn(),
    getDeckDiffByShareToken: vi.fn(),
    getGlobalStatsByShareToken: vi.fn(),
  },
}));

vi.mock('../services/deckPlay/DeckPlayStatsService', () => ({
  DeckPlayStatsService: { getGlobalStats: vi.fn() },
}));

vi.mock('../services/deckPlay/DuelTrackingService', () => ({
  DuelTrackingService: {},
}));

vi.mock('../services/RateLimitService', () => ({
  RateLimitService: {
    checkRateLimit: vi.fn().mockResolvedValue(undefined),
    checkDailyLimit: vi.fn().mockResolvedValue({ allowed: true, current: 0, limit: 100 }),
  },
}));

vi.mock('../middleware/auth', () => ({
  authenticate: vi.fn((_req: any, _res: any, next: any) => {
    _req.user = { id: 'user-123', username: 'testuser' };
    _req.userId = 'user-123';
    next();
  }),
  optionalAuthenticate: vi.fn((_req: any, _res: any, next: any) => next()),
  AuthRequest: {},
}));

vi.mock('../config/env', () => ({
  env: { JWT_SECRET: 'test-secret', NODE_ENV: 'test' },
}));

vi.mock('../config/database', () => ({
  prisma: {
    deck: { count: vi.fn().mockResolvedValue(42) },
  },
}));

vi.mock('../utils/youtubeValidator', () => ({
  isValidYoutubeUrl: vi.fn(() => true),
}));

describe('Decks Routes', () => {
  let mockRequest: Partial<AuthRequest>;
  let mockResponse: Partial<Response>;
  let jsonMock: ReturnType<typeof vi.fn>;
  let statusMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();

    jsonMock = vi.fn();
    statusMock = vi.fn().mockReturnValue({ json: jsonMock });

    mockRequest = {
      body: {},
      query: {},
      params: {},
      user: { id: 'user-123', username: 'testuser' } as any,
      userId: 'user-123',
      headers: {},
    };

    mockResponse = {
      json: jsonMock,
      status: statusMock,
    };
  });

  describe('GET /count', () => {
    it('should return deck count', async () => {
      const { default: router } = await import('./decks.routes');
      const countRoute = router.stack.find(
        (layer: any) => layer.route?.path === '/count' && layer.route?.methods?.get
      );

      expect(countRoute).toBeDefined();
      if (countRoute) {
        const handler = countRoute.route.stack[0]?.handle;
        await handler(mockRequest as Request, mockResponse as Response);
        expect(jsonMock).toHaveBeenCalledWith({ count: 42 });
      }
    });
  });

  describe('POST / (create deck)', () => {
    it('should create a deck with valid data', async () => {
      mockRequest.body = {
        name: 'Test Deck',
        format: 'CORE',
        colors: ['Amber', 'Steel'],
      };

      const mockDeck = { id: 'deck-1', name: 'Test Deck', format: 'CORE' };
      mockCreateDeck.mockResolvedValue(mockDeck);

      const { default: router } = await import('./decks.routes');
      const createRoute = router.stack.find(
        (layer: any) => layer.route?.path === '/' && layer.route?.methods?.post
      );

      expect(createRoute).toBeDefined();
      if (createRoute) {
        const handler = createRoute.route.stack[createRoute.route.stack.length - 1]?.handle;
        await handler(mockRequest as Request, mockResponse as Response);
        expect(statusMock).toHaveBeenCalledWith(201);
      }
    });

    it('should reject deck with missing name', async () => {
      mockRequest.body = { format: 'CORE', colors: ['Amber'] };

      const { default: router } = await import('./decks.routes');
      const createRoute = router.stack.find(
        (layer: any) => layer.route?.path === '/' && layer.route?.methods?.post
      );

      if (createRoute) {
        const handler = createRoute.route.stack[createRoute.route.stack.length - 1]?.handle;
        await handler(mockRequest as Request, mockResponse as Response);
        expect(statusMock).toHaveBeenCalledWith(400);
      }
    });

    it('should reject deck with invalid format', async () => {
      mockRequest.body = { name: 'Test', format: 'INVALID' };

      const { default: router } = await import('./decks.routes');
      const createRoute = router.stack.find(
        (layer: any) => layer.route?.path === '/' && layer.route?.methods?.post
      );

      if (createRoute) {
        const handler = createRoute.route.stack[createRoute.route.stack.length - 1]?.handle;
        await handler(mockRequest as Request, mockResponse as Response);
        expect(statusMock).toHaveBeenCalledWith(400);
      }
    });
  });

  describe('POST /:id/like', () => {
    it('should toggle like on a deck', async () => {
      mockRequest.params = { id: 'deck-1' };
      mockToggleLike.mockResolvedValue({ liked: true, count: 5 });

      const { default: router } = await import('./decks.routes');
      const likeRoute = router.stack.find(
        (layer: any) => layer.route?.path === '/:id/like' && layer.route?.methods?.post
      );

      expect(likeRoute).toBeDefined();
      if (likeRoute) {
        const handler = likeRoute.route.stack[likeRoute.route.stack.length - 1]?.handle;
        await handler(mockRequest as Request, mockResponse as Response);
        expect(mockToggleLike).toHaveBeenCalledWith('deck-1', 'user-123');
      }
    });
  });
});
