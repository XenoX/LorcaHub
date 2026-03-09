import { Router, Request, Response } from 'express';
import { ExchangeRateCacheService } from '../services/exchange/ExchangeRateCacheService';

const router = Router();

// Get exchange rates (EUR to USD/GBP)
router.get('/', async (_req: Request, res: Response) => {
  try {
    const data = await ExchangeRateCacheService.getExchangeRates();
    res.json(data);
  } catch (error: any) {
    console.error('[ExchangeRates] Error in route:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
