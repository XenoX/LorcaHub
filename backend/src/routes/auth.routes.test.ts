import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Request, Response } from 'express';
import type { AuthRequest } from '../middleware/auth';

// Mock AuthService
const mockRegister = vi.fn();
const mockLogin = vi.fn();
const mockGetUserById = vi.fn();
const mockUpdateUsername = vi.fn();
const mockUpdatePreferredLanguage = vi.fn();
const mockToggleCollectionVisibility = vi.fn();
const mockLoginOrRegisterWithDiscord = vi.fn();

vi.mock('../services/auth/AuthService', () => ({
  AuthService: {
    register: mockRegister,
    login: mockLogin,
    getUserById: mockGetUserById,
    updateUsername: mockUpdateUsername,
    updatePreferredLanguage: mockUpdatePreferredLanguage,
    toggleCollectionVisibility: mockToggleCollectionVisibility,
    loginOrRegisterWithDiscord: mockLoginOrRegisterWithDiscord,
  },
}));

// Mock DiscordOAuthService
const mockGenerateState = vi.fn();
const mockGetAuthorizationUrl = vi.fn();
const mockHandleCallback = vi.fn();

vi.mock('../services/auth/DiscordOAuthService', () => ({
  DiscordOAuthService: {
    generateState: mockGenerateState,
    getAuthorizationUrl: mockGetAuthorizationUrl,
    handleCallback: mockHandleCallback,
  },
}));

// Mock env
vi.mock('../config/env', () => ({
  env: {
    NODE_ENV: 'development',
    FRONTEND_URL: 'http://localhost:5173',
  },
}));

