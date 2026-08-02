import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Request, Response } from 'express';
import type { AuthRequest } from '../middleware/auth';
import { CardStillReferencedError } from '../services/admin/AdminCardService';

const mockDeleteCard = vi.fn();

vi.mock('../services/admin/AdminCardService', async () => {
  const actual = await vi.importActual<typeof import('../services/admin/AdminCardService')>(
    '../services/admin/AdminCardService'
  );
  return {
    ...actual,
    AdminCardService: {
      ...actual.AdminCardService,
      deleteCard: (...args: any[]) => mockDeleteCard(...args),
    },
  };
});

vi.mock('../middleware/auth', () => ({
  authenticate: vi.fn((_req: any, _res: any, next: any) => {
    _req.user = { id: 'user-123', username: 'testuser' };
    _req.userId = 'user-123';
    next();
  }),
  optionalAuthenticate: vi.fn((_req: any, _res: any, next: any) => next()),
  AuthRequest: {},
}));

vi.mock('../middleware/admin', () => ({
  requireAdmin: vi.fn((_req: any, _res: any, next: any) => next()),
  requireModerator: vi.fn((_req: any, _res: any, next: any) => next()),
}));

vi.mock('../config/env', () => ({
  env: { JWT_SECRET: 'test-secret', NODE_ENV: 'test' },
}));

describe('Admin Routes - DELETE /cards/:id', () => {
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
      params: { id: 'custom-card-1' },
      user: { id: 'user-123', username: 'testuser' } as any,
      userId: 'user-123',
      headers: {},
    };

    mockResponse = {
      json: jsonMock,
      status: statusMock,
    };
  });

  async function getDeleteRoute() {
    const { default: router } = await import('./admin.routes');
    return router.stack.find(
      (layer: any) => layer.route?.path === '/cards/:id' && layer.route?.methods?.delete
    );
  }

  it('has no extra permission middleware beyond the handler (moderator+ via router-level gate)', async () => {
    const route = await getDeleteRoute();
    expect(route).toBeDefined();
    expect(route!.route.stack).toHaveLength(1);
  });

  it('calls deleteCard with no targetCardId when the body is empty', async () => {
    mockDeleteCard.mockResolvedValue({ success: true, migratedTo: null });
    const route = await getDeleteRoute();
    const handler = route!.route.stack[route!.route.stack.length - 1]?.handle;

    await handler(mockRequest as Request, mockResponse as Response);

    expect(mockDeleteCard).toHaveBeenCalledWith('custom-card-1', undefined);
    expect(jsonMock).toHaveBeenCalledWith({ message: 'Card deleted successfully', migratedTo: null });
  });

  it('calls deleteCard with the provided targetCardId', async () => {
    mockRequest.body = { targetCardId: 'official-card-1' };
    mockDeleteCard.mockResolvedValue({ success: true, migratedTo: 'official-card-1' });
    const route = await getDeleteRoute();
    const handler = route!.route.stack[route!.route.stack.length - 1]?.handle;

    await handler(mockRequest as Request, mockResponse as Response);

    expect(mockDeleteCard).toHaveBeenCalledWith('custom-card-1', 'official-card-1');
    expect(jsonMock).toHaveBeenCalledWith({ message: 'Card deleted successfully', migratedTo: 'official-card-1' });
  });

  it('returns 400 when targetCardId is not a string', async () => {
    mockRequest.body = { targetCardId: 123 };
    const route = await getDeleteRoute();
    const handler = route!.route.stack[route!.route.stack.length - 1]?.handle;

    await handler(mockRequest as Request, mockResponse as Response);

    expect(statusMock).toHaveBeenCalledWith(400);
    expect(mockDeleteCard).not.toHaveBeenCalled();
  });

  it('returns 409 with code and references when the card is still referenced', async () => {
    mockDeleteCard.mockRejectedValue(
      new CardStillReferencedError({ collections: 3, decks: 1, tournamentDecks: 0 })
    );
    const route = await getDeleteRoute();
    const handler = route!.route.stack[route!.route.stack.length - 1]?.handle;

    await handler(mockRequest as Request, mockResponse as Response);

    expect(statusMock).toHaveBeenCalledWith(409);
    expect(jsonMock).toHaveBeenCalledWith({
      error: 'Card is still referenced and cannot be deleted without a replacement card',
      code: 'CARD_STILL_REFERENCED',
      references: { collections: 3, decks: 1, tournamentDecks: 0 },
    });
  });

  it('returns 403 when the card is not custom', async () => {
    mockDeleteCard.mockRejectedValue(new Error('Cannot delete imported cards'));
    const route = await getDeleteRoute();
    const handler = route!.route.stack[route!.route.stack.length - 1]?.handle;

    await handler(mockRequest as Request, mockResponse as Response);

    expect(statusMock).toHaveBeenCalledWith(403);
  });

  it('returns 404 when the card does not exist', async () => {
    mockDeleteCard.mockRejectedValue(new Error('Card not found'));
    const route = await getDeleteRoute();
    const handler = route!.route.stack[route!.route.stack.length - 1]?.handle;

    await handler(mockRequest as Request, mockResponse as Response);

    expect(statusMock).toHaveBeenCalledWith(404);
  });

  it.each([
    'Replacement card not found',
    'Replacement card must be an official (non-custom) card',
    'Replacement card must be different from the card being deleted',
  ])('returns 400 when the service rejects the replacement card ("%s")', async (message) => {
    mockDeleteCard.mockRejectedValue(new Error(message));
    const route = await getDeleteRoute();
    const handler = route!.route.stack[route!.route.stack.length - 1]?.handle;

    await handler(mockRequest as Request, mockResponse as Response);

    expect(statusMock).toHaveBeenCalledWith(400);
  });

  it('returns 500 on unexpected error', async () => {
    mockDeleteCard.mockRejectedValue(new Error('boom'));
    const route = await getDeleteRoute();
    const handler = route!.route.stack[route!.route.stack.length - 1]?.handle;

    await handler(mockRequest as Request, mockResponse as Response);

    expect(statusMock).toHaveBeenCalledWith(500);
  });
});
