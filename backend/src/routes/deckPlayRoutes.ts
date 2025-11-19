import express, { Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { DeckPlaySessionService } from '../services/deckPlay/DeckPlaySessionService';
import { DeckPlayMatchService } from '../services/deckPlay/DeckPlayMatchService';
import { DeckPlayStatsService } from '../services/deckPlay/DeckPlayStatsService';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// ============================================
// SESSION ROUTES
// ============================================

/**
 * GET /api/decks/:deckId/sessions
 * Get all sessions for a deck
 */
router.get('/decks/:deckId/sessions', async (req: AuthRequest, res: Response) => {
  try {
    const { deckId } = req.params;
    const userId = req.user!.id;

    const sessions = await DeckPlaySessionService.getSessions(deckId, userId);
    res.json(sessions);
  } catch (error: any) {
    console.error('Error fetching sessions:', error);
    if (error.message === 'Deck not found') {
      return res.status(404).json({ error: 'Deck not found' });
    }
    if (error.message === 'You do not own this deck') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/decks/:deckId/sessions
 * Create a new session
 */
router.post('/decks/:deckId/sessions', async (req: AuthRequest, res: Response) => {
  try {
    const { deckId } = req.params;
    const userId = req.user!.id;
    const { name, description } = req.body;

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return res.status(400).json({ error: 'Session name is required' });
    }

    const session = await DeckPlaySessionService.createSession(deckId, userId, {
      name: name.trim(),
      description: description?.trim(),
    });

    res.status(201).json(session);
  } catch (error: any) {
    console.error('Error creating session:', error);
    if (error.message === 'Deck not found') {
      return res.status(404).json({ error: 'Deck not found' });
    }
    if (error.message === 'You do not own this deck') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/sessions/:sessionId
 * Get a single session
 */
router.get('/sessions/:sessionId', async (req: AuthRequest, res: Response) => {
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
router.patch('/sessions/:sessionId', async (req: AuthRequest, res: Response) => {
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
router.delete('/sessions/:sessionId', async (req: AuthRequest, res: Response) => {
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
router.get('/sessions/:sessionId/diff', async (req: AuthRequest, res: Response) => {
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

// ============================================
// MATCH ROUTES
// ============================================

/**
 * POST /api/sessions/:sessionId/matches
 * Create a new match
 */
router.post('/sessions/:sessionId/matches', async (req: AuthRequest, res: Response) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user!.id;
    const {
      opponentName,
      opponentColors,
      opponentArchetypes,
      result,
      format,
      score,
      notes,
    } = req.body;

    // Validation
    if (!opponentColors || !Array.isArray(opponentColors)) {
      return res.status(400).json({ error: 'opponentColors is required and must be an array' });
    }
    if (!opponentArchetypes || !Array.isArray(opponentArchetypes)) {
      return res.status(400).json({ error: 'opponentArchetypes is required and must be an array' });
    }
    if (!result || !['WIN', 'LOSS', 'DRAW'].includes(result)) {
      return res.status(400).json({ error: 'result must be WIN, LOSS, or DRAW' });
    }
    if (!format || !['BO1', 'BO3', 'BO5'].includes(format)) {
      return res.status(400).json({ error: 'format must be BO1, BO3, or BO5' });
    }

    const match = await DeckPlayMatchService.createMatch(sessionId, userId, {
      opponentName: opponentName?.trim(),
      opponentColors,
      opponentArchetypes,
      result,
      format,
      score: score?.trim(),
      notes: notes?.trim(),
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
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PATCH /api/matches/:matchId
 * Update a match
 */
router.patch('/matches/:matchId', async (req: AuthRequest, res: Response) => {
  try {
    const { matchId } = req.params;
    const userId = req.user!.id;
    const {
      opponentName,
      opponentColors,
      opponentArchetypes,
      result,
      format,
      score,
      notes,
    } = req.body;

    const match = await DeckPlayMatchService.updateMatch(matchId, userId, {
      opponentName: opponentName?.trim(),
      opponentColors,
      opponentArchetypes,
      result,
      format,
      score: score?.trim(),
      notes: notes?.trim(),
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
 * DELETE /api/matches/:matchId
 * Delete a match
 */
router.delete('/matches/:matchId', async (req: AuthRequest, res: Response) => {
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

// ============================================
// STATS ROUTES
// ============================================

/**
 * GET /api/sessions/:sessionId/stats
 * Get stats for a session
 */
router.get('/sessions/:sessionId/stats', async (req: AuthRequest, res: Response) => {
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
 * POST /api/decks/:deckId/stats/global
 * Get global stats across sessions
 * Body: { sessionIds?: string[] }
 */
router.post('/decks/:deckId/stats/global', async (req: AuthRequest, res: Response) => {
  try {
    const { deckId } = req.params;
    const userId = req.user!.id;
    const { sessionIds } = req.body;

    if (sessionIds && !Array.isArray(sessionIds)) {
      return res.status(400).json({ error: 'sessionIds must be an array' });
    }

    const stats = await DeckPlayStatsService.getGlobalStats(deckId, userId, sessionIds);
    res.json(stats);
  } catch (error: any) {
    console.error('Error fetching global stats:', error);
    if (error.message === 'Deck not found') {
      return res.status(404).json({ error: 'Deck not found' });
    }
    if (error.message === 'You do not own this deck') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
