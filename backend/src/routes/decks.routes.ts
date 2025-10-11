import { Router, Response } from 'express';
import { z } from 'zod';
import { DeckService } from '../services/deck/DeckService';
import { DeckValidator } from '../services/deck/DeckValidator';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

// All deck routes require authentication
router.use(authenticate);

// Validation schemas
const createDeckSchema = z.object({
  name: z.string().min(1).max(50),
  format: z.enum(['INFINITY', 'CORE']),
  colors: z.array(z.string()).optional().default([]),
  archetypes: z.array(z.string()).optional().default([]),
});

const addCardSchema = z.object({
  cardId: z.string(),
  quantity: z.number().min(1).max(99).default(1),
});

// Create deck
router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const { name, format, colors, archetypes } = createDeckSchema.parse(req.body);

    const deck = await DeckService.createDeck(req.userId!, name, format, colors, archetypes);

    res.status(201).json(deck);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Get user's decks
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const { format } = req.query;

    const decks = await DeckService.getUserDecks(
      req.userId!,
      format as 'INFINITY' | 'CORE'
    );

    res.json(decks);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get deck by ID
router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const deck = await DeckService.getDeckById(id, req.userId);

    if (!deck) {
      return res.status(404).json({ error: 'Deck not found' });
    }

    res.json(deck);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Update deck
router.patch('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { name, colors, archetypes } = req.body;

    // Verify ownership
    const existingDeck = await DeckService.getDeckById(id, req.userId);
    if (!existingDeck) {
      return res.status(404).json({ error: 'Deck not found' });
    }

    const deck = await DeckService.updateDeck(id, name, colors, archetypes);

    res.json(deck);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Delete deck
router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    await DeckService.deleteDeck(id, req.userId!);

    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Add card to deck
router.post('/:id/cards', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { cardId, quantity } = addCardSchema.parse(req.body);

    // Verify ownership
    const deck = await DeckService.getDeckById(id, req.userId);
    if (!deck) {
      return res.status(404).json({ error: 'Deck not found' });
    }

    await DeckService.addCardToDeck(id, cardId, quantity);

    // Return updated deck
    const updatedDeck = await DeckService.getDeckById(id, req.userId);

    res.json(updatedDeck);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Remove card from deck
router.delete('/:id/cards/:cardId', async (req: AuthRequest, res: Response) => {
  try {
    const { id, cardId } = req.params;
    const { quantity } = req.query;

    // Verify ownership
    const deck = await DeckService.getDeckById(id, req.userId);
    if (!deck) {
      return res.status(404).json({ error: 'Deck not found' });
    }

    await DeckService.removeCardFromDeck(
      id,
      cardId,
      quantity ? parseInt(quantity as string) : undefined
    );

    // Return updated deck
    const updatedDeck = await DeckService.getDeckById(id, req.userId);

    res.json(updatedDeck);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Validate deck
router.get('/:id/validate', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const deck = await DeckService.getDeckById(id, req.userId);

    if (!deck) {
      return res.status(404).json({ error: 'Deck not found' });
    }

    const isValid = DeckValidator.validateDeck(deck);
    const errors = DeckValidator.getDeckValidationErrors(deck);

    res.json({ isValid, errors });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
