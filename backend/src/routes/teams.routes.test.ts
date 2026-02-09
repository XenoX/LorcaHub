import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Response } from 'express';
import type { AuthRequest } from '../middleware/auth';

// Mock all service dependencies
const mockCreateTeam = vi.fn();
const mockGetUserTeams = vi.fn();

vi.mock('../services/team/TeamService', () => ({
  TeamService: {
    getTeams: vi.fn().mockResolvedValue({ teams: [], total: 0 }),
    getTeamById: vi.fn(),
    createTeam: (...args: any[]) => mockCreateTeam(...args),
    updateTeam: vi.fn(),
    deleteTeam: vi.fn(),
    applyToTeam: vi.fn(),
    getApplications: vi.fn(),
    acceptApplication: vi.fn(),
    rejectApplication: vi.fn(),
    removeMember: vi.fn(),
    assignRole: vi.fn(),
    leaveTeam: vi.fn(),
    transferOwnership: vi.fn(),
    getUserTeams: (...args: any[]) => mockGetUserTeams(...args),
    createInvite: vi.fn(),
    getInvite: vi.fn(),
    getInviteByCode: vi.fn(),
    updateInvite: vi.fn(),
    joinViaInvite: vi.fn(),
    getTeamDecks: vi.fn(),
    unshareDeck: vi.fn(),
    getQuestions: vi.fn(),
    createQuestion: vi.fn(),
    updateQuestion: vi.fn(),
    deleteQuestion: vi.fn(),
    reorderQuestions: vi.fn(),
  },
}));

vi.mock('../services/deck/DeckService', () => ({
  DeckService: {},
}));

vi.mock('../services/upload/UploadService', () => ({
  UploadService: { uploadTeamLogo: vi.fn(), deleteTeamLogo: vi.fn() },
}));

vi.mock('../middleware/auth', () => ({
  authenticate: vi.fn((_req: any, _res: any, next: any) => {
    _req.user = { id: 'user-123', username: 'testuser' };
    next();
  }),
  optionalAuthenticate: vi.fn((_req: any, _res: any, next: any) => next()),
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
  prisma: {
    team: {
      findMany: vi.fn().mockResolvedValue([]),
      count: vi.fn().mockResolvedValue(0),
    },
  },
}));

describe('Teams Routes', () => {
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

  describe('POST / (create team)', () => {
    it('should create a team with valid data', async () => {
      mockRequest.body = {
        name: 'Team Alpha',
        tag: 'ALPH',
        description: 'A great team',
      };

      const mockTeam = { id: 'team-1', name: 'Team Alpha', tag: 'ALPH' };
      mockCreateTeam.mockResolvedValue(mockTeam);

      const { default: router } = await import('./teams.routes');
      const createRoute = router.stack.find(
        (layer: any) => layer.route?.path === '/' && layer.route?.methods?.post
      );

      expect(createRoute).toBeDefined();
      if (createRoute) {
        const handler = createRoute.route.stack[createRoute.route.stack.length - 1]?.handle;
        await handler(mockRequest, mockResponse);
        expect(statusMock).toHaveBeenCalledWith(201);
      }
    });

    it('should return 400 for missing name', async () => {
      mockRequest.body = {
        tag: 'ALPH',
      };

      const { default: router } = await import('./teams.routes');
      const createRoute = router.stack.find(
        (layer: any) => layer.route?.path === '/' && layer.route?.methods?.post
      );

      if (createRoute) {
        const handler = createRoute.route.stack[createRoute.route.stack.length - 1]?.handle;
        await handler(mockRequest, mockResponse);
        expect(statusMock).toHaveBeenCalledWith(400);
      }
    });
  });

  describe('GET /user/me (get my teams)', () => {
    it('should return user teams', async () => {
      const mockTeams = [{ id: 'team-1', name: 'Team Alpha' }];
      mockGetUserTeams.mockResolvedValue(mockTeams);

      const { default: router } = await import('./teams.routes');
      const meRoute = router.stack.find(
        (layer: any) => layer.route?.path === '/user/me' && layer.route?.methods?.get
      );

      expect(meRoute).toBeDefined();
      if (meRoute) {
        const handler = meRoute.route.stack[meRoute.route.stack.length - 1]?.handle;
        await handler(mockRequest, mockResponse);
        expect(mockGetUserTeams).toHaveBeenCalledWith('user-123');
        expect(jsonMock).toHaveBeenCalledWith(mockTeams);
      }
    });
  });
});
