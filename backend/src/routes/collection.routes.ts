import { Router, Request, Response } from 'express';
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
      showMode,
      query,
      colors,
      rarities,
      types,
      costs,
      inkwell,
      language = 'fr',
      considerReprints,
      includeAlternateVersions,
    } = req.query;

    const filters = {
      foilMode: foilMode as 'all' | 'foil' | 'non-foil' | undefined,
      collectionMode: collectionMode as 'master' | 'play' | undefined,
      playsetQuantity: playsetQuantity ? parseInt(playsetQuantity as string) : undefined,
      showMode: showMode as 'all' | 'owned' | 'missing' | undefined,
      query: query as string | undefined,
      colors: colors ? (colors as string).split(',') : undefined,
      rarities: rarities ? (rarities as string).split(',') as any[] : undefined,
      types: types ? (types as string).split(',') : undefined,
      costs: costs ? (costs as string).split(',').map(Number) : undefined,
      inkwell: inkwell !== undefined ? inkwell === 'true' : undefined,
      considerReprints: considerReprints === 'true',
      // undefined when off, so existing stats cache keys stay the same
      includeAlternateVersions: includeAlternateVersions === 'true' || undefined,
    };

    const stats = await collectionService.getCollectionStats(userId, filters, language as string);
    res.json(stats);
  } catch (error) {
    console.error('Error fetching collection stats:', error);
    res.status(500).json({ error: 'Failed to fetch collection stats' });
  }
});

/**
 * PUT /api/collection/batch
 * Batch update multiple cards quantities using deltas
 * Used for +1/-1 buttons on all filtered cards
 */
router.put('/batch', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { updates } = req.body;

    if (!Array.isArray(updates) || updates.length === 0) {
      return res.status(400).json({ error: 'Updates array is required' });
    }

    // Validate each update
    for (const update of updates) {
      if (typeof update.cardId !== 'string' ||
          typeof update.delta !== 'number' ||
          typeof update.foilDelta !== 'number') {
        return res.status(400).json({ error: 'Invalid update format' });
      }
    }

    const result = await collectionService.batchUpdateQuantities(userId, updates);
    res.json(result);
  } catch (error) {
    console.error('Error batch updating collection:', error);
    res.status(500).json({ error: 'Failed to update collection' });
  }
});

// ============================================
// WISHLIST ROUTES
// IMPORTANT: These routes must come BEFORE /:cardId to avoid conflicts
// ============================================

/**
 * GET /api/collection/wishlist
 * Get user's wishlist
 */
router.get('/wishlist', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const wishlist = await collectionService.getUserWishlist(userId);
    res.json(wishlist);
  } catch (error) {
    console.error('Error fetching wishlist:', error);
    res.status(500).json({ error: 'Failed to fetch wishlist' });
  }
});

/**
 * PUT /api/collection/wishlist/batch
 * Batch update wishlist quantities using deltas
 * Used for +1/-1 buttons on all filtered cards
 * NOTE: This route must be defined BEFORE /wishlist/:cardId to avoid matching "batch" as cardId
 */
router.put('/wishlist/batch', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { updates } = req.body;

    if (!Array.isArray(updates) || updates.length === 0) {
      return res.status(400).json({ error: 'Updates array is required' });
    }

    // Validate each update
    for (const update of updates) {
      if (typeof update.cardId !== 'string' ||
          typeof update.delta !== 'number' ||
          typeof update.foilDelta !== 'number') {
        return res.status(400).json({ error: 'Invalid update format' });
      }
    }

    const result = await collectionService.batchUpdateWishlistQuantities(userId, updates);
    res.json(result);
  } catch (error) {
    console.error('Error batch updating wishlist:', error);
    res.status(500).json({ error: 'Failed to batch update wishlist' });
  }
});

/**
 * PUT /api/collection/wishlist/:cardId
 * Update wishlist quantities for a card
 */
router.put('/wishlist/:cardId', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { cardId } = req.params;
    const { wishQuantity, wishFoilQuantity } = req.body;

    if (typeof wishQuantity !== 'number' || typeof wishFoilQuantity !== 'number') {
      return res.status(400).json({ error: 'Invalid quantity values' });
    }

    if (wishQuantity < 0 || wishFoilQuantity < 0) {
      return res.status(400).json({ error: 'Quantities cannot be negative' });
    }

    await collectionService.updateWishlistQuantity(
      userId,
      cardId,
      wishQuantity,
      wishFoilQuantity
    );

    res.json({ success: true });
  } catch (error) {
    console.error('Error updating wishlist:', error);
    res.status(500).json({ error: 'Failed to update wishlist' });
  }
});

/**
 * DELETE /api/collection/wishlist
 * Clear user's wishlist
 */
