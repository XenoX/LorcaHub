import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Response } from 'express';
import type { AuthRequest } from '../middleware/auth';

// Mock TournamentService
const mockGetMyTournaments = vi.fn();
const mockCreateTournament = vi.fn();
const mockGetTournamentCount = vi.fn();
const mockRegisterParticipant = vi.fn();

vi.mock('../services/tournament/TournamentService', () => ({
  TournamentService: {
    getTournaments: vi.fn().mockResolvedValue({ tournaments: [], total: 0 }),
    getTournamentById: vi.fn(),
    createTournament: (...args: any[]) => mockCreateTournament(...args),
    updateTournament: vi.fn(),
    deleteTournament: vi.fn(),
    registerParticipant: (...args: any[]) => mockRegisterParticipant(...args),
    withdraw: vi.fn(),
    getParticipants: vi.fn(),
    getMyTournaments: (...args: any[]) => mockGetMyTournaments(...args),
    getTournamentCount: (...args: any[]) => mockGetTournamentCount(...args),
    approveParticipant: vi.fn(),
    rejectParticipant: vi.fn(),
    waitlistParticipant: vi.fn(),
    removeParticipant: vi.fn(),
    addManualParticipants: vi.fn(),
    checkPseudos: vi.fn(),
    checkin: vi.fn(),
    manualCheckin: vi.fn(),
    cancelCheckin: vi.fn(),
    updateCheckinDeck: vi.fn(),
    generateRound: vi.fn(),
    getRounds: vi.fn(),
    getRound: vi.fn(),
    publishRound: vi.fn(),
    startTimer: vi.fn(),
    deleteRound: vi.fn(),
    getMatches: vi.fn(),
    editMatch: vi.fn(),
    reportResult: vi.fn(),
    overrideResult: vi.fn(),
    dropPlayer: vi.fn(),
    undropPlayer: vi.fn(),
    startTopCut: vi.fn(),
    completeTournament: vi.fn(),
    getStaff: vi.fn(),
    addStaff: vi.fn(),
    updateStaffRole: vi.fn(),
    removeStaff: vi.fn(),
    uploadBanner: vi.fn(),
    deleteBanner: vi.fn(),
    getBroadcast: vi.fn(),
    updateBroadcast: vi.fn(),
    getStatus: vi.fn(),
    exportTournament: vi.fn(),
  },
}));

vi.mock('../services/tournament/TournamentMatchService', () => ({
  TournamentMatchService: {
    reportResult: vi.fn(),
    overrideResult: vi.fn(),
    editMatch: vi.fn(),
    updateLore: vi.fn(),
    addTimeExtension: vi.fn(),
  },
}));

vi.mock('../services/tournament/TournamentStandingsService', () => ({
  TournamentStandingsService: {
    getStandings: vi.fn(),
    recalculateAllStandings: vi.fn(),
    calculateTeamStandings: vi.fn(),
  },
}));

vi.mock('../services/tournament/TournamentMatchIncidentService', () => ({
  TournamentMatchIncidentService: {
    createIncident: vi.fn(),
    getMatchIncidents: vi.fn(),
    resolveIncidents: vi.fn(),
    getUnresolvedIncidents: vi.fn(),
    getMyIncidents: vi.fn(),
  },
}));

vi.mock('../services/tournament/TournamentHistoryService', () => ({
  TournamentHistoryService: { getHistory: vi.fn() },
}));

vi.mock('../services/tournament/TournamentSocketService', () => ({
  TournamentSocketService: { emitToTournament: vi.fn() },
}));

vi.mock('../services/tournament/MatchChatService', () => ({
  MatchChatService: { sendMessage: vi.fn(), getMessages: vi.fn() },
}));

vi.mock('../services/RateLimitService', () => ({
  RateLimitService: {
    checkRateLimit: vi.fn().mockResolvedValue(undefined),
    checkDailyLimit: vi.fn().mockResolvedValue({ allowed: true, current: 0, limit: 100 }),
  },
}));

vi.mock('../services/upload/UploadService', () => ({
  UploadService: { uploadTournamentBanner: vi.fn(), deleteTournamentBanner: vi.fn() },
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
  env: { NODE_ENV: 'test', FRONTEND_URL: 'http://localhost:5173' },
}));

vi.mock('../config/database', () => ({
  prisma: {
    tournament: {
      count: vi.fn().mockResolvedValue(10),
      findUnique: vi.fn(),
    },
  },
}));

describe('Tournaments Routes', () => {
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

  describe('GET /count', () => {
    it('should return tournament count', async () => {
      mockGetTournamentCount.mockResolvedValue(10);

      const { default: router } = await import('./tournaments.routes');
      const route = router.stack.find(
        (layer: any) => layer.route?.path === '/count' && layer.route?.methods?.get
      );

      expect(route).toBeDefined();
      if (route) {
        const handler = route.route.stack[route.route.stack.length - 1]?.handle;
        await handler(mockRequest, mockResponse);
        expect(jsonMock).toHaveBeenCalled();
      }
    });
  });

  describe('GET /my', () => {
    it('should return user tournaments', async () => {
      const mockTournaments = [{ id: 't1', name: 'Tournament 1' }];
      mockGetMyTournaments.mockResolvedValue(mockTournaments);

      const { default: router } = await import('./tournaments.routes');
      const route = router.stack.find(
        (layer: any) => layer.route?.path === '/my' && layer.route?.methods?.get
      );

      expect(route).toBeDefined();
      if (route) {
        const handler = route.route.stack[route.route.stack.length - 1]?.handle;
        await handler(mockRequest, mockResponse);
        expect(mockGetMyTournaments).toHaveBeenCalledWith('user-123');
        expect(jsonMock).toHaveBeenCalledWith(mockTournaments);
      }
    });
  });

  describe('POST / (create tournament)', () => {
    it('should create a tournament with valid data', async () => {
      mockRequest.body = {
        name: 'My Tournament',
        startDate: '2025-01-01T10:00:00Z',
        format: 'CORE',
        playType: 'PHYSICAL',
        structure: 'SWISS',
        matchFormat: 'BO3',
        maxPlayers: 32,
        timezone: 'Europe/Paris',
      };

      const mockTournament = { id: 't1', name: 'My Tournament' };
      mockCreateTournament.mockResolvedValue(mockTournament);

      const { default: router } = await import('./tournaments.routes');
      const route = router.stack.find(
        (layer: any) => layer.route?.path === '/' && layer.route?.methods?.post
      );

      expect(route).toBeDefined();
      if (route) {
        const handler = route.route.stack[route.route.stack.length - 1]?.handle;
        await handler(mockRequest, mockResponse);
        expect(statusMock).toHaveBeenCalledWith(201);
      }
    });

    it('should return 400 for missing required fields (ZodError)', async () => {
      mockRequest.body = { name: 'Test' }; // Missing startDate, format, playType, maxPlayers, timezone

      const { default: router } = await import('./tournaments.routes');
      const route = router.stack.find(
        (layer: any) => layer.route?.path === '/' && layer.route?.methods?.post
      );

      if (route) {
        const handler = route.route.stack[route.route.stack.length - 1]?.handle;
        await handler(mockRequest, mockResponse);
        expect(statusMock).toHaveBeenCalledWith(400);
        expect(jsonMock).toHaveBeenCalledWith(
          expect.objectContaining({ error: 'INVALID_DATA' })
        );
      }
    });
  });
});
