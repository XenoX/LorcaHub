import { Router, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { ReportService } from '../services/report/ReportService';

const router = Router();

/**
 * POST /api/reports/deck/:deckId
 * Signaler un deck (utilisateurs authentifiés uniquement)
 */
router.post('/deck/:deckId', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { deckId } = req.params;
    const { reason } = req.body;
    const userId = req.user!.id;

    const report = await ReportService.createReport({
      reporterId: userId,
      reportableType: 'DECK',
      reportableId: deckId,
      reason,
    });

    res.status(201).json({
      message: 'Report created successfully',
      report,
    });
  } catch (error: any) {
    console.error('Error creating deck report:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/reports/team/:teamId
 * Signaler une équipe (utilisateurs authentifiés uniquement)
 */
router.post('/team/:teamId', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { teamId } = req.params;
    const { reason } = req.body;
    const userId = req.user!.id;

    const report = await ReportService.createReport({
      reporterId: userId,
      reportableType: 'TEAM',
      reportableId: teamId,
      reason,
    });

    res.status(201).json({
      message: 'Report created successfully',
      report,
    });
  } catch (error: any) {
    console.error('Error creating team report:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/reports/tournament/:tournamentId
 * Signaler un tournoi (utilisateurs authentifiés uniquement)
 */
router.post('/tournament/:tournamentId', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { tournamentId } = req.params;
    const { reason } = req.body;
    const userId = req.user!.id;

    const report = await ReportService.createReport({
      reporterId: userId,
      reportableType: 'TOURNAMENT',
      reportableId: tournamentId,
      reason,
    });

    res.status(201).json({
      message: 'Report created successfully',
      report,
    });
  } catch (error: any) {
    console.error('Error creating tournament report:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/reports/creator/:creatorId
 * Signaler un profil créateur (utilisateurs authentifiés uniquement)
 */
router.post('/creator/:creatorId', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { creatorId } = req.params;
    const { reason } = req.body;
    const userId = req.user!.id;

    const report = await ReportService.createReport({
      reporterId: userId,
      reportableType: 'CREATOR',
      reportableId: creatorId,
      reason,
    });

    res.status(201).json({
      message: 'Report created successfully',
      report,
    });
  } catch (error: any) {
    console.error('Error creating creator report:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/reports/limit
 * Récupère le nombre de signalements créés aujourd'hui
 */
router.get('/limit', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const count = await ReportService.getUserReportsToday(userId);

    res.json({
      count,
      limit: 5,
      remaining: Math.max(0, 5 - count),
    });
  } catch (error: any) {
    console.error('Error getting report limit:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
