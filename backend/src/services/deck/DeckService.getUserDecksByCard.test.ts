import { describe, it, expect, vi, beforeEach } from 'vitest';

const { mockPrisma } = vi.hoisted(() => {
  return {
    mockPrisma: {
      deck: {
        findMany: vi.fn(),
      },
    },
  };
});

vi.mock('../../config/database', () => ({
  prisma: mockPrisma,
}));

import { DeckService } from './DeckService';

describe('DeckService - getUserDecksByCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return decks belonging to the user that contain the specified card', async () => {
    const userId = 'user-123';
    const cardId = 'card-456';

    const mockDecks = [
      { id: 'deck-1', name: 'Amber Steel Aggro', colors: ['Amber', 'Steel'], format: 'CORE' },
      { id: 'deck-2', name: 'Amber Ruby Midrange', colors: ['Amber', 'Ruby'], format: 'INFINITY' },
    ];

    mockPrisma.deck.findMany.mockResolvedValue(mockDecks);

    const result = await DeckService.getUserDecksByCard(userId, cardId);

    expect(mockPrisma.deck.findMany).toHaveBeenCalledWith({
      where: {
        userId,
        deckCards: { some: { cardId } },
      },
      select: {
        id: true,
        name: true,
        colors: true,
        format: true,
      },
      orderBy: { updatedAt: 'desc' },
    });

    expect(result).toEqual(mockDecks);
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
      { id: 'deck-1', name: 'My Deck', colors: ['Amber'], format: 'CORE' },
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

  it('should only select id, name, colors and format fields', async () => {
    const userId = 'user-123';
    const cardId = 'card-456';

    mockPrisma.deck.findMany.mockResolvedValue([]);

    await DeckService.getUserDecksByCard(userId, cardId);

    const callArgs = mockPrisma.deck.findMany.mock.calls[0][0];
    expect(callArgs.select).toEqual({
      id: true,
      name: true,
      colors: true,
      format: true,
    });
  });
});
