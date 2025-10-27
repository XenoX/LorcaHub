import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Request, Response } from 'express';

// Mock CardService
const mockSearchCards = vi.fn();
const mockGetAllCards = vi.fn();
const mockGetCardByGlobalId = vi.fn();
const mockGetCardById = vi.fn();
const mockGetCardReprints = vi.fn();

vi.mock('../services/cards/CardService', () => ({
  CardService: {
    searchCards: mockSearchCards,
    getAllCards: mockGetAllCards,
    getCardByGlobalId: mockGetCardByGlobalId,
    getCardById: mockGetCardById,
    getCardReprints: mockGetCardReprints,
  },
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
      mockSearchCards.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCards).toHaveBeenCalledWith({
        query: undefined,
        language: undefined,
        color: undefined,
        bicolorOnly: false,
        type: undefined,
        rarity: undefined,
        cost: undefined,
        inkwell: undefined,
        setCode: undefined,
        subtype: undefined,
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
        sortOrder: undefined,
        searchMode: undefined,
        deduplicate: false,
      });
      expect(jsonMock).toHaveBeenCalledWith(mockSearchResult);
    });

    it('should search cards with query parameter', async () => {
      mockRequest.query = { query: 'Mickey', language: 'fr' };
      mockSearchCards.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCards).toHaveBeenCalledWith(
        expect.objectContaining({
          query: 'Mickey',
          language: 'fr',
        })
      );
      expect(jsonMock).toHaveBeenCalledWith(mockSearchResult);
    });

    it('should search cards with color filter', async () => {
      mockRequest.query = { color: 'Amber' };
      mockSearchCards.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCards).toHaveBeenCalledWith(
        expect.objectContaining({
          color: 'Amber',
        })
      );
    });

    it('should search cards with type filter', async () => {
      mockRequest.query = { type: 'CHARACTER' };
      mockSearchCards.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCards).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'CHARACTER',
        })
      );
    });

    it('should search cards with rarity filter', async () => {
      mockRequest.query = { rarity: 'LEGENDARY' };
      mockSearchCards.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCards).toHaveBeenCalledWith(
        expect.objectContaining({
          rarity: 'LEGENDARY',
        })
      );
    });

    it('should search cards with cost filter', async () => {
      mockRequest.query = { cost: '5' };
      mockSearchCards.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCards).toHaveBeenCalledWith(
        expect.objectContaining({
          cost: 5,
        })
      );
    });

    it('should search cards with inkwell filter true', async () => {
      mockRequest.query = { inkwell: 'true' };
      mockSearchCards.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCards).toHaveBeenCalledWith(
        expect.objectContaining({
          inkwell: true,
        })
      );
    });

    it('should search cards with inkwell filter false', async () => {
      mockRequest.query = { inkwell: 'false' };
      mockSearchCards.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCards).toHaveBeenCalledWith(
        expect.objectContaining({
          inkwell: false,
        })
      );
    });

    it('should search cards with set code filter', async () => {
      mockRequest.query = { setCode: '1' };
      mockSearchCards.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCards).toHaveBeenCalledWith(
        expect.objectContaining({
          setCode: '1',
        })
      );
    });

    it('should search cards with subtype filter', async () => {
      mockRequest.query = { subtype: 'Queen' };
      mockSearchCards.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCards).toHaveBeenCalledWith(
        expect.objectContaining({
          subtype: 'Queen',
        })
      );
    });

    it('should search cards including songs', async () => {
      mockRequest.query = { includeSongs: 'true' };
      mockSearchCards.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCards).toHaveBeenCalledWith(
        expect.objectContaining({
          includeSongs: true,
        })
      );
    });

    it('should search cards with format filter', async () => {
      mockRequest.query = { format: 'CORE' };
      mockSearchCards.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCards).toHaveBeenCalledWith(
        expect.objectContaining({
          format: 'CORE',
        })
      );
    });

    it('should search cards with strength filter', async () => {
      mockRequest.query = { strengthOperator: 'min', strengthValue: '3' };
      mockSearchCards.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCards).toHaveBeenCalledWith(
        expect.objectContaining({
          strengthOperator: 'min',
          strengthValue: 3,
        })
      );
    });

    it('should search cards with willpower filter', async () => {
      mockRequest.query = { willpowerOperator: 'max', willpowerValue: '5' };
      mockSearchCards.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCards).toHaveBeenCalledWith(
        expect.objectContaining({
          willpowerOperator: 'max',
          willpowerValue: 5,
        })
      );
    });

    it('should search cards with lore filter', async () => {
      mockRequest.query = { loreOperator: 'equal', loreValue: '2' };
      mockSearchCards.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCards).toHaveBeenCalledWith(
        expect.objectContaining({
          loreOperator: 'equal',
          loreValue: 2,
        })
      );
    });

    it('should search cards with pagination', async () => {
      mockRequest.query = { limit: '20', offset: '40' };
      mockSearchCards.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCards).toHaveBeenCalledWith(
        expect.objectContaining({
          limit: 20,
          offset: 40,
        })
      );
    });

    it('should search cards with sort order', async () => {
      mockRequest.query = { sortOrder: 'ASC' };
      mockSearchCards.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCards).toHaveBeenCalledWith(
        expect.objectContaining({
          sortOrder: 'ASC',
        })
      );
    });

    it('should search cards with search mode', async () => {
      mockRequest.query = { searchMode: 'full' };
      mockSearchCards.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCards).toHaveBeenCalledWith(
        expect.objectContaining({
          searchMode: 'full',
        })
      );
    });

    it('should search cards with deduplicate', async () => {
      mockRequest.query = { deduplicate: 'true' };
      mockSearchCards.mockResolvedValue(mockSearchResult);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockSearchCards).toHaveBeenCalledWith(
        expect.objectContaining({
          deduplicate: true,
        })
      );
    });

    it('should handle search errors', async () => {
      const error = new Error('Database error');
      mockSearchCards.mockRejectedValue(error);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[0]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Database error' });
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
      const routeHandler = router.stack[1]?.route?.stack[0]?.handle;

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
      const routeHandler = router.stack[1]?.route?.stack[0]?.handle;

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
      const routeHandler = router.stack[1]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Database error' });
    });
  });

  describe('GET /api/cards/global/:globalId', () => {
    const mockCard = {
      id: 'card-1',
      globalId: 1,
      name: 'Mickey Mouse',
      type: 'CHARACTER',
      color: ['Amber'],
      rarity: 'LEGENDARY',
      cost: 5,
    };

    it('should return a card by globalId with default language', async () => {
      mockRequest.params = { globalId: '1' };
      mockGetCardByGlobalId.mockResolvedValue(mockCard);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[2]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockGetCardByGlobalId).toHaveBeenCalledWith(1, undefined);
      expect(jsonMock).toHaveBeenCalledWith(mockCard);
    });

    it('should return a card by globalId with specified language', async () => {
      mockRequest.params = { globalId: '1' };
      mockRequest.query = { language: 'fr' };
      mockGetCardByGlobalId.mockResolvedValue(mockCard);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[2]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockGetCardByGlobalId).toHaveBeenCalledWith(1, 'fr');
      expect(jsonMock).toHaveBeenCalledWith(mockCard);
    });

    it('should return 404 if card not found', async () => {
      mockRequest.params = { globalId: '999' };
      mockGetCardByGlobalId.mockResolvedValue(null);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[2]?.route?.stack[0]?.handle;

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
      mockRequest.params = { globalId: '1' };
      const error = new Error('Database error');
      mockGetCardByGlobalId.mockRejectedValue(error);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[2]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Database error' });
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
      const routeHandler = router.stack[3]?.route?.stack[0]?.handle;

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
      const routeHandler = router.stack[3]?.route?.stack[0]?.handle;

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
      const routeHandler = router.stack[3]?.route?.stack[0]?.handle;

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
      const routeHandler = router.stack[3]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Database error' });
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
      // The reprints route should be the 4th route (index 3) after search, all, global, and main card route
      const routeHandler = router.stack[4]?.route?.stack[0]?.handle;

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
      const routeHandler = router.stack[4]?.route?.stack[0]?.handle;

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
      const routeHandler = router.stack[4]?.route?.stack[0]?.handle;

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
      const routeHandler = router.stack[4]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Reprints route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Database error' });
    });

    it('should return reprints ordered by setCode', async () => {
      mockRequest.params = { id: 'card-uuid-123' };
      mockRequest.query = {};
      mockGetCardReprints.mockResolvedValue(mockReprints);

      const { default: router } = await import('./cards.routes');
      const routeHandler = router.stack[4]?.route?.stack[0]?.handle;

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
});
