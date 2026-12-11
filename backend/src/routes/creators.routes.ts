import { Router, Response } from 'express';
import { z } from 'zod';
import { CreatorService } from '../services/creator/CreatorService';
import { parseDeckListFormat } from '../utils/deckListFormat';
import { parseDeckKind } from '../utils/deckKind';
import { authenticate, optionalAuthenticate, AuthRequest } from '../middleware/auth';
import { upload } from '../config/multer';

const router = Router();

const ALLOWED_LANGUAGES = ['fr', 'en', 'de', 'it', 'es', 'pt', 'ja', 'ko', 'zh', 'ru', 'pl', 'nl', 'sv', 'ar'];

const urlSchema = z.string().url().max(500);

const youtubeUrlSchema = urlSchema.refine((url) => {
  try {
    const hostname = new URL(url).hostname;
    return ['youtube.com', 'www.youtube.com', 'youtu.be'].includes(hostname);
  } catch { return false; }
}, { message: 'Must be a YouTube URL' });

const twitchUrlSchema = urlSchema.refine((url) => {
  try {
    const hostname = new URL(url).hostname;
    return ['twitch.tv', 'www.twitch.tv'].includes(hostname);
  } catch { return false; }
}, { message: 'Must be a Twitch URL' });

const instagramUrlSchema = urlSchema.refine((url) => {
  try {
    const hostname = new URL(url).hostname;
    return ['instagram.com', 'www.instagram.com'].includes(hostname);
  } catch { return false; }
}, { message: 'Must be an Instagram URL' });

const createCreatorSchema = z.object({
  creatorName: z.string().min(1).max(50),
  description: z.string().max(2000).optional(),
  youtubeUrl: youtubeUrlSchema.optional().or(z.literal('')),
  twitchUrl: twitchUrlSchema.optional().or(z.literal('')),
  instagramUrl: instagramUrlSchema.optional().or(z.literal('')),
  languages: z.array(z.enum(ALLOWED_LANGUAGES as [string, ...string[]])).min(1),
});

const updateCreatorSchema = z.object({
  creatorName: z.string().min(1).max(50).optional(),
  description: z.string().max(2000).optional().nullable(),
  youtubeUrl: youtubeUrlSchema.optional().nullable().or(z.literal('')),
  twitchUrl: twitchUrlSchema.optional().nullable().or(z.literal('')),
  instagramUrl: instagramUrlSchema.optional().nullable().or(z.literal('')),
  languages: z.array(z.enum(ALLOWED_LANGUAGES as [string, ...string[]])).min(1).optional(),
});

