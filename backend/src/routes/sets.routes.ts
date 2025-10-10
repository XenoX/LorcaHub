import { Router, Request, Response } from 'express';
import { SetService } from '../services/sets/SetService';

const router = Router();

// Get all sets
router.get('/', async (req: Request, res: Response) => {
  try {
    const { language } = req.query;
    const sets = await SetService.getAllSets(language as string);
    res.json(sets);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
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
    res.status(500).json({ error: error.message });
  }
});

export default router;
