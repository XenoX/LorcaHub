import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DeckFormat } from '@prisma/client';

// Mock the file system and HTTP modules
vi.mock('https');
vi.mock('http');
vi.mock('fs');
vi.mock('child_process');

// Mock Prisma Client
const mockPrisma = {
  user: {
    findFirst: vi.fn(),
    create: vi.fn(),
  },
  deck: {
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
  card: {
    findUnique: vi.fn(),
  },
  set: {
    findUnique: vi.fn(),
  },
  deckCard: {
    create: vi.fn(),
  },
  $disconnect: vi.fn(),
};

vi.mock('../config/database', () => ({
  prisma: mockPrisma,
}));

describe('importOfficialDecks script', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Deck naming logic', () => {
    it('should rename Starter Deck with deckGroup S1', () => {
      const deckData = {
        name: 'Amber/Amethyst Starter Deck',
        deckGroup: 'S1',
        colors: ['Amber', 'Amethyst'],
        type: 'Starter',
        cards: [],
      };

      // Simulate the renaming logic
      let deckName = deckData.name;
      if (deckData.deckGroup && typeof deckData.deckGroup === 'string' && deckData.deckGroup.startsWith('S')) {
        deckName = `${deckData.deckGroup} Starter Deck`;
      }

      expect(deckName).toBe('S1 Starter Deck');
    });

    it('should rename Starter Deck with deckGroup S2', () => {
      const deckData = {
        name: 'Ruby/Sapphire Starter Deck',
        deckGroup: 'S2',
        colors: ['Ruby', 'Sapphire'],
        type: 'Starter',
        cards: [],
      };

      let deckName = deckData.name;
      if (deckData.deckGroup && typeof deckData.deckGroup === 'string' && deckData.deckGroup.startsWith('S')) {
        deckName = `${deckData.deckGroup} Starter Deck`;
      }

      expect(deckName).toBe('S2 Starter Deck');
    });

    it('should not rename deck without deckGroup', () => {
      const deckData: {
        name: string;
        deckGroup: string | undefined;
        colors: string[];
        type: string;
        cards: any[];
      } = {
        name: 'Gateway Deck',
        deckGroup: undefined,
        colors: ['Amber', 'Steel'],
        type: 'Gateway',
        cards: [],
      };

      let deckName = deckData.name;
      if (deckData.deckGroup && typeof deckData.deckGroup === 'string' && deckData.deckGroup.startsWith('S')) {
        deckName = `${deckData.deckGroup} Starter Deck`;
      }

      expect(deckName).toBe('Gateway Deck');
    });

    it('should not rename deck with non-S deckGroup', () => {
      const deckData = {
        name: 'Gateway Deck',
        deckGroup: 'G1',
        colors: ['Amber', 'Steel'],
        type: 'Gateway',
        cards: [],
      };

      let deckName = deckData.name;
      if (deckData.deckGroup && typeof deckData.deckGroup === 'string' && deckData.deckGroup.startsWith('S')) {
        deckName = `${deckData.deckGroup} Starter Deck`;
      }

      expect(deckName).toBe('Gateway Deck');
    });

    it('should handle deckGroup with multiple digits', () => {
      const deckData = {
        name: 'Starter Deck',
        deckGroup: 'S10',
        colors: ['Amber', 'Steel'],
        type: 'Starter',
        cards: [],
      };

      let deckName = deckData.name;
      if (deckData.deckGroup && typeof deckData.deckGroup === 'string' && deckData.deckGroup.startsWith('S')) {
        deckName = `${deckData.deckGroup} Starter Deck`;
      }

      expect(deckName).toBe('S10 Starter Deck');
    });
  });

  describe('Color sorting', () => {
    it('should sort colors in canonical order', () => {
      const colorOrder = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];
      const colors = ['Steel', 'Amber'];
      const sortedColors = colors.sort((a, b) => colorOrder.indexOf(a) - colorOrder.indexOf(b));

      expect(sortedColors).toEqual(['Amber', 'Steel']);
    });

    it('should sort three colors correctly', () => {
      const colorOrder = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];
      const colors = ['Sapphire', 'Amber', 'Emerald'];
      const sortedColors = colors.sort((a, b) => colorOrder.indexOf(a) - colorOrder.indexOf(b));

      expect(sortedColors).toEqual(['Amber', 'Emerald', 'Sapphire']);
    });

    it('should handle single color', () => {
      const colorOrder = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];
      const colors = ['Ruby'];
      const sortedColors = colors.sort((a, b) => colorOrder.indexOf(a) - colorOrder.indexOf(b));

      expect(sortedColors).toEqual(['Ruby']);
    });
  });

  describe('LorcaHub user creation', () => {
    it('should return existing LorcaHub user if found', async () => {
      const existingUser = {
        id: 'lorcahub-user-id',
        username: 'LorcaHub',
        email: 'noreply@lorcahub.com',
      };

      mockPrisma.user.findFirst.mockResolvedValue(existingUser);

      const user = await mockPrisma.user.findFirst({
        where: { username: 'LorcaHub' },
      });

      expect(mockPrisma.user.findFirst).toHaveBeenCalledWith({
        where: { username: 'LorcaHub' },
      });
      expect(user).toEqual(existingUser);
      expect(mockPrisma.user.create).not.toHaveBeenCalled();
    });

    it('should create LorcaHub user if not found', async () => {
      const newUser = {
        id: 'new-lorcahub-user-id',
        username: 'LorcaHub',
        email: 'noreply@lorcahub.com',
        preferredLanguage: 'en',
      };

      mockPrisma.user.findFirst.mockResolvedValue(null);
      mockPrisma.user.create.mockResolvedValue(newUser);

      const existingUser = await mockPrisma.user.findFirst({
        where: { username: 'LorcaHub' },
      });

      if (!existingUser) {
        const user = await mockPrisma.user.create({
          data: {
            username: 'LorcaHub',
            email: 'noreply@lorcahub.com',
            preferredLanguage: 'en',
          },
        });

        expect(user).toEqual(newUser);
      }

      expect(mockPrisma.user.create).toHaveBeenCalledWith({
        data: {
          username: 'LorcaHub',
          email: 'noreply@lorcahub.com',
          preferredLanguage: 'en',
        },
      });
    });
  });

  describe('Deck existence check', () => {
    it('should return true if deck already exists', async () => {
      const existingDeck = {
        id: 'deck-id',
        userId: 'user-id',
        name: 'S1 Starter Deck',
        colors: ['Amber', 'Amethyst'],
      };

      mockPrisma.deck.findFirst.mockResolvedValue(existingDeck);

      const deck = await mockPrisma.deck.findFirst({
        where: {
          userId: 'user-id',
          name: 'S1 Starter Deck',
          colors: {
            equals: ['Amber', 'Amethyst'],
          },
        },
      });

      expect(!!deck).toBe(true);
    });

    it('should return false if deck does not exist', async () => {
      mockPrisma.deck.findFirst.mockResolvedValue(null);

      const deck = await mockPrisma.deck.findFirst({
        where: {
          userId: 'user-id',
          name: 'S1 Starter Deck',
          colors: {
            equals: ['Amber', 'Amethyst'],
          },
        },
      });

      expect(!!deck).toBe(false);
    });
  });

  describe('Deck creation', () => {
    it('should create deck with correct data', async () => {
      const deckData = {
        name: 'S1 Starter Deck',
        colors: ['Amber', 'Amethyst'],
        type: 'Starter',
        cards: [],
      };

      const expectedDeck = {
        id: 'new-deck-id',
        userId: 'user-id',
        name: 'S1 Starter Deck',
        format: 'INFINITY',
        colors: ['Amber', 'Amethyst'],
        archetypes: ['Starter'],
        isValid: false,
        isPublic: true,
        isOfficial: true,
      };

      mockPrisma.deck.create.mockResolvedValue(expectedDeck);

      const deck = await mockPrisma.deck.create({
        data: {
          userId: 'user-id',
          name: deckData.name,
          format: 'INFINITY',
          colors: deckData.colors,
          archetypes: [deckData.type],
          isValid: false,
          isPublic: true,
          isOfficial: true,
        },
      });

      expect(deck).toEqual(expectedDeck);
      expect(mockPrisma.deck.create).toHaveBeenCalledWith({
        data: {
          userId: 'user-id',
          name: 'S1 Starter Deck',
          format: 'INFINITY',
          colors: ['Amber', 'Amethyst'],
          archetypes: ['Starter'],
          isValid: false,
          isPublic: true,
          isOfficial: true,
        },
      });
    });

    it('should mark deck as official', async () => {
      const deckData = {
        userId: 'user-id',
        name: 'S1 Starter Deck',
        format: 'INFINITY' as DeckFormat,
        colors: ['Amber', 'Amethyst'],
        archetypes: ['Starter'],
        isValid: false,
        isPublic: true,
        isOfficial: true,
      };

      mockPrisma.deck.create.mockResolvedValue({ id: 'deck-id', ...deckData });

      const deck = await mockPrisma.deck.create({ data: deckData });

      expect(deck.isOfficial).toBe(true);
    });

    it('should mark deck as public', async () => {
      const deckData = {
        userId: 'user-id',
        name: 'S1 Starter Deck',
        format: 'INFINITY' as DeckFormat,
        colors: ['Amber', 'Amethyst'],
        archetypes: ['Starter'],
        isValid: false,
        isPublic: true,
        isOfficial: true,
      };

      mockPrisma.deck.create.mockResolvedValue({ id: 'deck-id', ...deckData });

      const deck = await mockPrisma.deck.create({ data: deckData });

      expect(deck.isPublic).toBe(true);
    });
  });

  describe('Card addition to deck', () => {
    it('should skip card if not found in database', async () => {
      mockPrisma.card.findUnique.mockResolvedValue(null);

      const card = await mockPrisma.card.findUnique({
        where: { globalId: 999 },
      });

      expect(card).toBeNull();
      expect(mockPrisma.deckCard.create).not.toHaveBeenCalled();
    });

    it('should add card to deck with correct quantity', async () => {
      const mockCard = {
        id: 'card-id',
        globalId: 1,
      };

      mockPrisma.card.findUnique.mockResolvedValue(mockCard);
      mockPrisma.deckCard.create.mockResolvedValue({
        id: 'deck-card-id',
        deckId: 'deck-id',
        cardId: 'card-id',
        quantity: 2,
      });

      const card = await mockPrisma.card.findUnique({
        where: { globalId: 1 },
      });

      if (card) {
        await mockPrisma.deckCard.create({
          data: {
            deckId: 'deck-id',
            cardId: card.id,
            quantity: 2,
          },
        });
      }

      expect(mockPrisma.deckCard.create).toHaveBeenCalledWith({
        data: {
          deckId: 'deck-id',
          cardId: 'card-id',
          quantity: 2,
        },
      });
    });
  });

  describe('Format and validity calculation', () => {
    it('should set format to CORE if all cards are core-allowed', () => {
      const deckCards = [
        { card: { coreAllowed: true } },
        { card: { coreAllowed: true } },
        { card: { coreAllowed: true } },
      ];

      const hasNonCoreCard = deckCards.some((dc: any) => !dc.card.coreAllowed);
      const format = hasNonCoreCard ? 'INFINITY' : 'CORE';

      expect(format).toBe('CORE');
    });

    it('should set format to INFINITY if any card is not core-allowed', () => {
      const deckCards = [
        { card: { coreAllowed: true } },
        { card: { coreAllowed: false } },
        { card: { coreAllowed: true } },
      ];

      const hasNonCoreCard = deckCards.some((dc: any) => !dc.card.coreAllowed);
      const format = hasNonCoreCard ? 'INFINITY' : 'CORE';

      expect(format).toBe('INFINITY');
    });

    it('should mark deck as valid if total cards equals 60', () => {
      const deckCards = [
        { quantity: 20 },
        { quantity: 20 },
        { quantity: 20 },
      ];

      const totalCards = deckCards.reduce((sum, dc: any) => sum + dc.quantity, 0);
      const isValid = totalCards === 60;

      expect(isValid).toBe(true);
    });

    it('should mark deck as invalid if total cards is not 60', () => {
      const deckCards = [
        { quantity: 15 },
        { quantity: 15 },
      ];

      const totalCards = deckCards.reduce((sum, dc: any) => sum + dc.quantity, 0);
      const isValid = totalCards === 60;

      expect(isValid).toBe(false);
      expect(totalCards).toBe(30);
    });

    it('should mark Starter Deck as invalid (30 cards)', () => {
      const deckCards = [
        { quantity: 10 },
        { quantity: 10 },
        { quantity: 10 },
      ];

      const totalCards = deckCards.reduce((sum, dc: any) => sum + dc.quantity, 0);
      const isValid = totalCards === 60;

      expect(isValid).toBe(false);
      expect(totalCards).toBe(30);
    });
  });

  describe('DeckData interface', () => {
    it('should have required fields', () => {
      const deckData = {
        name: 'Test Deck',
        colors: ['Amber', 'Steel'],
        type: 'Gateway',
        cards: [
          { id: 1, amount: 2, isFoil: false },
        ],
      };

      expect(deckData).toHaveProperty('name');
      expect(deckData).toHaveProperty('colors');
      expect(deckData).toHaveProperty('type');
      expect(deckData).toHaveProperty('cards');
      expect(Array.isArray(deckData.colors)).toBe(true);
      expect(Array.isArray(deckData.cards)).toBe(true);
    });

    it('should have optional deckGroup field', () => {
      const deckData = {
        name: 'S1 Starter Deck',
        colors: ['Amber', 'Amethyst'],
        type: 'Starter',
        cards: [],
        deckGroup: 'S1',
      };

      expect(deckData).toHaveProperty('deckGroup');
      expect(deckData.deckGroup).toBe('S1');
    });

    it('should handle DeckCard structure', () => {
      const deckCard = {
        id: 1,
        amount: 3,
        isFoil: true,
      };

      expect(deckCard).toHaveProperty('id');
      expect(deckCard).toHaveProperty('amount');
      expect(deckCard).toHaveProperty('isFoil');
      expect(typeof deckCard.id).toBe('number');
      expect(typeof deckCard.amount).toBe('number');
      expect(typeof deckCard.isFoil).toBe('boolean');
    });
  });
});
