import { Router, Request, Response } from 'express';
import { CardService } from '../services/cards/CardService';
import { autocomplete } from '../services/cards/CardAutocompleteService';
import { optionalAuthenticate, authenticate, AuthRequest } from '../middleware/auth';
import { prisma } from '../config/database';
import { normalizeCardMarketUrl } from '../utils/cardDataNormalizers';
import { CardCacheService } from '../services/cards/CardCacheService';
import { CardPriceCacheService } from '../services/cards/CardPriceCacheService';
import { resolveProductId, fetchPricesForProduct } from '../services/cardmarket/CardMarketJSONService';
import { RateLimitService } from '../services/RateLimitService';
import { Prisma } from '@prisma/client';

const router = Router();

// Separate router for batch search (mounted without rate limiter in server.ts)
export const cardsBatchRouter = Router();

/**
 * Batch search cards by full name (no rate limit - used for deck import)
 * Body: { cards: [{ fullName: string, quantity: number }], language?: string }
 * Returns: { results: [{ fullName, quantity, card, found }] }
 */
cardsBatchRouter.post('/search/batch', async (req: Request, res: Response) => {
  try {
    const { cards, language = 'en' } = req.body;

    if (!Array.isArray(cards) || cards.length === 0) {
      return res.status(400).json({ error: 'cards array is required' });
    }

    if (cards.length > 100) {
      return res.status(400).json({ error: 'Maximum 100 cards per batch' });
    }

    const results = await CardService.searchCardsByFullName(cards, language);

    res.json({ results });
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * Batch search cards by setCode and number (no rate limit - used for deck import)
 * Body: { cards: [{ setCode: string, number: number, quantity: number }], language?: string }
 * Returns: { results: [{ setCode, number, quantity, card, found }] }
 */
cardsBatchRouter.post('/search/batch-by-id', async (req: Request, res: Response) => {
  try {
    const { cards, language = 'en' } = req.body;

    if (!Array.isArray(cards) || cards.length === 0) {
      return res.status(400).json({ error: 'cards array is required' });
    }

    if (cards.length > 100) {
      return res.status(400).json({ error: 'Maximum 100 cards per batch' });
    }

    const results = await CardService.searchCardsBySetCodeAndNumber(cards, language);

    res.json({ results });
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Search cards
router.get('/search', optionalAuthenticate, async (req: AuthRequest, res: Response) => {
  try {
    const {
      query,
      keyword,
      language,
      color,
      bicolorOnly,
      type,
      rarity,
      cost,
      inkwell,
      setCode,
      setType,
      subtype,
      license,
      includeSongs,
      format,
      strengthOperator,
      strengthValue,
      willpowerOperator,
      willpowerValue,
      loreOperator,
      loreValue,
      limit,
      offset,
      sortOrder,
      sortBy,
      searchMode,
      deduplicate,
      minimal,
      showOnlyOwned,
    } = req.query;

    // Get owned card IDs if showOnlyOwned is true and user is authenticated
    let ownedCardIds: string[] | undefined;
    if (showOnlyOwned === 'true' && req.userId) {
      const ownedCards = await prisma.userCardCollection.findMany({
        where: {
          userId: req.userId,
          OR: [
            { quantity: { gt: 0 } },
            { foilQuantity: { gt: 0 } },
          ],
        },
        select: { cardId: true },
      });
      ownedCardIds = ownedCards.map(c => c.cardId);
    }

    // Use cache-based search (no database queries)
    const result = await CardService.searchCardsFromCache({
      query: query as string,
      keyword: keyword as string,
      language: language as string,
      color: color as string | string[],
      bicolorOnly: bicolorOnly === 'true',
      type: type as string | string[],
      rarity: rarity as string | string[],
      cost: cost ? (Array.isArray(cost) ? cost.map((c) => parseInt(c as string)) : parseInt(cost as string)) : undefined,
      inkwell: inkwell === 'true' ? true : inkwell === 'false' ? false : undefined,
      setCode: setCode as string | string[],
      setType: setType as string | string[],
      subtype: subtype as string | string[],
      license: license as string | string[],
      includeSongs: includeSongs === 'true',
      format: format as 'INFINITY' | 'CORE',
      strengthOperator: strengthOperator as 'min' | 'max' | 'equal',
      strengthValue: strengthValue ? parseInt(strengthValue as string) : undefined,
      willpowerOperator: willpowerOperator as 'min' | 'max' | 'equal',
      willpowerValue: willpowerValue ? parseInt(willpowerValue as string) : undefined,
      loreOperator: loreOperator as 'min' | 'max' | 'equal',
      loreValue: loreValue ? parseInt(loreValue as string) : undefined,
      limit: limit ? parseInt(limit as string) : undefined,
      offset: offset ? parseInt(offset as string) : undefined,
      sortOrder: sortOrder as 'ASC' | 'DESC',
      sortBy: sortBy as 'set' | 'name' | 'cost' | 'color' | 'popularity',
      searchMode: searchMode as 'name' | 'full',
      deduplicate: deduplicate === 'true',
      minimal: minimal === 'true',
      ownedCardIds,
    });

    res.json(result);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Autocomplete search
router.get('/autocomplete', async (req: Request, res: Response) => {
  try {
    const { query, language } = req.query;

    if (!query || typeof query !== 'string') {
      return res.status(400).json({ error: 'Query parameter is required' });
    }

    const result = await autocomplete(query, language as string || 'en');
    return res.json(result);
  } catch (error) {
    console.error('Error in autocomplete:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Get banned cards
router.get('/banned', async (req: Request, res: Response) => {
  try {
    const { language = 'en' } = req.query;
    const bannedCards = await CardService.getBannedCards(language as string);
    res.json(bannedCards);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get total card count
router.get('/count', async (_req: Request, res: Response) => {
  try {
    const count = await CardService.getTotalCardCount();
    res.json({ count });
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all cards
router.get('/', async (req: Request, res: Response) => {
  try {
    const { language } = req.query;
    const cards = await CardService.getAllCards(language as string);
    res.json(cards);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get card by ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { language } = req.query;

    const card = await CardService.getCardById(id, language as string);

    if (!card) {
      return res.status(404).json({ error: 'Card not found' });
    }

    res.json(card);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get card reprints (all cards with same fullName)
router.get('/:id/reprints', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { language = 'en' } = req.query;

    const reprints = await CardService.getCardReprints(id, language as string);

    res.json(reprints);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get card popularity (how many decks contain this card)
router.get('/:id/popularity', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const popularity = await CardService.getCardPopularity(id);

    res.json(popularity);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get alter targets for a card (CHARACTER cards with the same base name)
router.get('/:id/alter-targets', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { language = 'en' } = req.query;

    const alterTargets = await CardService.getAlterTargets(id, language as string);

    res.json(alterTargets);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * Get multiple cards by IDs in a single request
 * Used for bulk card fetching (e.g., decklist display)
 * Body: { ids: string[], language?: string }
 * Returns: Card[]
 */
router.post('/batch', async (req: Request, res: Response) => {
  try {
    const { ids, language = 'en' } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: 'ids array is required' });
    }

    if (ids.length > 100) {
      return res.status(400).json({ error: 'Maximum 100 cards per batch' });
    }

    const cards = await CardService.getCardsByIds(ids, language);

    res.json(cards);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update CardMarket URL (community - any authenticated user)
const CARDMARKET_URL_REGEX = /^https:\/\/(www\.)?cardmarket\.com\/[a-z]{2}\/Lorcana\/Products\/Singles\/.+$/;

router.patch('/:id/cardmarket-url', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { cardMarketUrl } = req.body;
    const userId = req.user!.id;

    // Accept null to remove URL
    if (cardMarketUrl !== null && cardMarketUrl !== undefined) {
      if (typeof cardMarketUrl !== 'string' || !CARDMARKET_URL_REGEX.test(cardMarketUrl)) {
        return res.status(400).json({ error: 'Invalid CardMarket URL format' });
      }
    }

    // Check user role and ban status
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true, cardMarketBanned: true },
    });

    const isPrivileged = user?.role === 'ADMIN' || user?.role === 'MODERATOR';

    // Banned users cannot change CardMarket URLs
    if (!isPrivileged && user?.cardMarketBanned) {
      return res.status(403).json({ error: 'You are banned from changing CardMarket URLs' });
    }

    // Rate limit for non-privileged users
    if (!isPrivileged) {
      const rateLimit = await RateLimitService.checkDailyLimit(userId, 'cardmarket_url');
      if (!rateLimit.allowed) {
        return res.status(429).json({
          error: 'Daily CardMarket URL change limit reached',
          current: rateLimit.current,
          limit: rateLimit.limit,
        });
      }
    }

    // Get card with EN translation for name resolution
    const card = await prisma.card.findUnique({
      where: { id },
      include: {
        translations: {
          where: { language: 'en' },
          select: { fullName: true },
        },
      },
    });

    if (!card) {
      return res.status(404).json({ error: 'Card not found' });
    }

    // Save old values for history
    const oldUrl = card.cardMarketUrl;
    const oldProductId = card.cardMarketProductId;

    let normalizedUrl: string | null = null;
    let productId: number | null = null;

    if (cardMarketUrl) {
      normalizedUrl = normalizeCardMarketUrl(cardMarketUrl);
      const fullNameEn = card.translations[0]?.fullName;

      if (fullNameEn && normalizedUrl) {
        try {
          productId = await resolveProductId({
            fullNameEn,
            setCode: card.setCode,
            variant: card.variant,
            cardMarketUrl: normalizedUrl,
          });
        } catch (err) {
          // Resolution failed — still save URL, just no productId
          console.warn(`[CardMarketURL] Failed to resolve productId for card ${id}:`, err);
        }
      }
    }

    await prisma.card.update({
      where: { id },
      data: {
        cardMarketUrl: normalizedUrl,
        cardMarketProductId: productId,
        cardMarketUrlSetByUserId: cardMarketUrl ? userId : null,
      },
    });

    // Create history record for non-privileged users
    if (!isPrivileged) {
      await prisma.cardMarketUrlChange.create({
        data: {
          cardId: id,
          userId,
          oldUrl,
          newUrl: normalizedUrl,
          oldProductId,
          newProductId: productId,
        },
      });
    }

    // If productId resolved, fetch and store prices immediately
    let pricesFetched = false;
    if (productId) {
      try {
        console.log(`[CardMarketURL] Fetching prices for productId ${productId}...`);
        const prices = await fetchPricesForProduct(productId);
        console.log(`[CardMarketURL] Prices result:`, prices);
        if (prices) {
          const languages = ['en', 'fr', 'de', 'it'];
          for (const lang of languages) {
            await prisma.cardMarketPrice.upsert({
              where: { cardId_language: { cardId: id, language: lang } },
              create: {
                cardId: id,
                language: lang,
                productId,
                sell: prices.sell !== null ? new Prisma.Decimal(prices.sell) : null,
                low: prices.low !== null ? new Prisma.Decimal(prices.low) : null,
                lowExPlus: prices.lowExPlus !== null ? new Prisma.Decimal(prices.lowExPlus) : null,
                lowFoil: prices.lowFoil !== null ? new Prisma.Decimal(prices.lowFoil) : null,
                avg: prices.avg !== null ? new Prisma.Decimal(prices.avg) : null,
                trend: prices.trend !== null ? new Prisma.Decimal(prices.trend) : null,
                trendFoil: prices.trendFoil !== null ? new Prisma.Decimal(prices.trendFoil) : null,
                lastUpdated: new Date(),
              },
              update: {
                productId,
                sell: prices.sell !== null ? new Prisma.Decimal(prices.sell) : null,
                low: prices.low !== null ? new Prisma.Decimal(prices.low) : null,
                lowExPlus: prices.lowExPlus !== null ? new Prisma.Decimal(prices.lowExPlus) : null,
                lowFoil: prices.lowFoil !== null ? new Prisma.Decimal(prices.lowFoil) : null,
                avg: prices.avg !== null ? new Prisma.Decimal(prices.avg) : null,
                trend: prices.trend !== null ? new Prisma.Decimal(prices.trend) : null,
                trendFoil: prices.trendFoil !== null ? new Prisma.Decimal(prices.trendFoil) : null,
                lastUpdated: new Date(),
              },
            });
          }
          // Refresh price cache too
          await CardPriceCacheService.reloadCache();
          pricesFetched = true;
          console.log(`[CardMarketURL] Prices stored and cache reloaded for card ${id}`);
        } else {
          console.warn(`[CardMarketURL] No prices found in price guide for productId ${productId}`);
        }
      } catch (err) {
        console.error(`[CardMarketURL] Failed to fetch prices for product ${productId}:`, err);
      }
    }

    // Refresh Redis card cache
    await CardCacheService.refreshCardInCache(id);

    res.json({ id, cardMarketUrl: normalizedUrl, cardMarketProductId: productId, pricesFetched });
  } catch (error: any) {
    console.error('Error updating CardMarket URL:', error);
    res.status(500).json({ error: 'Failed to update CardMarket URL' });
  }
});

export default router;
