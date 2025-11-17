import { describe, it, expect } from 'vitest';
import { compareDeckCards, calculateDeckStats, getManaCurveData } from './deckComparison';
import type { DeckWithCards } from '../types/deck.types';
import { DeckFormat } from '../types/deck.types';
import { CardType, CardRarity } from '../types/card.types';

describe('deckComparison', () => {
  const createMockCard = (id: string, globalId: number, name: string, cost: number, type: CardType = CardType.CHARACTER) => ({
    id,
    globalId,
    setCode: '1',
    number: globalId,
    variant: null,
    type,
    cost,
    inkwell: true,
    colors: ['Amber'],
    strength: 2,
    willpower: 3,
    lore: 1,
    moveCost: null,
    rarity: CardRarity.COMMON,
    imageUrl: `http://example.com/${id}.jpg`,
    imageFoilUrl: null,
    hasNonFoil: true,
    hasFoil: false,
    coreAllowed: true,
    coreBannedSince: null,
    infinityAllowed: true,
    infinityBannedSince: null,
    subtypes: type === CardType.CHARACTER ? ['Hero'] : [],
    artists: ['Artist 1'],
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    translations: [
      {
        id: `trans-${id}`,
        cardId: id,
        language: 'en',
        name,
        version: 'Test Version',
        fullName: `${name} - Test Version`,
        text: 'Some ability text',
        flavorText: 'Some flavor text',
        imageUrl: `http://example.com/${id}.jpg`,
        abilities: [],
        keywordAbilities: [],
          subtypes: [],
      },
    ],
  });

  const mockDeck1: DeckWithCards = {
    id: 'deck-1',
    userId: 'user-1',
    name: 'Test Deck 1',
    description: 'A test deck',
    format: DeckFormat.CORE,
    colors: ['Amber'],
    archetypes: ['Aggro'],
    isValid: true,
    isPublic: false,
    sharedWithTeam: true,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    deckCards: [
      {
        id: 'dc-1',
        deckId: 'deck-1',
        cardId: 'card-1',
        quantity: 2,
        isSideboard: false,
        card: createMockCard('card-1', 1, 'Mickey Mouse', 3),
      },
      {
        id: 'dc-2',
        deckId: 'deck-1',
        cardId: 'card-2',
        quantity: 4,
        isSideboard: false,
        card: createMockCard('card-2', 2, 'Donald Duck', 1, CardType.ACTION),
      },
    ],
  };

  const mockDeck2: DeckWithCards = {
    id: 'deck-2',
    userId: 'user-1',
    name: 'Test Deck 2',
    description: 'Another test deck',
    format: DeckFormat.CORE,
    colors: ['Amber'],
    archetypes: ['Control'],
    isValid: true,
    isPublic: false,
    sharedWithTeam: true,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    deckCards: [
      {
        id: 'dc-3',
        deckId: 'deck-2',
        cardId: 'card-2',
        quantity: 3,
        isSideboard: false,
        card: createMockCard('card-2', 2, 'Donald Duck', 1, CardType.ACTION),
      },
      {
        id: 'dc-4',
        deckId: 'deck-2',
        cardId: 'card-3',
        quantity: 2,
        isSideboard: false,
        card: createMockCard('card-3', 3, 'Goofy', 4),
      },
    ],
  };

  describe('compareDeckCards', () => {
    it('should identify cards only in deck 1', () => {
      const result = compareDeckCards(mockDeck1, mockDeck2);

      expect(result.onlyInDeck1).toHaveLength(1);
      expect(result.onlyInDeck1[0].cardId).toBe('card-1');
      expect(result.onlyInDeck1[0].deck1Quantity).toBe(2);
      expect(result.onlyInDeck1[0].deck2Quantity).toBeNull();
    });

    it('should identify cards only in deck 2', () => {
      const result = compareDeckCards(mockDeck1, mockDeck2);

      expect(result.onlyInDeck2).toHaveLength(1);
      expect(result.onlyInDeck2[0].cardId).toBe('card-3');
      expect(result.onlyInDeck2[0].deck1Quantity).toBeNull();
      expect(result.onlyInDeck2[0].deck2Quantity).toBe(2);
    });

    it('should identify common cards', () => {
      const result = compareDeckCards(mockDeck1, mockDeck2);

      expect(result.common).toHaveLength(1);
      expect(result.common[0].cardId).toBe('card-2');
      expect(result.common[0].deck1Quantity).toBe(4);
      expect(result.common[0].deck2Quantity).toBe(3);
    });

    it('should identify quantity differences', () => {
      const result = compareDeckCards(mockDeck1, mockDeck2);

      expect(result.quantityDiffs).toHaveLength(1);
      expect(result.quantityDiffs[0].cardId).toBe('card-2');
      expect(result.quantityDiffs[0].deck1Quantity).toBe(4);
      expect(result.quantityDiffs[0].deck2Quantity).toBe(3);
    });

    it('should exclude sideboard cards from comparison', () => {
      const deckWithSideboard1: DeckWithCards = {
        ...mockDeck1,
        deckCards: [
          ...mockDeck1.deckCards,
          {
            id: 'dc-sb-1',
            deckId: 'deck-1',
            cardId: 'card-4',
            quantity: 2,
            isSideboard: true,
            card: createMockCard('card-4', 4, 'Sideboard Card 1', 2),
          },
        ],
      };

      const deckWithSideboard2: DeckWithCards = {
        ...mockDeck2,
        deckCards: [
          ...mockDeck2.deckCards,
          {
            id: 'dc-sb-2',
            deckId: 'deck-2',
            cardId: 'card-5',
            quantity: 3,
            isSideboard: true,
            card: createMockCard('card-5', 5, 'Sideboard Card 2', 3),
          },
        ],
      };

      const result = compareDeckCards(deckWithSideboard1, deckWithSideboard2);

      // Should only compare main deck cards
      expect(result.onlyInDeck1).toHaveLength(1);
      expect(result.onlyInDeck1[0].cardId).toBe('card-1');
      expect(result.onlyInDeck2).toHaveLength(1);
      expect(result.onlyInDeck2[0].cardId).toBe('card-3');

      // Sideboard cards should not appear in any category
      const allCardIds = [
        ...result.onlyInDeck1.map((c) => c.cardId),
        ...result.onlyInDeck2.map((c) => c.cardId),
        ...result.common.map((c) => c.cardId),
      ];
      expect(allCardIds).not.toContain('card-4');
      expect(allCardIds).not.toContain('card-5');
    });

    it('should sort cards by cost then by name', () => {
      const deck1WithMultiple: DeckWithCards = {
        ...mockDeck1,
        deckCards: [
          {
            id: 'dc-1',
            deckId: 'deck-1',
            cardId: 'card-1',
            quantity: 2,
            isSideboard: false,
            card: createMockCard('card-1', 1, 'Zebra', 3),
          },
          {
            id: 'dc-2',
            deckId: 'deck-1',
            cardId: 'card-2',
            quantity: 4,
            isSideboard: false,
            card: createMockCard('card-2', 2, 'Apple', 1),
          },
          {
            id: 'dc-3',
            deckId: 'deck-1',
            cardId: 'card-3',
            quantity: 1,
            isSideboard: false,
            card: createMockCard('card-3', 3, 'Banana', 1),
          },
        ],
      };

      const emptyDeck: DeckWithCards = {
        ...mockDeck2,
        deckCards: [],
      };

      const result = compareDeckCards(deck1WithMultiple, emptyDeck);

      // Should be sorted by cost (1, 1, 3) then by name (Apple, Banana, Zebra)
      expect(result.onlyInDeck1).toHaveLength(3);
      expect(result.onlyInDeck1[0].card.translations[0].name).toBe('Apple');
      expect(result.onlyInDeck1[1].card.translations[0].name).toBe('Banana');
      expect(result.onlyInDeck1[2].card.translations[0].name).toBe('Zebra');
    });
  });

  describe('calculateDeckStats', () => {
    it('should calculate total cards correctly', () => {
      const stats = calculateDeckStats(mockDeck1);

      expect(stats.totalCards).toBe(6); // 2 + 4
    });

    it('should calculate unique cards correctly', () => {
      const stats = calculateDeckStats(mockDeck1);

      expect(stats.uniqueCards).toBe(2);
    });

    it('should calculate average cost correctly', () => {
      const stats = calculateDeckStats(mockDeck1);

      // (3*2 + 1*4) / 6 = 10/6 = 1.666...
      expect(stats.averageCost).toBeCloseTo(1.67, 2);
    });

    it('should build mana curve correctly', () => {
      const stats = calculateDeckStats(mockDeck1);

      expect(stats.manaCurve[1]).toBe(4); // 4 cards with cost 1
      expect(stats.manaCurve[3]).toBe(2); // 2 cards with cost 3
    });

    it('should calculate type distribution', () => {
      const stats = calculateDeckStats(mockDeck1);

      expect(stats.typeDistribution[CardType.CHARACTER]).toBe(2);
      expect(stats.typeDistribution[CardType.ACTION]).toBe(4);
    });

    it('should calculate inkable vs non-inkable cards', () => {
      const deckWithMixedInkwell: DeckWithCards = {
        ...mockDeck1,
        deckCards: [
          {
            id: 'dc-1',
            deckId: 'deck-1',
            cardId: 'card-1',
            quantity: 3,
            isSideboard: false,
            card: { ...createMockCard('card-1', 1, 'Inkable', 2), inkwell: true },
          },
          {
            id: 'dc-2',
            deckId: 'deck-1',
            cardId: 'card-2',
            quantity: 2,
            isSideboard: false,
            card: { ...createMockCard('card-2', 2, 'Non-Inkable', 3), inkwell: false },
          },
        ],
      };

      const stats = calculateDeckStats(deckWithMixedInkwell);

      expect(stats.inkableCards).toBe(3);
      expect(stats.nonInkableCards).toBe(2);
    });

    it('should calculate subtype distribution for CHARACTER cards', () => {
      const deckWithSubtypes: DeckWithCards = {
        ...mockDeck1,
        deckCards: [
          {
            id: 'dc-1',
            deckId: 'deck-1',
            cardId: 'card-1',
            quantity: 2,
            isSideboard: false,
            card: {
              ...createMockCard('card-1', 1, 'Hero Character', 2),
              type: CardType.CHARACTER,
              translations: [
                {
                  ...createMockCard('card-1', 1, 'Hero Character', 2).translations[0],
                  subtypes: ['Hero', 'Warrior'],
                },
              ],
            },
          },
          {
            id: 'dc-2',
            deckId: 'deck-1',
            cardId: 'card-2',
            quantity: 3,
            isSideboard: false,
            card: {
              ...createMockCard('card-2', 2, 'Villain Character', 3),
              type: CardType.CHARACTER,
              translations: [
                {
                  ...createMockCard('card-2', 2, 'Villain Character', 3).translations[0],
                  subtypes: ['Villain'],
                },
              ],
            },
          },
          {
            id: 'dc-3',
            deckId: 'deck-1',
            cardId: 'card-3',
            quantity: 1,
            isSideboard: false,
            card: {
              ...createMockCard('card-3', 3, 'Action Card', 1),
              type: CardType.ACTION,
            },
          },
        ],
      };

      const stats = calculateDeckStats(deckWithSubtypes);

      expect(stats.subtypeDistribution['Hero']).toBe(2);
      expect(stats.subtypeDistribution['Warrior']).toBe(2);
      expect(stats.subtypeDistribution['Villain']).toBe(3);
    });

    it('should exclude sideboard cards from statistics', () => {
      const deckWithSideboard: DeckWithCards = {
        ...mockDeck1,
        deckCards: [
          ...mockDeck1.deckCards,
          {
            id: 'dc-sb-1',
            deckId: 'deck-1',
            cardId: 'card-4',
            quantity: 5,
            isSideboard: true,
            card: createMockCard('card-4', 4, 'Sideboard Card', 10),
          },
        ],
      };

      const stats = calculateDeckStats(deckWithSideboard);

      // Total cards should only count main deck (2 + 4 = 6), not sideboard (5)
      expect(stats.totalCards).toBe(6);
      expect(stats.uniqueCards).toBe(2); // Only 2 main deck cards

      // Mana curve should not include cost 10 from sideboard
      expect(stats.manaCurve[10]).toBeUndefined();

      // Average cost should only consider main deck
      // (3*2 + 1*4) / 6 = 10/6 = 1.666...
      expect(stats.averageCost).toBeCloseTo(1.67, 2);
    });
  });

  describe('getManaCurveData', () => {
    it('should return mana curve data from 0 to 9', () => {
      const stats = calculateDeckStats(mockDeck1);
      const curveData = getManaCurveData(stats);

      // Should have entries for 0-9
      expect(curveData.length).toBeGreaterThan(0);
      expect(curveData.some((d) => d.cost === '0')).toBe(true);
      expect(curveData.some((d) => d.cost === '1')).toBe(true);
      expect(curveData.some((d) => d.cost === '9')).toBe(true);
    });

    it('should group 10+ costs together', () => {
      const mockStats = {
        totalCards: 20,
        uniqueCards: 4,
        manaCurve: {
          1: 5,
          2: 3,
          10: 2,
          11: 1,
          12: 3,
        },
        typeDistribution: {},
        colorDistribution: {},
        averageCost: 5,
        inkableCards: 10,
        nonInkableCards: 10,
        subtypeDistribution: {},
      };

      const curveData = getManaCurveData(mockStats);
      const tenPlusEntry = curveData.find((d) => d.cost === '10+');

      // Should sum up all costs >= 10 (2 + 1 + 3 = 6)
      expect(tenPlusEntry?.count).toBe(6);
    });

    it('should return 0 for costs with no cards', () => {
      const stats = calculateDeckStats(mockDeck1);
      const curveData = getManaCurveData(stats);

      const cost5Entry = curveData.find((d) => d.cost === '5');
      expect(cost5Entry?.count).toBe(0);
    });
  });
});
