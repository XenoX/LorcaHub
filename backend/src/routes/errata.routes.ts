import { Router, Request, Response } from 'express';
import { ErrataService } from '../services/errata/ErrataService';

const router = Router();

/**
 * GET /api/errata
 * Search/filter/paginate public errata entries.
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const {
      language,
      setCode,
      color,
      rarity,
      type,
      textType,
      isOfficial,
      gameplayImpact,
      sortOrder,
      limit,
      offset,
    } = req.query;

    const result = await ErrataService.search({
      language: language as string,
      setCode: setCode as string | string[],
      color: color as string | string[],
      rarity: rarity as string | string[],
      type: type as string | string[],
      textType: textType as string | string[],
      isOfficial: isOfficial === 'true' ? true : isOfficial === 'false' ? false : undefined,
      gameplayImpact: gameplayImpact === 'true' ? true : gameplayImpact === 'false' ? false : undefined,
      sortOrder: sortOrder as 'asc' | 'desc',
      limit: limit ? parseInt(limit as string) : undefined,
      offset: offset ? parseInt(offset as string) : undefined,
    });

    res.json(result);
  } catch (error) {
    console.error('Error searching errata:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/errata/card/:cardId
 * All errata entries linked to a given card (empty array if none).
 */
router.get('/card/:cardId', async (req: Request, res: Response) => {
  try {
    const { cardId } = req.params;
    const { language } = req.query;

    const errata = await ErrataService.getForCard(cardId, language as string | undefined);

    res.json(errata);
  } catch (error) {
    console.error('Error fetching card errata:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
