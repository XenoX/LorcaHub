import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Request, Response } from 'express';
import type { AuthRequest } from '../middleware/auth';

// Mock all service dependencies
const mockCreateDeck = vi.fn();
const mockToggleLike = vi.fn();
const mockGetUserDecksByCard = vi.fn();
const mockDeleteAllUserDecks = vi.fn();
const mockSetKeyCard = vi.fn();
const mockSetCoconut = vi.fn();

vi.mock('../services/deck/DeckService', () => ({
  DeckService: {
    getUserDecks: vi.fn().mockResolvedValue([]),
    getDeckById: vi.fn(),
    createDeck: (...args: any[]) => mockCreateDeck(...args),
    updateDeck: vi.fn(),
    deleteDeck: vi.fn(),
    deleteAllUserDecks: (...args: any[]) => mockDeleteAllUserDecks(...args),
    duplicateDeck: vi.fn(),
    addCardToDeck: vi.fn(),
    removeCardFromDeck: vi.fn(),
    toggleLike: (...args: any[]) => mockToggleLike(...args),
    setKeyCard: (...args: any[]) => mockSetKeyCard(...args),
    setCoconut: (...args: any[]) => mockSetCoconut(...args),
    getUserDecksByCard: (...args: any[]) => mockGetUserDecksByCard(...args),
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

  describe('GET /by-card/:cardId', () => {
    it('should return user decks containing a specific card', async () => {
      mockRequest.params = { cardId: 'card-123' };
      const mockDecks = [
        { id: 'deck-1', name: 'Amber Steel Aggro', colors: ['Amber', 'Steel'], format: 'CORE' },
        { id: 'deck-2', name: 'Amber Ruby Midrange', colors: ['Amber', 'Ruby'], format: 'INFINITY' },
      ];
      mockGetUserDecksByCard.mockResolvedValue(mockDecks);

      const { default: router } = await import('./decks.routes');
      const route = router.stack.find(
        (layer: any) => layer.route?.path === '/by-card/:cardId' && layer.route?.methods?.get
      );

      expect(route).toBeDefined();
      if (route) {
        const handler = route.route.stack[route.route.stack.length - 1]?.handle;
        await handler(mockRequest as Request, mockResponse as Response);
        expect(mockGetUserDecksByCard).toHaveBeenCalledWith('user-123', 'card-123');
        expect(jsonMock).toHaveBeenCalledWith({ decks: mockDecks });
      }
    });

    it('should return empty array when no decks contain the card', async () => {
      mockRequest.params = { cardId: 'card-999' };
      mockGetUserDecksByCard.mockResolvedValue([]);

      const { default: router } = await import('./decks.routes');
      const route = router.stack.find(
        (layer: any) => layer.route?.path === '/by-card/:cardId' && layer.route?.methods?.get
      );

      if (route) {
        const handler = route.route.stack[route.route.stack.length - 1]?.handle;
        await handler(mockRequest as Request, mockResponse as Response);
        expect(jsonMock).toHaveBeenCalledWith({ decks: [] });
      }
    });

    it('should return 500 on service error', async () => {
      mockRequest.params = { cardId: 'card-123' };
      mockGetUserDecksByCard.mockRejectedValue(new Error('Database error'));

      const { default: router } = await import('./decks.routes');
      const route = router.stack.find(
        (layer: any) => layer.route?.path === '/by-card/:cardId' && layer.route?.methods?.get
      );

      if (route) {
        const handler = route.route.stack[route.route.stack.length - 1]?.handle;
        await handler(mockRequest as Request, mockResponse as Response);
        expect(statusMock).toHaveBeenCalledWith(500);
        expect(jsonMock).toHaveBeenCalledWith({ error: 'Internal server error' });
      }
    });
  });

  describe('DELETE / (delete all user decks)', () => {
    it('should delete all decks for the authenticated user', async () => {
      mockDeleteAllUserDecks.mockResolvedValue(5);

      const { default: router } = await import('./decks.routes');
      const deleteAllRoute = router.stack.find(
        (layer: any) => layer.route?.path === '/' && layer.route?.methods?.delete
      );

      expect(deleteAllRoute).toBeDefined();
      if (deleteAllRoute) {
        const handler = deleteAllRoute.route.stack[deleteAllRoute.route.stack.length - 1]?.handle;
        await handler(mockRequest as Request, mockResponse as Response);
        expect(mockDeleteAllUserDecks).toHaveBeenCalledWith('user-123');
        expect(jsonMock).toHaveBeenCalledWith({ success: true, count: 5 });
      }
    });

    it('should return 400 on service error', async () => {
      mockDeleteAllUserDecks.mockRejectedValue(new Error('Database error'));

      const { default: router } = await import('./decks.routes');
      const deleteAllRoute = router.stack.find(
        (layer: any) => layer.route?.path === '/' && layer.route?.methods?.delete
      );

      if (deleteAllRoute) {
        const handler = deleteAllRoute.route.stack[deleteAllRoute.route.stack.length - 1]?.handle;
        await handler(mockRequest as Request, mockResponse as Response);
        expect(statusMock).toHaveBeenCalledWith(400);
        expect(jsonMock).toHaveBeenCalledWith({ error: 'Database error' });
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
  describe('PUT /:id/key-card', () => {
    const getHandler = async () => {
      const { default: router } = await import('./decks.routes');
      const route = router.stack.find(
        (layer: any) => layer.route?.path === '/:id/key-card' && layer.route?.methods?.put
      );
      expect(route).toBeDefined();
      return route!.route.stack[route!.route.stack.length - 1].handle;
    };

    it('should set the key card for the deck owner', async () => {
      mockRequest.params = { id: 'deck-1' };
      mockRequest.body = { cardId: 'card-1' };
      mockSetKeyCard.mockResolvedValue({ keyCardId: 'card-1' });

      const handler = await getHandler();
      await handler(mockRequest as Request, mockResponse as Response);

      expect(mockSetKeyCard).toHaveBeenCalledWith('deck-1', 'user-123', 'card-1');
      expect(jsonMock).toHaveBeenCalledWith({ keyCardId: 'card-1' });
    });

    it('should accept null to go back to the automatic choice', async () => {
      mockRequest.params = { id: 'deck-1' };
      mockRequest.body = { cardId: null };
      mockSetKeyCard.mockResolvedValue({ keyCardId: null });

      const handler = await getHandler();
      await handler(mockRequest as Request, mockResponse as Response);

      expect(mockSetKeyCard).toHaveBeenCalledWith('deck-1', 'user-123', null);
    });

    it('should reject an invalid cardId', async () => {
      mockRequest.params = { id: 'deck-1' };
      mockRequest.body = { cardId: 42 };

      const handler = await getHandler();
      await handler(mockRequest as Request, mockResponse as Response);

      expect(mockSetKeyCard).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(400);
    });

    it('should return 403 when the user does not own the deck', async () => {
      mockRequest.params = { id: 'deck-1' };
      mockRequest.body = { cardId: 'card-1' };
      mockSetKeyCard.mockRejectedValue(new Error('Not authorized to modify this deck'));

      const handler = await getHandler();
      await handler(mockRequest as Request, mockResponse as Response);

      expect(statusMock).toHaveBeenCalledWith(403);
    });
  });

  describe('PUT /:id/coconut', () => {
    const getHandler = async () => {
      const { default: router } = await import('./decks.routes');
      const route = router.stack.find(
        (layer: any) => layer.route?.path === '/:id/coconut' && layer.route?.methods?.put
      );
      expect(route).toBeDefined();
      return route!.route.stack[route!.route.stack.length - 1].handle;
    };

    it('should set the Coconut card for the deck owner', async () => {
      mockRequest.params = { id: 'deck-1' };
      mockRequest.body = { coconutKey: 'moana-curious-explorer' };
      mockSetCoconut.mockResolvedValue({ coconutKey: 'moana-curious-explorer' });

      const handler = await getHandler();
      await handler(mockRequest as Request, mockResponse as Response);

      expect(mockSetCoconut).toHaveBeenCalledWith('deck-1', 'user-123', 'moana-curious-explorer');
      expect(jsonMock).toHaveBeenCalledWith({ coconutKey: 'moana-curious-explorer' });
    });

    it('should accept null to clear the Coconut card', async () => {
      mockRequest.params = { id: 'deck-1' };
      mockRequest.body = { coconutKey: null };
      mockSetCoconut.mockResolvedValue({ coconutKey: null });

      const handler = await getHandler();
      await handler(mockRequest as Request, mockResponse as Response);

      expect(mockSetCoconut).toHaveBeenCalledWith('deck-1', 'user-123', null);
    });

    it('should reject a non-string coconutKey', async () => {
      mockRequest.params = { id: 'deck-1' };
      mockRequest.body = { coconutKey: 42 };

      const handler = await getHandler();
      await handler(mockRequest as Request, mockResponse as Response);

      expect(mockSetCoconut).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(400);
    });

    it('should return 400 for an unknown Coconut card', async () => {
      mockRequest.params = { id: 'deck-1' };
      mockRequest.body = { coconutKey: 'nope' };
      mockSetCoconut.mockRejectedValue(new Error('Unknown Coconut card'));

      const handler = await getHandler();
      await handler(mockRequest as Request, mockResponse as Response);

      expect(statusMock).toHaveBeenCalledWith(400);
    });

    it('should return 403 when the user does not own the deck', async () => {
      mockRequest.params = { id: 'deck-1' };
      mockRequest.body = { coconutKey: 'moana-curious-explorer' };
      mockSetCoconut.mockRejectedValue(new Error('Not authorized to modify this deck'));

      const handler = await getHandler();
      await handler(mockRequest as Request, mockResponse as Response);

      expect(statusMock).toHaveBeenCalledWith(403);
    });
  });
});