// GET /api/creators - List creators
router.get('/', optionalAuthenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { query, languages, sortBy, sortOrder, limit, offset } = req.query;

    const languageArray = languages ? (Array.isArray(languages) ? languages : [languages]) as string[] : undefined;

    const validSortBy = sortBy === 'followers' || sortBy === 'createdAt' ? sortBy : 'createdAt';
    const validSortOrder = sortOrder === 'asc' || sortOrder === 'desc' ? sortOrder : 'desc';

    const result = await CreatorService.getCreators({
      query: query as string,
      languages: languageArray,
      sortBy: validSortBy,
      sortOrder: validSortOrder,
      limit: limit ? parseInt(limit as string) : 20,
      offset: offset ? parseInt(offset as string) : 0,
      userId: req.user?.id,
    });

    res.json(result);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/creators/me - Get my creator profile
router.get('/me', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const creator = await CreatorService.getCreatorByUserId(req.user!.id);
    if (!creator) {
      return res.status(404).json({ error: 'CREATOR_PROFILE_NOT_FOUND' });
    }
    res.json(creator);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/creators - Create creator profile
router.post('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const validatedData = createCreatorSchema.parse(req.body);

    // Clean empty strings to undefined
    const cleanData = {
      ...validatedData,
      youtubeUrl: validatedData.youtubeUrl || undefined,
      twitchUrl: validatedData.twitchUrl || undefined,
      instagramUrl: validatedData.instagramUrl || undefined,
    };

    const creator = await CreatorService.createCreatorProfile(req.user!.id, cleanData);
    res.status(201).json(creator);
  } catch (error: any) {
    if (error.message === 'USER_ALREADY_HAS_CREATOR_PROFILE') {
      return res.status(400).json({ error: 'USER_ALREADY_HAS_CREATOR_PROFILE' });
    }
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'INVALID_DATA', details: error.errors });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/creators/me - Update my creator profile
router.put('/me', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const validatedData = updateCreatorSchema.parse(req.body);

    // Convert empty strings to null for URL fields
    const cleanData = {
      ...validatedData,
      youtubeUrl: validatedData.youtubeUrl === '' ? null : validatedData.youtubeUrl,
      twitchUrl: validatedData.twitchUrl === '' ? null : validatedData.twitchUrl,
      instagramUrl: validatedData.instagramUrl === '' ? null : validatedData.instagramUrl,
    };

    const creator = await CreatorService.updateCreatorProfile(req.user!.id, cleanData);
    res.json(creator);
  } catch (error: any) {
    if (error.message === 'CREATOR_PROFILE_NOT_FOUND') {
      return res.status(404).json({ error: 'CREATOR_PROFILE_NOT_FOUND' });
    }
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'INVALID_DATA', details: error.errors });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/creators/me - Delete my creator profile
router.delete('/me', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    await CreatorService.deleteCreatorProfile(req.user!.id);
    res.json({ success: true });
  } catch (error: any) {
    if (error.message === 'CREATOR_PROFILE_NOT_FOUND') {
      return res.status(404).json({ error: 'CREATOR_PROFILE_NOT_FOUND' });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/creators/me/logo - Upload logo
router.post('/me/logo', authenticate, upload.single('logo'), async (req: AuthRequest, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const creator = await CreatorService.uploadLogo(req.user!.id, req.file);
    res.json(creator);
  } catch (error: any) {
    if (error.message === 'CREATOR_PROFILE_NOT_FOUND') {
      return res.status(404).json({ error: 'CREATOR_PROFILE_NOT_FOUND' });
    }
    res.status(400).json({ error: error.message });
  }
});

// DELETE /api/creators/me/logo - Delete logo
router.delete('/me/logo', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const creator = await CreatorService.deleteLogo(req.user!.id);
    res.json(creator);
  } catch (error: any) {
    if (error.message === 'CREATOR_PROFILE_NOT_FOUND') {
      return res.status(404).json({ error: 'CREATOR_PROFILE_NOT_FOUND' });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/creators/following/decks - Get decks from followed creators
router.get('/following/decks', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { format, colors, archetypes, offset, limit, sortBy, sortOrder, cardSearch, kind, language = 'en' } = req.query;

    const colorArray = colors ? (Array.isArray(colors) ? colors : [colors]) as string[] : undefined;
    const archetypeArray = archetypes ? (Array.isArray(archetypes) ? archetypes : [archetypes]) as string[] : undefined;

    let cardSearchFilters;
    try {
      cardSearchFilters = cardSearch ? JSON.parse(cardSearch as string) : undefined;
    } catch {
      return res.status(400).json({ error: 'Invalid cardSearch parameter' });
    }

    const validSortBy = sortBy === 'createdAt' || sortBy === 'updatedAt' ? sortBy : 'updatedAt';
    const validSortOrder = sortOrder === 'asc' || sortOrder === 'desc' ? sortOrder : 'desc';

    const result = await CreatorService.getFollowedCreatorsDecks(
      req.user!.id,
      {
        format: parseDeckListFormat(format),
        colors: colorArray,
        archetypes: archetypeArray,
        offset: offset ? parseInt(offset as string) : 0,
        limit: limit ? parseInt(limit as string) : 20,
        sortBy: validSortBy,
        sortOrder: validSortOrder,
        cardSearchFilters,
        language: language as string,
        kind: parseDeckKind(kind),
      }
    );

    res.json(result);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/creators/:id - Get creator profile by ID
router.get('/:id', optionalAuthenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const creator = await CreatorService.getCreatorById(id, req.user?.id);
    res.json(creator);
  } catch (error: any) {
    if (error.message === 'CREATOR_NOT_FOUND') {
      return res.status(404).json({ error: 'CREATOR_NOT_FOUND' });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/creators/:id/follow - Follow a creator
router.post('/:id/follow', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    await CreatorService.followCreator(req.user!.id, id);
    res.json({ success: true });
  } catch (error: any) {
    if (error.message === 'CREATOR_NOT_FOUND') {
      return res.status(404).json({ error: 'CREATOR_NOT_FOUND' });
    }
    if (error.message === 'CANNOT_FOLLOW_SELF') {
      return res.status(400).json({ error: 'CANNOT_FOLLOW_SELF' });
    }
    if (error.message === 'ALREADY_FOLLOWING') {
      return res.status(400).json({ error: 'ALREADY_FOLLOWING' });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/creators/:id/follow - Unfollow a creator
router.delete('/:id/follow', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    await CreatorService.unfollowCreator(req.user!.id, id);
    res.json({ success: true });
  } catch (error: any) {
    if (error.message === 'NOT_FOLLOWING') {
      return res.status(400).json({ error: 'NOT_FOLLOWING' });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
