import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Request, Response } from 'express';

// Mock SetService
const mockGetAllSets = vi.fn();
const mockGetSetByCode = vi.fn();

vi.mock('../services/sets/SetService', () => ({
  SetService: {
    getAllSets: mockGetAllSets,
    getSetByCode: mockGetSetByCode,
  },
}));

// Mock axios for the /rules route
vi.mock('axios', () => ({
  default: { get: vi.fn() },
}));

// Mock redis for the /rules route
vi.mock('../config/redis', () => ({
  redisClient: {
    get: vi.fn().mockResolvedValue(null),
    setEx: vi.fn().mockResolvedValue('OK'),
  },
}));

describe('Sets Routes', () => {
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

  describe('GET /api/sets', () => {
    const mockSets = [
      {
        id: '1',
        number: 1,
        setCode: '1',
        type: 'expansion',
        name: 'The First Chapter',
        releaseDate: new Date('2023-09-01'),
        prereleaseDate: new Date('2023-08-18'),
        hasAllCards: true,
        coreAllowed: false,
        infinityAllowed: true,
      },
      {
        id: '2',
        number: 2,
        setCode: '2',
        type: 'expansion',
        name: 'Rise of the Floodborn',
        releaseDate: new Date('2023-12-01'),
        prereleaseDate: new Date('2023-11-17'),
        hasAllCards: true,
        coreAllowed: false,
        infinityAllowed: true,
      },
    ];

    it('should return all sets with default language', async () => {
      mockGetAllSets.mockResolvedValue(mockSets);

      const { default: router } = await import('./sets.routes');
      const routeHandler = router.stack[1]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockGetAllSets).toHaveBeenCalledWith(undefined);
      expect(jsonMock).toHaveBeenCalledWith(mockSets);
    });

    it('should return all sets with specified language', async () => {
      mockRequest.query = { language: 'fr' };
      mockGetAllSets.mockResolvedValue(mockSets);

      const { default: router } = await import('./sets.routes');
      const routeHandler = router.stack[1]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockGetAllSets).toHaveBeenCalledWith('fr');
      expect(jsonMock).toHaveBeenCalledWith(mockSets);
    });

    it('should handle errors', async () => {
      const error = new Error('Database error');
      mockGetAllSets.mockRejectedValue(error);

      const { default: router } = await import('./sets.routes');
      const routeHandler = router.stack[1]?.route?.stack[0]?.handle;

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

  describe('GET /api/sets/:setCode', () => {
    const mockSet = {
      id: '1',
      number: 1,
      setCode: '1',
      type: 'expansion',
      name: 'The First Chapter',
      releaseDate: new Date('2023-09-01'),
      prereleaseDate: new Date('2023-08-18'),
      hasAllCards: true,
      coreAllowed: false,
      infinityAllowed: true,
    };

    it('should return a set by setCode with default language', async () => {
      mockRequest.params = { setCode: '1' };
      mockGetSetByCode.mockResolvedValue(mockSet);

      const { default: router } = await import('./sets.routes');
      const routeHandler = router.stack[2]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockGetSetByCode).toHaveBeenCalledWith('1', undefined);
      expect(jsonMock).toHaveBeenCalledWith(mockSet);
    });

    it('should return a set by setCode with specified language', async () => {
      mockRequest.params = { setCode: '1' };
      mockRequest.query = { language: 'fr' };
      mockGetSetByCode.mockResolvedValue(mockSet);

      const { default: router } = await import('./sets.routes');
      const routeHandler = router.stack[2]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockGetSetByCode).toHaveBeenCalledWith('1', 'fr');
      expect(jsonMock).toHaveBeenCalledWith(mockSet);
    });

    it('should return 404 if set not found', async () => {
      mockRequest.params = { setCode: '999' };
      mockGetSetByCode.mockResolvedValue(null);

      const { default: router } = await import('./sets.routes');
      const routeHandler = router.stack[2]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Set not found' });
    });

    it('should handle errors', async () => {
      mockRequest.params = { setCode: '1' };
      const error = new Error('Database error');
      mockGetSetByCode.mockRejectedValue(error);

      const { default: router } = await import('./sets.routes');
      const routeHandler = router.stack[2]?.route?.stack[0]?.handle;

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
});