describe('Auth Routes', () => {
  let mockRequest: Partial<Request | AuthRequest>;
  let mockResponse: Partial<Response>;
  let jsonMock: ReturnType<typeof vi.fn>;
  let statusMock: ReturnType<typeof vi.fn>;
  let redirectMock: ReturnType<typeof vi.fn>;
  let cookieMock: ReturnType<typeof vi.fn>;
  let clearCookieMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();

    jsonMock = vi.fn();
    statusMock = vi.fn().mockReturnValue({ json: jsonMock });
    redirectMock = vi.fn();
    cookieMock = vi.fn();
    clearCookieMock = vi.fn();

    mockRequest = {
      body: {},
      query: {},
      params: {},
      cookies: {},
    };

    mockResponse = {
      json: jsonMock,
      status: statusMock,
      redirect: redirectMock,
      cookie: cookieMock,
      clearCookie: clearCookieMock,
    };
  });

  describe('POST /api/auth/register', () => {
    const mockUser = {
      user: {
        id: 'user-123',
        username: 'testuser',
        email: 'test@example.com',
        preferredLanguage: 'en',
      },
      token: 'jwt-token-123',
    };

    it('should register a new user successfully', async () => {
      mockRequest.body = {
        username: 'testuser',
        email: 'test@example.com',
        password: 'password123',
      };
      mockRegister.mockResolvedValue(mockUser);

      const { default: router } = await import('./auth.routes');
      const routeHandler = router.stack[0]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockRegister).toHaveBeenCalledWith('testuser', 'test@example.com', 'password123');
      expect(statusMock).toHaveBeenCalledWith(201);
      expect(jsonMock).toHaveBeenCalledWith(mockUser);
    });

    it('should return 400 if username is too short', async () => {
      mockRequest.body = {
        username: 'ab',
        email: 'test@example.com',
        password: 'password123',
      };

      const { default: router } = await import('./auth.routes');
      const routeHandler = router.stack[0]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockRegister).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(400);
    });

    it('should return 400 if email is invalid', async () => {
      mockRequest.body = {
        username: 'testuser',
        email: 'invalid-email',
        password: 'password123',
      };

      const { default: router } = await import('./auth.routes');
      const routeHandler = router.stack[0]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockRegister).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(400);
    });

    it('should return 400 if password is too short', async () => {
      mockRequest.body = {
        username: 'testuser',
        email: 'test@example.com',
        password: '12345',
      };

      const { default: router } = await import('./auth.routes');
      const routeHandler = router.stack[0]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockRegister).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(400);
    });

    it('should handle registration errors', async () => {
      mockRequest.body = {
        username: 'testuser',
        email: 'test@example.com',
        password: 'password123',
      };
      mockRegister.mockRejectedValue(new Error('User already exists'));

      const { default: router } = await import('./auth.routes');
      const routeHandler = router.stack[0]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'User already exists' });
    });
  });

  describe('POST /api/auth/login', () => {
    const mockLoginResult = {
      user: {
        id: 'user-123',
        username: 'testuser',
        email: 'test@example.com',
        preferredLanguage: 'en',
      },
      token: 'jwt-token-123',
    };

    it('should login with username successfully', async () => {
      mockRequest.body = {
        usernameOrEmail: 'testuser',
        password: 'password123',
      };
      mockLogin.mockResolvedValue(mockLoginResult);

      const { default: router } = await import('./auth.routes');
      const routeHandler = router.stack[1]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockLogin).toHaveBeenCalledWith('testuser', 'password123');
      expect(jsonMock).toHaveBeenCalledWith(mockLoginResult);
    });

    it('should login with email successfully', async () => {
      mockRequest.body = {
        usernameOrEmail: 'test@example.com',
        password: 'password123',
      };
      mockLogin.mockResolvedValue(mockLoginResult);

      const { default: router } = await import('./auth.routes');
      const routeHandler = router.stack[1]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockLogin).toHaveBeenCalledWith('test@example.com', 'password123');
      expect(jsonMock).toHaveBeenCalledWith(mockLoginResult);
    });

    it('should handle invalid credentials', async () => {
      mockRequest.body = {
        usernameOrEmail: 'testuser',
        password: 'wrongpassword',
      };
      mockLogin.mockRejectedValue(new Error('Invalid credentials'));

      const { default: router } = await import('./auth.routes');
      const routeHandler = router.stack[1]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Invalid credentials' });
    });
  });

  describe('GET /api/auth/me', () => {
    const mockUser = {
      id: 'user-123',
      username: 'testuser',
      email: 'test@example.com',
      preferredLanguage: 'en',
      isPublicCollection: false,
    };

    it('should return current user when authenticated', async () => {
      (mockRequest as AuthRequest).userId = 'user-123';
      mockGetUserById.mockResolvedValue(mockUser);

      const { default: router } = await import('./auth.routes');
      const routeHandler = router.stack[2]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockGetUserById).toHaveBeenCalledWith('user-123');
      expect(jsonMock).toHaveBeenCalledWith(mockUser);
    });

    it('should return 401 if not authenticated', async () => {
      (mockRequest as AuthRequest).userId = undefined;

      const { default: router } = await import('./auth.routes');
      const routeHandler = router.stack[2]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockGetUserById).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(401);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Unauthorized' });
    });

    it('should return 404 if user not found', async () => {
      (mockRequest as AuthRequest).userId = 'user-123';
      mockGetUserById.mockResolvedValue(null);

      const { default: router } = await import('./auth.routes');
      const routeHandler = router.stack[2]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'User not found' });
    });

    it('should handle server errors', async () => {
      (mockRequest as AuthRequest).userId = 'user-123';
      mockGetUserById.mockRejectedValue(new Error('Database error'));

      const { default: router } = await import('./auth.routes');
      const routeHandler = router.stack[2]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Database error' });
    });
  });

  describe('PATCH /api/auth/username', () => {
    const mockUser = {
      id: 'user-123',
      username: 'newusername',
      email: 'test@example.com',
    };

    it('should update username successfully', async () => {
      (mockRequest as AuthRequest).userId = 'user-123';
      mockRequest.body = { username: 'newusername' };
      mockUpdateUsername.mockResolvedValue(mockUser);

      const { default: router } = await import('./auth.routes');
      const routeHandler = router.stack[3]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockUpdateUsername).toHaveBeenCalledWith('user-123', 'newusername');
      expect(jsonMock).toHaveBeenCalledWith(mockUser);
    });

    it('should allow null username to reset to Discord username', async () => {
      (mockRequest as AuthRequest).userId = 'user-123';
      mockRequest.body = { username: null };
      mockUpdateUsername.mockResolvedValue(mockUser);

      const { default: router } = await import('./auth.routes');
      const routeHandler = router.stack[3]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockUpdateUsername).toHaveBeenCalledWith('user-123', null);
      expect(jsonMock).toHaveBeenCalledWith(mockUser);
    });

    it('should return 401 if not authenticated', async () => {
      (mockRequest as AuthRequest).userId = undefined;
      mockRequest.body = { username: 'newusername' };

      const { default: router } = await import('./auth.routes');
      const routeHandler = router.stack[3]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockUpdateUsername).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(401);
    });

    it('should return 400 if username is too short', async () => {
      (mockRequest as AuthRequest).userId = 'user-123';
      mockRequest.body = { username: 'ab' };

      const { default: router } = await import('./auth.routes');
      const routeHandler = router.stack[3]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockUpdateUsername).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(400);
    });
  });

  describe('PATCH /api/auth/language', () => {
    const mockUser = {
      id: 'user-123',
      username: 'testuser',
      preferredLanguage: 'fr',
    };

    it('should update language successfully', async () => {
      (mockRequest as AuthRequest).userId = 'user-123';
      mockRequest.body = { language: 'fr' };
      mockUpdatePreferredLanguage.mockResolvedValue(mockUser);

      const { default: router } = await import('./auth.routes');
      const routeHandler = router.stack[4]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockUpdatePreferredLanguage).toHaveBeenCalledWith('user-123', 'fr');
      expect(jsonMock).toHaveBeenCalledWith(mockUser);
    });

    it('should accept all valid languages', async () => {
      const languages = ['en', 'fr', 'de', 'it'] as const;

      for (const lang of languages) {
        (mockRequest as AuthRequest).userId = 'user-123';
        mockRequest.body = { language: lang };
        mockUpdatePreferredLanguage.mockResolvedValue({ ...mockUser, preferredLanguage: lang });

        const { default: router } = await import('./auth.routes');
        const routeHandler = router.stack[4]?.route?.stack[1]?.handle;

        if (!routeHandler) throw new Error('Route handler not found');
        await routeHandler(
          mockRequest as AuthRequest,
          mockResponse as Response,
          vi.fn()
        );

        expect(mockUpdatePreferredLanguage).toHaveBeenCalledWith('user-123', lang);
      }
    });

    it('should return 400 for invalid language', async () => {
      (mockRequest as AuthRequest).userId = 'user-123';
      mockRequest.body = { language: 'es' }; // Spanish not supported

      const { default: router } = await import('./auth.routes');
      const routeHandler = router.stack[4]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockUpdatePreferredLanguage).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(400);
    });

    it('should return 401 if not authenticated', async () => {
      (mockRequest as AuthRequest).userId = undefined;
      mockRequest.body = { language: 'fr' };

      const { default: router } = await import('./auth.routes');
      const routeHandler = router.stack[4]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockUpdatePreferredLanguage).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(401);
    });
  });

  describe('PATCH /api/auth/collection-visibility', () => {
    const mockUser = {
      id: 'user-123',
      username: 'testuser',
      isPublicCollection: true,
    };

    it('should toggle collection visibility to public', async () => {
      (mockRequest as AuthRequest).userId = 'user-123';
      mockRequest.body = { isPublic: true };
      mockToggleCollectionVisibility.mockResolvedValue(mockUser);

      const { default: router } = await import('./auth.routes');
      const routeHandler = router.stack[5]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockToggleCollectionVisibility).toHaveBeenCalledWith('user-123', true);
      expect(jsonMock).toHaveBeenCalledWith(mockUser);
    });

    it('should toggle collection visibility to private', async () => {
      (mockRequest as AuthRequest).userId = 'user-123';
      mockRequest.body = { isPublic: false };
      mockToggleCollectionVisibility.mockResolvedValue({ ...mockUser, isPublicCollection: false });

      const { default: router } = await import('./auth.routes');
      const routeHandler = router.stack[5]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockToggleCollectionVisibility).toHaveBeenCalledWith('user-123', false);
      expect(jsonMock).toHaveBeenCalledWith({ ...mockUser, isPublicCollection: false });
    });

    it('should return 401 if not authenticated', async () => {
      (mockRequest as AuthRequest).userId = undefined;
      mockRequest.body = { isPublic: true };

      const { default: router } = await import('./auth.routes');
      const routeHandler = router.stack[5]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockToggleCollectionVisibility).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(401);
    });

    it('should return 400 if isPublic is not a boolean', async () => {
      (mockRequest as AuthRequest).userId = 'user-123';
      mockRequest.body = { isPublic: 'true' }; // String instead of boolean

      const { default: router } = await import('./auth.routes');
      const routeHandler = router.stack[5]?.route?.stack[1]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as AuthRequest,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockToggleCollectionVisibility).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(400);
    });
  });

  describe('GET /api/auth/discord', () => {
    it('should redirect to Discord OAuth with state cookie', async () => {
      const mockState = 'random-state-123';
      const mockAuthUrl = 'https://discord.com/oauth2/authorize?client_id=...';

      mockGenerateState.mockReturnValue(mockState);
      mockGetAuthorizationUrl.mockReturnValue(mockAuthUrl);

      const { default: router } = await import('./auth.routes');
      const routeHandler = router.stack[6]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockGenerateState).toHaveBeenCalled();
      expect(mockGetAuthorizationUrl).toHaveBeenCalledWith(mockState);
      expect(cookieMock).toHaveBeenCalledWith('oauth_state', mockState, {
        httpOnly: true,
        secure: false, // development mode
        maxAge: 10 * 60 * 1000,
        sameSite: 'lax',
      });
      expect(redirectMock).toHaveBeenCalledWith(mockAuthUrl);
    });

    it('should handle errors during Discord OAuth initiation', async () => {
      mockGenerateState.mockImplementation(() => {
        throw new Error('State generation failed');
      });

      const { default: router } = await import('./auth.routes');
      const routeHandler = router.stack[6]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Failed to initiate Discord authentication' });
    });
  });

  describe('GET /api/auth/discord/callback', () => {
    const mockDiscordUser = {
      id: 'discord-123',
      username: 'discorduser',
      avatar: 'avatar-hash',
      email: 'discord@example.com',
    };

    const mockAuthResult = {
      user: {
        id: 'user-123',
        discordId: 'discord-123',
        discordUsername: 'discorduser',
      },
      token: 'jwt-token-123',
    };

    it('should handle Discord callback successfully', async () => {
      const mockState = 'random-state-123';
      const mockCode = 'discord-auth-code';

      mockRequest.query = { code: mockCode, state: mockState };
      mockRequest.cookies = { oauth_state: mockState };
      mockHandleCallback.mockResolvedValue(mockDiscordUser);
      mockLoginOrRegisterWithDiscord.mockResolvedValue(mockAuthResult);

      const { default: router } = await import('./auth.routes');
      const routeHandler = router.stack[7]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(mockHandleCallback).toHaveBeenCalledWith(mockCode);
      expect(mockLoginOrRegisterWithDiscord).toHaveBeenCalledWith(mockDiscordUser);
      expect(clearCookieMock).toHaveBeenCalledWith('oauth_state');
      expect(redirectMock).toHaveBeenCalledWith(
        'http://localhost:5173/auth/callback?token=jwt-token-123'
      );
    });

    it('should redirect with error if code is missing', async () => {
      mockRequest.query = { state: 'some-state' };

      const { default: router } = await import('./auth.routes');
      const routeHandler = router.stack[7]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(redirectMock).toHaveBeenCalledWith(
        'http://localhost:5173/login?error=missing_parameters'
      );
    });

    it('should redirect with error if state is missing', async () => {
      mockRequest.query = { code: 'some-code' };

      const { default: router } = await import('./auth.routes');
      const routeHandler = router.stack[7]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(redirectMock).toHaveBeenCalledWith(
        'http://localhost:5173/login?error=missing_parameters'
      );
    });

    it('should redirect with error if state does not match', async () => {
      mockRequest.query = { code: 'some-code', state: 'state-1' };
      mockRequest.cookies = { oauth_state: 'state-2' };

      const { default: router } = await import('./auth.routes');
      const routeHandler = router.stack[7]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(redirectMock).toHaveBeenCalledWith(
        'http://localhost:5173/login?error=invalid_state'
      );
    });

    it('should redirect with error if state cookie is missing', async () => {
      mockRequest.query = { code: 'some-code', state: 'some-state' };
      mockRequest.cookies = {};

      const { default: router } = await import('./auth.routes');
      const routeHandler = router.stack[7]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(redirectMock).toHaveBeenCalledWith(
        'http://localhost:5173/login?error=invalid_state'
      );
    });

    it('should redirect with error if Discord callback fails', async () => {
      const mockState = 'random-state-123';
      const mockCode = 'discord-auth-code';

      mockRequest.query = { code: mockCode, state: mockState };
      mockRequest.cookies = { oauth_state: mockState };
      mockHandleCallback.mockRejectedValue(new Error('Discord API error'));

      const { default: router } = await import('./auth.routes');
      const routeHandler = router.stack[7]?.route?.stack[0]?.handle;

      if (!routeHandler) throw new Error('Route handler not found');
      await routeHandler(
        mockRequest as Request,
        mockResponse as Response,
        vi.fn()
      );

      expect(redirectMock).toHaveBeenCalledWith(
        'http://localhost:5173/login?error=authentication_failed'
      );
    });
  });
});
