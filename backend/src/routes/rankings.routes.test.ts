import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Request, Response } from 'express';

// Mock Prisma
const mockFindMany = vi.fn();
const mockFindUnique = vi.fn();

vi.mock('../config/database', () => ({
  prisma: {
    userRanking: {
      findMany: mockFindMany,
      findUnique: mockFindUnique,
    },
  },
}));

describe('Rankings Routes', () => {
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

  describe('GET /api/rankings', () => {
    const mockRankings = [
      {
        userId: 'user-1',
        format: 'INFINITY',
        eloRanked: 1500,
        eloUnranked: 1400,
        rankedWins: 10,
        rankedLosses: 5,
        unrankedWins: 20,
        unrankedLosses: 15,
        user: {
          username: 'player1',
        },
      },
      {
        userId: 'user-2',
        format: 'INFINITY',
        eloRanked: 1450,
        eloUnranked: 1380,
        rankedWins: 8,
        rankedLosses: 7,
        unrankedWins: 15,
        unrankedLosses: 12,
        user: {
          username: 'player2',
        },
      },
    ];

    it('should return rankings with default parameters', async () => {
      mockFindMany.mockResolvedValue(mockRankings);

      const { default: router } = await import('./rankings.routes');
      const routeHandler = router.stack[0]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockFindMany).toHaveBeenCalledWith({
        where: {
          format: 'INFINITY',
        },
        include: {
          user: {
            select: {
              username: true,
            },
          },
        },
        orderBy: {
          eloRanked: 'desc',
        },
        take: 100,
        skip: 0,
      });
      expect(jsonMock).toHaveBeenCalledWith(mockRankings);
    });

    it('should return rankings for CORE format', async () => {
      mockRequest.query = { format: 'CORE' };
      mockFindMany.mockResolvedValue(mockRankings);

      const { default: router } = await import('./rankings.routes');
      const routeHandler = router.stack[0]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockFindMany).toHaveBeenCalledWith({
        where: {
          format: 'CORE',
        },
        include: {
          user: {
            select: {
              username: true,
            },
          },
        },
        orderBy: {
          eloRanked: 'desc',
        },
        take: 100,
        skip: 0,
      });
    });

    it('should return rankings with custom limit', async () => {
      mockRequest.query = { limit: '50' };
      mockFindMany.mockResolvedValue(mockRankings.slice(0, 50));

      const { default: router } = await import('./rankings.routes');
      const routeHandler = router.stack[0]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          take: 50,
        })
      );
    });

    it('should return rankings with custom offset', async () => {
      mockRequest.query = { offset: '20' };
      mockFindMany.mockResolvedValue(mockRankings);

      const { default: router } = await import('./rankings.routes');
      const routeHandler = router.stack[0]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 20,
        })
      );
    });

    it('should return rankings with pagination', async () => {
      mockRequest.query = { limit: '25', offset: '50' };
      mockFindMany.mockResolvedValue(mockRankings);

      const { default: router } = await import('./rankings.routes');
      const routeHandler = router.stack[0]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          take: 25,
          skip: 50,
        })
      );
    });

    it('should handle errors', async () => {
      const error = new Error('Database error');
      mockFindMany.mockRejectedValue(error);

      const { default: router } = await import('./rankings.routes');
      const routeHandler = router.stack[0]?.route?.stack[0]?.handle;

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

  describe('GET /api/rankings/:userId', () => {
    const mockRanking = {
      userId: 'user-123',
      format: 'INFINITY',
      eloRanked: 1500,
      eloUnranked: 1400,
      rankedWins: 10,
      rankedLosses: 5,
      unrankedWins: 20,
      unrankedLosses: 15,
      user: {
        username: 'player1',
      },
    };

    it('should return user ranking with default format', async () => {
      mockRequest.params = { userId: 'user-123' };
      mockFindUnique.mockResolvedValue(mockRanking);

      const { default: router } = await import('./rankings.routes');
      const routeHandler = router.stack[1]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockFindUnique).toHaveBeenCalledWith({
        where: {
          userId_format: {
            userId: 'user-123',
            format: 'INFINITY',
          },
        },
        include: {
          user: {
            select: {
              username: true,
            },
          },
        },
      });
      expect(jsonMock).toHaveBeenCalledWith(mockRanking);
    });

    it('should return user ranking for CORE format', async () => {
      mockRequest.params = { userId: 'user-123' };
      mockRequest.query = { format: 'CORE' };
      mockFindUnique.mockResolvedValue({ ...mockRanking, format: 'CORE' });

      const { default: router } = await import('./rankings.routes');
      const routeHandler = router.stack[1]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockFindUnique).toHaveBeenCalledWith({
        where: {
          userId_format: {
            userId: 'user-123',
            format: 'CORE',
          },
        },
        include: {
          user: {
            select: {
              username: true,
            },
          },
        },
      });
    });

    it('should return 404 if ranking not found', async () => {
      mockRequest.params = { userId: 'nonexistent' };
      mockFindUnique.mockResolvedValue(null);

      const { default: router } = await import('./rankings.routes');
      const routeHandler = router.stack[1]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Ranking not found' });
    });

    it('should handle errors', async () => {
      mockRequest.params = { userId: 'user-123' };
      const error = new Error('Database error');
      mockFindUnique.mockRejectedValue(error);

      const { default: router } = await import('./rankings.routes');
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
});
