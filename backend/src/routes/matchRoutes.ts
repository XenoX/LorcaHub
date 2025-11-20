import express, { Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { DeckPlayMatchService } from '../services/deckPlay/DeckPlayMatchService';
import { DeckPlayGameService } from '../services/deckPlay/DeckPlayGameService';

const router = express.Router();

// All match routes require authentication
router.use(authenticate);

// ============================================
// MATCH ROUTES
// ============================================

/**
 * PATCH /api/matches/:matchId
 * Update a match
 */
router.patch('/:matchId', async (req: AuthRequest, res: Response) => {
  try {
    const { matchId } = req.params;
    const userId = req.user!.id;
    const {
      opponentName,
      opponentColors,
      opponentArchetypes,
      format,
    } = req.body;

    const match = await DeckPlayMatchService.updateMatch(matchId, userId, {
      opponentName: opponentName?.trim(),
      opponentColors,
      opponentArchetypes,
      format,
    });

    res.json(match);
  } catch (error: any) {
    console.error('Error updating match:', error);
    if (error.message === 'Match not found') {
      return res.status(404).json({ error: 'Match not found' });
    }
    if (error.message === 'You do not own this match') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/matches/:matchId/games
 * Add a game to a match
 */
router.post('/:matchId/games', async (req: AuthRequest, res: Response) => {
  try {
    const { matchId } = req.params;
    const userId = req.user!.id;
    const { result, wentFirst, notes } = req.body;

    // Validation
    if (!result || !['WIN', 'LOSS', 'DRAW'].includes(result)) {
      return res.status(400).json({ error: 'result must be WIN, LOSS, or DRAW' });
    }

    const game = await DeckPlayGameService.createGame(matchId, userId, {
      result,
      wentFirst,
      notes: notes?.trim(),
    });

    res.status(201).json(game);
  } catch (error: any) {
    console.error('Error creating game:', error);
    if (error.message === 'Match not found') {
      return res.status(404).json({ error: 'Match not found' });
    }
    if (error.message === 'You do not own this match') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    if (error.message.includes('Maximum games')) {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * DELETE /api/matches/:matchId
 * Delete a match
 */
router.delete('/:matchId', async (req: AuthRequest, res: Response) => {
  try {
    const { matchId } = req.params;
    const userId = req.user!.id;

    await DeckPlayMatchService.deleteMatch(matchId, userId);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error deleting match:', error);
    if (error.message === 'Match not found') {
      return res.status(404).json({ error: 'Match not found' });
    }
    if (error.message === 'You do not own this match') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
