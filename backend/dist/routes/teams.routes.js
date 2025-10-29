"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const TeamService_1 = require("../services/team/TeamService");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Validation schemas
const createTeamSchema = zod_1.z.object({
    name: zod_1.z.string().min(1).max(50),
    tag: zod_1.z.string().min(1).max(4).toUpperCase(),
    shortDescription: zod_1.z.string().max(100).optional(),
    description: zod_1.z.string().max(1000).optional(),
    location: zod_1.z.string().max(200).optional(),
    locationLat: zod_1.z.number().min(-90).max(90).optional(),
    locationLng: zod_1.z.number().min(-180).max(180).optional(),
    isRecruiting: zod_1.z.boolean().optional().default(true),
});
const updateTeamSchema = zod_1.z.object({
    name: zod_1.z.string().min(1).max(50).optional(),
    tag: zod_1.z.string().min(1).max(4).toUpperCase().optional(),
    shortDescription: zod_1.z.string().max(100).optional(),
    description: zod_1.z.string().max(1000).optional(),
    location: zod_1.z.string().max(200).optional(),
    locationLat: zod_1.z.number().min(-90).max(90).optional(),
    locationLng: zod_1.z.number().min(-180).max(180).optional(),
    isRecruiting: zod_1.z.boolean().optional(),
});
const applyToTeamSchema = zod_1.z.object({
    message: zod_1.z.string().max(500).optional(),
});
const createInviteSchema = zod_1.z.object({
    expiresAt: zod_1.z.string().datetime().optional(),
});
// Public route: Get teams list with filters
router.get('/', async (req, res) => {
    try {
        const { query, isRecruiting, location, radius, limit, offset } = req.query;
        const result = await TeamService_1.TeamService.getTeams({
            query: query,
            isRecruiting: isRecruiting === 'true' ? true : isRecruiting === 'false' ? false : undefined,
            location: location,
            radius: radius ? parseInt(radius) : undefined,
            limit: limit ? parseInt(limit) : 20,
            offset: offset ? parseInt(offset) : 0,
        });
        res.json(result);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Public route: Get team by ID (with optional authentication)
router.get('/:id', auth_1.optionalAuthenticate, async (req, res) => {
    try {
        const { id } = req.params;
        // Get userId from token if present (optional authentication)
        const userId = req.user?.id;
        const team = await TeamService_1.TeamService.getTeamById(id, userId);
        if (!team) {
            return res.status(404).json({ error: 'Team not found' });
        }
        res.json(team);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Protected route: Create team
router.post('/', auth_1.authenticate, async (req, res) => {
    try {
        const validatedData = createTeamSchema.parse(req.body);
        const userId = req.user.id;
        const team = await TeamService_1.TeamService.createTeam(userId, validatedData);
        res.status(201).json(team);
    }
    catch (error) {
        if (error.message === 'USER_ALREADY_HAS_TEAM') {
            return res.status(400).json({ error: 'USER_ALREADY_HAS_TEAM' });
        }
        if (error.message === 'TAG_TOO_LONG') {
            return res.status(400).json({ error: 'TAG_TOO_LONG' });
        }
        if (error.name === 'ZodError') {
            return res.status(400).json({ error: 'INVALID_DATA', details: error.errors });
        }
        res.status(500).json({ error: error.message });
    }
});
// Protected route: Update team (creator only)
router.patch('/:id', auth_1.authenticate, async (req, res) => {
    try {
        const { id } = req.params;
        const validatedData = updateTeamSchema.parse(req.body);
        const userId = req.user.id;
        const team = await TeamService_1.TeamService.updateTeam(id, userId, validatedData);
        res.json(team);
    }
    catch (error) {
        if (error.message === 'TEAM_NOT_FOUND') {
            return res.status(404).json({ error: 'TEAM_NOT_FOUND' });
        }
        if (error.message === 'UNAUTHORIZED') {
            return res.status(403).json({ error: 'UNAUTHORIZED_TEAM_UPDATE' });
        }
        if (error.name === 'ZodError') {
            return res.status(400).json({ error: 'INVALID_DATA', details: error.errors });
        }
        res.status(500).json({ error: error.message });
    }
});
// Protected route: Delete team (creator only)
router.delete('/:id', auth_1.authenticate, async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        await TeamService_1.TeamService.deleteTeam(id, userId);
        res.json({ success: true });
    }
    catch (error) {
        if (error.message === 'TEAM_NOT_FOUND') {
            return res.status(404).json({ error: 'TEAM_NOT_FOUND' });
        }
        if (error.message === 'UNAUTHORIZED') {
            return res.status(403).json({ error: 'UNAUTHORIZED_TEAM_DELETE' });
        }
        res.status(500).json({ error: error.message });
    }
});
// Protected route: Apply to team
router.post('/:id/apply', auth_1.authenticate, async (req, res) => {
    try {
        const { id } = req.params;
        const validatedData = applyToTeamSchema.parse(req.body);
        const userId = req.user.id;
        const application = await TeamService_1.TeamService.applyToTeam(id, userId, validatedData.message);
        res.status(201).json(application);
    }
    catch (error) {
        if (error.message === 'TEAM_NOT_FOUND') {
            return res.status(404).json({ error: 'TEAM_NOT_FOUND' });
        }
        if (error.message === 'TEAM_NOT_RECRUITING') {
            return res.status(400).json({ error: 'TEAM_NOT_RECRUITING' });
        }
        if (error.message === 'ALREADY_MEMBER') {
            return res.status(400).json({ error: 'ALREADY_MEMBER' });
        }
        if (error.message === 'APPLICATION_COOLDOWN') {
            return res.status(400).json({ error: 'APPLICATION_COOLDOWN' });
        }
        if (error.name === 'ZodError') {
            return res.status(400).json({ error: 'INVALID_DATA', details: error.errors });
        }
        res.status(500).json({ error: error.message });
    }
});
// Protected route: Get team applications (creator only)
router.get('/:id/applications', auth_1.authenticate, async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const applications = await TeamService_1.TeamService.getTeamApplications(id, userId);
        res.json(applications);
    }
    catch (error) {
        if (error.message === 'TEAM_NOT_FOUND') {
            return res.status(404).json({ error: 'TEAM_NOT_FOUND' });
        }
        if (error.message === 'UNAUTHORIZED') {
            return res.status(403).json({ error: 'UNAUTHORIZED_VIEW_APPLICATIONS' });
        }
        res.status(500).json({ error: error.message });
    }
});
// Protected route: Accept application (creator only)
router.post('/:id/applications/:applicationId/accept', auth_1.authenticate, async (req, res) => {
    try {
        const { id, applicationId } = req.params;
        const userId = req.user.id;
        const result = await TeamService_1.TeamService.acceptApplication(id, applicationId, userId);
        res.json(result);
    }
    catch (error) {
        if (error.message === 'TEAM_NOT_FOUND') {
            return res.status(404).json({ error: 'TEAM_NOT_FOUND' });
        }
        if (error.message === 'UNAUTHORIZED') {
            return res.status(403).json({ error: 'UNAUTHORIZED_ACCEPT_APPLICATION' });
        }
        if (error.message === 'APPLICATION_NOT_FOUND') {
            return res.status(404).json({ error: 'APPLICATION_NOT_FOUND' });
        }
        if (error.message === 'APPLICATION_NOT_PENDING') {
            return res.status(400).json({ error: 'APPLICATION_NOT_PENDING' });
        }
        res.status(500).json({ error: error.message });
    }
});
// Protected route: Reject application (creator only)
router.post('/:id/applications/:applicationId/reject', auth_1.authenticate, async (req, res) => {
    try {
        const { id, applicationId } = req.params;
        const userId = req.user.id;
        const result = await TeamService_1.TeamService.rejectApplication(id, applicationId, userId);
        res.json(result);
    }
    catch (error) {
        if (error.message === 'TEAM_NOT_FOUND') {
            return res.status(404).json({ error: 'TEAM_NOT_FOUND' });
        }
        if (error.message === 'UNAUTHORIZED') {
            return res.status(403).json({ error: 'UNAUTHORIZED_REJECT_APPLICATION' });
        }
        if (error.message === 'APPLICATION_NOT_FOUND') {
            return res.status(404).json({ error: 'APPLICATION_NOT_FOUND' });
        }
        if (error.message === 'APPLICATION_NOT_PENDING') {
            return res.status(400).json({ error: 'APPLICATION_NOT_PENDING' });
        }
        res.status(500).json({ error: error.message });
    }
});
// Protected route: Remove member (creator only)
router.delete('/:id/members/:memberId', auth_1.authenticate, async (req, res) => {
    try {
        const { id, memberId } = req.params;
        const userId = req.user.id;
        await TeamService_1.TeamService.removeMember(id, memberId, userId);
        res.json({ success: true });
    }
    catch (error) {
        if (error.message === 'TEAM_NOT_FOUND') {
            return res.status(404).json({ error: 'TEAM_NOT_FOUND' });
        }
        if (error.message === 'UNAUTHORIZED') {
            return res.status(403).json({ error: 'UNAUTHORIZED_REMOVE_MEMBER' });
        }
        if (error.message === 'MEMBER_NOT_FOUND') {
            return res.status(404).json({ error: 'MEMBER_NOT_FOUND' });
        }
        if (error.message === 'CANNOT_REMOVE_CREATOR') {
            return res.status(400).json({ error: 'CANNOT_REMOVE_CREATOR' });
        }
        res.status(500).json({ error: error.message });
    }
});
// Protected route: Leave team
router.post('/:id/leave', auth_1.authenticate, async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        await TeamService_1.TeamService.leaveTeam(id, userId);
        res.json({ success: true });
    }
    catch (error) {
        if (error.message === 'NOT_A_MEMBER') {
            return res.status(400).json({ error: 'NOT_A_MEMBER' });
        }
        if (error.message === 'CREATOR_CANNOT_LEAVE') {
            return res.status(400).json({ error: 'CREATOR_CANNOT_LEAVE' });
        }
        if (error.message === 'LEAVE_COOLDOWN') {
            return res.status(400).json({ error: 'LEAVE_COOLDOWN' });
        }
        res.status(500).json({ error: error.message });
    }
});
// Protected route: Get existing invite (creator only)
router.get('/:id/invites', auth_1.authenticate, async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const invite = await TeamService_1.TeamService.getTeamInvite(id, userId);
        if (!invite) {
            return res.status(404).json({ error: 'NO_INVITE_FOUND' });
        }
        res.json(invite);
    }
    catch (error) {
        if (error.message === 'TEAM_NOT_FOUND') {
            return res.status(404).json({ error: 'TEAM_NOT_FOUND' });
        }
        if (error.message === 'UNAUTHORIZED') {
            return res.status(403).json({ error: 'UNAUTHORIZED_VIEW_INVITE' });
        }
        res.status(500).json({ error: error.message });
    }
});
// Protected route: Create invite (creator only)
router.post('/:id/invites', auth_1.authenticate, async (req, res) => {
    try {
        const { id } = req.params;
        const validatedData = createInviteSchema.parse(req.body);
        const userId = req.user.id;
        const invite = await TeamService_1.TeamService.createInvite(id, userId, validatedData.expiresAt ? new Date(validatedData.expiresAt) : undefined);
        res.status(201).json(invite);
    }
    catch (error) {
        if (error.message === 'TEAM_NOT_FOUND') {
            return res.status(404).json({ error: 'TEAM_NOT_FOUND' });
        }
        if (error.message === 'UNAUTHORIZED') {
            return res.status(403).json({ error: 'UNAUTHORIZED_CREATE_INVITE' });
        }
        if (error.name === 'ZodError') {
            return res.status(400).json({ error: 'INVALID_DATA', details: error.errors });
        }
        res.status(500).json({ error: error.message });
    }
});
// Public route: Get invite information (with optional authentication)
router.get('/invites/:code', auth_1.optionalAuthenticate, async (req, res) => {
    try {
        const { code } = req.params;
        const userId = req.user?.id;
        const inviteInfo = await TeamService_1.TeamService.getInviteInfo(code, userId);
        res.json(inviteInfo);
    }
    catch (error) {
        if (error.message === 'INVITE_NOT_FOUND') {
            return res.status(404).json({ error: 'INVITE_NOT_FOUND' });
        }
        if (error.message === 'INVITE_EXPIRED') {
            return res.status(400).json({ error: 'INVITE_EXPIRED' });
        }
        res.status(500).json({ error: error.message });
    }
});
// Protected route: Join via invite
router.post('/invites/:code/join', auth_1.authenticate, async (req, res) => {
    try {
        const { code } = req.params;
        const userId = req.user.id;
        const member = await TeamService_1.TeamService.joinViaInvite(code, userId);
        res.json(member);
    }
    catch (error) {
        if (error.message === 'INVITE_NOT_FOUND') {
            return res.status(404).json({ error: 'INVITE_NOT_FOUND' });
        }
        if (error.message === 'INVITE_EXPIRED') {
            return res.status(400).json({ error: 'INVITE_EXPIRED' });
        }
        if (error.message === 'ALREADY_MEMBER') {
            return res.status(400).json({ error: 'ALREADY_MEMBER' });
        }
        res.status(500).json({ error: error.message });
    }
});
// Protected route: Get user's teams
router.get('/user/me', auth_1.authenticate, async (req, res) => {
    try {
        const userId = req.user.id;
        const teams = await TeamService_1.TeamService.getUserTeams(userId);
        res.json(teams);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Public route: Get user's teams by user ID
router.get('/user/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        const teams = await TeamService_1.TeamService.getUserTeams(userId);
        res.json(teams);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
exports.default = router;
//# sourceMappingURL=teams.routes.js.map