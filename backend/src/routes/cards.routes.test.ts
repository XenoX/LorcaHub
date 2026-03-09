import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Request, Response } from 'express';

// Mock CardService
const mockSearchCards = vi.fn();
const mockSearchCardsFromCache = vi.fn();
const mockGetAllCards = vi.fn();
const mockGetCardById = vi.fn();
const mockGetCardReprints = vi.fn();
const mockGetTotalCardCount = vi.fn();
const mockSearchCardsByFullName = vi.fn();

vi.mock('../services/cards/CardService', () => ({
  CardService: {
    searchCards: mockSearchCards,
    searchCardsFromCache: mockSearchCardsFromCache,
    getAllCards: mockGetAllCards,
    getCardById: mockGetCardById,
    getCardReprints: mockGetCardReprints,
    getTotalCardCount: mockGetTotalCardCount,
    searchCardsByFullName: mockSearchCardsByFullName,
  },
}));

// Mock optionalAuthenticate and authenticate middleware to just pass through
vi.mock('../middleware/auth', () => ({
  optionalAuthenticate: vi.fn((_req: any, _res: any, next: any) => next()),
  authenticate: vi.fn((_req: any, _res: any, next: any) => next()),
  AuthRequest: {},
}));

// Mock prisma
vi.mock('../config/database', () => ({
  prisma: {
    userCardCollection: {
      findMany: vi.fn().mockResolvedValue([]),
    },
    card: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    cardMarketPrice: {
      upsert: vi.fn(),
    },
  },
}));

// Mock cardDataNormalizers
vi.mock('../utils/cardDataNormalizers', () => ({
  normalizeCardMarketUrl: vi.fn((url: string) => url),
}));

// Mock CardCacheService
vi.mock('../services/cards/CardCacheService', () => ({
  CardCacheService: {
    refreshCardInCache: vi.fn().mockResolvedValue(null),
  },
}));

// Mock CardPriceCacheService
vi.mock('../services/cards/CardPriceCacheService', () => ({
  CardPriceCacheService: {
    reloadCache: vi.fn().mockResolvedValue({ success: true, stats: {} }),
  },
}));

// Mock CardMarketJSONService
vi.mock('../services/cardmarket/CardMarketJSONService', () => ({
  resolveProductId: vi.fn().mockResolvedValue(null),
  fetchPricesForProduct: vi.fn().mockResolvedValue(null),
}));

