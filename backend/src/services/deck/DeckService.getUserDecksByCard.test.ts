import { describe, it, expect, vi, beforeEach } from 'vitest';

const { mockPrisma, mockGetCardReprints } = vi.hoisted(() => {
  return {
    mockPrisma: {
      deck: {
        findMany: vi.fn(),
      },
    },
    mockGetCardReprints: vi.fn(),
  };
});

vi.mock('../../config/database', () => ({
  prisma: mockPrisma,
}));

vi.mock('../cards/CardService', () => ({
  CardService: {
    getCardReprints: mockGetCardReprints,
  },
}));

import { DeckService } from './DeckService';

describe('DeckService - getUserDecksByCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // By default, the card has no known reprints (falls back to the given cardId)
    mockGetCardReprints.mockResolvedValue([]);
  });

  it('should return decks belonging to the user that contain the specified card', async () => {
    const userId = 'user-123';
    const cardId = 'card-456';

    const mockDecks = [
      { id: 'deck-1', name: 'Amber Steel Aggro', colors: ['Amber', 'Steel'], format: 'CORE', deckCards: [{ cardId, isSideboard: false, quantity: 3 }] },
      { id: 'deck-2', name: 'Amber Ruby Midrange', colors: ['Amber', 'Ruby'], format: 'INFINITY', deckCards: [{ cardId, isSideboard: false, quantity: 2 }] },
    ];

    mockPrisma.deck.findMany.mockResolvedValue(mockDecks);

    const result = await DeckService.getUserDecksByCard(userId, cardId);

    expect(mockPrisma.deck.findMany).toHaveBeenCalledWith({
      where: {
        userId,
        deckCards: { some: { cardId: { in: [cardId] } } },
      },
      select: {
        id: true,
        name: true,
        colors: true,
        kind: true,
        format: true,
        deckCards: {
          where: { cardId: { in: [cardId] } },
          select: { cardId: true, isSideboard: true, quantity: true },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    expect(result).toEqual([
      { id: 'deck-1', name: 'Amber Steel Aggro', colors: ['Amber', 'Steel'], format: 'CORE', quantity: 3, entries: [{ cardId, isSideboard: false, quantity: 3 }] },
      { id: 'deck-2', name: 'Amber Ruby Midrange', colors: ['Amber', 'Ruby'], format: 'INFINITY', quantity: 2, entries: [{ cardId, isSideboard: false, quantity: 2 }] },
    ]);
    expect(result).toHaveLength(2);
  });

  it('should return empty array when no decks contain the card', async () => {
    const userId = 'user-123';
    const cardId = 'card-nonexistent';

    mockPrisma.deck.findMany.mockResolvedValue([]);

    const result = await DeckService.getUserDecksByCard(userId, cardId);

    expect(result).toEqual([]);
    expect(result).toHaveLength(0);
  });

  it('should only return decks owned by the specified user', async () => {
    const userId = 'user-123';
    const cardId = 'card-456';

    mockPrisma.deck.findMany.mockResolvedValue([
      { id: 'deck-1', name: 'My Deck', colors: ['Amber'], format: 'CORE', deckCards: [{ quantity: 4 }] },
    ]);

    await DeckService.getUserDecksByCard(userId, cardId);

    // Verify the query filters by userId
    const callArgs = mockPrisma.deck.findMany.mock.calls[0][0];
    expect(callArgs.where.userId).toBe(userId);
  });

  it('should order results by updatedAt descending', async () => {
    const userId = 'user-123';
    const cardId = 'card-456';

    mockPrisma.deck.findMany.mockResolvedValue([]);

    await DeckService.getUserDecksByCard(userId, cardId);

    const callArgs = mockPrisma.deck.findMany.mock.calls[0][0];
    expect(callArgs.orderBy).toEqual({ updatedAt: 'desc' });
  });

  it('should select id, name, colors, format and deckCards entry fields', async () => {
    const userId = 'user-123';
    const cardId = 'card-456';

    mockPrisma.deck.findMany.mockResolvedValue([]);

    await DeckService.getUserDecksByCard(userId, cardId);

    const callArgs = mockPrisma.deck.findMany.mock.calls[0][0];
    expect(callArgs.select).toEqual({
      id: true,
      name: true,
      colors: true,
      kind: true,
      format: true,
      deckCards: {
        where: { cardId: { in: [cardId] } },
        select: { cardId: true, isSideboard: true, quantity: true },
      },
    });
  });

  it('should include decks that only contain a reprint of the requested card', async () => {
    const userId = 'user-123';
    const cardId = 'card-tfc-1';
    const reprintCardId = 'card-roj-1';

    mockGetCardReprints.mockResolvedValue([
      { id: cardId, setCode: '1', number: 1, variant: null, hasNonFoil: true, hasFoil: true, imageUrl: '', fullName: 'Mickey Mouse - Brave Little Tailor' },
      { id: reprintCardId, setCode: '8', number: 1, variant: null, hasNonFoil: true, hasFoil: true, imageUrl: '', fullName: 'Mickey Mouse - Brave Little Tailor' },
    ]);

    mockPrisma.deck.findMany.mockResolvedValue([
      { id: 'deck-1', name: 'Reprint Deck', colors: ['Amber'], format: 'CORE', deckCards: [{ cardId: reprintCardId, isSideboard: false, quantity: 2 }] },
    ]);

    const result = await DeckService.getUserDecksByCard(userId, cardId);

    const callArgs = mockPrisma.deck.findMany.mock.calls[0][0];
    expect(callArgs.where.deckCards.some.cardId.in).toEqual([cardId, reprintCardId]);
    expect(result).toEqual([
      { id: 'deck-1', name: 'Reprint Deck', colors: ['Amber'], format: 'CORE', quantity: 2, entries: [{ cardId: reprintCardId, isSideboard: false, quantity: 2 }] },
    ]);
  });

  it('should sum quantities across the original card and its reprints within the same deck', async () => {
    const userId = 'user-123';
    const cardId = 'card-tfc-1';
    const reprintCardId = 'card-roj-1';

    mockGetCardReprints.mockResolvedValue([
      { id: cardId, setCode: '1', number: 1, variant: null, hasNonFoil: true, hasFoil: true, imageUrl: '', fullName: 'Mickey Mouse - Brave Little Tailor' },
      { id: reprintCardId, setCode: '8', number: 1, variant: null, hasNonFoil: true, hasFoil: true, imageUrl: '', fullName: 'Mickey Mouse - Brave Little Tailor' },
    ]);

    mockPrisma.deck.findMany.mockResolvedValue([
      { id: 'deck-1', name: 'Mixed Printings Deck', colors: ['Amber'], format: 'CORE', deckCards: [
        { cardId, isSideboard: false, quantity: 2 },
        { cardId: reprintCardId, isSideboard: true, quantity: 1 },
      ] },
    ]);

    const result = await DeckService.getUserDecksByCard(userId, cardId);

    expect(result).toEqual([
      {
        id: 'deck-1', name: 'Mixed Printings Deck', colors: ['Amber'], format: 'CORE', quantity: 3,
        entries: [
          { cardId, isSideboard: false, quantity: 2 },
          { cardId: reprintCardId, isSideboard: true, quantity: 1 },
        ],
      },
    ]);
  });
});
