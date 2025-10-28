import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DeckCollectionService } from './DeckCollectionService';

// Mock Prisma - define inside the factory function to avoid hoisting issues
vi.mock('../../config/database', () => ({
  prisma: {
    deck: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
    },
    cardTranslation: {
      findMany: vi.fn(),
    },
    userCardCollection: {
      findMany: vi.fn(),
    },
  },
}));

// Import the mocked prisma to use in tests
import { prisma as mockPrisma } from '../../config/database';

describe('DeckCollectionService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getDeckCollectionStats', () => {
    it('should calculate correct stats for a deck', async () => {
      const userId = 'user-1';
      const deckId = 'deck-1';

      // Mock deck with cards
      mockPrisma.deck.findUnique.mockResolvedValue({
        id: deckId,
        deckCards: [
          {
            cardId: 'card-1',
            quantity: 4,
            card: {
              translations: [
                { language: 'en', fullName: 'Mickey Mouse - Brave Little Tailor' },
              ],
            },
          },
          {
            cardId: 'card-2',
            quantity: 3,
            card: {
              translations: [
                { language: 'en', fullName: 'Elsa - Snow Queen' },
              ],
            },
          },
        ],
      });

      // Mock reprint translations
      mockPrisma.cardTranslation.findMany.mockResolvedValue([
        { cardId: 'card-1', fullName: 'Mickey Mouse - Brave Little Tailor' },
        { cardId: 'card-1-reprint', fullName: 'Mickey Mouse - Brave Little Tailor' },
        { cardId: 'card-2', fullName: 'Elsa - Snow Queen' },
      ]);

      // Mock user collection
      mockPrisma.userCardCollection.findMany.mockResolvedValue([
        { cardId: 'card-1', quantity: 2, foilQuantity: 1 }, // 3 total
        { cardId: 'card-1-reprint', quantity: 1, foilQuantity: 0 }, // 1 total
        { cardId: 'card-2', quantity: 1, foilQuantity: 0 }, // 1 total
      ]);

      const result = await DeckCollectionService.getDeckCollectionStats(userId, deckId);

      expect(result.totalRequired).toBe(7); // 4 + 3
      expect(result.totalOwned).toBe(5); // min(4, 4) + min(1, 3)
      expect(result.percentage).toBe(71); // Math.round((5/7) * 100)
      expect(result.cards).toHaveLength(2);
      expect(result.cards[0]).toEqual({
        cardId: 'card-1',
        quantityInDeck: 4,
        quantityOwned: 3, // 2 + 1 from reprints
        foilQuantityOwned: 1,
      });
    });

    it('should handle deck with no owned cards', async () => {
      const userId = 'user-1';
      const deckId = 'deck-1';

      mockPrisma.deck.findUnique.mockResolvedValue({
        id: deckId,
        deckCards: [
          {
            cardId: 'card-1',
            quantity: 4,
            card: {
              translations: [
                { language: 'en', fullName: 'Test Card' },
              ],
            },
          },
        ],
      });

      mockPrisma.cardTranslation.findMany.mockResolvedValue([
        { cardId: 'card-1', fullName: 'Test Card' },
      ]);

      mockPrisma.userCardCollection.findMany.mockResolvedValue([]);

      const result = await DeckCollectionService.getDeckCollectionStats(userId, deckId);

      expect(result.totalRequired).toBe(4);
      expect(result.totalOwned).toBe(0);
      expect(result.percentage).toBe(0);
      expect(result.cards[0]).toEqual({
        cardId: 'card-1',
        quantityInDeck: 4,
        quantityOwned: 0,
        foilQuantityOwned: 0,
      });
    });

    it('should handle deck with all cards owned', async () => {
      const userId = 'user-1';
      const deckId = 'deck-1';

      mockPrisma.deck.findUnique.mockResolvedValue({
        id: deckId,
        deckCards: [
          {
            cardId: 'card-1',
            quantity: 4,
            card: {
              translations: [
                { language: 'en', fullName: 'Test Card' },
              ],
            },
          },
        ],
      });

      mockPrisma.cardTranslation.findMany.mockResolvedValue([
        { cardId: 'card-1', fullName: 'Test Card' },
      ]);

      mockPrisma.userCardCollection.findMany.mockResolvedValue([
        { cardId: 'card-1', quantity: 4, foilQuantity: 0 },
      ]);

      const result = await DeckCollectionService.getDeckCollectionStats(userId, deckId);

      expect(result.totalRequired).toBe(4);
      expect(result.totalOwned).toBe(4);
      expect(result.percentage).toBe(100);
    });

    it('should handle deck with more cards owned than required', async () => {
      const userId = 'user-1';
      const deckId = 'deck-1';

      mockPrisma.deck.findUnique.mockResolvedValue({
        id: deckId,
        deckCards: [
          {
            cardId: 'card-1',
            quantity: 2,
            card: {
              translations: [
                { language: 'en', fullName: 'Test Card' },
              ],
            },
          },
        ],
      });

      mockPrisma.cardTranslation.findMany.mockResolvedValue([
        { cardId: 'card-1', fullName: 'Test Card' },
      ]);

      mockPrisma.userCardCollection.findMany.mockResolvedValue([
        { cardId: 'card-1', quantity: 10, foilQuantity: 0 },
      ]);

      const result = await DeckCollectionService.getDeckCollectionStats(userId, deckId);

      expect(result.totalRequired).toBe(2);
      expect(result.totalOwned).toBe(2); // Capped at required amount
      expect(result.percentage).toBe(100);
    });

    it('should throw error if deck not found', async () => {
      const userId = 'user-1';
      const deckId = 'non-existent-deck';

      mockPrisma.deck.findUnique.mockResolvedValue(null);

      await expect(
        DeckCollectionService.getDeckCollectionStats(userId, deckId)
      ).rejects.toThrow('Deck not found');
    });

    it('should sum reprints correctly', async () => {
      const userId = 'user-1';
      const deckId = 'deck-1';

      mockPrisma.deck.findUnique.mockResolvedValue({
        id: deckId,
        deckCards: [
          {
            cardId: 'card-1-set1',
            quantity: 4,
            card: {
              translations: [
                { language: 'en', fullName: 'Mickey Mouse - Brave Little Tailor' },
              ],
            },
          },
        ],
      });

      // Multiple reprints of the same card
      mockPrisma.cardTranslation.findMany.mockResolvedValue([
        { cardId: 'card-1-set1', fullName: 'Mickey Mouse - Brave Little Tailor' },
        { cardId: 'card-1-set2', fullName: 'Mickey Mouse - Brave Little Tailor' },
        { cardId: 'card-1-set3', fullName: 'Mickey Mouse - Brave Little Tailor' },
      ]);

      // User owns cards from different sets
      mockPrisma.userCardCollection.findMany.mockResolvedValue([
        { cardId: 'card-1-set1', quantity: 1, foilQuantity: 0 },
        { cardId: 'card-1-set2', quantity: 1, foilQuantity: 1 },
        { cardId: 'card-1-set3', quantity: 1, foilQuantity: 0 },
      ]);

      const result = await DeckCollectionService.getDeckCollectionStats(userId, deckId);

      expect(result.cards[0].quantityOwned).toBe(3); // 1 + 1 + 1
      expect(result.cards[0].foilQuantityOwned).toBe(1); // 0 + 1 + 0
      expect(result.totalOwned).toBe(4); // min(4, 3+1)
      expect(result.percentage).toBe(100);
    });

    it('should handle foil cards correctly', async () => {
      const userId = 'user-1';
      const deckId = 'deck-1';

      mockPrisma.deck.findUnique.mockResolvedValue({
        id: deckId,
        deckCards: [
          {
            cardId: 'card-1',
            quantity: 4,
            card: {
              translations: [
                { language: 'en', fullName: 'Test Card' },
              ],
            },
          },
        ],
      });

      mockPrisma.cardTranslation.findMany.mockResolvedValue([
        { cardId: 'card-1', fullName: 'Test Card' },
      ]);

      // User owns 2 normal and 2 foil
      mockPrisma.userCardCollection.findMany.mockResolvedValue([
        { cardId: 'card-1', quantity: 2, foilQuantity: 2 },
      ]);

      const result = await DeckCollectionService.getDeckCollectionStats(userId, deckId);

      expect(result.cards[0].quantityOwned).toBe(2);
      expect(result.cards[0].foilQuantityOwned).toBe(2);
      expect(result.totalOwned).toBe(4); // min(4, 2+2)
      expect(result.percentage).toBe(100);
    });

    it('should handle cards without English translations', async () => {
      const userId = 'user-1';
      const deckId = 'deck-1';

      mockPrisma.deck.findUnique.mockResolvedValue({
        id: deckId,
        deckCards: [
          {
            cardId: 'card-1',
            quantity: 4,
            card: {
              translations: [
                { language: 'fr', fullName: 'Carte Test' },
              ],
            },
          },
        ],
      });

      mockPrisma.cardTranslation.findMany.mockResolvedValue([
        { cardId: 'card-1', fullName: 'Carte Test' },
      ]);

      mockPrisma.userCardCollection.findMany.mockResolvedValue([
        { cardId: 'card-1', quantity: 4, foilQuantity: 0 },
      ]);

      const result = await DeckCollectionService.getDeckCollectionStats(userId, deckId);

      expect(result.totalRequired).toBe(4);
      expect(result.totalOwned).toBe(4);
      expect(result.percentage).toBe(100);
    });
  });

  describe('calculateDeckCollectionPercentage', () => {
    it('should return the percentage from getDeckCollectionStats', async () => {
      const userId = 'user-1';
      const deckId = 'deck-1';

      mockPrisma.deck.findUnique.mockResolvedValue({
        id: deckId,
        deckCards: [
          {
            cardId: 'card-1',
            quantity: 4,
            card: {
              translations: [{ language: 'en', fullName: 'Test Card' }],
            },
          },
        ],
      });

      mockPrisma.cardTranslation.findMany.mockResolvedValue([
        { cardId: 'card-1', fullName: 'Test Card' },
      ]);

      mockPrisma.userCardCollection.findMany.mockResolvedValue([
        { cardId: 'card-1', quantity: 2, foilQuantity: 0 },
      ]);

      const percentage = await DeckCollectionService.calculateDeckCollectionPercentage(userId, deckId);

      expect(percentage).toBe(50); // 2 out of 4
    });
  });

  describe('calculateMultipleDeckPercentages', () => {
    it('should return empty map for empty deck IDs array', async () => {
      const userId = 'user-1';
      const deckIds: string[] = [];

      const result = await DeckCollectionService.calculateMultipleDeckPercentages(userId, deckIds);

      expect(result.size).toBe(0);
    });

    it('should calculate percentages for multiple decks', async () => {
      const userId = 'user-1';
      const deckIds = ['deck-1', 'deck-2'];

      mockPrisma.deck.findMany.mockResolvedValue([
        {
          id: 'deck-1',
          deckCards: [
            {
              cardId: 'card-1',
              quantity: 4,
              card: {
                translations: [{ language: 'en', fullName: 'Card A' }],
              },
            },
          ],
        },
        {
          id: 'deck-2',
          deckCards: [
            {
              cardId: 'card-2',
              quantity: 3,
              card: {
                translations: [{ language: 'en', fullName: 'Card B' }],
              },
            },
          ],
        },
      ]);

      mockPrisma.cardTranslation.findMany.mockResolvedValue([
        { cardId: 'card-1', fullName: 'Card A' },
        { cardId: 'card-2', fullName: 'Card B' },
      ]);

      mockPrisma.userCardCollection.findMany.mockResolvedValue([
        { cardId: 'card-1', quantity: 4, foilQuantity: 0 }, // 100% of deck-1
        { cardId: 'card-2', quantity: 1, foilQuantity: 0 }, // 33% of deck-2
      ]);

      const result = await DeckCollectionService.calculateMultipleDeckPercentages(userId, deckIds);

      expect(result.size).toBe(2);
      expect(result.get('deck-1')).toBe(100);
      expect(result.get('deck-2')).toBe(33); // Math.round((1/3) * 100)
    });

    it('should handle shared cards between decks efficiently', async () => {
      const userId = 'user-1';
      const deckIds = ['deck-1', 'deck-2'];

      // Both decks use the same card
      mockPrisma.deck.findMany.mockResolvedValue([
        {
          id: 'deck-1',
          deckCards: [
            {
              cardId: 'card-1',
              quantity: 4,
              card: {
                translations: [{ language: 'en', fullName: 'Shared Card' }],
              },
            },
          ],
        },
        {
          id: 'deck-2',
          deckCards: [
            {
              cardId: 'card-1',
              quantity: 2,
              card: {
                translations: [{ language: 'en', fullName: 'Shared Card' }],
              },
            },
          ],
        },
      ]);

      mockPrisma.cardTranslation.findMany.mockResolvedValue([
        { cardId: 'card-1', fullName: 'Shared Card' },
      ]);

      mockPrisma.userCardCollection.findMany.mockResolvedValue([
        { cardId: 'card-1', quantity: 3, foilQuantity: 0 },
      ]);

      const result = await DeckCollectionService.calculateMultipleDeckPercentages(userId, deckIds);

      expect(result.size).toBe(2);
      expect(result.get('deck-1')).toBe(75); // min(3, 4) = 3 out of 4
      expect(result.get('deck-2')).toBe(100); // min(3, 2) = 2 out of 2
    });

    it('should handle reprints across multiple decks', async () => {
      const userId = 'user-1';
      const deckIds = ['deck-1', 'deck-2'];

      mockPrisma.deck.findMany.mockResolvedValue([
        {
          id: 'deck-1',
          deckCards: [
            {
              cardId: 'card-1-set1',
              quantity: 4,
              card: {
                translations: [{ language: 'en', fullName: 'Mickey Mouse - Brave Little Tailor' }],
              },
            },
          ],
        },
        {
          id: 'deck-2',
          deckCards: [
            {
              cardId: 'card-1-set2',
              quantity: 3,
              card: {
                translations: [{ language: 'en', fullName: 'Mickey Mouse - Brave Little Tailor' }],
              },
            },
          ],
        },
      ]);

      mockPrisma.cardTranslation.findMany.mockResolvedValue([
        { cardId: 'card-1-set1', fullName: 'Mickey Mouse - Brave Little Tailor' },
        { cardId: 'card-1-set2', fullName: 'Mickey Mouse - Brave Little Tailor' },
      ]);

      mockPrisma.userCardCollection.findMany.mockResolvedValue([
        { cardId: 'card-1-set1', quantity: 2, foilQuantity: 0 },
        { cardId: 'card-1-set2', quantity: 2, foilQuantity: 0 },
      ]);

      const result = await DeckCollectionService.calculateMultipleDeckPercentages(userId, deckIds);

      expect(result.size).toBe(2);
      // Both decks should use the combined total of 4 cards
      expect(result.get('deck-1')).toBe(100); // min(4, 4) = 4 out of 4
      expect(result.get('deck-2')).toBe(100); // min(4, 3) = 3 out of 3
    });
  });
});
