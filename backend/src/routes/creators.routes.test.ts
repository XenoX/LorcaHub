import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Response } from 'express';
import type { AuthRequest } from '../middleware/auth';

// Mock all service dependencies
const mockGetCreators = vi.fn();
const mockGetCreatorByUserId = vi.fn();
const mockCreateCreatorProfile = vi.fn();
const mockUpdateCreatorProfile = vi.fn();
const mockDeleteCreatorProfile = vi.fn();
const mockGetCreatorById = vi.fn();
const mockFollowCreator = vi.fn();
const mockUnfollowCreator = vi.fn();
const mockUploadLogo = vi.fn();
const mockDeleteLogo = vi.fn();
const mockGetFollowedCreatorsDecks = vi.fn();

vi.mock('../services/creator/CreatorService', () => ({
  CreatorService: {
    getCreators: (...args: any[]) => mockGetCreators(...args),
    getCreatorByUserId: (...args: any[]) => mockGetCreatorByUserId(...args),
    createCreatorProfile: (...args: any[]) => mockCreateCreatorProfile(...args),
    updateCreatorProfile: (...args: any[]) => mockUpdateCreatorProfile(...args),
    deleteCreatorProfile: (...args: any[]) => mockDeleteCreatorProfile(...args),
    getCreatorById: (...args: any[]) => mockGetCreatorById(...args),
    followCreator: (...args: any[]) => mockFollowCreator(...args),
    unfollowCreator: (...args: any[]) => mockUnfollowCreator(...args),
    uploadLogo: (...args: any[]) => mockUploadLogo(...args),
    deleteLogo: (...args: any[]) => mockDeleteLogo(...args),
    getFollowedCreatorsDecks: (...args: any[]) => mockGetFollowedCreatorsDecks(...args),
  },
}));

vi.mock('../middleware/auth', () => ({
  authenticate: vi.fn((_req: any, _res: any, next: any) => {
    _req.user = { id: 'user-123', username: 'testuser' };
    next();
  }),
  optionalAuthenticate: vi.fn((_req: any, _res: any, next: any) => {
    _req.user = _req.user || undefined;
    next();
  }),
  AuthRequest: {},
}));

vi.mock('../config/multer', () => ({
  upload: {
    single: vi.fn(() => vi.fn((_req: any, _res: any, next: any) => next())),
  },
}));

vi.mock('../config/env', () => ({
  env: { NODE_ENV: 'test' },
}));

vi.mock('../config/database', () => ({
  prisma: {},
}));

