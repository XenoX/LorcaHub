import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Request, Response } from 'express';
import type { AuthRequest } from '../middleware/auth';

// Mock Prisma
const mockFindUnique = vi.fn();

vi.mock('../config/database', () => ({
  prisma: {
    user: {
      findUnique: mockFindUnique,
    },
  },
}));

// Mock authenticate middleware
vi.mock('../middleware/auth', () => ({
  authenticate: (req: any, res: any, next: any) => next(),
}));

describe('Users Routes', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let jsonMock: ReturnType<typeof vi.fn>;
  let statusMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();

    jsonMock = vi.fn();
    statusMock = vi.fn().mockReturnValue({ json: jsonMock });

    mockRequest = {
      params: {},
    };

    mockResponse = {
      json: jsonMock,
      status: statusMock,
    };
  });

  describe('GET /api/users/:userId/public-profile', () => {
    const mockUser = {
      id: 'user-123',
      username: 'customusername',
      discordUsername: 'DiscordUser#1234',
      avatar: 'avatar-hash-123',
      isPublicCollection: true,
      isPublicWishlist: false,
      isPublicForTrade: false,
      creatorProfile: null,
    };

    it('should return public profile with custom username', async () => {
      mockRequest.params = { userId: 'user-123' };
      mockFindUnique.mockResolvedValue(mockUser);

      const { default: router } = await import('./users.routes');
      const routeHandler = router.stack[1]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockFindUnique).toHaveBeenCalledWith({
        where: { id: 'user-123' },
        select: {
          id: true,
          username: true,
          discordUsername: true,
          discordId: true,
          avatar: true,
          isPublicCollection: true,
          isPublicWishlist: true,
          isPublicForTrade: true,
          createdAt: true,
          creatorProfile: {
            select: {
              id: true,
              creatorName: true,
            },
          },
        },
      });
      expect(jsonMock).toHaveBeenCalledWith({
        id: 'user-123',
        displayName: 'customusername',
        avatar: 'avatar-hash-123',
        isPublicCollection: true,
        isPublicWishlist: false,
        isPublicForTrade: false,
        createdAt: undefined,
        authProvider: 'email',
        creatorProfile: null,
      });
    });

    it('should return public profile with Discord username if no custom username', async () => {
      mockRequest.params = { userId: 'user-123' };
      const userWithoutCustomUsername = {
        ...mockUser,
        username: null,
      };
      mockFindUnique.mockResolvedValue(userWithoutCustomUsername);

      const { default: router } = await import('./users.routes');
      const routeHandler = router.stack[1]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(jsonMock).toHaveBeenCalledWith({
        id: 'user-123',
        displayName: 'DiscordUser#1234',
        avatar: 'avatar-hash-123',
        isPublicCollection: true,
        isPublicWishlist: false,
        isPublicForTrade: false,
        createdAt: undefined,
        authProvider: 'email',
        creatorProfile: null,
      });
    });

    it('should return "Unknown User" if both usernames are null', async () => {
      mockRequest.params = { userId: 'user-123' };
      const userWithoutUsernames = {
        ...mockUser,
        username: null,
        discordUsername: null,
      };
      mockFindUnique.mockResolvedValue(userWithoutUsernames);

      const { default: router } = await import('./users.routes');
      const routeHandler = router.stack[1]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(jsonMock).toHaveBeenCalledWith({
        id: 'user-123',
        displayName: 'Unknown User',
        avatar: 'avatar-hash-123',
        isPublicCollection: true,
        isPublicWishlist: false,
        isPublicForTrade: false,
        createdAt: undefined,
        authProvider: 'email',
        creatorProfile: null,
      });
    });

    it('should show collection privacy status', async () => {
      mockRequest.params = { userId: 'user-123' };
      const userWithPrivateCollection = {
        ...mockUser,
        isPublicCollection: false,
      };
      mockFindUnique.mockResolvedValue(userWithPrivateCollection);

      const { default: router } = await import('./users.routes');
      const routeHandler = router.stack[1]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          isPublicCollection: false,
        })
      );
    });

    it('should return 404 if user not found', async () => {
      mockRequest.params = { userId: 'nonexistent' };
      mockFindUnique.mockResolvedValue(null);

      const { default: router } = await import('./users.routes');
      const routeHandler = router.stack[1]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'User not found' });
    });

    it('should handle errors', async () => {
      mockRequest.params = { userId: 'user-123' };
      const error = new Error('Database error');
      mockFindUnique.mockRejectedValue(error);

      const { default: router } = await import('./users.routes');
      const routeHandler = router.stack[1]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Failed to fetch user profile' });
    });
  });

  // TODO: Add integration tests for /api/users/me/personal-data endpoint
  // These tests require a proper integration testing setup with supertest
  // For now, the endpoint is manually tested and covered by frontend tests
});
