import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Request, Response } from 'express';
import type { AuthRequest } from '../middleware/auth';

// Mock CollectionService
const mockGetUserCollection = vi.fn();
const mockGetCollectionStats = vi.fn();
const mockBatchUpdateQuantities = vi.fn();
const mockUpdateCardQuantity = vi.fn();
const mockGetCardWithCollectionInfo = vi.fn();
const mockGetChapterCards = vi.fn();
const mockGetSpecialCards = vi.fn();
const mockPreviewImport = vi.fn();
const mockConfirmImport = vi.fn();
const mockGetPublicCollectionStats = vi.fn();
const mockGetPublicChapterCards = vi.fn();
const mockGetPublicSpecialCards = vi.fn();
const mockGetPublicUserCollection = vi.fn();
const mockGetAllCollectionCards = vi.fn();
const mockGetPublicAllCollectionCards = vi.fn();

vi.mock('../services/collection/CollectionService', () => ({
  collectionService: {
    getUserCollection: mockGetUserCollection,
    getCollectionStats: mockGetCollectionStats,
    batchUpdateQuantities: mockBatchUpdateQuantities,
    updateCardQuantity: mockUpdateCardQuantity,
    getCardWithCollectionInfo: mockGetCardWithCollectionInfo,
    getChapterCards: mockGetChapterCards,
    getSpecialCards: mockGetSpecialCards,
    previewImport: mockPreviewImport,
    confirmImport: mockConfirmImport,
    getPublicCollectionStats: mockGetPublicCollectionStats,
    getPublicChapterCards: mockGetPublicChapterCards,
    getPublicSpecialCards: mockGetPublicSpecialCards,
    getPublicUserCollection: mockGetPublicUserCollection,
    getAllCollectionCards: mockGetAllCollectionCards,
    getPublicAllCollectionCards: mockGetPublicAllCollectionCards,
  },
}));

