import { Router, Request, Response } from 'express';
import { CardService } from '../services/cards/CardService';

const router = Router();

// Search cards
router.get('/search', async (req: Request, res: Response) => {
  try {
    const {
      query,
      language,
      color,
      bicolorOnly,
      type,
      rarity,
      cost,
      inkwell,
      setCode,
      subtype,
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
    } = req.query;

    const result = await CardService.searchCards({
      query: query as string,
      language: language as string,
      color: color as string | string[],
      bicolorOnly: bicolorOnly === 'true',
      type: type as string | string[],
      rarity: rarity as string | string[],
      cost: cost ? (Array.isArray(cost) ? cost.map((c) => parseInt(c as string)) : parseInt(cost as string)) : undefined,
      inkwell: inkwell === 'true' ? true : inkwell === 'false' ? false : undefined,
      setCode: setCode as string | string[],
      subtype: subtype as string | string[],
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
      sortBy: sortBy as 'set' | 'name' | 'cost' | 'color',
      searchMode: searchMode as 'name' | 'full',
      deduplicate: deduplicate === 'true',
    });

    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get all cards
router.get('/', async (req: Request, res: Response) => {
  try {
    const { language } = req.query;
    const cards = await CardService.getAllCards(language as string);
    res.json(cards);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get card by globalId
router.get('/global/:globalId', async (req: Request, res: Response) => {
  try {
    const { globalId } = req.params;
    const { language } = req.query;

    const card = await CardService.getCardByGlobalId(parseInt(globalId), language as string);

    if (!card) {
      return res.status(404).json({ error: 'Card not found' });
    }

    res.json(card);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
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
    res.status(500).json({ error: error.message });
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
    res.status(500).json({ error: error.message });
  }
});

export default router;
