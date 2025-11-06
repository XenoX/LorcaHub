"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const AuthService_1 = require("../services/auth/AuthService");
const DiscordOAuthService_1 = require("../services/auth/DiscordOAuthService");
const auth_1 = require("../middleware/auth");
const env_1 = require("../config/env");
const userSanitizer_1 = require("../utils/userSanitizer");
const router = (0, express_1.Router)();
// Validation schemas
const registerSchema = zod_1.z.object({
    username: zod_1.z.string().min(3).max(20),
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(6),
});
const loginSchema = zod_1.z.object({
    usernameOrEmail: zod_1.z.string(),
    password: zod_1.z.string(),
});
const updateUsernameSchema = zod_1.z.object({
    username: zod_1.z.string().min(3).max(20).nullable(),
});
const updateLanguageSchema = zod_1.z.object({
    language: zod_1.z.enum(['en', 'fr', 'de', 'it']),
});
const toggleCollectionVisibilitySchema = zod_1.z.object({
    isPublic: zod_1.z.boolean(),
});
// Register
router.post('/register', async (req, res) => {
    try {
        const { username, email, password } = registerSchema.parse(req.body);
        const result = await AuthService_1.AuthService.register(username, email, password);
        // Sanitize user object (remove email) but keep token
        res.status(201).json({
            token: result.token,
            user: (0, userSanitizer_1.sanitizeUser)(result.user),
        });
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
// Login
router.post('/login', async (req, res) => {
    try {
        const { usernameOrEmail, password } = loginSchema.parse(req.body);
        const result = await AuthService_1.AuthService.login(usernameOrEmail, password);
        // Sanitize user object (remove email) but keep token
        res.json({
            token: result.token,
            user: (0, userSanitizer_1.sanitizeUser)(result.user),
        });
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
// Get current user
router.get('/me', auth_1.authenticate, async (req, res) => {
    try {
        if (!req.userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }
        const user = await AuthService_1.AuthService.getUserById(req.userId);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json(user);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Update username
router.patch('/username', auth_1.authenticate, async (req, res) => {
    try {
        if (!req.userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }
        const { username } = updateUsernameSchema.parse(req.body);
        const user = await AuthService_1.AuthService.updateUsername(req.userId, username);
        res.json(user);
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
// Update preferred language
router.patch('/language', auth_1.authenticate, async (req, res) => {
    try {
        if (!req.userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }
        const { language } = updateLanguageSchema.parse(req.body);
        const user = await AuthService_1.AuthService.updatePreferredLanguage(req.userId, language);
        res.json(user);
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
// Toggle collection visibility
router.patch('/collection-visibility', auth_1.authenticate, async (req, res) => {
    try {
        if (!req.userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }
        const { isPublic } = toggleCollectionVisibilitySchema.parse(req.body);
        const user = await AuthService_1.AuthService.toggleCollectionVisibility(req.userId, isPublic);
        res.json(user);
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
// ============================================
// DISCORD OAUTH2 ROUTES
// ============================================
// Initier la connexion Discord (redirige vers Discord)
router.get('/discord', (req, res) => {
    try {
        // Générer un state pour la protection CSRF
        const state = DiscordOAuthService_1.DiscordOAuthService.generateState();
        // Stocker le state en session ou cookie (ici on utilise un cookie)
        res.cookie('oauth_state', state, {
            httpOnly: true,
            secure: env_1.env.NODE_ENV === 'production',
            maxAge: 10 * 60 * 1000, // 10 minutes
            sameSite: 'lax',
        });
        // Générer l'URL d'autorisation Discord
        const authUrl = DiscordOAuthService_1.DiscordOAuthService.getAuthorizationUrl(state);
        // Rediriger vers Discord
        res.redirect(authUrl);
    }
    catch (error) {
        console.error('Error initiating Discord OAuth:', error);
        res.status(500).json({ error: 'Failed to initiate Discord authentication' });
    }
});
// Callback Discord (reçoit le code et finalise l'authentification)
router.get('/discord/callback', async (req, res) => {
    try {
        const { code, state } = req.query;
        // Vérifier que le code et le state sont présents
        if (!code || !state || typeof code !== 'string' || typeof state !== 'string') {
            return res.redirect(`${env_1.env.FRONTEND_URL}/login?error=missing_parameters`);
        }
        // Vérifier le state CSRF
        const storedState = req.cookies.oauth_state;
        if (!storedState || storedState !== state) {
            return res.redirect(`${env_1.env.FRONTEND_URL}/login?error=invalid_state`);
        }
        // Supprimer le cookie state
        res.clearCookie('oauth_state');
        // Échanger le code contre les infos utilisateur Discord
        const discordUserInfo = await DiscordOAuthService_1.DiscordOAuthService.handleCallback(code);
        // Connexion ou inscription avec Discord
        const result = await AuthService_1.AuthService.loginOrRegisterWithDiscord(discordUserInfo);
        // Rediriger vers le frontend avec le token JWT
        res.redirect(`${env_1.env.FRONTEND_URL}/auth/callback?token=${result.token}`);
    }
    catch (error) {
        console.error('Error in Discord callback:', error);
        res.redirect(`${env_1.env.FRONTEND_URL}/login?error=authentication_failed`);
    }
});
// ============================================
// DEVELOPMENT ONLY ROUTES
// ============================================
// Get all users (development only)
router.get('/dev-users', async (req, res) => {
    try {
        // Only allow in development
        if (env_1.env.NODE_ENV !== 'development') {
            return res.status(403).json({ error: 'This endpoint is only available in development mode' });
        }
        const users = await AuthService_1.AuthService.getAllUsers();
        // Sanitize all users
        res.json(users.map(u => (0, userSanitizer_1.sanitizeUser)(u)));
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
// Impersonate a user (development only)
router.post('/dev-impersonate', async (req, res) => {
    try {
        // Only allow in development
        if (env_1.env.NODE_ENV !== 'development') {
            return res.status(403).json({ error: 'This endpoint is only available in development mode' });
        }
        const { identifier } = req.body;
        if (!identifier || typeof identifier !== 'string') {
            return res.status(400).json({ error: 'identifier is required (userId, email, username, or discordUsername)' });
        }
        const result = await AuthService_1.AuthService.impersonateUser(identifier);
        // Sanitize user object but keep token
        res.json({
            token: result.token,
            user: (0, userSanitizer_1.sanitizeUser)(result.user),
        });
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
exports.default = router;
//# sourceMappingURL=auth.routes.js.map