router.delete('/wishlist', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const result = await collectionService.clearWishlist(userId);
    res.json(result);
  } catch (error) {
    console.error('Error clearing wishlist:', error);
    res.status(500).json({ error: 'Failed to clear wishlist' });
  }
});

/**
 * POST /api/collection/wishlist/bulk/preview
 * Preview bulk add to wishlist
 */
router.post('/wishlist/bulk/preview', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { threshold, setCodes, rarities, colors, foilMode, considerReprints, includeAlternateVersions } = req.body;

    if (typeof threshold !== 'number' || threshold < 0) {
      return res.status(400).json({ error: 'Invalid threshold value' });
    }

    const options = {
      threshold,
      setCodes: setCodes || undefined,
      rarities: rarities || undefined,
      colors: colors || undefined,
      foilMode: foilMode || 'all',
      considerReprints: considerReprints || false,
      includeAlternateVersions: includeAlternateVersions || false,
    };

    const result = await collectionService.previewWishlistBulk(userId, options);
    res.json(result);
  } catch (error) {
    console.error('Error previewing wishlist bulk add:', error);
    res.status(500).json({ error: 'Failed to preview wishlist bulk add' });
  }
});

/**
 * POST /api/collection/wishlist/bulk
 * Execute bulk add to wishlist
 */
router.post('/wishlist/bulk', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { threshold, setCodes, rarities, colors, foilMode, considerReprints, includeAlternateVersions } = req.body;

    if (typeof threshold !== 'number' || threshold < 0) {
      return res.status(400).json({ error: 'Invalid threshold value' });
    }

    const options = {
      threshold,
      setCodes: setCodes || undefined,
      rarities: rarities || undefined,
      colors: colors || undefined,
      foilMode: foilMode || 'all',
      considerReprints: considerReprints || false,
      includeAlternateVersions: includeAlternateVersions || false,
    };

    const result = await collectionService.executeWishlistBulk(userId, options);
    res.json(result);
  } catch (error) {
    console.error('Error executing wishlist bulk add:', error);
    res.status(500).json({ error: 'Failed to execute wishlist bulk add' });
  }
});

// ============================================
// TRADE LIST ROUTES
// IMPORTANT: These routes must come BEFORE /:cardId to avoid conflicts
// ============================================

/**
 * GET /api/collection/trade
 * Get user's trade list
 */
router.get('/trade', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const tradeList = await collectionService.getUserTradeList(userId);
    res.json(tradeList);
  } catch (error) {
    console.error('Error fetching trade list:', error);
    res.status(500).json({ error: 'Failed to fetch trade list' });
  }
});

/**
 * PUT /api/collection/trade/batch
 * Batch update trade list quantities using deltas
 * Used for +1/-1 buttons on all filtered cards
 * NOTE: This route must be defined BEFORE /trade/:cardId to avoid matching "batch" as cardId
 */
router.put('/trade/batch', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { updates } = req.body;

    if (!Array.isArray(updates) || updates.length === 0) {
      return res.status(400).json({ error: 'Updates array is required' });
    }

    // Validate each update
    for (const update of updates) {
      if (typeof update.cardId !== 'string' ||
          typeof update.delta !== 'number' ||
          typeof update.foilDelta !== 'number') {
        return res.status(400).json({ error: 'Invalid update format' });
      }
    }

    const result = await collectionService.batchUpdateTradeQuantities(userId, updates);
    res.json(result);
  } catch (error) {
    console.error('Error batch updating trade list:', error);
    res.status(500).json({ error: 'Failed to batch update trade list' });
  }
});

/**
 * PUT /api/collection/trade/:cardId
 * Update trade quantities for a card
 */
router.put('/trade/:cardId', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { cardId } = req.params;
    const { tradeQuantity, tradeFoilQuantity } = req.body;

    if (typeof tradeQuantity !== 'number' || typeof tradeFoilQuantity !== 'number') {
      return res.status(400).json({ error: 'Invalid quantity values' });
    }

    if (tradeQuantity < 0 || tradeFoilQuantity < 0) {
      return res.status(400).json({ error: 'Quantities cannot be negative' });
    }

    await collectionService.updateTradeQuantity(
      userId,
      cardId,
      tradeQuantity,
      tradeFoilQuantity
    );

    res.json({ success: true });
  } catch (error) {
    console.error('Error updating trade list:', error);
    res.status(500).json({ error: 'Failed to update trade list' });
  }
});

/**
 * DELETE /api/collection/trade
 * Clear user's trade list
 */
router.delete('/trade', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const result = await collectionService.clearTradeList(userId);
    res.json(result);
  } catch (error) {
    console.error('Error clearing trade list:', error);
    res.status(500).json({ error: 'Failed to clear trade list' });
  }
});

/**
 * POST /api/collection/trade/bulk/preview
 * Preview bulk add to trade list
 */
