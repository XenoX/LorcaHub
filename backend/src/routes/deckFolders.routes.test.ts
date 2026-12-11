import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Response } from 'express';
import type { AuthRequest } from '../middleware/auth';

const { mockFolderService } = vi.hoisted(() => ({
  mockFolderService: {
    listFolders: vi.fn(),
    createFolder: vi.fn(),
    renameFolder: vi.fn(),
    deleteFolder: vi.fn(),
    setDeckFolders: vi.fn(),
  },
}));

vi.mock('../services/deck/DeckFolderService', () => ({ DeckFolderService: mockFolderService }));
vi.mock('../middleware/auth', () => ({ authenticate: vi.fn((_req, _res, next) => next()) }));
vi.mock('../middleware/rateLimiter', () => ({ mutationLimiter: vi.fn((_req, _res, next) => next()) }));

import router from './deckFolders.routes';

function getHandler(path: string, method: 'get' | 'post' | 'put' | 'patch' | 'delete') {
  const layer = (router as any).stack.find((l: any) => l.route?.path === path && l.route?.methods?.[method]);
  const stack = layer?.route?.stack;
  const handler = stack?.[stack.length - 1]?.handle;
  if (!handler) throw new Error(`Route ${method.toUpperCase()} ${path} not found`);
  return handler;
}

describe('deckFolders routes', () => {
  let req: Partial<AuthRequest>;
  let res: Partial<Response>;
  let json: ReturnType<typeof vi.fn>;
  let status: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    json = vi.fn();
    status = vi.fn().mockReturnValue({ json });
    res = { json, status };
    req = { params: {}, body: {}, query: {}, userId: 'user-1' };
  });

  it('GET / lists my personal folders', async () => {
    mockFolderService.listFolders.mockResolvedValue([{ id: 'f1' }]);
    await getHandler('/', 'get')(req, res, vi.fn());
    expect(mockFolderService.listFolders).toHaveBeenCalledWith({ type: 'user', userId: 'user-1' }, 'user-1');
    expect(json).toHaveBeenCalledWith([{ id: 'f1' }]);
  });

  it('POST / creates a folder and answers 201', async () => {
    req.body = { name: 'Aggro' };
    mockFolderService.createFolder.mockResolvedValue({ id: 'f1', name: 'Aggro' });
    await getHandler('/', 'post')(req, res, vi.fn());
    expect(mockFolderService.createFolder).toHaveBeenCalledWith({ type: 'user', userId: 'user-1' }, 'user-1', 'Aggro');
    expect(status).toHaveBeenCalledWith(201);
  });

  it('POST / rejects an empty name with 400', async () => {
    req.body = { name: '   ' };
    await getHandler('/', 'post')(req, res, vi.fn());
    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith(expect.objectContaining({ error: 'INVALID_DATA' }));
    expect(mockFolderService.createFolder).not.toHaveBeenCalled();
  });

  it('POST / maps FOLDER_LIMIT_REACHED to 400', async () => {
    req.body = { name: 'Aggro' };
    mockFolderService.createFolder.mockRejectedValue(new Error('FOLDER_LIMIT_REACHED'));
    await getHandler('/', 'post')(req, res, vi.fn());
    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({ error: 'FOLDER_LIMIT_REACHED' });
  });

  it('PUT /decks/:deckId sets the deck folders', async () => {
    req.params = { deckId: 'd1' };
    req.body = { folderIds: ['f1', 'f2'] };
    mockFolderService.setDeckFolders.mockResolvedValue({ folderIds: ['f1', 'f2'] });
    await getHandler('/decks/:deckId', 'put')(req, res, vi.fn());
    expect(mockFolderService.setDeckFolders).toHaveBeenCalledWith(
      { type: 'user', userId: 'user-1' },
      'user-1',
      'd1',
      ['f1', 'f2']
    );
    expect(json).toHaveBeenCalledWith({ folderIds: ['f1', 'f2'] });
  });

  it('PUT /decks/:deckId maps UNAUTHORIZED to 403', async () => {
    req.params = { deckId: 'd1' };
    req.body = { folderIds: [] };
    mockFolderService.setDeckFolders.mockRejectedValue(new Error('UNAUTHORIZED'));
    await getHandler('/decks/:deckId', 'put')(req, res, vi.fn());
    expect(status).toHaveBeenCalledWith(403);
  });

  it('PATCH /:id renames and DELETE /:id maps FOLDER_NOT_FOUND to 404', async () => {
    req.params = { id: 'f1' };
    req.body = { name: 'New' };
    mockFolderService.renameFolder.mockResolvedValue({ id: 'f1', name: 'New' });
    await getHandler('/:id', 'patch')(req, res, vi.fn());
    expect(mockFolderService.renameFolder).toHaveBeenCalledWith({ type: 'user', userId: 'user-1' }, 'user-1', 'f1', 'New');

    mockFolderService.deleteFolder.mockRejectedValue(new Error('FOLDER_NOT_FOUND'));
    await getHandler('/:id', 'delete')(req, res, vi.fn());
    expect(status).toHaveBeenCalledWith(404);
  });
});
