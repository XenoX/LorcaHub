import express, { Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { DeckPlayGameService } from '../services/deckPlay/DeckPlayGameService';

const router = express.Router();

// All game routes require authentication
router.use(authenticate);

// ============================================
// GAME ROUTES
// ============================================

/**
 * PATCH /api/games/:gameId
 * Update a game
 */
router.patch('/:gameId', async (req: AuthRequest, res: Response) => {
  try {
    const { gameId } = req.params;
    const userId = req.user!.id;
    const { result, wentFirst, notes } = req.body;

    const game = await DeckPlayGameService.updateGame(gameId, userId, {
      result,
      wentFirst,
      notes: notes?.trim(),
    });

    res.json(game);
  } catch (error: any) {
    console.error('Error updating game:', error);
    if (error.message === 'Game not found') {
      return res.status(404).json({ error: 'Game not found' });
    }
    if (error.message === 'You do not own this game') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * DELETE /api/games/:gameId
 * Delete a game
 */
router.delete('/:gameId', async (req: AuthRequest, res: Response) => {
  try {
    const { gameId } = req.params;
    const userId = req.user!.id;

    await DeckPlayGameService.deleteGame(gameId, userId);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error deleting game:', error);
    if (error.message === 'Game not found') {
      return res.status(404).json({ error: 'Game not found' });
    }
    if (error.message === 'You do not own this game') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
