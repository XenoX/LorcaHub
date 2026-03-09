import { Router, Request, Response } from 'express';
import axios from 'axios';
import { SetService } from '../services/sets/SetService';
import { redisClient } from '../config/redis';

const router = Router();

const LANG_TO_API_LANG: Record<string, string> = {
  fr: 'fr', en: 'en', de: 'de', it: 'it', es: 'en',
};

const LANG_TO_DOC_NAME: Record<string, string> = {
  fr: 'Français', en: 'English', de: 'Deutsch', it: 'Italiano', es: 'English',
};

// Get comprehensive rules PDF URL
router.get('/rules', async (req: Request, res: Response) => {
  try {
    const { language = 'en' } = req.query;
    const lang = language as string;
    const cacheKey = `rules:comprehensive:${lang}`;

    // Check Redis cache
    const cached = await redisClient.get(cacheKey);
    if (cached) {
      return res.json(JSON.parse(cached));
    }

    const apiLang = LANG_TO_API_LANG[lang] || 'en';
    const response = await axios.get(`https://api.lorcana.ravensburger.com/v3/catalog/${apiLang}`);
    const catalog = response.data;

    const externalDocs = catalog.external_documents || [];
    // The comprehensive rules are always the first external document
    // Title varies by language (EN: "Comprehensive Rules", FR: "Règles Complètes", etc.)
    const rulesDoc = externalDocs[0];

    if (!rulesDoc || !rulesDoc.documents) {
      return res.json(null);
    }

    const docName = LANG_TO_DOC_NAME[lang] || 'English';
    const matchingDoc = rulesDoc.documents.find((d: any) => d.name === docName);
    const result = matchingDoc ? { url: matchingDoc.url, name: matchingDoc.name } : null;

    // Cache for 24h
    await redisClient.setEx(cacheKey, 86400, JSON.stringify(result));

    res.json(result);
  } catch (error: any) {
    console.error('Error fetching comprehensive rules:', error.message);
    res.status(500).json({ error: 'Failed to fetch rules' });
  }
});

// Get all sets
router.get('/', async (req: Request, res: Response) => {
  try {
    const { language } = req.query;
    const sets = await SetService.getAllSets(language as string);
    res.json(sets);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get set by code
router.get('/:setCode', async (req: Request, res: Response) => {
  try {
    const { setCode } = req.params;
    const { language } = req.query;

    const set = await SetService.getSetByCode(setCode, language as string);

    if (!set) {
      return res.status(404).json({ error: 'Set not found' });
    }

    res.json(set);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
