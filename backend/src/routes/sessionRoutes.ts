import express, { Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { DeckPlaySessionService } from '../services/deckPlay/DeckPlaySessionService';
import { DeckPlayStatsService } from '../services/deckPlay/DeckPlayStatsService';
import { DeckPlayMatchService } from '../services/deckPlay/DeckPlayMatchService';

const router = express.Router();

// All session routes require authentication
router.use(authenticate);

// ============================================
// SESSION ROUTES
// ============================================

/**
 * GET /api/sessions/:sessionId
 * Get a single session
 */
router.get('/:sessionId', async (req: AuthRequest, res: Response) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user!.id;

    const session = await DeckPlaySessionService.getSession(sessionId, userId);
    res.json(session);
  } catch (error: any) {
    console.error('Error fetching session:', error);
    if (error.message === 'Session not found') {
      return res.status(404).json({ error: 'Session not found' });
    }
    if (error.message === 'You do not own this session') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PATCH /api/sessions/:sessionId
 * Update a session
 */
router.patch('/:sessionId', async (req: AuthRequest, res: Response) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user!.id;
    const { name, description } = req.body;

    const session = await DeckPlaySessionService.updateSession(sessionId, userId, {
      name: name?.trim(),
      description: description?.trim(),
    });

    res.json(session);
  } catch (error: any) {
    console.error('Error updating session:', error);
    if (error.message === 'Session not found') {
      return res.status(404).json({ error: 'Session not found' });
    }
    if (error.message === 'You do not own this session') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * DELETE /api/sessions/:sessionId
 * Delete a session
 */
router.delete('/:sessionId', async (req: AuthRequest, res: Response) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user!.id;

    await DeckPlaySessionService.deleteSession(sessionId, userId);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error deleting session:', error);
    if (error.message === 'Session not found') {
      return res.status(404).json({ error: 'Session not found' });
    }
    if (error.message === 'You do not own this session') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/sessions/:sessionId/diff
 * Get deck diff between current and previous session
 */
router.get('/:sessionId/diff', async (req: AuthRequest, res: Response) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user!.id;

    const diff = await DeckPlaySessionService.getDeckDiff(sessionId, userId);
    res.json(diff);
  } catch (error: any) {
    console.error('Error fetching deck diff:', error);
    if (error.message === 'Session not found') {
      return res.status(404).json({ error: 'Session not found' });
    }
    if (error.message === 'You do not own this session') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/sessions/:sessionId/stats
 * Get stats for a session
 */
router.get('/:sessionId/stats', async (req: AuthRequest, res: Response) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user!.id;

    const stats = await DeckPlayStatsService.getSessionStats(sessionId, userId);
    res.json(stats);
  } catch (error: any) {
    console.error('Error fetching session stats:', error);
    if (error.message === 'Session not found') {
      return res.status(404).json({ error: 'Session not found' });
    }
    if (error.message === 'You do not own this session') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/sessions/:sessionId/matches
 * Create a new match (optionally with games)
 */
router.post('/:sessionId/matches', async (req: AuthRequest, res: Response) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user!.id;
    const {
      opponentName,
      opponentColors,
      opponentArchetypes,
      format,
      games,
    } = req.body;

    // Validation
    if (!opponentColors || !Array.isArray(opponentColors)) {
      return res.status(400).json({ error: 'opponentColors is required and must be an array' });
    }
    if (!opponentArchetypes || !Array.isArray(opponentArchetypes)) {
      return res.status(400).json({ error: 'opponentArchetypes is required and must be an array' });
    }
    if (!format || !['BO1', 'BO3', 'BO5'].includes(format)) {
      return res.status(400).json({ error: 'format must be BO1, BO3, or BO5' });
    }

    // Validate games if provided
    if (games && Array.isArray(games)) {
      for (const game of games) {
        if (!game.result || !['WIN', 'LOSS', 'DRAW'].includes(game.result)) {
          return res.status(400).json({ error: 'Each game must have a result (WIN, LOSS, or DRAW)' });
        }
      }
    }

    const match = await DeckPlayMatchService.createMatch(sessionId, userId, {
      opponentName: opponentName?.trim(),
      opponentColors,
      opponentArchetypes,
      format,
      games,
    });

    res.status(201).json(match);
  } catch (error: any) {
    console.error('Error creating match:', error);
    if (error.message === 'Session not found') {
      return res.status(404).json({ error: 'Session not found' });
    }
    if (error.message === 'You do not own this session') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    if (error.message.includes('Too many games')) {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