router.post('/trade/bulk/preview', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { threshold, setCodes, rarities, colors, foilMode } = req.body;

    if (typeof threshold !== 'number' || threshold < 0) {
      return res.status(400).json({ error: 'Invalid threshold value' });
    }

    const options = {
      threshold,
      setCodes: setCodes || undefined,
      rarities: rarities || undefined,
      colors: colors || undefined,
      foilMode: foilMode || 'all',
    };

    const result = await collectionService.previewTradeBulk(userId, options);
    res.json(result);
  } catch (error) {
    console.error('Error previewing trade bulk add:', error);
    res.status(500).json({ error: 'Failed to preview trade bulk add' });
  }
});

/**
 * POST /api/collection/trade/bulk
 * Execute bulk add to trade list
 */
router.post('/trade/bulk', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { threshold, setCodes, rarities, colors, foilMode } = req.body;

    if (typeof threshold !== 'number' || threshold < 0) {
      return res.status(400).json({ error: 'Invalid threshold value' });
    }

    const options = {
      threshold,
      setCodes: setCodes || undefined,
      rarities: rarities || undefined,
      colors: colors || undefined,
      foilMode: foilMode || 'all',
    };

    const result = await collectionService.executeTradeBulk(userId, options);
    res.json(result);
  } catch (error) {
    console.error('Error executing trade bulk add:', error);
    res.status(500).json({ error: 'Failed to execute trade bulk add' });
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

    await collectionService.updateCardQuantity(
      userId,
      cardId,
      quantity,
      foilQuantity
    );

    res.json({ success: true });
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
 * GET /api/collection/special
 * Get all special cards grouped by section
 * IMPORTANT: This route must come BEFORE /chapter/:setCode to avoid conflicts
 */
router.get('/special', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const sections = await collectionService.getSpecialCards(userId);

    res.json(sections);
  } catch (error) {
    console.error('Error fetching special cards:', error);
    res.status(500).json({ error: 'Failed to fetch special cards' });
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
    const { considerReprints, includeAlternateVersions } = req.query;

    const cards = await collectionService.getChapterCards(userId, setCode, considerReprints === 'true', includeAlternateVersions === 'true');

    res.json(cards);
  } catch (error) {
    console.error('Error fetching chapter cards:', error);
    res.status(500).json({ error: 'Failed to fetch chapter cards' });
  }
});

/**
 * POST /api/collection/import/preview
 * Preview collection import - validates and searches for cards
 * Body can be either:
 * - JSON format: [{ id, quantity, foilQuantity }, ...] (id is the card database ID)
 *   Note: Legacy format with globalId is also supported for backwards compatibility
 * - CSV format: { format: 'csv', data: [{ name, setCode, number, quantity, foilQuantity }, ...] }
 */
router.post('/import/preview', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { format, data } = req.body;

    if (!data || !Array.isArray(data)) {
      return res.status(400).json({ error: 'Invalid import data' });
    }

    const result = await collectionService.previewImport(userId, format || 'json', data);
    res.json(result);
  } catch (error: any) {
    console.error('Error previewing import:', error);
    res.status(400).json({ error: error.message || 'Failed to preview import' });
  }
});

/**
 * POST /api/collection/import/confirm
 * Confirm and execute collection import
 * Body: { mode: 'merge' | 'replace', format: 'json' | 'csv', data: [...] }
 */
router.post('/import/confirm', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { mode, format, data } = req.body;

    if (!mode || !format || !data || !Array.isArray(data)) {
      return res.status(400).json({ error: 'Invalid import data' });
    }

    if (mode !== 'merge' && mode !== 'replace') {
      return res.status(400).json({ error: 'Invalid import mode' });
    }

    const result = await collectionService.confirmImport(userId, mode, format, data);
    res.json(result);
  } catch (error: any) {
    console.error('Error confirming import:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ============================================
// PUBLIC COLLECTION ROUTES (NO AUTHENTICATION)
// ============================================

/**
 * GET /api/collection/public/:userId/stats
 * Get public collection statistics by set with filters
 */
router.get('/public/:userId/stats', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const {
      foilMode,
      collectionMode,
      playsetQuantity,
      showMode,
      query,
      colors,
      rarities,
      types,
      costs,
      inkwell,
      language = 'fr',
      considerReprints,
      includeAlternateVersions,
    } = req.query;

    const filters = {
      foilMode: foilMode as 'all' | 'foil' | 'non-foil' | undefined,
      collectionMode: collectionMode as 'master' | 'play' | undefined,
      playsetQuantity: playsetQuantity ? parseInt(playsetQuantity as string) : undefined,
      showMode: showMode as 'all' | 'owned' | 'missing' | undefined,
      query: query as string | undefined,
      colors: colors ? (colors as string).split(',') : undefined,
      rarities: rarities ? (rarities as string).split(',') as any[] : undefined,
      types: types ? (types as string).split(',') : undefined,
      costs: costs ? (costs as string).split(',').map(Number) : undefined,
      inkwell: inkwell !== undefined ? inkwell === 'true' : undefined,
      considerReprints: considerReprints === 'true',
      // undefined when off, so existing stats cache keys stay the same
      includeAlternateVersions: includeAlternateVersions === 'true' || undefined,
    };

    const stats = await collectionService.getPublicCollectionStats(userId, filters, language as string);
    res.json(stats);
  } catch (error: any) {
    console.error('Error fetching public collection stats:', error);
    if (error.message === 'Collection is not public') {
      return res.status(403).json({ error: 'Collection is not public' });
    }
    res.status(500).json({ error: 'Failed to fetch public collection stats' });
  }
});

