"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const database_1 = require("../config/database");
const TournamentService_1 = require("../services/tournament/TournamentService");
const TournamentMatchService_1 = require("../services/tournament/TournamentMatchService");
const TournamentMatchIncidentService_1 = require("../services/tournament/TournamentMatchIncidentService");
const TournamentStandingsService_1 = require("../services/tournament/TournamentStandingsService");
const TournamentHistoryService_1 = require("../services/tournament/TournamentHistoryService");
const auth_1 = require("../middleware/auth");
const userSanitizer_1 = require("../utils/userSanitizer");
const router = (0, express_1.Router)();
// Validation schemas
// Whitelist of allowed image hosting domains for security
const ALLOWED_IMAGE_DOMAINS = [
    'imgur.com',
    'i.imgur.com',
    'cdn.discordapp.com',
    'media.discordapp.net',
    'images.unsplash.com',
    'cloudinary.com',
    'res.cloudinary.com',
    'imagekit.io',
    'ik.imagekit.io',
    'githubusercontent.com',
    'placehold.co',
];
const imageUrlSchema = zod_1.z.string().url().refine((url) => {
    try {
        const urlObj = new URL(url);
        // Check if domain is in whitelist
        return ALLOWED_IMAGE_DOMAINS.some(domain => urlObj.hostname === domain || urlObj.hostname.endsWith(`.${domain}`));
    }
    catch {
        return false;
    }
}, {
    message: 'URL d\'image doit provenir d\'un service autorisé (imgur, Discord, Unsplash, Cloudinary, ImageKit, GitHub)',
});
const createTournamentSchema = zod_1.z.object({
    name: zod_1.z.string().min(1).max(100),
    startDate: zod_1.z.string().datetime(),
    endDate: zod_1.z.string().datetime().optional(),
    playType: zod_1.z.enum(['REMOTE', 'PHYSICAL']),
    location: zod_1.z.string().max(500).optional(),
    description: zod_1.z.string().max(5000).optional(),
    maxPlayers: zod_1.z.number().int().min(2).max(1000),
    entryFee: zod_1.z.number().min(0).optional(),
    format: zod_1.z.enum(['CORE', 'INFINITY']),
    proxiesAllowed: zod_1.z.boolean().optional().default(false),
    streamUrl: zod_1.z.string().url().optional(),
    isPublic: zod_1.z.boolean().optional().default(true),
    organizedBy: zod_1.z.string().max(100).optional(),
    timezone: zod_1.z.string().min(1).max(100),
    imageUrl: imageUrlSchema.optional().nullable(),
    tournamentOrganizerId: zod_1.z.string().optional(),
    headJudgeId: zod_1.z.string().optional(),
    structure: zod_1.z.enum(['SWISS', 'SINGLE_ELIMINATION', 'HYBRID']).optional().default('SWISS'),
    numberOfRounds: zod_1.z.number().int().min(1).max(15).optional(),
    matchFormat: zod_1.z.enum(['BO1', 'BO3', 'BO5']).optional().default('BO3'),
    roundDurationMinutes: zod_1.z.number().int().min(1).max(600).optional(),
    requireDeckRegistration: zod_1.z.boolean().optional().default(true),
    topCutSize: zod_1.z.number().int().min(4).max(64).optional().refine((n) => !n || (n & (n - 1)) === 0, { message: 'Top Cut size must be a power of 2 (4, 8, 16, 32, 64)' }),
    topCutMatchFormat: zod_1.z.enum(['BO1', 'BO3', 'BO5']).optional(),
    thirdPlaceMatch: zod_1.z.boolean().optional().default(true),
});
const updateTournamentSchema = zod_1.z.object({
    name: zod_1.z.string().min(1).max(100).optional(),
    startDate: zod_1.z.string().datetime().optional(),
    endDate: zod_1.z.string().datetime().optional().nullable(),
    playType: zod_1.z.enum(['REMOTE', 'PHYSICAL']).optional(),
    location: zod_1.z.string().max(500).optional().nullable(),
    description: zod_1.z.string().max(5000).optional().nullable(),
    maxPlayers: zod_1.z.number().int().min(2).max(1000).optional(),
    entryFee: zod_1.z.number().min(0).optional(),
    format: zod_1.z.enum(['CORE', 'INFINITY']).optional(),
    proxiesAllowed: zod_1.z.boolean().optional(),
    streamUrl: zod_1.z.string().url().optional().nullable(),
    isPublic: zod_1.z.boolean().optional(),
    organizedBy: zod_1.z.string().max(100).optional().nullable(),
    timezone: zod_1.z.string().min(1).max(100).optional(),
    imageUrl: imageUrlSchema.optional().nullable(),
    tournamentOrganizerId: zod_1.z.string().optional().nullable(),
    headJudgeId: zod_1.z.string().optional().nullable(),
    status: zod_1.z.enum(['DRAFT', 'PUBLISHED', 'ONGOING', 'COMPLETED', 'CANCELLED']).optional(),
    structure: zod_1.z.enum(['SWISS', 'SINGLE_ELIMINATION', 'HYBRID']).optional(),
    numberOfRounds: zod_1.z.number().int().min(1).max(15).optional().nullable(),
    matchFormat: zod_1.z.enum(['BO1', 'BO3', 'BO5']).optional(),
    roundDurationMinutes: zod_1.z.number().int().min(1).max(600).optional().nullable(),
    requireDeckRegistration: zod_1.z.boolean().optional(),
    topCutSize: zod_1.z.number().int().min(4).max(64).optional().nullable().refine((n) => !n || (n & (n - 1)) === 0, { message: 'Top Cut size must be a power of 2 (4, 8, 16, 32, 64)' }),
    topCutMatchFormat: zod_1.z.enum(['BO1', 'BO3', 'BO5']).optional().nullable(),
    thirdPlaceMatch: zod_1.z.boolean().optional(),
});
const registerParticipantSchema = zod_1.z.object({
    role: zod_1.z.enum(['PLAYER', 'JUDGE', 'STREAMER']),
    deckId: zod_1.z.string().optional(),
    streamUrl: zod_1.z.string().url().optional(),
    notes: zod_1.z.string().max(500).optional(),
});
// Public route: Get tournaments list with filters (with optional authentication)
router.get('/', auth_1.optionalAuthenticate, async (req, res) => {
    try {
        const { query, format, playType, status, location, limit, offset } = req.query;
        const result = await TournamentService_1.TournamentService.getTournaments({
            query: query,
            format: format,
            playType: playType,
            status: status,
            location: location,
            limit: limit ? parseInt(limit) : 20,
            offset: offset ? parseInt(offset) : 0,
            userId: req.user?.id,
        });
        res.json((0, userSanitizer_1.sanitizeNestedUsers)(result));
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Public route: Get tournament by ID (with optional authentication)
router.get('/:id', auth_1.optionalAuthenticate, async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user?.id;
        const tournament = await TournamentService_1.TournamentService.getTournamentById(id, userId);
        if (!tournament) {
            return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
        }
        res.json((0, userSanitizer_1.sanitizeNestedUsers)(tournament));
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Protected route: Create tournament
router.post('/', auth_1.authenticate, async (req, res) => {
    try {
        const validatedData = createTournamentSchema.parse(req.body);
        const userId = req.user.id;
        const tournament = await TournamentService_1.TournamentService.createTournament(userId, validatedData);
        res.status(201).json(tournament);
    }
    catch (error) {
        if (error.name === 'ZodError') {
            return res.status(400).json({ error: 'INVALID_DATA', details: error.errors });
        }
        res.status(500).json({ error: error.message });
    }
});
// Protected route: Update tournament (creator/TO only)
router.patch('/:id', auth_1.authenticate, async (req, res) => {
    try {
        const { id } = req.params;
        const validatedData = updateTournamentSchema.parse(req.body);
        const userId = req.user.id;
        const tournament = await TournamentService_1.TournamentService.updateTournament(id, userId, validatedData);
        res.json(tournament);
    }
    catch (error) {
        if (error.message === 'TOURNAMENT_NOT_FOUND') {
            return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
        }
        if (error.message === 'UNAUTHORIZED') {
            return res.status(403).json({ error: 'UNAUTHORIZED_TOURNAMENT_UPDATE' });
        }
        if (error.message === 'TOURNAMENT_ALREADY_STARTED') {
            return res.status(400).json({ error: 'TOURNAMENT_ALREADY_STARTED' });
        }
        if (error.message === 'MAX_PLAYERS_BELOW_APPROVED_COUNT') {
            return res.status(400).json({ error: 'MAX_PLAYERS_BELOW_APPROVED_COUNT' });
        }
        if (error.name === 'ZodError') {
            return res.status(400).json({ error: 'INVALID_DATA', details: error.errors });
        }
        res.status(500).json({ error: error.message });
    }
});
// Protected route: Delete tournament (creator only)
router.delete('/:id', auth_1.authenticate, async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        await TournamentService_1.TournamentService.deleteTournament(id, userId);
        res.json({ success: true });
    }
    catch (error) {
        if (error.message === 'TOURNAMENT_NOT_FOUND') {
            return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
        }
        if (error.message === 'UNAUTHORIZED') {
            return res.status(403).json({ error: 'UNAUTHORIZED_TOURNAMENT_DELETE' });
        }
        if (error.message === 'TOURNAMENT_ALREADY_STARTED') {
            return res.status(400).json({ error: 'TOURNAMENT_ALREADY_STARTED' });
        }
        res.status(500).json({ error: error.message });
    }
});
// Protected route: Register for tournament
router.post('/:id/register', auth_1.authenticate, async (req, res) => {
    try {
        const { id } = req.params;
        const validatedData = registerParticipantSchema.parse(req.body);
        const userId = req.user.id;
        const participant = await TournamentService_1.TournamentService.registerParticipant(id, userId, validatedData);
        res.status(201).json(participant);
    }
    catch (error) {
        if (error.message === 'TOURNAMENT_NOT_FOUND') {
            return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
        }
        if (error.message === 'TOURNAMENT_NOT_PUBLISHED') {
            return res.status(400).json({ error: 'TOURNAMENT_NOT_PUBLISHED' });
        }
        if (error.message === 'TOURNAMENT_FULL') {
            return res.status(400).json({ error: 'TOURNAMENT_FULL' });
        }
        if (error.message === 'ALREADY_REGISTERED') {
            return res.status(400).json({ error: 'ALREADY_REGISTERED' });
        }
        if (error.message === 'DECK_REQUIRED') {
            return res.status(400).json({ error: 'DECK_REQUIRED' });
        }
        if (error.message === 'DECK_NOT_FOUND') {
            return res.status(404).json({ error: 'DECK_NOT_FOUND' });
        }
        if (error.message === 'DECK_FORMAT_MISMATCH') {
            return res.status(400).json({ error: 'DECK_FORMAT_MISMATCH' });
        }
        if (error.message === 'STREAM_URL_REQUIRED') {
            return res.status(400).json({ error: 'STREAM_URL_REQUIRED' });
        }
        if (error.name === 'ZodError') {
            return res.status(400).json({ error: 'INVALID_DATA', details: error.errors });
        }
        res.status(500).json({ error: error.message });
    }
});
// Protected route: Withdraw from tournament
router.post('/:id/withdraw', auth_1.authenticate, async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        await TournamentService_1.TournamentService.withdrawParticipant(id, userId);
        res.json({ success: true });
    }
    catch (error) {
        if (error.message === 'TOURNAMENT_NOT_FOUND') {
            return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
        }
        if (error.message === 'NOT_REGISTERED') {
            return res.status(400).json({ error: 'NOT_REGISTERED' });
        }
        if (error.message === 'TOURNAMENT_ALREADY_STARTED') {
            return res.status(400).json({ error: 'TOURNAMENT_ALREADY_STARTED' });
        }
        res.status(500).json({ error: error.message });
    }
});
// Protected route: Start tournament (creator/TO only)
router.post('/:id/start', auth_1.authenticate, async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const tournament = await TournamentService_1.TournamentService.startTournament(id, userId);
        res.json(tournament);
    }
    catch (error) {
        if (error.message === 'TOURNAMENT_NOT_FOUND') {
            return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
        }
        if (error.message === 'UNAUTHORIZED') {
            return res.status(403).json({ error: 'UNAUTHORIZED_START_TOURNAMENT' });
        }
        if (error.message === 'TOURNAMENT_NOT_PUBLISHED') {
            return res.status(400).json({ error: 'TOURNAMENT_NOT_PUBLISHED' });
        }
        if (error.message === 'TOURNAMENT_ALREADY_STARTED') {
            return res.status(400).json({ error: 'TOURNAMENT_ALREADY_STARTED' });
        }
        res.status(500).json({ error: error.message });
    }
});
// Protected route: Cancel tournament start (revert to PUBLISHED)
router.post('/:id/cancel-start', auth_1.authenticate, async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const tournament = await TournamentService_1.TournamentService.cancelTournamentStart(id, userId);
        res.json(tournament);
    }
    catch (error) {
        if (error.message === 'TOURNAMENT_NOT_FOUND') {
            return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
        }
        if (error.message === 'UNAUTHORIZED') {
            return res.status(403).json({ error: 'UNAUTHORIZED' });
        }
        if (error.message === 'TOURNAMENT_NOT_ONGOING') {
            return res.status(400).json({ error: 'TOURNAMENT_NOT_ONGOING' });
        }
        if (error.message === 'CANNOT_CANCEL_START_WITH_ROUNDS') {
            return res.status(400).json({ error: 'CANNOT_CANCEL_START_WITH_ROUNDS' });
        }
        res.status(500).json({ error: error.message });
    }
});
// Protected route: Cancel tournament (creator only, ADMIN for ongoing)
router.post('/:id/cancel', auth_1.authenticate, async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const userRole = req.user.role;
        const tournament = await TournamentService_1.TournamentService.cancelTournament(id, userId, userRole);
        res.json(tournament);
    }
    catch (error) {
        if (error.message === 'TOURNAMENT_NOT_FOUND') {
            return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
        }
        if (error.message === 'UNAUTHORIZED') {
            return res.status(403).json({ error: 'UNAUTHORIZED_CANCEL_TOURNAMENT' });
        }
        if (error.message === 'TOURNAMENT_ALREADY_COMPLETED') {
            return res.status(400).json({ error: 'TOURNAMENT_ALREADY_COMPLETED' });
        }
        if (error.message === 'ONLY_ADMIN_CAN_CANCEL_ONGOING') {
            return res.status(403).json({ error: 'ONLY_ADMIN_CAN_CANCEL_ONGOING_TOURNAMENT' });
        }
        res.status(500).json({ error: error.message });
    }
});
// Protected route: Get tournament participants (creator/TO/Head Judge only)
router.get('/:id/participants', auth_1.authenticate, async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const participants = await TournamentService_1.TournamentService.getParticipants(id, userId);
        res.json((0, userSanitizer_1.sanitizeNestedUsers)(participants));
    }
    catch (error) {
        if (error.message === 'TOURNAMENT_NOT_FOUND') {
            return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
        }
        if (error.message === 'UNAUTHORIZED') {
            return res.status(403).json({ error: 'UNAUTHORIZED_VIEW_PARTICIPANTS' });
        }
        res.status(500).json({ error: error.message });
    }
});
// Protected route: Approve participant (creator/TO only)
router.post('/:id/participants/:participantId/approve', auth_1.authenticate, async (req, res) => {
    try {
        const { id, participantId } = req.params;
        const { overwriteStreamUrl } = req.body;
        const userId = req.user.id;
        const participant = await TournamentService_1.TournamentService.approveParticipant(id, participantId, userId, overwriteStreamUrl);
        res.json(participant);
    }
    catch (error) {
        if (error.message === 'TOURNAMENT_NOT_FOUND') {
            return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
        }
        if (error.message === 'UNAUTHORIZED') {
            return res.status(403).json({ error: 'UNAUTHORIZED_APPROVE_PARTICIPANT' });
        }
        if (error.message === 'PARTICIPANT_NOT_FOUND') {
            return res.status(404).json({ error: 'PARTICIPANT_NOT_FOUND' });
        }
        if (error.message === 'PARTICIPANT_NOT_PENDING') {
            return res.status(400).json({ error: 'PARTICIPANT_NOT_PENDING' });
        }
        if (error.message === 'TOURNAMENT_FULL') {
            return res.status(400).json({ error: 'TOURNAMENT_FULL' });
        }
        res.status(500).json({ error: error.message });
    }
});
// Protected route: Reject participant (creator/TO only)
router.post('/:id/participants/:participantId/reject', auth_1.authenticate, async (req, res) => {
    try {
        const { id, participantId } = req.params;
        const userId = req.user.id;
        const participant = await TournamentService_1.TournamentService.rejectParticipant(id, participantId, userId);
        res.json(participant);
    }
    catch (error) {
        if (error.message === 'TOURNAMENT_NOT_FOUND') {
            return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
        }
        if (error.message === 'UNAUTHORIZED') {
            return res.status(403).json({ error: 'UNAUTHORIZED_REJECT_PARTICIPANT' });
        }
        if (error.message === 'PARTICIPANT_NOT_FOUND') {
            return res.status(404).json({ error: 'PARTICIPANT_NOT_FOUND' });
        }
        if (error.message === 'PARTICIPANT_NOT_PENDING') {
            return res.status(400).json({ error: 'PARTICIPANT_NOT_PENDING' });
        }
        res.status(500).json({ error: error.message });
    }
});
// Protected route: Waitlist participant (creator/TO/ADMIN only, PUBLISHED tournaments only)
router.post('/:id/participants/:participantId/waitlist', auth_1.authenticate, async (req, res) => {
    try {
        const { id, participantId } = req.params;
        const userId = req.user.id;
        const participant = await TournamentService_1.TournamentService.waitlistParticipant(id, participantId, userId);
        res.json(participant);
    }
    catch (error) {
        if (error.message === 'TOURNAMENT_NOT_FOUND') {
            return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
        }
        if (error.message === 'TOURNAMENT_NOT_PUBLISHED') {
            return res.status(400).json({ error: 'TOURNAMENT_NOT_PUBLISHED' });
        }
        if (error.message === 'UNAUTHORIZED') {
            return res.status(403).json({ error: 'UNAUTHORIZED_WAITLIST_PARTICIPANT' });
        }
        if (error.message === 'PARTICIPANT_NOT_FOUND') {
            return res.status(404).json({ error: 'PARTICIPANT_NOT_FOUND' });
        }
        if (error.message === 'ONLY_PLAYERS_CAN_BE_WAITLISTED') {
            return res.status(400).json({ error: 'ONLY_PLAYERS_CAN_BE_WAITLISTED' });
        }
        if (error.message === 'PARTICIPANT_NOT_APPROVED') {
            return res.status(400).json({ error: 'PARTICIPANT_NOT_APPROVED' });
        }
        res.status(500).json({ error: error.message });
    }
});
// Protected route: Remove participant (creator/TO only)
router.delete('/:id/participants/:participantId', auth_1.authenticate, async (req, res) => {
    try {
        const { id, participantId } = req.params;
        const userId = req.user.id;
        await TournamentService_1.TournamentService.removeParticipant(id, participantId, userId);
        res.json({ success: true });
    }
    catch (error) {
        if (error.message === 'TOURNAMENT_NOT_FOUND') {
            return res.status(404).json({ error: 'TOURNAMENT_NOT_FOUND' });
        }
        if (error.message === 'UNAUTHORIZED') {
            return res.status(403).json({ error: 'UNAUTHORIZED_REMOVE_PARTICIPANT' });
        }
        if (error.message === 'PARTICIPANT_NOT_FOUND') {
            return res.status(404).json({ error: 'PARTICIPANT_NOT_FOUND' });
        }
        res.status(500).json({ error: error.message });
    }
});
// ============================================
// TOURNAMENT MATCH SYSTEM ROUTES
// ============================================
// Générer une nouvelle ronde
router.post('/:id/rounds', auth_1.authenticate, async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.userId;
        const round = await TournamentMatchService_1.TournamentMatchService.generateRound(id, userId);
        res.status(201).json(round);
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
// Démarrer le Top Cut (mode Hybride uniquement)
router.post('/:id/start-top-cut', auth_1.authenticate, async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.userId;
        const result = await TournamentMatchService_1.TournamentMatchService.startTopCut(id, userId);
        res.status(200).json(result);
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
// Terminer un tournoi
router.post('/:id/complete', auth_1.authenticate, async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.userId;
        const result = await TournamentMatchService_1.TournamentMatchService.completeTournament(id, userId);
        res.status(200).json(result);
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
// Récupérer toutes les rondes d'un tournoi
router.get('/:id/rounds', async (req, res) => {
    try {
        const { id } = req.params;
        const rounds = await TournamentService_1.TournamentService.getRounds(id);
        res.json((0, userSanitizer_1.sanitizeNestedUsers)(rounds));
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Récupérer une ronde spécifique avec ses matchs
router.get('/:id/rounds/:roundId', async (req, res) => {
    try {
        const { roundId } = req.params;
        const round = await TournamentService_1.TournamentService.getRoundWithMatches(roundId);
        res.json(round);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Publier une ronde
router.post('/:id/rounds/:roundId/publish', auth_1.authenticate, async (req, res) => {
    try {
        const { id, roundId } = req.params;
        const userId = req.userId;
        await TournamentMatchService_1.TournamentMatchService.publishRound(roundId, id, userId);
        res.json({ success: true });
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
// Supprimer une ronde (seulement si non publiée)
router.delete('/:id/rounds/:roundId', auth_1.authenticate, async (req, res) => {
    try {
        const { id, roundId } = req.params;
        const userId = req.userId;
        await TournamentMatchService_1.TournamentMatchService.deleteRound(roundId, id, userId);
        res.json({ success: true });
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
// Récupérer tous les matchs d'un tournoi
router.get('/:id/matches', async (req, res) => {
    try {
        const { id } = req.params;
        const { roundId } = req.query;
        const matches = await TournamentService_1.TournamentService.getMatches(id, roundId);
        res.json((0, userSanitizer_1.sanitizeNestedUsers)(matches));
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Éditer un match (avant publication)
router.patch('/:id/matches/:matchId', auth_1.authenticate, async (req, res) => {
    try {
        const { matchId } = req.params;
        const userId = req.userId;
        const { player1Id, player2Id, tableNumber } = req.body;
        await TournamentMatchService_1.TournamentMatchService.editMatch(matchId, userId, {
            player1Id,
            player2Id,
            tableNumber,
        });
        res.json({ success: true });
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
// Reporter un résultat de match
const reportResultSchema = zod_1.z.object({
    resultType: zod_1.z.enum(['WIN_1_0', 'WIN_2_0', 'WIN_2_1', 'WIN_3_0', 'WIN_3_1', 'WIN_3_2', 'DRAW', 'BYE', 'WIN_BY_FORFEIT']),
    winnerId: zod_1.z.string().optional().nullable(),
});
router.post('/:id/matches/:matchId/result', auth_1.authenticate, async (req, res) => {
    try {
        const { matchId } = req.params;
        const userId = req.userId;
        const { resultType, winnerId } = reportResultSchema.parse(req.body);
        await TournamentMatchService_1.TournamentMatchService.reportResult(matchId, userId, resultType, winnerId);
        res.json({ success: true });
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
// Override un résultat (arbitres)
const overrideResultSchema = zod_1.z.object({
    resultType: zod_1.z.enum(['WIN_1_0', 'WIN_2_0', 'WIN_2_1', 'WIN_3_0', 'WIN_3_1', 'WIN_3_2', 'DRAW', 'BYE', 'WIN_BY_FORFEIT']),
    winnerId: zod_1.z.string().nullable(),
    reason: zod_1.z.string().optional(),
});
router.post('/:id/matches/:matchId/override', auth_1.authenticate, async (req, res) => {
    try {
        const { matchId } = req.params;
        const userId = req.userId;
        const { resultType, winnerId, reason } = overrideResultSchema.parse(req.body);
        await TournamentMatchService_1.TournamentMatchService.overrideResult(matchId, userId, resultType, winnerId, reason);
        res.json({ success: true });
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
// ============================================
// MATCH INCIDENTS
// ============================================
const createIncidentSchema = zod_1.z.object({
    message: zod_1.z.string().min(1).max(500),
});
// Créer un incident pour un match (joueur uniquement)
router.post('/:id/matches/:matchId/incidents', auth_1.authenticate, async (req, res) => {
    try {
        const { id, matchId } = req.params;
        const userId = req.userId;
        const { message } = createIncidentSchema.parse(req.body);
        const incident = await TournamentMatchIncidentService_1.TournamentMatchIncidentService.createIncident(id, matchId, userId, message);
        res.json(incident);
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
// Récupérer les incidents d'un match (admin/arbitre uniquement)
router.get('/:id/matches/:matchId/incidents', auth_1.authenticate, async (req, res) => {
    try {
        const { id, matchId } = req.params;
        const userId = req.userId;
        const incidents = await TournamentMatchIncidentService_1.TournamentMatchIncidentService.getMatchIncidents(id, matchId, userId);
        res.json((0, userSanitizer_1.sanitizeNestedUsers)(incidents));
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
// Résoudre tous les incidents d'un match (admin/arbitre uniquement)
router.post('/:id/matches/:matchId/incidents/resolve', auth_1.authenticate, async (req, res) => {
    try {
        const { id, matchId } = req.params;
        const userId = req.userId;
        await TournamentMatchIncidentService_1.TournamentMatchIncidentService.resolveMatchIncidents(id, matchId, userId);
        res.json({ success: true });
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
// Récupérer tous les incidents non résolus d'un tournoi (admin/arbitre uniquement)
router.get('/:id/incidents', auth_1.authenticate, async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.userId;
        const incidents = await TournamentMatchIncidentService_1.TournamentMatchIncidentService.getTournamentIncidents(id, userId);
        res.json((0, userSanitizer_1.sanitizeNestedUsers)(incidents));
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
// Récupérer les IDs des matchs avec incidents pour un joueur
router.get('/:id/my-incidents', auth_1.authenticate, async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.userId;
        // Get all unresolved incidents for matches where user is a player
        const incidents = await database_1.prisma.tournamentMatchIncident.findMany({
            where: {
                match: {
                    tournamentId: id,
                    OR: [
                        { player1Id: userId },
                        { player2Id: userId }
                    ]
                },
                resolved: false
            },
            select: {
                matchId: true
            }
        });
        // Return array of match IDs with incidents
        const matchIds = [...new Set(incidents.map(i => i.matchId))];
        res.json(matchIds);
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
// Récupérer le classement d'un tournoi
router.get('/:id/standings', async (req, res) => {
    try {
        const { id } = req.params;
        // Get tournament status
        const tournament = await database_1.prisma.tournament.findUnique({
            where: { id },
            select: { status: true },
        });
        if (!tournament) {
            return res.status(404).json({ error: 'Tournament not found' });
        }
        const standings = await TournamentStandingsService_1.TournamentStandingsService.getStandings(id);
        // If tournament is not completed, remove tournamentDeck to prevent cheating
        if (tournament.status !== 'COMPLETED') {
            const sanitizedStandings = standings.map(standing => ({
                ...standing,
                participant: standing.participant ? {
                    ...standing.participant,
                    tournamentDeck: undefined,
                } : standing.participant,
            }));
            return res.json((0, userSanitizer_1.sanitizeNestedUsers)(sanitizedStandings));
        }
        res.json((0, userSanitizer_1.sanitizeNestedUsers)(standings));
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Drop un joueur
router.post('/:id/players/:participantId/drop', auth_1.authenticate, async (req, res) => {
    try {
        const { id, participantId } = req.params;
        const userId = req.userId;
        await TournamentMatchService_1.TournamentMatchService.dropPlayer(id, participantId, userId);
        res.json({ success: true });
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
// Récupérer l'historique d'un tournoi
router.get('/:id/history', async (req, res) => {
    try {
        const { id } = req.params;
        const history = await TournamentHistoryService_1.TournamentHistoryService.getHistory(id);
        res.json((0, userSanitizer_1.sanitizeNestedUsers)(history));
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
exports.default = router;
//# sourceMappingURL=tournaments.routes.js.map