describe('Collection Routes', () => {
  let mockRequest: Partial<Request | AuthRequest>;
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
      user: { id: 'user-123' },
    };

    mockResponse = {
      json: jsonMock,
      status: statusMock,
    };
  });

  describe('GET /api/collection', () => {
    const mockCollection = [
      { cardId: 'card-1', quantity: 2, foilQuantity: 1 },
      { cardId: 'card-2', quantity: 4, foilQuantity: 0 },
    ];

    it('should return user collection when authenticated', async () => {
      (mockRequest as AuthRequest).user = { id: 'user-123' };
      mockGetUserCollection.mockResolvedValue(mockCollection);

      const { default: router } = await import('./collection.routes');
      const routeHandler = router.stack[0]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockGetUserCollection).toHaveBeenCalledWith('user-123');
      expect(jsonMock).toHaveBeenCalledWith(mockCollection);
    });

    it('should return 401 if not authenticated', async () => {
      (mockRequest as AuthRequest).user = undefined;

      const { default: router } = await import('./collection.routes');
      const routeHandler = router.stack[0]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockGetUserCollection).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(401);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Unauthorized' });
    });

    it('should handle errors', async () => {
      (mockRequest as AuthRequest).user = { id: 'user-123' };
      mockGetUserCollection.mockRejectedValue(new Error('Database error'));

      const { default: router } = await import('./collection.routes');
      const routeHandler = router.stack[0]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Failed to fetch collection' });
    });
  });

  describe('GET /api/collection/stats', () => {
    const mockStats = {
      sets: [
        { setCode: '1', total: 100, owned: 50 },
        { setCode: '2', total: 80, owned: 30 },
      ],
    };

    it('should return collection stats with default filters', async () => {
      (mockRequest as AuthRequest).user = { id: 'user-123' };
      mockGetCollectionStats.mockResolvedValue(mockStats);

      const { default: router } = await import('./collection.routes');
      const routeHandler = router.stack[1]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockGetCollectionStats).toHaveBeenCalledWith(
        'user-123',
        {
          foilMode: undefined,
          collectionMode: undefined,
          playsetQuantity: undefined,
          showMode: undefined,
          query: undefined,
          colors: undefined,
          rarities: undefined,
          types: undefined,
          costs: undefined,
          considerReprints: false,
        },
        'fr'
      );
      expect(jsonMock).toHaveBeenCalledWith(mockStats);
    });

    it('should return collection stats with all filters', async () => {
      (mockRequest as AuthRequest).user = { id: 'user-123' };
      mockRequest.query = {
        foilMode: 'foil',
        collectionMode: 'play',
        playsetQuantity: '4',
        showMode: 'owned',
        query: 'Mickey',
        colors: 'Amber,Ruby',
        rarities: 'LEGENDARY,RARE',
        types: 'CHARACTER',
        costs: '3,4,5',
        language: 'en',
      };
      mockGetCollectionStats.mockResolvedValue(mockStats);

      const { default: router } = await import('./collection.routes');
      const routeHandler = router.stack[1]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockGetCollectionStats).toHaveBeenCalledWith(
        'user-123',
        {
          foilMode: 'foil',
          collectionMode: 'play',
          playsetQuantity: 4,
          showMode: 'owned',
          query: 'Mickey',
          colors: ['Amber', 'Ruby'],
          rarities: ['LEGENDARY', 'RARE'],
          types: ['CHARACTER'],
          costs: [3, 4, 5],
          considerReprints: false,
        },
        'en'
      );
      expect(jsonMock).toHaveBeenCalledWith(mockStats);
    });

    it('should return 401 if not authenticated', async () => {
      (mockRequest as AuthRequest).user = undefined;

      const { default: router } = await import('./collection.routes');
      const routeHandler = router.stack[1]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockGetCollectionStats).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(401);
    });
  });

  describe('PUT /api/collection/batch', () => {
    it('should batch update card quantities', async () => {
      (mockRequest as AuthRequest).user = { id: 'user-123' };
      mockRequest.body = {
        updates: [
          { cardId: 'card-1', delta: 1, foilDelta: 0 },
          { cardId: 'card-2', delta: 0, foilDelta: 1 },
        ],
      };
      mockBatchUpdateQuantities.mockResolvedValue({ success: true, updatedCount: 2 });

      const { default: router } = await import('./collection.routes');
      const routeHandler = router.stack[2]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockBatchUpdateQuantities).toHaveBeenCalledWith('user-123', mockRequest.body.updates);
      expect(jsonMock).toHaveBeenCalledWith({ success: true, updatedCount: 2 });
    });

    it('should return 401 if not authenticated', async () => {
      (mockRequest as AuthRequest).user = undefined;
      mockRequest.body = { updates: [{ cardId: 'card-1', delta: 1, foilDelta: 0 }] };

      const { default: router } = await import('./collection.routes');
      const routeHandler = router.stack[2]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockBatchUpdateQuantities).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(401);
    });

    it('should return 400 if updates array is empty', async () => {
      (mockRequest as AuthRequest).user = { id: 'user-123' };
      mockRequest.body = { updates: [] };

      const { default: router } = await import('./collection.routes');
      const routeHandler = router.stack[2]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockBatchUpdateQuantities).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Updates array is required' });
    });
  });

  describe('PUT /api/collection/:cardId', () => {
    it('should update card quantity', async () => {
      (mockRequest as AuthRequest).user = { id: 'user-123' };
      mockRequest.params = { cardId: 'card-1' };
      mockRequest.body = { quantity: 3, foilQuantity: 1 };
      mockUpdateCardQuantity.mockResolvedValue({ success: true });

      const { default: router } = await import('./collection.routes');
      const routeHandler = router.stack[15]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockUpdateCardQuantity).toHaveBeenCalledWith('user-123', 'card-1', 3, 1);
      expect(jsonMock).toHaveBeenCalledWith({ success: true });
    });

    it('should return 401 if not authenticated', async () => {
      (mockRequest as AuthRequest).user = undefined;
      mockRequest.params = { cardId: 'card-1' };
      mockRequest.body = { quantity: 3, foilQuantity: 1 };

      const { default: router } = await import('./collection.routes');
      const routeHandler = router.stack[15]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockUpdateCardQuantity).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(401);
    });

    it('should return 400 if quantity is not a number', async () => {
      (mockRequest as AuthRequest).user = { id: 'user-123' };
      mockRequest.params = { cardId: 'card-1' };
      mockRequest.body = { quantity: 'invalid', foilQuantity: 1 };

      const { default: router } = await import('./collection.routes');
      const routeHandler = router.stack[15]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockUpdateCardQuantity).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Invalid quantity values' });
    });

    it('should return 400 if quantity is negative', async () => {
      (mockRequest as AuthRequest).user = { id: 'user-123' };
      mockRequest.params = { cardId: 'card-1' };
      mockRequest.body = { quantity: -1, foilQuantity: 1 };

      const { default: router } = await import('./collection.routes');
      const routeHandler = router.stack[15]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockUpdateCardQuantity).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Quantities cannot be negative' });
    });
  });

  describe('GET /api/collection/card/:cardId', () => {
    const mockCardInfo = {
      card: { id: 'card-1', name: 'Mickey Mouse' },
      quantity: 2,
      foilQuantity: 1,
    };

    it('should return card with collection info', async () => {
      (mockRequest as AuthRequest).user = { id: 'user-123' };
      mockRequest.params = { cardId: 'card-1' };
      mockGetCardWithCollectionInfo.mockResolvedValue(mockCardInfo);

      const { default: router } = await import('./collection.routes');
      const routeHandler = router.stack[16]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockGetCardWithCollectionInfo).toHaveBeenCalledWith('user-123', 'card-1');
      expect(jsonMock).toHaveBeenCalledWith(mockCardInfo);
    });

    it('should return 404 if card not found', async () => {
      (mockRequest as AuthRequest).user = { id: 'user-123' };
      mockRequest.params = { cardId: 'invalid-card' };
      mockGetCardWithCollectionInfo.mockResolvedValue(null);

      const { default: router } = await import('./collection.routes');
      const routeHandler = router.stack[16]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Card not found' });
    });
  });

  describe('GET /api/collection/chapter/:setCode', () => {
    const mockChapterCards = [
      { id: 'card-1', name: 'Mickey Mouse', quantity: 2, foilQuantity: 1 },
      { id: 'card-2', name: 'Elsa', quantity: 4, foilQuantity: 0 },
    ];

    it('should return chapter cards with collection info', async () => {
      (mockRequest as AuthRequest).user = { id: 'user-123' };
      mockRequest.params = { setCode: '1' };
      mockGetChapterCards.mockResolvedValue(mockChapterCards);

      const { default: router } = await import('./collection.routes');
      const routeHandler = router.stack[18]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockGetChapterCards).toHaveBeenCalledWith('user-123', '1', false, false);
      expect(jsonMock).toHaveBeenCalledWith(mockChapterCards);
    });

    it('should return 401 if not authenticated', async () => {
      (mockRequest as AuthRequest).user = undefined;
      mockRequest.params = { setCode: '1' };

      const { default: router } = await import('./collection.routes');
      const routeHandler = router.stack[18]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockGetChapterCards).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(401);
    });
  });

  describe('POST /api/collection/import/preview', () => {
    const mockPreviewResult = {
      valid: 10,
      invalid: 2,
      errors: ['Card not found: 123'],
    };

    it('should preview JSON import', async () => {
      (mockRequest as AuthRequest).user = { id: 'user-123' };
      mockRequest.body = {
        format: 'json',
        data: [
          { globalId: 1, quantity: 2, foilQuantity: 1 },
          { globalId: 2, quantity: 4, foilQuantity: 0 },
        ],
      };
      mockPreviewImport.mockResolvedValue(mockPreviewResult);

      const { default: router } = await import('./collection.routes');
      const routeHandler = router.stack[19]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockPreviewImport).toHaveBeenCalledWith('user-123', 'json', mockRequest.body.data);
      expect(jsonMock).toHaveBeenCalledWith(mockPreviewResult);
    });

    it('should preview CSV import', async () => {
      (mockRequest as AuthRequest).user = { id: 'user-123' };
      mockRequest.body = {
        format: 'csv',
        data: [
          { name: 'Mickey Mouse', setCode: '1', number: '1', quantity: 2, foilQuantity: 1 },
        ],
      };
      mockPreviewImport.mockResolvedValue(mockPreviewResult);

      const { default: router } = await import('./collection.routes');
      const routeHandler = router.stack[19]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockPreviewImport).toHaveBeenCalledWith('user-123', 'csv', mockRequest.body.data);
      expect(jsonMock).toHaveBeenCalledWith(mockPreviewResult);
    });

    it('should return 400 if data is missing', async () => {
      (mockRequest as AuthRequest).user = { id: 'user-123' };
      mockRequest.body = { format: 'json' };

      const { default: router } = await import('./collection.routes');
      const routeHandler = router.stack[19]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockPreviewImport).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Invalid import data' });
    });

    it('should return 401 if not authenticated', async () => {
      (mockRequest as AuthRequest).user = undefined;
      mockRequest.body = { format: 'json', data: [] };

      const { default: router } = await import('./collection.routes');
      const routeHandler = router.stack[19]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockPreviewImport).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(401);
    });
  });

  describe('POST /api/collection/import/confirm', () => {
    const mockConfirmResult = {
      imported: 10,
      updated: 5,
      errors: [],
    };

    it('should confirm import in merge mode', async () => {
      (mockRequest as AuthRequest).user = { id: 'user-123' };
      mockRequest.body = {
        mode: 'merge',
        format: 'json',
        data: [
          { globalId: 1, quantity: 2, foilQuantity: 1 },
        ],
      };
      mockConfirmImport.mockResolvedValue(mockConfirmResult);

      const { default: router } = await import('./collection.routes');
      const routeHandler = router.stack[20]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockConfirmImport).toHaveBeenCalledWith('user-123', 'merge', 'json', mockRequest.body.data);
      expect(jsonMock).toHaveBeenCalledWith(mockConfirmResult);
    });

    it('should confirm import in replace mode', async () => {
      (mockRequest as AuthRequest).user = { id: 'user-123' };
      mockRequest.body = {
        mode: 'replace',
        format: 'json',
        data: [
          { globalId: 1, quantity: 2, foilQuantity: 1 },
        ],
      };
      mockConfirmImport.mockResolvedValue(mockConfirmResult);

      const { default: router } = await import('./collection.routes');
      const routeHandler = router.stack[20]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockConfirmImport).toHaveBeenCalledWith('user-123', 'replace', 'json', mockRequest.body.data);
      expect(jsonMock).toHaveBeenCalledWith(mockConfirmResult);
    });

    it('should return 400 if mode is invalid', async () => {
      (mockRequest as AuthRequest).user = { id: 'user-123' };
      mockRequest.body = {
        mode: 'invalid',
        format: 'json',
        data: [],
      };

      const { default: router } = await import('./collection.routes');
      const routeHandler = router.stack[20]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockConfirmImport).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Invalid import mode' });
    });

    it('should return 400 if data is missing', async () => {
      (mockRequest as AuthRequest).user = { id: 'user-123' };
      mockRequest.body = { mode: 'merge', format: 'json' };

      const { default: router } = await import('./collection.routes');
      const routeHandler = router.stack[20]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockConfirmImport).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(400);
    });
  });

  describe('GET /api/collection/public/:userId/stats', () => {
    const mockStats = {
      sets: [
        { setCode: '1', total: 100, owned: 50 },
      ],
    };

    it('should return public collection stats', async () => {
      mockRequest.params = { userId: 'user-456' };
      mockGetPublicCollectionStats.mockResolvedValue(mockStats);

      const { default: router } = await import('./collection.routes');
      const routeHandler = router.stack[21]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockGetPublicCollectionStats).toHaveBeenCalledWith('user-456', expect.any(Object), 'fr');
      expect(jsonMock).toHaveBeenCalledWith(mockStats);
    });

    it('should return 403 if collection is not public', async () => {
      mockRequest.params = { userId: 'user-456' };
      mockGetPublicCollectionStats.mockRejectedValue(new Error('Collection is not public'));

      const { default: router } = await import('./collection.routes');
      const routeHandler = router.stack[21]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Collection is not public' });
    });
  });

  describe('GET /api/collection/public/:userId/chapter/:setCode', () => {
    const mockCards = [
      { id: 'card-1', quantity: 2, foilQuantity: 1 },
    ];

    it('should return public chapter cards', async () => {
      mockRequest.params = { userId: 'user-456', setCode: '1' };
      mockGetPublicChapterCards.mockResolvedValue(mockCards);

      const { default: router } = await import('./collection.routes');
      const routeHandler = router.stack[25]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockGetPublicChapterCards).toHaveBeenCalledWith('user-456', '1', false, false);
      expect(jsonMock).toHaveBeenCalledWith(mockCards);
    });

    it('should return 403 if collection is not public', async () => {
      mockRequest.params = { userId: 'user-456', setCode: '1' };
      mockGetPublicChapterCards.mockRejectedValue(new Error('Collection is not public'));

      const { default: router } = await import('./collection.routes');
      const routeHandler = router.stack[25]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Collection is not public' });
    });
  });

  describe('GET /api/collection/public/:userId', () => {
    const mockCollection = [
      { cardId: 'card-1', quantity: 2, foilQuantity: 1 },
    ];

    it('should return public collection', async () => {
      mockRequest.params = { userId: 'user-456' };
      mockGetPublicUserCollection.mockResolvedValue(mockCollection);

      const { default: router } = await import('./collection.routes');
      const routeHandler = router.stack[26]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockGetPublicUserCollection).toHaveBeenCalledWith('user-456');
      expect(jsonMock).toHaveBeenCalledWith(mockCollection);
    });

    it('should return 403 if collection is not public', async () => {
      mockRequest.params = { userId: 'user-456' };
      mockGetPublicUserCollection.mockRejectedValue(new Error('Collection is not public'));

      const { default: router } = await import('./collection.routes');
      const routeHandler = router.stack[26]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Collection is not public' });
    });
  });

  describe('GET /api/collection/all-cards', () => {
    const findHandler = async () => {
      const { default: router } = await import('./collection.routes');
      const layer = router.stack.find(l => l.route?.path === '/all-cards');
      const handler = layer?.route?.stack[1]?.handle;
      if (!handler) throw new Error('Route handler not found');
      return handler;
    };

    it('should return all cards with collection info', async () => {
      (mockRequest as AuthRequest).user = { id: 'user-123' };
      const mockResult = { set: null, cards: [{ card: { id: 'card-1' }, quantity: 1, foilQuantity: 0 }] };
      mockGetAllCollectionCards.mockResolvedValue(mockResult);

      const handler = await findHandler();
      await handler(mockRequest as AuthRequest, mockResponse as Response, vi.fn());

      expect(mockGetAllCollectionCards).toHaveBeenCalledWith('user-123');
      expect(jsonMock).toHaveBeenCalledWith(mockResult);
    });

    it('should return 401 if not authenticated', async () => {
      (mockRequest as AuthRequest).user = undefined;

      const handler = await findHandler();
      await handler(mockRequest as AuthRequest, mockResponse as Response, vi.fn());

      expect(mockGetAllCollectionCards).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(401);
    });

    it('should return 500 on service error', async () => {
      (mockRequest as AuthRequest).user = { id: 'user-123' };
      mockGetAllCollectionCards.mockRejectedValue(new Error('boom'));
      vi.spyOn(console, 'error').mockImplementation(() => {});

      const handler = await findHandler();
      await handler(mockRequest as AuthRequest, mockResponse as Response, vi.fn());

      expect(statusMock).toHaveBeenCalledWith(500);
    });
  });
  describe('GET /api/collection/public/:userId/all-cards', () => {
    const findHandler = async () => {
      const { default: router } = await import('./collection.routes');
      const layer = router.stack.find((l: any) => l.route?.path === '/public/:userId/all-cards');
      const handler = layer?.route?.stack[0]?.handle;
      if (!handler) throw new Error('Route handler not found');
      return handler;
    };

    it('should return every card with the public collection quantities', async () => {
      const result = { cards: [{ card: { id: 'card-1' }, quantity: 1, foilQuantity: 0 }] };
      mockRequest.params = { userId: 'owner-1' };
      mockGetPublicAllCollectionCards.mockResolvedValue(result);

      const handler = await findHandler();
      await handler(mockRequest as Request, mockResponse as Response, vi.fn());

      expect(mockGetPublicAllCollectionCards).toHaveBeenCalledWith('owner-1');
      expect(jsonMock).toHaveBeenCalledWith(result);
    });

    it('should return 403 when the collection is not public', async () => {
      mockRequest.params = { userId: 'owner-1' };
      mockGetPublicAllCollectionCards.mockRejectedValue(new Error('Collection is not public'));

      const handler = await findHandler();
      await handler(mockRequest as Request, mockResponse as Response, vi.fn());

      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Collection is not public' });
    });
  });
});
