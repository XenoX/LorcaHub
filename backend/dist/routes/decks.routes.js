"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const DeckService_1 = require("../services/deck/DeckService");
const DeckValidator_1 = require("../services/deck/DeckValidator");
const DeckCollectionService_1 = require("../services/deck/DeckCollectionService");
const auth_1 = require("../middleware/auth");
const youtubeValidator_1 = require("../utils/youtubeValidator");
const env_1 = require("../config/env");
const database_1 = require("../config/database");
const router = (0, express_1.Router)();
// Validation schemas
const createDeckSchema = zod_1.z.object({
    name: zod_1.z.string().min(1).max(50),
    description: zod_1.z.string().max(500).optional(),
    youtubeUrl: zod_1.z.string().optional().refine((url) => !url || (0, youtubeValidator_1.isValidYoutubeUrl)(url), { message: 'Invalid YouTube URL' }),
    format: zod_1.z.enum(['INFINITY', 'CORE']),
    colors: zod_1.z.array(zod_1.z.string()).optional().default([]),
    archetypes: zod_1.z.array(zod_1.z.string()).optional().default([]),
    isPublic: zod_1.z.boolean().optional().default(false),
});
// Public route: Get public decks (no authentication required, but optional)
router.get('/public', async (req, res) => {
    try {
        const { format, colors, archetypes, showOnlyLiked, showOnlyOfficial, offset, limit } = req.query;
        // Try to get userId from token if present (optional authentication)
        const token = req.headers.authorization?.replace('Bearer ', '');
        let userId;
        if (token) {
            try {
                const jwt = require('jsonwebtoken');
                const decoded = jwt.verify(token, env_1.env.JWT_SECRET);
                userId = decoded.userId;
            }
            catch (e) {
                // Token invalid or expired, continue without userId
            }
        }
        // Parse array parameters
        const colorArray = colors ? (Array.isArray(colors) ? colors : [colors]) : undefined;
        const archetypeArray = archetypes ? (Array.isArray(archetypes) ? archetypes : [archetypes]) : undefined;
        const result = await DeckService_1.DeckService.getPublicDecks(format, userId, colorArray, archetypeArray, showOnlyLiked === 'true', showOnlyOfficial === 'true' ? true : showOnlyOfficial === 'false' ? false : undefined, offset ? parseInt(offset) : 0, limit ? parseInt(limit) : 20);
        res.json(result);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Public route: Get deck by ID (no authentication required)
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        // Try to get userId from token if present (optional authentication)
        const token = req.headers.authorization?.replace('Bearer ', '');
        let userId;
        if (token) {
            try {
                const jwt = require('jsonwebtoken');
                const decoded = jwt.verify(token, env_1.env.JWT_SECRET);
                userId = decoded.userId;
            }
            catch (e) {
                // Token invalid or expired, continue without userId
            }
        }
        const deck = await DeckService_1.DeckService.getDeckById(id, userId);
        if (!deck) {
            return res.status(404).json({ error: 'Deck not found' });
        }
        res.json(deck);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Public route: Get user's public decks (no authentication required)
router.get('/user/:userId/public', async (req, res) => {
    try {
        const { userId } = req.params;
        const { format, offset, limit } = req.query;
        // Get only public decks for this user
        const result = await DeckService_1.DeckService.getUserPublicDecks(userId, format, offset ? parseInt(offset) : 0, limit ? parseInt(limit) : 20);
        res.json(result);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Public route: Get user's liked decks (no authentication required)
router.get('/user/:userId/likes', async (req, res) => {
    try {
        const { userId } = req.params;
        const { format, offset, limit } = req.query;
        // Get public decks liked by this user
        const result = await DeckService_1.DeckService.getUserLikedDecks(userId, format, offset ? parseInt(offset) : 0, limit ? parseInt(limit) : 20);
        res.json(result);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Get tournament deck snapshot (public if tournament completed, restricted otherwise)
router.get('/tournament/:tournamentDeckId', async (req, res) => {
    try {
        const { tournamentDeckId } = req.params;
        const { language } = req.query;
        // Try to get userId from token if present (optional authentication)
        const token = req.headers.authorization?.replace('Bearer ', '');
        let userId;
        if (token) {
            try {
                const jwt = require('jsonwebtoken');
                const decoded = jwt.verify(token, env_1.env.JWT_SECRET);
                userId = decoded.userId;
            }
            catch (e) {
                // Token invalid or expired, continue without userId
            }
        }
        // Fetch the tournament deck with participant and tournament info
        const tournamentDeck = await DeckService_1.DeckService.getTournamentDeckById(tournamentDeckId, language);
        if (!tournamentDeck) {
            return res.status(404).json({ error: 'Tournament deck not found' });
        }
        // Get the tournament participant and tournament to verify permissions
        const participant = await database_1.prisma.tournamentParticipant.findUnique({
            where: { tournamentDeckId },
            include: {
                tournament: true,
                user: true,
            },
        });
        if (!participant || !participant.tournament) {
            return res.status(404).json({ error: 'Tournament not found' });
        }
        const tournament = participant.tournament;
        const isTournamentCompleted = tournament.status === 'COMPLETED';
        // If tournament is completed, allow public access
        if (isTournamentCompleted) {
            return res.json(tournamentDeck);
        }
        // Tournament not completed - check if user has special permission
        if (!userId) {
            return res.status(403).json({ error: 'You do not have permission to view this deck' });
        }
        // Check if user has permission to view this deck
        // User must be: approved judge, head judge, tournament creator, organizer, or admin
        const userParticipation = await database_1.prisma.tournamentParticipant.findFirst({
            where: {
                tournamentId: tournament.id,
                userId: userId,
            },
        });
        const isApprovedJudge = userParticipation &&
            userParticipation.role === 'JUDGE' &&
            userParticipation.status === 'APPROVED';
        const isCreatorOrOrganizer = tournament.creatorId === userId || tournament.tournamentOrganizerId === userId;
        const isHeadJudge = tournament.headJudgeId === userId;
        // Check if user is admin
        const user = await database_1.prisma.user.findUnique({
            where: { id: userId },
        });
        const isAdmin = user?.role === 'ADMIN';
        if (!isApprovedJudge && !isCreatorOrOrganizer && !isHeadJudge && !isAdmin) {
            return res.status(403).json({ error: 'You do not have permission to view this deck' });
        }
        res.json(tournamentDeck);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// All other deck routes require authentication
router.use(auth_1.authenticate);
const addCardSchema = zod_1.z.object({
    cardId: zod_1.z.string(),
    quantity: zod_1.z.number().min(1).max(99).default(1),
});
// Create deck
router.post('/', async (req, res) => {
    try {
        const { name, description, youtubeUrl, format, colors, archetypes, isPublic } = createDeckSchema.parse(req.body);
        const deck = await DeckService_1.DeckService.createDeck(req.userId, name, format, colors, archetypes, isPublic, description, youtubeUrl);
        res.status(201).json(deck);
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
// Get user's decks
router.get('/', async (req, res) => {
    try {
        const { format, colors, archetypes, offset, limit } = req.query;
        // Parse array parameters
        const colorArray = colors ? (Array.isArray(colors) ? colors : [colors]) : undefined;
        const archetypeArray = archetypes ? (Array.isArray(archetypes) ? archetypes : [archetypes]) : undefined;
        const result = await DeckService_1.DeckService.getUserDecks(req.userId, format, colorArray, archetypeArray, offset ? parseInt(offset) : 0, limit ? parseInt(limit) : 20);
        res.json(result);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Update deck
router.patch('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { name, description, youtubeUrl, colors, archetypes, isPublic } = req.body;
        // Validate YouTube URL if provided
        if (youtubeUrl && !(0, youtubeValidator_1.isValidYoutubeUrl)(youtubeUrl)) {
            return res.status(400).json({ error: 'Invalid YouTube URL' });
        }
        // Verify ownership
        const existingDeck = await DeckService_1.DeckService.getDeckById(id, req.userId);
        if (!existingDeck) {
            return res.status(404).json({ error: 'Deck not found' });
        }
        const deck = await DeckService_1.DeckService.updateDeck(id, name, colors, archetypes, isPublic, description, youtubeUrl);
        res.json(deck);
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
// Delete deck
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        await DeckService_1.DeckService.deleteDeck(id, req.userId);
        res.json({ success: true });
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
// Add card to deck
router.post('/:id/cards', async (req, res) => {
    try {
        const { id } = req.params;
        const { cardId, quantity } = addCardSchema.parse(req.body);
        // Verify ownership
        const deck = await DeckService_1.DeckService.getDeckById(id, req.userId);
        if (!deck) {
            return res.status(404).json({ error: 'Deck not found' });
        }
        await DeckService_1.DeckService.addCardToDeck(id, cardId, quantity);
        // Return updated deck
        const updatedDeck = await DeckService_1.DeckService.getDeckById(id, req.userId);
        res.json(updatedDeck);
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
// Remove card from deck
router.delete('/:id/cards/:cardId', async (req, res) => {
    try {
        const { id, cardId } = req.params;
        const { quantity } = req.query;
        // Verify ownership
        const deck = await DeckService_1.DeckService.getDeckById(id, req.userId);
        if (!deck) {
            return res.status(404).json({ error: 'Deck not found' });
        }
        await DeckService_1.DeckService.removeCardFromDeck(id, cardId, quantity ? parseInt(quantity) : undefined);
        // Return updated deck
        const updatedDeck = await DeckService_1.DeckService.getDeckById(id, req.userId);
        res.json(updatedDeck);
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
// Move card to sideboard
router.post('/:id/cards/:cardId/move-to-sideboard', async (req, res) => {
    try {
        const { id, cardId } = req.params;
        const { quantity } = req.body;
        // Verify ownership
        const deck = await DeckService_1.DeckService.getDeckById(id, req.userId);
        if (!deck) {
            return res.status(404).json({ error: 'Deck not found' });
        }
        await DeckService_1.DeckService.moveCardToSideboard(id, cardId, quantity || 1);
        // Return updated deck
        const updatedDeck = await DeckService_1.DeckService.getDeckById(id, req.userId);
        res.json(updatedDeck);
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
// Move card from sideboard to main deck
router.post('/:id/cards/:cardId/move-to-deck', async (req, res) => {
    try {
        const { id, cardId } = req.params;
        const { quantity } = req.body;
        // Verify ownership
        const deck = await DeckService_1.DeckService.getDeckById(id, req.userId);
        if (!deck) {
            return res.status(404).json({ error: 'Deck not found' });
        }
        await DeckService_1.DeckService.moveCardToDeck(id, cardId, quantity || 1);
        // Return updated deck
        const updatedDeck = await DeckService_1.DeckService.getDeckById(id, req.userId);
        res.json(updatedDeck);
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
// Duplicate deck
router.post('/:id/duplicate', async (req, res) => {
    try {
        const { id } = req.params;
        const newDeck = await DeckService_1.DeckService.duplicateDeck(id, req.userId);
        res.status(201).json(newDeck);
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
// Validate deck
router.get('/:id/validate', async (req, res) => {
    try {
        const { id } = req.params;
        const deck = await DeckService_1.DeckService.getDeckById(id, req.userId);
        if (!deck) {
            return res.status(404).json({ error: 'Deck not found' });
        }
        const isValid = DeckValidator_1.DeckValidator.validateDeck(deck);
        const errors = DeckValidator_1.DeckValidator.getDeckValidationErrors(deck);
        res.json({ isValid, errors });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Toggle like on deck
router.post('/:id/like', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await DeckService_1.DeckService.toggleLike(id, req.userId);
        res.json(result);
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
// Get likes count for a deck
router.get('/:id/likes/count', async (req, res) => {
    try {
        const { id } = req.params;
        const count = await DeckService_1.DeckService.getLikesCount(id);
        res.json({ count });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
/**
 * GET /api/decks/:id/collection-stats
 * Get collection stats for a specific deck
 * Shows how many cards the user owns vs how many the deck requires
 */
router.get('/:id/collection-stats', async (req, res) => {
    try {
        if (!req.userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }
        const { id } = req.params;
        const stats = await DeckCollectionService_1.DeckCollectionService.getDeckCollectionStats(req.userId, id);
        res.json(stats);
    }
    catch (error) {
        if (error.message === 'Deck not found') {
            return res.status(404).json({ error: 'Deck not found' });
        }
        res.status(500).json({ error: error.message });
    }
});
exports.default = router;
//# sourceMappingURL=decks.routes.js.map