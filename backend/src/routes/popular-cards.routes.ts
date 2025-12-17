import { Router, Request, Response } from 'express';
import { PopularCardsService } from '../services/cards/PopularCardsService';
import { authenticate, AuthRequest } from '../middleware/auth';
import { CardRarity } from '@prisma/client';

const router = Router();

/**
 * GET /api/popular-cards
 * Get popular cards with optional filters
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const { format, colors, rarities, limit, offset, language } = req.query;

    const filters = {
      format: format as 'CORE' | 'INFINITY' | 'ALL' | undefined,
      colors: colors ? (colors as string).split(',').filter(Boolean) : undefined,
      rarities: rarities
        ? ((rarities as string).split(',').filter(Boolean) as CardRarity[])
        : undefined,
      limit: limit ? parseInt(limit as string) : 50,
      offset: offset ? parseInt(offset as string) : 0,
      language: (language as string) || 'en',
    };

    const result = await PopularCardsService.getPopularCards(filters);
    res.json(result);
  } catch (error: any) {
    console.error('Error fetching popular cards:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch popular cards' });
  }
});

/**
 * GET /api/popular-cards/with-collection
 * Get popular cards with user's collection information
 * Requires authentication
 */
router.get('/with-collection', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { format, colors, rarities, limit, offset, language } = req.query;

    const filters = {
      format: format as 'CORE' | 'INFINITY' | 'ALL' | undefined,
      colors: colors ? (colors as string).split(',').filter(Boolean) : undefined,
      rarities: rarities
        ? ((rarities as string).split(',').filter(Boolean) as CardRarity[])
        : undefined,
      limit: limit ? parseInt(limit as string) : 50,
      offset: offset ? parseInt(offset as string) : 0,
      language: (language as string) || 'en',
    };

    const result = await PopularCardsService.getPopularCardsWithCollection(userId, filters);
    res.json(result);
  } catch (error: any) {
    console.error('Error fetching popular cards with collection:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch popular cards' });
  }
});

export default router;