/**
 * GET /api/collection/public/:userId/wishlist
 * Get user's public wishlist
 * IMPORTANT: This route must come BEFORE /public/:userId
 */
router.get('/public/:userId/wishlist', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const wishlist = await collectionService.getPublicWishlist(userId);

    res.json(wishlist);
  } catch (error: any) {
    console.error('Error fetching public wishlist:', error);
    if (error.message === 'Wishlist is not public') {
      return res.status(403).json({ error: 'Wishlist is not public' });
    }
    res.status(500).json({ error: 'Failed to fetch public wishlist' });
  }
});

/**
 * GET /api/collection/public/:userId/trade
 * Get user's public trade list
 * IMPORTANT: This route must come BEFORE /public/:userId
 */
router.get('/public/:userId/trade', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const tradeList = await collectionService.getPublicTradeList(userId);

    res.json(tradeList);
  } catch (error: any) {
    console.error('Error fetching public trade list:', error);
    if (error.message === 'Trade list is not public') {
      return res.status(403).json({ error: 'Trade list is not public' });
    }
    res.status(500).json({ error: 'Failed to fetch public trade list' });
  }
});

/**
 * GET /api/collection/public/:userId/special
 * Get all special cards grouped by section from user's public collection
 * IMPORTANT: This route must come BEFORE /public/:userId/chapter/:setCode and /public/:userId
 */
router.get('/public/:userId/special', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const sections = await collectionService.getPublicSpecialCards(userId);

    res.json(sections);
  } catch (error: any) {
    console.error('Error fetching public special cards:', error);
    if (error.message === 'Collection is not public') {
      return res.status(403).json({ error: 'Collection is not public' });
    }
    res.status(500).json({ error: 'Failed to fetch public special cards' });
  }
});

/**
 * GET /api/collection/public/:userId/chapter/:setCode
 * Get all cards from a chapter with user's public collection quantities
 */
router.get('/public/:userId/chapter/:setCode', async (req: Request, res: Response) => {
  try {
    const { userId, setCode } = req.params;
    const { considerReprints, includeAlternateVersions } = req.query;

    const cards = await collectionService.getPublicChapterCards(userId, setCode, considerReprints === 'true', includeAlternateVersions === 'true');

    res.json(cards);
  } catch (error: any) {
    console.error('Error fetching public chapter cards:', error);
    if (error.message === 'Collection is not public') {
      return res.status(403).json({ error: 'Collection is not public' });
    }
    res.status(500).json({ error: 'Failed to fetch public chapter cards' });
  }
});

/**
 * GET /api/collection/public/:userId
 * Get user's public collection
 */
router.get('/public/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const collection = await collectionService.getPublicUserCollection(userId);

    res.json(collection);
  } catch (error: any) {
    console.error('Error fetching public collection:', error);
    if (error.message === 'Collection is not public') {
      return res.status(403).json({ error: 'Collection is not public' });
    }
    res.status(500).json({ error: 'Failed to fetch public collection' });
  }
});

/**
 * GET /api/collection/all-cards
 * Get every card (all chapters, quests and promos) with user's collection quantities
 */
router.get('/all-cards', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const result = await collectionService.getAllCollectionCards(userId);

    res.json(result);
  } catch (error) {
    console.error('Error fetching all collection cards:', error);
    res.status(500).json({ error: 'Failed to fetch all collection cards' });
  }
});

/**
 * GET /api/collection/public/:userId/all-cards
 * Get every card (all chapters, quests and promos) with a public collection's quantities
 */
router.get('/public/:userId/all-cards', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const result = await collectionService.getPublicAllCollectionCards(userId);

    res.json(result);
  } catch (error: any) {
    console.error('Error fetching public all collection cards:', error);
    if (error.message === 'Collection is not public') {
      return res.status(403).json({ error: 'Collection is not public' });
    }
    res.status(500).json({ error: 'Failed to fetch public collection cards' });
  }
});

export default router;
