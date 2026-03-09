import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { AuthService } from '../services/auth/AuthService';
import { DiscordOAuthService } from '../services/auth/DiscordOAuthService';
import { authenticate, AuthRequest } from '../middleware/auth';
import { env } from '../config/env';
import { sanitizeUser } from '../utils/userSanitizer';
import { prisma } from '../config/database';

const router = Router();

// Validation schemas
const registerSchema = z.object({
  username: z.string().min(3).max(20),
  email: z.string().email(),
  password: z.string().min(8),
});

const loginSchema = z.object({
  usernameOrEmail: z.string(),
  password: z.string(),
});

const updateUsernameSchema = z.object({
  username: z.string().min(3).max(20).nullable(),
});

const updateLanguageSchema = z.object({
  language: z.enum(['en', 'fr', 'de', 'it', 'es']),
});

const updateCurrencySchema = z.object({
  currency: z.enum(['EUR', 'USD', 'GBP']),
});

const toggleCollectionVisibilitySchema = z.object({
  isPublic: z.boolean(),
});

// Register
router.post('/register', async (req: Request, res: Response) => {
  try {
    const { username, email, password } = registerSchema.parse(req.body);

    const result = await AuthService.register(username, email, password);

    // Sanitize user object (remove email) but keep token
    res.status(201).json({
      token: result.token,
      user: sanitizeUser(result.user),
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Login
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { usernameOrEmail, password } = loginSchema.parse(req.body);

    const result = await AuthService.login(usernameOrEmail, password);

    // Sanitize user object (remove email) but keep token
    res.json({
      token: result.token,
      user: sanitizeUser(result.user),
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Get current user
router.get('/me', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const user = await AuthService.getUserById(req.userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update username
router.patch('/username', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { username } = updateUsernameSchema.parse(req.body);

    const user = await AuthService.updateUsername(req.userId, username);

    res.json(user);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Update preferred language
router.patch('/language', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { language } = updateLanguageSchema.parse(req.body);

    const user = await AuthService.updatePreferredLanguage(req.userId, language);

    res.json(user);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Update preferred currency
router.patch('/currency', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { currency } = updateCurrencySchema.parse(req.body);

    const user = await AuthService.updatePreferredCurrency(req.userId, currency);

    res.json(user);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Toggle collection visibility
router.patch('/collection-visibility', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { isPublic } = toggleCollectionVisibilitySchema.parse(req.body);

    const user = await AuthService.toggleCollectionVisibility(req.userId, isPublic);

    res.json(user);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Toggle wishlist visibility
router.patch('/wishlist-visibility', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { isPublic } = toggleCollectionVisibilitySchema.parse(req.body);

    const user = await AuthService.toggleWishlistVisibility(req.userId, isPublic);

    res.json(user);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Toggle trade list visibility
router.patch('/trade-visibility', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { isPublic } = toggleCollectionVisibilitySchema.parse(req.body);

    const user = await AuthService.toggleTradeVisibility(req.userId, isPublic);

    res.json(user);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// ============================================
// DISCORD OAUTH2 ROUTES
// ============================================

// Initier la connexion Discord (redirige vers Discord)
router.get('/discord', (req: Request, res: Response) => {
  try {
    // Générer un state pour la protection CSRF
    const state = DiscordOAuthService.generateState();

    // Stocker le state en session ou cookie (ici on utilise un cookie)
    res.cookie('oauth_state', state, {
      httpOnly: true,
      secure: env.NODE_ENV === 'production',
      maxAge: 10 * 60 * 1000, // 10 minutes
      sameSite: 'lax',
    });

    // Générer l'URL d'autorisation Discord
    const authUrl = DiscordOAuthService.getAuthorizationUrl(state);

    // Rediriger vers Discord
    res.redirect(authUrl);
  } catch (error: any) {
    console.error('Error initiating Discord OAuth:', error);
    res.status(500).json({ error: 'Failed to initiate Discord authentication' });
  }
});

// Callback Discord (reçoit le code et finalise l'authentification)
router.get('/discord/callback', async (req: Request, res: Response) => {
  try {
    const { code, state } = req.query;

    // Vérifier que le code et le state sont présents
    if (!code || !state || typeof code !== 'string' || typeof state !== 'string') {
      return res.redirect(`${env.FRONTEND_URL}/login?error=missing_parameters`);
    }

    // Vérifier le state CSRF
    const storedState = req.cookies.oauth_state;
    if (!storedState || storedState !== state) {
      return res.redirect(`${env.FRONTEND_URL}/login?error=invalid_state`);
    }

    // Supprimer le cookie state
    res.clearCookie('oauth_state');

    // Échanger le code contre les infos utilisateur Discord
    const discordUserInfo = await DiscordOAuthService.handleCallback(code);

    // Connexion ou inscription avec Discord
    const result = await AuthService.loginOrRegisterWithDiscord(discordUserInfo);

    // Build redirect URL with token and optional accountDeleted flag
    let redirectUrl = `${env.FRONTEND_URL}/auth/callback?token=${result.token}`;
    if (result.accountDeleted) {
      redirectUrl += `&accountDeleted=true`;
      if (result.deletedAt) {
        redirectUrl += `&deletedAt=${result.deletedAt.toISOString()}`;
      }
    }

    res.redirect(redirectUrl);
  } catch (error: any) {
    console.error('Error in Discord callback:', error);
    res.redirect(`${env.FRONTEND_URL}/login?error=authentication_failed`);
  }
});

// ============================================
// ACCOUNT RESTORATION
// ============================================

// Restore a soft-deleted account
router.post('/restore-account', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;

    // Find the user
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (!user.isDeleted) {
      return res.status(400).json({ error: 'Account is not deleted' });
    }

    // Restore the account
    // Discord info (discordUsername, avatar, email) was already updated during login
    await prisma.user.update({
      where: { id: userId },
      data: {
        isDeleted: false,
        deletedAt: null,
      },
    });

    // Create fresh rankings if they don't exist
    const existingRankings = await prisma.userRanking.findMany({
      where: { userId },
    });

    if (existingRankings.length === 0) {
      await prisma.userRanking.createMany({
        data: [
          { userId, format: 'INFINITY' },
          { userId, format: 'CORE' },
        ],
      });
    }

    // Get user data with displayName (same format as /me endpoint)
    const restoredUser = await AuthService.getUserById(userId);

    res.json({
      message: 'Account restored successfully',
      user: restoredUser,
    });
  } catch (error: any) {
    console.error('Error restoring account:', error);
    res.status(500).json({ error: 'Failed to restore account' });
  }
});

// ============================================
// DEVELOPMENT ONLY ROUTES
// ============================================

// Get all users (development only)
router.get('/dev-users', async (req: Request, res: Response) => {
  try {
    // Only allow in development
    if (env.NODE_ENV !== 'development') {
      return res.status(403).json({ error: 'This endpoint is only available in development mode' });
    }

    const users = await AuthService.getAllUsers();

    // Sanitize all users
    res.json(users.map(u => sanitizeUser(u)));
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Impersonate a user (development only)
router.post('/dev-impersonate', async (req: Request, res: Response) => {
  try {
    // Only allow in development
    if (env.NODE_ENV !== 'development') {
      return res.status(403).json({ error: 'This endpoint is only available in development mode' });
    }

    const { identifier } = req.body;

    if (!identifier || typeof identifier !== 'string') {
      return res.status(400).json({ error: 'identifier is required (userId, email, username, or discordUsername)' });
    }

    const result = await AuthService.impersonateUser(identifier);

    // Sanitize user object but keep token
    res.json({
      token: result.token,
      user: sanitizeUser(result.user),
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
