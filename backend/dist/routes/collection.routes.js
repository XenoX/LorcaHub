"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const CollectionService_1 = require("../services/collection/CollectionService");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
/**
 * GET /api/collection
 * Get user's collection
 */
router.get('/', auth_1.authenticate, async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }
        const collection = await CollectionService_1.collectionService.getUserCollection(userId);
        res.json(collection);
    }
    catch (error) {
        console.error('Error fetching collection:', error);
        res.status(500).json({ error: 'Failed to fetch collection' });
    }
});
/**
 * GET /api/collection/stats
 * Get collection statistics by set with filters
 */
router.get('/stats', auth_1.authenticate, async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }
        const { foilMode, collectionMode, playsetQuantity, showMode, query, colors, rarities, types, costs, language = 'fr', } = req.query;
        const filters = {
            foilMode: foilMode,
            collectionMode: collectionMode,
            playsetQuantity: playsetQuantity ? parseInt(playsetQuantity) : undefined,
            showMode: showMode,
            query: query,
            colors: colors ? colors.split(',') : undefined,
            rarities: rarities ? rarities.split(',') : undefined,
            types: types ? types.split(',') : undefined,
            costs: costs ? costs.split(',').map(Number) : undefined,
        };
        const stats = await CollectionService_1.collectionService.getCollectionStats(userId, filters, language);
        res.json(stats);
    }
    catch (error) {
        console.error('Error fetching collection stats:', error);
        res.status(500).json({ error: 'Failed to fetch collection stats' });
    }
});
/**
 * PUT /api/collection/:cardId
 * Update card quantity in collection
 */
router.put('/:cardId', auth_1.authenticate, async (req, res) => {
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
        const result = await CollectionService_1.collectionService.updateCardQuantity(userId, cardId, quantity, foilQuantity);
        res.json(result);
    }
    catch (error) {
        console.error('Error updating collection:', error);
        res.status(500).json({ error: 'Failed to update collection' });
    }
});
/**
 * GET /api/collection/card/:cardId
 * Get card with user's collection info
 */
router.get('/card/:cardId', auth_1.authenticate, async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }
        const { cardId } = req.params;
        const result = await CollectionService_1.collectionService.getCardWithCollectionInfo(userId, cardId);
        if (!result) {
            return res.status(404).json({ error: 'Card not found' });
        }
        res.json(result);
    }
    catch (error) {
        console.error('Error fetching card collection info:', error);
        res.status(500).json({ error: 'Failed to fetch card collection info' });
    }
});
/**
 * GET /api/collection/chapter/:setCode
 * Get all cards from a chapter with user's collection quantities
 */
router.get('/chapter/:setCode', auth_1.authenticate, async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }
        const { setCode } = req.params;
        const cards = await CollectionService_1.collectionService.getChapterCards(userId, setCode);
        res.json(cards);
    }
    catch (error) {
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
router.post('/import/preview', auth_1.authenticate, async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }
        const { format, data } = req.body;
        if (!data || !Array.isArray(data)) {
            return res.status(400).json({ error: 'Invalid import data' });
        }
        const result = await CollectionService_1.collectionService.previewImport(userId, format || 'json', data);
        res.json(result);
    }
    catch (error) {
        console.error('Error previewing import:', error);
        res.status(400).json({ error: error.message || 'Failed to preview import' });
    }
});
/**
 * POST /api/collection/import/confirm
 * Confirm and execute collection import
 * Body: { mode: 'merge' | 'replace', format: 'json' | 'csv', data: [...] }
 */
router.post('/import/confirm', auth_1.authenticate, async (req, res) => {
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
        const result = await CollectionService_1.collectionService.confirmImport(userId, mode, format, data);
        res.json(result);
    }
    catch (error) {
        console.error('Error confirming import:', error);
        res.status(500).json({ error: error.message || 'Failed to confirm import' });
    }
});
// ============================================
// PUBLIC COLLECTION ROUTES (NO AUTHENTICATION)
// ============================================
/**
 * GET /api/collection/public/:userId/stats
 * Get public collection statistics by set with filters
 */
router.get('/public/:userId/stats', async (req, res) => {
    try {
        const { userId } = req.params;
        const { foilMode, collectionMode, playsetQuantity, showMode, query, colors, rarities, types, costs, language = 'fr', } = req.query;
        const filters = {
            foilMode: foilMode,
            collectionMode: collectionMode,
            playsetQuantity: playsetQuantity ? parseInt(playsetQuantity) : undefined,
            showMode: showMode,
            query: query,
            colors: colors ? colors.split(',') : undefined,
            rarities: rarities ? rarities.split(',') : undefined,
            types: types ? types.split(',') : undefined,
            costs: costs ? costs.split(',').map(Number) : undefined,
        };
        const stats = await CollectionService_1.collectionService.getPublicCollectionStats(userId, filters, language);
        res.json(stats);
    }
    catch (error) {
        console.error('Error fetching public collection stats:', error);
        if (error.message === 'Collection is not public') {
            return res.status(403).json({ error: 'Collection is not public' });
        }
        res.status(500).json({ error: 'Failed to fetch public collection stats' });
    }
});
/**
 * GET /api/collection/public/:userId/chapter/:setCode
 * Get all cards from a chapter with user's public collection quantities
 */
router.get('/public/:userId/chapter/:setCode', async (req, res) => {
    try {
        const { userId, setCode } = req.params;
        const cards = await CollectionService_1.collectionService.getPublicChapterCards(userId, setCode);
        res.json(cards);
    }
    catch (error) {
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
router.get('/public/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        const collection = await CollectionService_1.collectionService.getPublicUserCollection(userId);
        res.json(collection);
    }
    catch (error) {
        console.error('Error fetching public collection:', error);
        if (error.message === 'Collection is not public') {
            return res.status(403).json({ error: 'Collection is not public' });
        }
        res.status(500).json({ error: 'Failed to fetch public collection' });
    }
});
exports.default = router;
//# sourceMappingURL=collection.routes.js.map