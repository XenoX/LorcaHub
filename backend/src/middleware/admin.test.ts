import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Response, NextFunction } from 'express';
import type { AuthRequest } from './auth';

const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    user: {
      findUnique: vi.fn(),
    },
  },
}));

vi.mock('@prisma/client', () => ({
  PrismaClient: vi.fn(function () { return mockPrisma; }), // `function`: called with `new`
  UserRole: {
    USER: 'USER',
    MODERATOR: 'MODERATOR',
    ADMIN: 'ADMIN',
  },
}));

import { requireAdmin, requireModerator } from './admin';

describe('admin middleware', () => {
  let mockRequest: Partial<AuthRequest>;
  let mockResponse: Partial<Response>;
  let jsonMock: ReturnType<typeof vi.fn>;
  let statusMock: ReturnType<typeof vi.fn>;
  let next: NextFunction;

  beforeEach(() => {
    vi.clearAllMocks();
    jsonMock = vi.fn();
    statusMock = vi.fn().mockReturnValue({ json: jsonMock });
    mockRequest = { userId: 'user-123' };
    mockResponse = { json: jsonMock, status: statusMock };
    next = vi.fn();
  });

  describe('requireModerator', () => {
    it('calls next() for a MODERATOR user', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'user-123', role: 'MODERATOR' });

      await requireModerator(mockRequest as AuthRequest, mockResponse as Response, next);

      expect(next).toHaveBeenCalled();
      expect(statusMock).not.toHaveBeenCalled();
    });

    it('calls next() for an ADMIN user', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'user-123', role: 'ADMIN' });

      await requireModerator(mockRequest as AuthRequest, mockResponse as Response, next);

      expect(next).toHaveBeenCalled();
      expect(statusMock).not.toHaveBeenCalled();
    });

    it('returns 403 for a USER role', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'user-123', role: 'USER' });

      await requireModerator(mockRequest as AuthRequest, mockResponse as Response, next);

      expect(statusMock).toHaveBeenCalledWith(403);
      expect(next).not.toHaveBeenCalled();
    });

    it('returns 401 when unauthenticated', async () => {
      mockRequest.userId = undefined;

      await requireModerator(mockRequest as AuthRequest, mockResponse as Response, next);

      expect(statusMock).toHaveBeenCalledWith(401);
      expect(next).not.toHaveBeenCalled();
    });
  });

  describe('requireAdmin', () => {
    it('calls next() for an ADMIN user', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'user-123', role: 'ADMIN' });

      await requireAdmin(mockRequest as AuthRequest, mockResponse as Response, next);

      expect(next).toHaveBeenCalled();
      expect(statusMock).not.toHaveBeenCalled();
    });

    it('returns 403 for a MODERATOR role', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'user-123', role: 'MODERATOR' });

      await requireAdmin(mockRequest as AuthRequest, mockResponse as Response, next);

      expect(statusMock).toHaveBeenCalledWith(403);
      expect(next).not.toHaveBeenCalled();
    });

    it('returns 403 for a USER role', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'user-123', role: 'USER' });

      await requireAdmin(mockRequest as AuthRequest, mockResponse as Response, next);

      expect(statusMock).toHaveBeenCalledWith(403);
      expect(next).not.toHaveBeenCalled();
    });
  });
});
