import { Router, Response } from 'express';
import { collectionService } from '../services/collection/CollectionService';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

/**
 * GET /api/collection
 * Get user's collection
 */
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const collection = await collectionService.getUserCollection(userId);
    res.json(collection);
  } catch (error) {
    console.error('Error fetching collection:', error);
    res.status(500).json({ error: 'Failed to fetch collection' });
  }
});

/**
 * GET /api/collection/stats
 * Get collection statistics by set with filters
 */
router.get('/stats', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const {
      foilMode,
      collectionMode,
      playsetQuantity,
      query,
      colors,
      rarities,
      types,
      costs,
      language = 'fr',
    } = req.query;

    const filters = {
      foilMode: foilMode as 'all' | 'foil' | 'non-foil' | undefined,
      collectionMode: collectionMode as 'master' | 'play' | undefined,
      playsetQuantity: playsetQuantity ? parseInt(playsetQuantity as string) : undefined,
      query: query as string | undefined,
      colors: colors ? (colors as string).split(',') : undefined,
      rarities: rarities ? (rarities as string).split(',') as any[] : undefined,
      types: types ? (types as string).split(',') : undefined,
      costs: costs ? (costs as string).split(',').map(Number) : undefined,
    };

    const stats = await collectionService.getCollectionStats(userId, filters, language as string);
    res.json(stats);
  } catch (error) {
    console.error('Error fetching collection stats:', error);
    res.status(500).json({ error: 'Failed to fetch collection stats' });
  }
});

/**
 * PUT /api/collection/:cardId
 * Update card quantity in collection
 */
router.put('/:cardId', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { cardId } = req.params;
    const { quantity, foilQuantity } = req.body;

    if (typeof quantity !== 'number' || typeof foilQuantity !== 'number') {
      return res.status(400).json({ error: 'Invalid quantity values' });
    }

    if (quantity < 0 || foilQuantity < 0) {
      return res.status(400).json({ error: 'Quantities cannot be negative' });
    }

    const result = await collectionService.updateCardQuantity(
      userId,
      cardId,
      quantity,
      foilQuantity
    );

    res.json(result);
  } catch (error) {
    console.error('Error updating collection:', error);
    res.status(500).json({ error: 'Failed to update collection' });
  }
});

/**
 * GET /api/collection/card/:cardId
 * Get card with user's collection info
 */
router.get('/card/:cardId', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { cardId } = req.params;

    const result = await collectionService.getCardWithCollectionInfo(userId, cardId);

    if (!result) {
      return res.status(404).json({ error: 'Card not found' });
    }

    res.json(result);
  } catch (error) {
    console.error('Error fetching card collection info:', error);
    res.status(500).json({ error: 'Failed to fetch card collection info' });
  }
});

/**
 * GET /api/collection/chapter/:setCode
 * Get all cards from a chapter with user's collection quantities
 */
router.get('/chapter/:setCode', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { setCode } = req.params;

    const cards = await collectionService.getChapterCards(userId, setCode);

    res.json(cards);
  } catch (error) {
    console.error('Error fetching chapter cards:', error);
    res.status(500).json({ error: 'Failed to fetch chapter cards' });
  }
});

export default router;
