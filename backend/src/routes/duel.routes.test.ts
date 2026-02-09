import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Response } from 'express';
import type { AuthRequest } from '../middleware/auth';

// Mock services at module level before imports
const mockGetUserActiveRooms = vi.fn();
const mockGetUserRoomHistory = vi.fn();
const mockCreateRoom = vi.fn();
const mockGetRoomByCode = vi.fn();

vi.mock('../services/duel/DuelRoomService', () => ({
  DuelRoomService: {
    getUserActiveRooms: (...args: any[]) => mockGetUserActiveRooms(...args),
    getUserRoomHistory: (...args: any[]) => mockGetUserRoomHistory(...args),
    createRoom: (...args: any[]) => mockCreateRoom(...args),
    getRoomByCode: (...args: any[]) => mockGetRoomByCode(...args),
    getRoomById: vi.fn(),
    joinRoom: vi.fn(),
    joinRoomByCode: vi.fn(),
    closeRoom: vi.fn(),
    selectDeck: vi.fn(),
    setReady: vi.fn(),
    cancelReady: vi.fn(),
    processToss: vi.fn(),
    leaveRoom: vi.fn(),
    kickUser: vi.fn(),
    joinAsSpectator: vi.fn(),
    leaveAsSpectator: vi.fn(),
    getSpectators: vi.fn(),
    updateOptions: vi.fn(),
    backToDeckSelection: vi.fn(),
  },
}));

vi.mock('../services/duel/DuelGameService', () => ({
  DuelGameService: {
    getGameState: vi.fn(),
    getActionHistory: vi.fn(),
    drawStartingHand: vi.fn(),
    processMulligan: vi.fn(),
    finishMulligan: vi.fn(),
    drawCard: vi.fn(),
    playCard: vi.fn(),
    inkCard: vi.fn(),
    nextTurn: vi.fn(),
    discardCard: vi.fn(),
    shuffleDeck: vi.fn(),
    updateLore: vi.fn(),
    surrender: vi.fn(),
    declareVictory: vi.fn(),
    victoryResponse: vi.fn(),
    declareDraw: vi.fn(),
    drawResponse: vi.fn(),
    nextGame: vi.fn(),
    createRematch: vi.fn(),
    tapCard: vi.fn(),
    addMarker: vi.fn(),
    removeMarker: vi.fn(),
    modifyDamage: vi.fn(),
    moveToLocation: vi.fn(),
    leaveLocation: vi.fn(),
    returnToHand: vi.fn(),
    moveToDiscard: vi.fn(),
    moveToDeck: vi.fn(),
    handToDeck: vi.fn(),
    discardToHand: vi.fn(),
    discardToInk: vi.fn(),
    discardToDeck: vi.fn(),
    discardToBoard: vi.fn(),
    inkToHand: vi.fn(),
    inkToDiscard: vi.fn(),
    inkToBoard: vi.fn(),
    inkToDeck: vi.fn(),
    startScry: vi.fn(),
    completeScry: vi.fn(),
    cancelScry: vi.fn(),
    digDeeperScry: vi.fn(),
    revealScryCard: vi.fn(),
    revealScry: vi.fn(),
    hideScry: vi.fn(),
    syncScryState: vi.fn(),
    revealTopDeck: vi.fn(),
    startSearchDeck: vi.fn(),
    searchDeck: vi.fn(),
    revealHandCard: vi.fn(),
    revealFullHand: vi.fn(),
    revealInk: vi.fn(),
    chooseOpponentHand: vi.fn(),
    chooseOpponentBoard: vi.fn(),
    chooseOwnBoard: vi.fn(),
    boostFromDeck: vi.fn(),
    boostFromHand: vi.fn(),
    boostFromDiscard: vi.fn(),
    boostFromBoard: vi.fn(),
    revealStacked: vi.fn(),
    moveStacked: vi.fn(),
    alterFromHand: vi.fn(),
  },
}));