describe('Cards Routes', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let jsonMock: ReturnType<typeof vi.fn>;
  let statusMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();

    jsonMock = vi.fn();
    statusMock = vi.fn().mockReturnValue({ json: jsonMock });

    mockRequest = {
      query: {},
      params: {},
    };

    mockResponse = {
      json: jsonMock,
      status: statusMock,
    };
  });

  describe('GET /api/cards/search', () => {
    const mockSearchResult = {
      cards: [
        {
          id: 'card-1',
          globalId: 1,
          name: 'Mickey Mouse',
          type: 'CHARACTER',
          color: ['Amber'],
          rarity: 'LEGENDARY',
          cost: 5,
        },
        {
          id: 'card-2',
          globalId: 2,
          name: 'Elsa',
          type: 'CHARACTER',
          color: ['Sapphire'],
          rarity: 'RARE',
          cost: 4,
        },
      ],
      total: 2,
    };

    it('should search cards with default parameters', async () => {
      mockSearchCardsFromCache.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      // Index 1 because index 0 is the optionalAuthenticate middleware
      const routeHandler = router.stack[0]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCardsFromCache).toHaveBeenCalledWith({
        query: undefined,
        language: undefined,
        color: undefined,
        bicolorOnly: false,
        type: undefined,
        rarity: undefined,
        cost: undefined,
        inkwell: undefined,
        setCode: undefined,
        setType: undefined,
        subtype: undefined,
        license: undefined,
        keyword: undefined,
        includeSongs: false,
        format: undefined,
        strengthOperator: undefined,
        strengthValue: undefined,
        willpowerOperator: undefined,
        willpowerValue: undefined,
        loreOperator: undefined,
        loreValue: undefined,
        limit: undefined,
        offset: undefined,
        sortBy: undefined,
        sortOrder: undefined,
        searchMode: undefined,
        deduplicate: false,
        minimal: false,
        ownedCardIds: undefined,
      });
      expect(jsonMock).toHaveBeenCalledWith(mockSearchResult);
    });

    it('should search cards with query parameter', async () => {
      mockRequest.query = { query: 'Mickey', language: 'fr' };
      mockSearchCardsFromCache.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCardsFromCache).toHaveBeenCalledWith(
        expect.objectContaining({
          query: 'Mickey',
          language: 'fr',
        })
      );
      expect(jsonMock).toHaveBeenCalledWith(mockSearchResult);
    });

    it('should search cards with color filter', async () => {
      mockRequest.query = { color: 'Amber' };
      mockSearchCardsFromCache.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCardsFromCache).toHaveBeenCalledWith(
        expect.objectContaining({
          color: 'Amber',
        })
      );
    });

    it('should search cards with type filter', async () => {
      mockRequest.query = { type: 'CHARACTER' };
      mockSearchCardsFromCache.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCardsFromCache).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'CHARACTER',
        })
      );
    });

    it('should search cards with rarity filter', async () => {
      mockRequest.query = { rarity: 'LEGENDARY' };
      mockSearchCardsFromCache.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCardsFromCache).toHaveBeenCalledWith(
        expect.objectContaining({
          rarity: 'LEGENDARY',
        })
      );
    });

    it('should search cards with cost filter', async () => {
      mockRequest.query = { cost: '5' };
      mockSearchCardsFromCache.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCardsFromCache).toHaveBeenCalledWith(
        expect.objectContaining({
          cost: 5,
        })
      );
    });

    it('should search cards with inkwell filter true', async () => {
      mockRequest.query = { inkwell: 'true' };
      mockSearchCardsFromCache.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCardsFromCache).toHaveBeenCalledWith(
        expect.objectContaining({
          inkwell: true,
        })
      );
    });

    it('should search cards with inkwell filter false', async () => {
      mockRequest.query = { inkwell: 'false' };
      mockSearchCardsFromCache.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCardsFromCache).toHaveBeenCalledWith(
        expect.objectContaining({
          inkwell: false,
        })
      );
    });

    it('should search cards with set code filter', async () => {
      mockRequest.query = { setCode: '1' };
      mockSearchCardsFromCache.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCardsFromCache).toHaveBeenCalledWith(
        expect.objectContaining({
          setCode: '1',
        })
      );
    });

    it('should search cards with subtype filter', async () => {
      mockRequest.query = { subtype: 'Queen' };
      mockSearchCardsFromCache.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCardsFromCache).toHaveBeenCalledWith(
        expect.objectContaining({
          subtype: 'Queen',
        })
      );
    });

    it('should search cards including songs', async () => {
      mockRequest.query = { includeSongs: 'true' };
      mockSearchCardsFromCache.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCardsFromCache).toHaveBeenCalledWith(
        expect.objectContaining({
          includeSongs: true,
        })
      );
    });

    it('should search cards with format filter', async () => {
      mockRequest.query = { format: 'CORE' };
      mockSearchCardsFromCache.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCardsFromCache).toHaveBeenCalledWith(
        expect.objectContaining({
          format: 'CORE',
        })
      );
    });

    it('should search cards with strength filter', async () => {
      mockRequest.query = { strengthOperator: 'min', strengthValue: '3' };
      mockSearchCardsFromCache.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCardsFromCache).toHaveBeenCalledWith(
        expect.objectContaining({
          strengthOperator: 'min',
          strengthValue: 3,
        })
      );
    });

    it('should search cards with willpower filter', async () => {
      mockRequest.query = { willpowerOperator: 'max', willpowerValue: '5' };
      mockSearchCardsFromCache.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCardsFromCache).toHaveBeenCalledWith(
        expect.objectContaining({
          willpowerOperator: 'max',
          willpowerValue: 5,
        })
      );
    });

    it('should search cards with lore filter', async () => {
      mockRequest.query = { loreOperator: 'equal', loreValue: '2' };
      mockSearchCardsFromCache.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCardsFromCache).toHaveBeenCalledWith(
        expect.objectContaining({
          loreOperator: 'equal',
          loreValue: 2,
        })
      );
    });

    it('should search cards with pagination', async () => {
      mockRequest.query = { limit: '20', offset: '40' };
      mockSearchCardsFromCache.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCardsFromCache).toHaveBeenCalledWith(
        expect.objectContaining({
          limit: 20,
          offset: 40,
        })
      );
    });

    it('should search cards with sort order', async () => {
      mockRequest.query = { sortOrder: 'ASC' };
      mockSearchCardsFromCache.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCardsFromCache).toHaveBeenCalledWith(
        expect.objectContaining({
          sortOrder: 'ASC',
        })
      );
    });

    it('should search cards with search mode', async () => {
      mockRequest.query = { searchMode: 'full' };
      mockSearchCardsFromCache.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCardsFromCache).toHaveBeenCalledWith(
        expect.objectContaining({
          searchMode: 'full',
        })
      );
    });

    it('should search cards with deduplicate', async () => {
      mockRequest.query = { deduplicate: 'true' };
      mockSearchCardsFromCache.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCardsFromCache).toHaveBeenCalledWith(
        expect.objectContaining({
          deduplicate: true,
        })
      );
    });

    it('should handle search errors', async () => {
      const error = new Error('Database error');
      mockSearchCardsFromCache.mockRejectedValue(error);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Internal server error' });
    });
  });

  describe('GET /api/cards', () => {
    const mockCards = [
      {
        id: 'card-1',
        globalId: 1,
        name: 'Mickey Mouse',
        type: 'CHARACTER',
        color: ['Amber'],
        rarity: 'LEGENDARY',
        cost: 5,
      },
      {
        id: 'card-2',
        globalId: 2,
        name: 'Elsa',
        type: 'CHARACTER',
        color: ['Sapphire'],
        rarity: 'RARE',
        cost: 4,
      },
    ];

    it('should return all cards with default language', async () => {
      mockGetAllCards.mockResolvedValue(mockCards);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[4]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockGetAllCards).toHaveBeenCalledWith(undefined);
      expect(jsonMock).toHaveBeenCalledWith(mockCards);
    });

    it('should return all cards with specified language', async () => {
      mockRequest.query = { language: 'fr' };
      mockGetAllCards.mockResolvedValue(mockCards);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[4]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockGetAllCards).toHaveBeenCalledWith('fr');
      expect(jsonMock).toHaveBeenCalledWith(mockCards);
    });

    it('should handle errors', async () => {
      const error = new Error('Database error');
      mockGetAllCards.mockRejectedValue(error);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[4]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Internal server error' });
    });
  });

  describe('GET /api/cards/:id', () => {
    const mockCard = {
      id: 'card-uuid-123',
      globalId: 1,
      name: 'Mickey Mouse',
      type: 'CHARACTER',
      color: ['Amber'],
      rarity: 'LEGENDARY',
      cost: 5,
    };

    it('should return a card by ID with default language', async () => {
      mockRequest.params = { id: 'card-uuid-123' };
      mockGetCardById.mockResolvedValue(mockCard);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[5]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockGetCardById).toHaveBeenCalledWith('card-uuid-123', undefined);
      expect(jsonMock).toHaveBeenCalledWith(mockCard);
    });

    it('should return a card by ID with specified language', async () => {
      mockRequest.params = { id: 'card-uuid-123' };
      mockRequest.query = { language: 'fr' };
      mockGetCardById.mockResolvedValue(mockCard);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[5]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockGetCardById).toHaveBeenCalledWith('card-uuid-123', 'fr');
      expect(jsonMock).toHaveBeenCalledWith(mockCard);
    });

    it('should return 404 if card not found', async () => {
      mockRequest.params = { id: 'invalid-id' };
      mockGetCardById.mockResolvedValue(null);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[5]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Card not found' });
    });

    it('should handle errors', async () => {
      mockRequest.params = { id: 'card-uuid-123' };
      const error = new Error('Database error');
      mockGetCardById.mockRejectedValue(error);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[5]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Internal server error' });
    });
  });

  describe('GET /api/cards/:id/reprints', () => {
    const mockReprints = [
      { setCode: '1', number: 12 },
      { setCode: '4', number: 156 },
      { setCode: '9', number: 13 },
    ];

    it('should return reprints for a card with default language', async () => {
      mockRequest.params = { id: 'card-uuid-123' };
      mockRequest.query = {};
      mockGetCardReprints.mockResolvedValue(mockReprints);

      const { default: router } = await import('./cards.routes');
      // The reprints route should be the 4th route (index 3) after search, all, and main card route
      const routeHandler = router.stack[6]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Reprints route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockGetCardReprints).toHaveBeenCalledWith('card-uuid-123', 'en');
      expect(jsonMock).toHaveBeenCalledWith(mockReprints);
    });

    it('should return reprints with specified language', async () => {
      mockRequest.params = { id: 'card-uuid-123' };
      mockRequest.query = { language: 'fr' };
      mockGetCardReprints.mockResolvedValue(mockReprints);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[6]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Reprints route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockGetCardReprints).toHaveBeenCalledWith('card-uuid-123', 'fr');
      expect(jsonMock).toHaveBeenCalledWith(mockReprints);
    });

    it('should return empty array for card with no reprints', async () => {
      mockRequest.params = { id: 'card-uuid-123' };
      mockRequest.query = {};
      mockGetCardReprints.mockResolvedValue([]);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[6]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Reprints route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockGetCardReprints).toHaveBeenCalledWith('card-uuid-123', 'en');
      expect(jsonMock).toHaveBeenCalledWith([]);
    });

    it('should handle errors when fetching reprints', async () => {
      mockRequest.params = { id: 'card-uuid-123' };
      const error = new Error('Database error');
      mockGetCardReprints.mockRejectedValue(error);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[6]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Reprints route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Internal server error' });
    });

    it('should return reprints ordered by setCode', async () => {
      mockRequest.params = { id: 'card-uuid-123' };
      mockRequest.query = {};
      mockGetCardReprints.mockResolvedValue(mockReprints);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[6]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Reprints route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      const result = jsonMock.mock.calls[0][0];
      expect(result[0].setCode).toBe('1');
      expect(result[1].setCode).toBe('4');
      expect(result[2].setCode).toBe('9');
    });
  });

  describe('POST /api/cards/search/batch', () => {
    const mockBatchSearchResult = [
      {
        fullName: 'Mickey Mouse - Brave Little Tailor',
        quantity: 2,
        card: {
          id: 'card-1',
          globalId: 1,
          setCode: '1',
          number: 1,
          colors: ['Amber'],
          rarity: 'COMMON',
          type: 'CHARACTER',
          cost: 3,
          variant: null,
          coreAllowed: true,
          translations: [{ id: 't1', language: 'en', name: 'Mickey Mouse', fullName: 'Mickey Mouse - Brave Little Tailor' }],
        },
        found: true,
      },
      {
        fullName: 'Unknown Card',
        quantity: 4,
        card: null,
        found: false,
      },
    ];

    it('should search cards by full name in batch', async () => {
      mockRequest.body = {
        cards: [
          { fullName: 'Mickey Mouse - Brave Little Tailor', quantity: 2 },
          { fullName: 'Unknown Card', quantity: 4 },
        ],
        language: 'en',
      };
      mockSearchCardsByFullName.mockResolvedValue(mockBatchSearchResult);

      const { cardsBatchRouter } = await import('./cards.routes');
      // Find the POST /search/batch route
      const routeHandler = cardsBatchRouter.stack.find(
        (layer: any) => layer.route?.path === '/search/batch' && layer.route?.methods?.post
      )?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Batch search route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCardsByFullName).toHaveBeenCalledWith(
        [
          { fullName: 'Mickey Mouse - Brave Little Tailor', quantity: 2 },
          { fullName: 'Unknown Card', quantity: 4 },
        ],
        'en'
      );
      expect(jsonMock).toHaveBeenCalledWith({ results: mockBatchSearchResult });
    });

    it('should use default language if not provided', async () => {
      mockRequest.body = {
        cards: [{ fullName: 'Mickey Mouse - Brave Little Tailor', quantity: 2 }],
      };
      mockSearchCardsByFullName.mockResolvedValue([mockBatchSearchResult[0]]);

      const { cardsBatchRouter } = await import('./cards.routes');
      const routeHandler = cardsBatchRouter.stack.find(
        (layer: any) => layer.route?.path === '/search/batch' && layer.route?.methods?.post
      )?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Batch search route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCardsByFullName).toHaveBeenCalledWith(
        [{ fullName: 'Mickey Mouse - Brave Little Tailor', quantity: 2 }],
        'en'
      );
    });

    it('should return 400 if cards array is missing', async () => {
      mockRequest.body = { language: 'en' };

      const { cardsBatchRouter } = await import('./cards.routes');
      const routeHandler = cardsBatchRouter.stack.find(
        (layer: any) => layer.route?.path === '/search/batch' && layer.route?.methods?.post
      )?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Batch search route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'cards array is required' });
    });

    it('should return 400 if cards is not an array', async () => {
      mockRequest.body = { cards: 'not-an-array', language: 'en' };

      const { cardsBatchRouter } = await import('./cards.routes');
      const routeHandler = cardsBatchRouter.stack.find(
        (layer: any) => layer.route?.path === '/search/batch' && layer.route?.methods?.post
      )?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Batch search route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'cards array is required' });
    });

    it('should handle errors', async () => {
      mockRequest.body = {
        cards: [{ fullName: 'Mickey Mouse - Brave Little Tailor', quantity: 2 }],
      };
      mockSearchCardsByFullName.mockRejectedValue(new Error('Database error'));

      const { cardsBatchRouter } = await import('./cards.routes');
      const routeHandler = cardsBatchRouter.stack.find(
        (layer: any) => layer.route?.path === '/search/batch' && layer.route?.methods?.post
      )?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Batch search route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Internal server error' });
    });
  });
});
