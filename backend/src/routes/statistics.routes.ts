import { Router, Request, Response } from 'express';
import { StatisticsService, type DateRange } from '../services/statistics/StatisticsService';
import { ReferenceDataCacheService } from '../services/cards/ReferenceDataCacheService';

const router = Router();

/**
 * GET /api/statistics/refdata
 * Get abilities and subtypes with translations for statistics display
 */
router.get('/refdata', async (_req: Request, res: Response) => {
  try {
    const [abilities, subtypes] = await Promise.all([
      ReferenceDataCacheService.getAllAbilities(),
      ReferenceDataCacheService.getAllSubtypes(),
    ]);

    res.json({ abilities, subtypes });
  } catch (error: any) {
    console.error('Error fetching refdata:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch refdata' });
  }
});

/**
 * GET /api/statistics/summary
 * Get all statistics summary (public endpoint)
 */
router.get('/summary', async (req: Request, res: Response) => {
  try {
    const { format, dateRange } = req.query;

    const validFormat = (format as string)?.toUpperCase();
    const formatParam =
      validFormat === 'CORE' || validFormat === 'INFINITY'
        ? validFormat
        : 'ALL';

    const validDateRange = (dateRange as string)?.toUpperCase();
    const dateRangeParam: DateRange =
      validDateRange === 'ALL_TIME' ? 'ALL_TIME' : '3_MONTHS';

    const result = await StatisticsService.getSummary(
      formatParam as 'CORE' | 'INFINITY' | 'ALL',
      dateRangeParam
    );

    res.json(result);
  } catch (error: any) {
    console.error('Error fetching statistics summary:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch statistics' });
  }
});

export default router;
