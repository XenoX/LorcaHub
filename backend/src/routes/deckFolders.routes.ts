import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticate, AuthRequest } from '../middleware/auth';
import { mutationLimiter } from '../middleware/rateLimiter';
import { DeckFolderService, DeckFolderScope } from '../services/deck/DeckFolderService';

export const folderNameSchema = z.object({
  name: z.string().trim().min(1).max(50),
});

export const setDeckFoldersSchema = z.object({
  folderIds: z.array(z.string().min(1)).max(50),
});

const ERROR_STATUS: Record<string, number> = {
  UNAUTHORIZED: 403,
  NOT_A_TEAM_MEMBER: 403,
  FOLDER_NOT_FOUND: 404,
  DECK_NOT_FOUND: 404,
  DECK_NOT_IN_TEAM: 400,
  FOLDER_LIMIT_REACHED: 400,
};

/** Map DeckFolderService errors (and zod errors) to HTTP responses. */
export function sendDeckFolderError(res: Response, error: any) {
  if (error?.name === 'ZodError') {
    return res.status(400).json({ error: 'INVALID_DATA', details: error.errors });
  }
  const status = ERROR_STATUS[error?.message];
  if (status) {
    return res.status(status).json({ error: error.message });
  }
  console.error(error);
  return res.status(500).json({ error: 'Internal server error' });
}

const router = Router();
router.use(authenticate);

const myScope = (req: AuthRequest): DeckFolderScope => ({ type: 'user', userId: req.userId! });

// List my personal folders
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    res.json(await DeckFolderService.listFolders(myScope(req), req.userId!));
  } catch (error) {
    sendDeckFolderError(res, error);
  }
});

// Create a personal folder
router.post('/', mutationLimiter, async (req: AuthRequest, res: Response) => {
  try {
    const { name } = folderNameSchema.parse(req.body);
    res.status(201).json(await DeckFolderService.createFolder(myScope(req), req.userId!, name));
  } catch (error) {
    sendDeckFolderError(res, error);
  }
});

// Set the personal folders of one of my decks
// Declared before /:id so "decks" is never read as a folder id
router.put('/decks/:deckId', mutationLimiter, async (req: AuthRequest, res: Response) => {
  try {
    const { folderIds } = setDeckFoldersSchema.parse(req.body);
    res.json(await DeckFolderService.setDeckFolders(myScope(req), req.userId!, req.params.deckId, folderIds));
  } catch (error) {
    sendDeckFolderError(res, error);
  }
});

// Rename a personal folder
router.patch('/:id', mutationLimiter, async (req: AuthRequest, res: Response) => {
  try {
    const { name } = folderNameSchema.parse(req.body);
    res.json(await DeckFolderService.renameFolder(myScope(req), req.userId!, req.params.id, name));
  } catch (error) {
    sendDeckFolderError(res, error);
  }
});

// Delete a personal folder (decks are kept)
router.delete('/:id', mutationLimiter, async (req: AuthRequest, res: Response) => {
  try {
    res.json(await DeckFolderService.deleteFolder(myScope(req), req.userId!, req.params.id));
  } catch (error) {
    sendDeckFolderError(res, error);
  }
});

export default router;