describe('Creators Routes', () => {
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
      headers: {},
    };

    mockResponse = {
      json: jsonMock,
      status: statusMock,
    };
  });

  // Helper to find a route handler by path and method
  const findRoute = (router: any, path: string, method: string) => {
    return router.stack.find(
      (layer: any) => layer.route?.path === path && layer.route?.methods?.[method]
    );
  };

  // Helper to get the last handler in the route stack (the actual handler, not middleware)
  const getHandler = (route: any) => {
    return route.route.stack[route.route.stack.length - 1]?.handle;
  };

  // ─── GET / (list creators) ───────────────────────────────────────────

  describe('GET / (list creators)', () => {
    it('should return creators list with default parameters', async () => {
      const mockResult = {
        creators: [{ id: 'creator-1', creatorName: 'TestCreator' }],
        total: 1,
        hasMore: false,
      };
      mockGetCreators.mockResolvedValue(mockResult);

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/', 'get');

      expect(route).toBeDefined();
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(mockGetCreators).toHaveBeenCalledWith({
        query: undefined,
        languages: undefined,
        sortBy: 'createdAt',
        sortOrder: 'desc',
        limit: 20,
        offset: 0,
        userId: 'user-123',
      });
      expect(jsonMock).toHaveBeenCalledWith(mockResult);
    });

    it('should pass query parameters to service', async () => {
      mockRequest.query = {
        query: 'search term',
        languages: ['fr', 'en'],
        sortBy: 'followers',
        sortOrder: 'asc',
        limit: '10',
        offset: '5',
      };

      const mockResult = { creators: [], total: 0, hasMore: false };
      mockGetCreators.mockResolvedValue(mockResult);

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/', 'get');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(mockGetCreators).toHaveBeenCalledWith({
        query: 'search term',
        languages: ['fr', 'en'],
        sortBy: 'followers',
        sortOrder: 'asc',
        limit: 10,
        offset: 5,
        userId: 'user-123',
      });
    });

    it('should wrap single language string into array', async () => {
      mockRequest.query = { languages: 'fr' };
      mockGetCreators.mockResolvedValue({ creators: [], total: 0, hasMore: false });

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/', 'get');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(mockGetCreators).toHaveBeenCalledWith(
        expect.objectContaining({ languages: ['fr'] })
      );
    });

    it('should default invalid sortBy to createdAt', async () => {
      mockRequest.query = { sortBy: 'invalid' };
      mockGetCreators.mockResolvedValue({ creators: [], total: 0, hasMore: false });

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/', 'get');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(mockGetCreators).toHaveBeenCalledWith(
        expect.objectContaining({ sortBy: 'createdAt' })
      );
    });

    it('should default invalid sortOrder to desc', async () => {
      mockRequest.query = { sortOrder: 'invalid' };
      mockGetCreators.mockResolvedValue({ creators: [], total: 0, hasMore: false });

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/', 'get');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(mockGetCreators).toHaveBeenCalledWith(
        expect.objectContaining({ sortOrder: 'desc' })
      );
    });

    it('should pass undefined userId when not authenticated', async () => {
      mockRequest.user = undefined;
      mockGetCreators.mockResolvedValue({ creators: [], total: 0, hasMore: false });

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/', 'get');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(mockGetCreators).toHaveBeenCalledWith(
        expect.objectContaining({ userId: undefined })
      );
    });

    it('should return 500 on service error', async () => {
      mockGetCreators.mockRejectedValue(new Error('Database error'));

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/', 'get');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Internal server error' });
    });
  });

  // ─── GET /me (get own creator profile) ────────────────────────────────

  describe('GET /me (get own creator profile)', () => {
    it('should return creator profile for authenticated user', async () => {
      const mockCreator = {
        id: 'creator-1',
        creatorName: 'My Creator',
        userId: 'user-123',
      };
      mockGetCreatorByUserId.mockResolvedValue(mockCreator);

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/me', 'get');

      expect(route).toBeDefined();
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(mockGetCreatorByUserId).toHaveBeenCalledWith('user-123');
      expect(jsonMock).toHaveBeenCalledWith(mockCreator);
    });

    it('should return 404 when user has no creator profile', async () => {
      mockGetCreatorByUserId.mockResolvedValue(null);

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/me', 'get');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'CREATOR_PROFILE_NOT_FOUND' });
    });

    it('should return 500 on service error', async () => {
      mockGetCreatorByUserId.mockRejectedValue(new Error('Database error'));

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/me', 'get');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Internal server error' });
    });
  });

  // ─── POST / (create creator profile) ──────────────────────────────────

  describe('POST / (create creator profile)', () => {
    it('should create a creator profile with valid data', async () => {
      mockRequest.body = {
        creatorName: 'NewCreator',
        description: 'A content creator',
        youtubeUrl: 'https://youtube.com/@creator',
        twitchUrl: 'https://twitch.tv/creator',
        languages: ['en', 'fr'],
      };

      const mockCreator = { id: 'creator-1', creatorName: 'NewCreator' };
      mockCreateCreatorProfile.mockResolvedValue(mockCreator);

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/', 'post');

      expect(route).toBeDefined();
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(mockCreateCreatorProfile).toHaveBeenCalledWith('user-123', {
        creatorName: 'NewCreator',
        description: 'A content creator',
        youtubeUrl: 'https://youtube.com/@creator',
        twitchUrl: 'https://twitch.tv/creator',
        languages: ['en', 'fr'],
      });
      expect(statusMock).toHaveBeenCalledWith(201);
      expect(jsonMock).toHaveBeenCalledWith(mockCreator);
    });

    it('should create a creator profile with minimal data (only required fields)', async () => {
      mockRequest.body = {
        creatorName: 'MinimalCreator',
        languages: ['en'],
      };

      const mockCreator = { id: 'creator-2', creatorName: 'MinimalCreator' };
      mockCreateCreatorProfile.mockResolvedValue(mockCreator);

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/', 'post');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(mockCreateCreatorProfile).toHaveBeenCalledWith('user-123', {
        creatorName: 'MinimalCreator',
        youtubeUrl: undefined,
        twitchUrl: undefined,
        languages: ['en'],
      });
      expect(statusMock).toHaveBeenCalledWith(201);
    });

    it('should clean empty string URLs to undefined', async () => {
      mockRequest.body = {
        creatorName: 'Creator',
        youtubeUrl: '',
        twitchUrl: '',
        languages: ['en'],
      };

      mockCreateCreatorProfile.mockResolvedValue({ id: 'creator-3' });

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/', 'post');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(mockCreateCreatorProfile).toHaveBeenCalledWith('user-123', {
        creatorName: 'Creator',
        youtubeUrl: undefined,
        twitchUrl: undefined,
        languages: ['en'],
      });
    });

    it('should return 400 for missing creatorName', async () => {
      mockRequest.body = {
        languages: ['en'],
      };

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/', 'post');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({ error: 'INVALID_DATA' })
      );
    });

    it('should return 400 for missing languages', async () => {
      mockRequest.body = {
        creatorName: 'Creator',
      };

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/', 'post');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({ error: 'INVALID_DATA' })
      );
    });

    it('should return 400 for empty languages array', async () => {
      mockRequest.body = {
        creatorName: 'Creator',
        languages: [],
      };

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/', 'post');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({ error: 'INVALID_DATA' })
      );
    });

    it('should return 400 for invalid language code', async () => {
      mockRequest.body = {
        creatorName: 'Creator',
        languages: ['xx'],
      };

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/', 'post');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({ error: 'INVALID_DATA' })
      );
    });

    it('should return 400 for invalid URL format', async () => {
      mockRequest.body = {
        creatorName: 'Creator',
        youtubeUrl: 'not-a-url',
        languages: ['en'],
      };

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/', 'post');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({ error: 'INVALID_DATA' })
      );
    });

    it('should return 400 for creatorName exceeding max length', async () => {
      mockRequest.body = {
        creatorName: 'A'.repeat(51),
        languages: ['en'],
      };

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/', 'post');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({ error: 'INVALID_DATA' })
      );
    });

    it('should return 400 when user already has a creator profile', async () => {
      mockRequest.body = {
        creatorName: 'Creator',
        languages: ['en'],
      };

      mockCreateCreatorProfile.mockRejectedValue(new Error('USER_ALREADY_HAS_CREATOR_PROFILE'));

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/', 'post');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'USER_ALREADY_HAS_CREATOR_PROFILE' });
    });

    it('should return 500 on unexpected service error', async () => {
      mockRequest.body = {
        creatorName: 'Creator',
        languages: ['en'],
      };

      mockCreateCreatorProfile.mockRejectedValue(new Error('Unexpected error'));

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/', 'post');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Internal server error' });
    });
  });

  // ─── PUT /me (update creator profile) ─────────────────────────────────

  describe('PUT /me (update creator profile)', () => {
    it('should update creator profile with valid data', async () => {
      mockRequest.body = {
        creatorName: 'UpdatedCreator',
        description: 'Updated description',
        languages: ['en', 'de'],
      };

      const mockUpdated = { id: 'creator-1', creatorName: 'UpdatedCreator' };
      mockUpdateCreatorProfile.mockResolvedValue(mockUpdated);

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/me', 'put');

      expect(route).toBeDefined();
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(mockUpdateCreatorProfile).toHaveBeenCalledWith('user-123', {
        creatorName: 'UpdatedCreator',
        description: 'Updated description',
        youtubeUrl: undefined,
        twitchUrl: undefined,
        languages: ['en', 'de'],
      });
      expect(jsonMock).toHaveBeenCalledWith(mockUpdated);
    });

    it('should convert empty string URLs to null', async () => {
      mockRequest.body = {
        youtubeUrl: '',
        twitchUrl: '',
      };

      mockUpdateCreatorProfile.mockResolvedValue({ id: 'creator-1' });

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/me', 'put');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(mockUpdateCreatorProfile).toHaveBeenCalledWith('user-123', {
        youtubeUrl: null,
        twitchUrl: null,
      });
    });

    it('should return 404 when creator profile not found', async () => {
      mockRequest.body = { creatorName: 'Updated' };
      mockUpdateCreatorProfile.mockRejectedValue(new Error('CREATOR_PROFILE_NOT_FOUND'));

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/me', 'put');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'CREATOR_PROFILE_NOT_FOUND' });
    });

    it('should return 400 for invalid data', async () => {
      mockRequest.body = {
        creatorName: '', // min 1 character
      };

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/me', 'put');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({ error: 'INVALID_DATA' })
      );
    });

    it('should return 500 on unexpected service error', async () => {
      mockRequest.body = { creatorName: 'Valid' };
      mockUpdateCreatorProfile.mockRejectedValue(new Error('Unexpected error'));

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/me', 'put');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Internal server error' });
    });
  });

  // ─── DELETE /me (delete creator profile) ──────────────────────────────

  describe('DELETE /me (delete creator profile)', () => {
    it('should delete creator profile successfully', async () => {
      mockDeleteCreatorProfile.mockResolvedValue(undefined);

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/me', 'delete');

      expect(route).toBeDefined();
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(mockDeleteCreatorProfile).toHaveBeenCalledWith('user-123');
      expect(jsonMock).toHaveBeenCalledWith({ success: true });
    });

    it('should return 404 when creator profile not found', async () => {
      mockDeleteCreatorProfile.mockRejectedValue(new Error('CREATOR_PROFILE_NOT_FOUND'));

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/me', 'delete');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'CREATOR_PROFILE_NOT_FOUND' });
    });

    it('should return 500 on unexpected service error', async () => {
      mockDeleteCreatorProfile.mockRejectedValue(new Error('Unexpected error'));

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/me', 'delete');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Internal server error' });
    });
  });

  // ─── POST /me/logo (upload logo) ─────────────────────────────────────

  describe('POST /me/logo (upload logo)', () => {
    it('should upload logo successfully', async () => {
      const mockFile = { filename: 'logo.png', path: '/tmp/logo.png' } as any;
      (mockRequest as any).file = mockFile;

      const mockCreator = { id: 'creator-1', logoUrl: 'https://cdn.example.com/logo.png' };
      mockUploadLogo.mockResolvedValue(mockCreator);

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/me/logo', 'post');

      expect(route).toBeDefined();
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(mockUploadLogo).toHaveBeenCalledWith('user-123', mockFile);
      expect(jsonMock).toHaveBeenCalledWith(mockCreator);
    });

    it('should return 400 when no file uploaded', async () => {
      (mockRequest as any).file = undefined;

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/me/logo', 'post');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'No file uploaded' });
    });

    it('should return 404 when creator profile not found', async () => {
      (mockRequest as any).file = { filename: 'logo.png' } as any;
      mockUploadLogo.mockRejectedValue(new Error('CREATOR_PROFILE_NOT_FOUND'));

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/me/logo', 'post');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'CREATOR_PROFILE_NOT_FOUND' });
    });

    it('should return 400 on other upload errors', async () => {
      (mockRequest as any).file = { filename: 'logo.png' } as any;
      mockUploadLogo.mockRejectedValue(new Error('File too large'));

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/me/logo', 'post');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'File too large' });
    });
  });

  // ─── DELETE /me/logo (delete logo) ────────────────────────────────────

  describe('DELETE /me/logo (delete logo)', () => {
    it('should delete logo successfully', async () => {
      const mockCreator = { id: 'creator-1', logoUrl: null };
      mockDeleteLogo.mockResolvedValue(mockCreator);

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/me/logo', 'delete');

      expect(route).toBeDefined();
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(mockDeleteLogo).toHaveBeenCalledWith('user-123');
      expect(jsonMock).toHaveBeenCalledWith(mockCreator);
    });

    it('should return 404 when creator profile not found', async () => {
      mockDeleteLogo.mockRejectedValue(new Error('CREATOR_PROFILE_NOT_FOUND'));

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/me/logo', 'delete');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'CREATOR_PROFILE_NOT_FOUND' });
    });

    it('should return 500 on unexpected service error', async () => {
      mockDeleteLogo.mockRejectedValue(new Error('Unexpected error'));

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/me/logo', 'delete');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Internal server error' });
    });
  });

  // ─── GET /following/decks (get decks from followed creators) ──────────

  describe('GET /following/decks (get decks from followed creators)', () => {
    it('should return followed creators decks with default params', async () => {
      const mockResult = { decks: [], total: 0, hasMore: false };
      mockGetFollowedCreatorsDecks.mockResolvedValue(mockResult);

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/following/decks', 'get');

      expect(route).toBeDefined();
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(mockGetFollowedCreatorsDecks).toHaveBeenCalledWith('user-123', {
        format: undefined,
        colors: undefined,
        archetypes: undefined,
        offset: 0,
        limit: 20,
        sortBy: 'updatedAt',
        sortOrder: 'desc',
        cardSearchFilters: undefined,
        language: 'en',
      });
      expect(jsonMock).toHaveBeenCalledWith(mockResult);
    });

    it('should pass filter parameters to service', async () => {
      mockRequest.query = {
        format: 'CORE',
        colors: ['Amber', 'Steel'],
        archetypes: ['aggro'],
        offset: '10',
        limit: '5',
        sortBy: 'createdAt',
        sortOrder: 'asc',
        language: 'fr',
      };

      const mockResult = { decks: [], total: 0, hasMore: false };
      mockGetFollowedCreatorsDecks.mockResolvedValue(mockResult);

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/following/decks', 'get');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(mockGetFollowedCreatorsDecks).toHaveBeenCalledWith('user-123', {
        format: 'CORE',
        colors: ['Amber', 'Steel'],
        archetypes: ['aggro'],
        offset: 10,
        limit: 5,
        sortBy: 'createdAt',
        sortOrder: 'asc',
        cardSearchFilters: undefined,
        language: 'fr',
      });
    });

    it('should parse cardSearch JSON parameter', async () => {
      const cardSearchFilters = [{ name: 'Elsa', color: 'Sapphire' }];
      mockRequest.query = {
        cardSearch: JSON.stringify(cardSearchFilters),
      };

      mockGetFollowedCreatorsDecks.mockResolvedValue({ decks: [], total: 0, hasMore: false });

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/following/decks', 'get');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(mockGetFollowedCreatorsDecks).toHaveBeenCalledWith('user-123',
        expect.objectContaining({ cardSearchFilters })
      );
    });

    it('should return 400 for invalid cardSearch JSON', async () => {
      mockRequest.query = {
        cardSearch: 'not-valid-json',
      };

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/following/decks', 'get');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Invalid cardSearch parameter' });
    });

    it('should default invalid sortBy to updatedAt', async () => {
      mockRequest.query = { sortBy: 'invalid' };
      mockGetFollowedCreatorsDecks.mockResolvedValue({ decks: [], total: 0, hasMore: false });

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/following/decks', 'get');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(mockGetFollowedCreatorsDecks).toHaveBeenCalledWith('user-123',
        expect.objectContaining({ sortBy: 'updatedAt' })
      );
    });

    it('should return 500 on service error', async () => {
      mockGetFollowedCreatorsDecks.mockRejectedValue(new Error('Database error'));

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/following/decks', 'get');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Internal server error' });
    });
  });

  // ─── GET /:id (get creator by ID) ────────────────────────────────────

  describe('GET /:id (get creator by ID)', () => {
    it('should return creator profile by ID', async () => {
      mockRequest.params = { id: 'creator-1' };

      const mockCreator = {
        id: 'creator-1',
        creatorName: 'TestCreator',
        isFollowing: true,
      };
      mockGetCreatorById.mockResolvedValue(mockCreator);

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/:id', 'get');

      expect(route).toBeDefined();
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(mockGetCreatorById).toHaveBeenCalledWith('creator-1', 'user-123');
      expect(jsonMock).toHaveBeenCalledWith(mockCreator);
    });

    it('should pass undefined userId when not authenticated', async () => {
      mockRequest.params = { id: 'creator-1' };
      mockRequest.user = undefined;

      const mockCreator = { id: 'creator-1', isFollowing: false };
      mockGetCreatorById.mockResolvedValue(mockCreator);

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/:id', 'get');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(mockGetCreatorById).toHaveBeenCalledWith('creator-1', undefined);
    });

    it('should return 404 when creator not found', async () => {
      mockRequest.params = { id: 'nonexistent' };
      mockGetCreatorById.mockRejectedValue(new Error('CREATOR_NOT_FOUND'));

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/:id', 'get');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'CREATOR_NOT_FOUND' });
    });

    it('should return 500 on service error', async () => {
      mockRequest.params = { id: 'creator-1' };
      mockGetCreatorById.mockRejectedValue(new Error('Database error'));

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/:id', 'get');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Internal server error' });
    });
  });

  // ─── POST /:id/follow (follow creator) ───────────────────────────────

  describe('POST /:id/follow (follow creator)', () => {
    it('should follow a creator successfully', async () => {
      mockRequest.params = { id: 'creator-1' };
      mockFollowCreator.mockResolvedValue(undefined);

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/:id/follow', 'post');

      expect(route).toBeDefined();
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(mockFollowCreator).toHaveBeenCalledWith('user-123', 'creator-1');
      expect(jsonMock).toHaveBeenCalledWith({ success: true });
    });

    it('should return 404 when creator not found', async () => {
      mockRequest.params = { id: 'nonexistent' };
      mockFollowCreator.mockRejectedValue(new Error('CREATOR_NOT_FOUND'));

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/:id/follow', 'post');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'CREATOR_NOT_FOUND' });
    });

    it('should return 400 when trying to follow self', async () => {
      mockRequest.params = { id: 'creator-self' };
      mockFollowCreator.mockRejectedValue(new Error('CANNOT_FOLLOW_SELF'));

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/:id/follow', 'post');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'CANNOT_FOLLOW_SELF' });
    });

    it('should return 400 when already following', async () => {
      mockRequest.params = { id: 'creator-1' };
      mockFollowCreator.mockRejectedValue(new Error('ALREADY_FOLLOWING'));

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/:id/follow', 'post');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'ALREADY_FOLLOWING' });
    });

    it('should return 500 on unexpected service error', async () => {
      mockRequest.params = { id: 'creator-1' };
      mockFollowCreator.mockRejectedValue(new Error('Database error'));

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/:id/follow', 'post');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Internal server error' });
    });
  });

  // ─── DELETE /:id/follow (unfollow creator) ────────────────────────────

  describe('DELETE /:id/follow (unfollow creator)', () => {
    it('should unfollow a creator successfully', async () => {
      mockRequest.params = { id: 'creator-1' };
      mockUnfollowCreator.mockResolvedValue(undefined);

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/:id/follow', 'delete');

      expect(route).toBeDefined();
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(mockUnfollowCreator).toHaveBeenCalledWith('user-123', 'creator-1');
      expect(jsonMock).toHaveBeenCalledWith({ success: true });
    });

    it('should return 400 when not following', async () => {
      mockRequest.params = { id: 'creator-1' };
      mockUnfollowCreator.mockRejectedValue(new Error('NOT_FOLLOWING'));

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/:id/follow', 'delete');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'NOT_FOLLOWING' });
    });

    it('should return 500 on unexpected service error', async () => {
      mockRequest.params = { id: 'creator-1' };
      mockUnfollowCreator.mockRejectedValue(new Error('Database error'));

      const { default: router } = await import('./creators.routes');
      const route = findRoute(router, '/:id/follow', 'delete');
      const handler = getHandler(route);
      await handler(mockRequest, mockResponse);

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Internal server error' });
    });
  });
});