vi.mock('../services/duel/DuelChatService', () => ({
  DuelChatService: { sendMessage: vi.fn(), getMessages: vi.fn() },
}));

vi.mock('../services/duel/DuelSocketService', () => ({
  DuelSocketService: { emitToRoom: vi.fn(), emitToPlayer: vi.fn() },
}));

vi.mock('../services/deckPlay/DuelTrackingService', () => ({
  DuelTrackingService: { getTracking: vi.fn(), updateSession: vi.fn(), updateNotes: vi.fn() },
}));

vi.mock('../config/database', () => ({
  prisma: {},
}));

vi.mock('../middleware/auth', () => ({
  authenticate: vi.fn((_req: any, _res: any, next: any) => {
    _req.user = { id: 'user-123', username: 'testuser' };
    next();
  }),
  AuthRequest: {},
}));

describe('Duel Routes', () => {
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

  describe('GET /my/active', () => {
    it('should return active duel rooms', async () => {
      const mockRooms = [{ id: 'room-1', code: 'ABC123' }];
      mockGetUserActiveRooms.mockResolvedValue(mockRooms);

      const { default: router } = await import('./duel.routes');
      // Find GET /my/active - skip the router.use(authenticate) at index 0
      const route = router.stack.find(
        (layer: any) => layer.route?.path === '/my/active' && layer.route?.methods?.get
      );

      expect(route).toBeDefined();
      if (route) {
        const handler = route.route.stack[route.route.stack.length - 1]?.handle;
        await handler(mockRequest, mockResponse);
        expect(mockGetUserActiveRooms).toHaveBeenCalledWith('user-123');
        expect(jsonMock).toHaveBeenCalledWith(mockRooms);
      }
    });
  });

  describe('GET /my/history', () => {
    it('should return completed duel rooms', async () => {
      const mockRooms = [{ id: 'room-2', completed: true }];
      mockGetUserRoomHistory.mockResolvedValue(mockRooms);
      mockRequest.query = { limit: '10' };

      const { default: router } = await import('./duel.routes');
      const route = router.stack.find(
        (layer: any) => layer.route?.path === '/my/history' && layer.route?.methods?.get
      );

      expect(route).toBeDefined();
      if (route) {
        const handler = route.route.stack[route.route.stack.length - 1]?.handle;
        await handler(mockRequest, mockResponse);
        expect(mockGetUserRoomHistory).toHaveBeenCalledWith('user-123', 10);
      }
    });
  });

  describe('POST / (create room)', () => {
    it('should create a new duel room', async () => {
      mockRequest.body = { format: 'CORE' };
      const mockRoom = { id: 'room-1', code: 'ABC123' };
      mockCreateRoom.mockResolvedValue(mockRoom);

      const { default: router } = await import('./duel.routes');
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

    it('should return 400 for invalid format', async () => {
      mockRequest.body = { format: 'INVALID' };

      const { default: router } = await import('./duel.routes');
      const route = router.stack.find(
        (layer: any) => layer.route?.path === '/' && layer.route?.methods?.post
      );

      if (route) {
        const handler = route.route.stack[route.route.stack.length - 1]?.handle;
        await handler(mockRequest, mockResponse);
        expect(statusMock).toHaveBeenCalledWith(400);
      }
    });
  });

  describe('GET /by-code/:code', () => {
    it('should get room by code', async () => {
      mockRequest.params = { code: 'ABC123' };
      const mockRoom = { id: 'room-1', code: 'ABC123' };
      mockGetRoomByCode.mockResolvedValue(mockRoom);

      const { default: router } = await import('./duel.routes');
      const route = router.stack.find(
        (layer: any) => layer.route?.path === '/by-code/:code' && layer.route?.methods?.get
      );

      expect(route).toBeDefined();
      if (route) {
        const handler = route.route.stack[route.route.stack.length - 1]?.handle;
        await handler(mockRequest, mockResponse);
        expect(mockGetRoomByCode).toHaveBeenCalledWith('ABC123');
      }
    });
  });
});
