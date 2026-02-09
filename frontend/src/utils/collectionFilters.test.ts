import { describe, it, expect } from 'vitest';
import { applyCollectionFilters, hasActiveFilters } from './collectionFilters';
import type { UserCardCollection, CollectionFilters } from '@/types/collection.types';
import { CardType, CardRarity } from '@/types/card.types';
import { createMockCard } from '@/test-utils/mocks';

function createCollectionItem(
  overrides: Partial<UserCardCollection> = {},
  cardOverrides: Parameters<typeof createMockCard>[0] = {}
): UserCardCollection {
  return {
    id: 'col-1',
    userId: 'user-1',
    cardId: 'card-1',
    quantity: 1,
    foilQuantity: 0,
    wishQuantity: 0,
    wishFoilQuantity: 0,
    tradeQuantity: 0,
    tradeFoilQuantity: 0,
    card: createMockCard(cardOverrides),
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

const defaultFilters: CollectionFilters = {
  foilMode: 'all',
  collectionMode: 'master',
  playsetQuantity: 4,
};

describe('applyCollectionFilters', () => {
  describe('query filter', () => {
    it('should filter by card name (case-insensitive)', () => {
      const collection = [
        createCollectionItem({}, {
          translations: [
            { id: 't1', cardId: 'c1', language: 'en', name: 'Mickey', fullName: 'Mickey Mouse - Brave', text: '', imageUrl: '', abilities: [], keywordAbilities: [], subtypes: [], version: null, flavorText: null },
          ],
        }),
        createCollectionItem({ id: 'col-2' }, {
          id: 'card-2',
          translations: [
            { id: 't2', cardId: 'c2', language: 'en', name: 'Elsa', fullName: 'Elsa - Snow Queen', text: '', imageUrl: '', abilities: [], keywordAbilities: [], subtypes: [], version: null, flavorText: null },
          ],
        }),
      ];

      const result = applyCollectionFilters(collection, {
        ...defaultFilters,
        query: 'mickey',
      });
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('col-1');
    });

    it('should return all cards when query is empty', () => {
      const collection = [
        createCollectionItem(),
        createCollectionItem({ id: 'col-2' }),
      ];

      const result = applyCollectionFilters(collection, {
        ...defaultFilters,
        query: '',
      });
      expect(result).toHaveLength(2);
    });

    it('should trim whitespace from query', () => {
      const collection = [
        createCollectionItem({}, {
          translations: [
            { id: 't1', cardId: 'c1', language: 'en', name: 'Mickey', fullName: 'Mickey Mouse', text: '', imageUrl: '', abilities: [], keywordAbilities: [], subtypes: [], version: null, flavorText: null },
          ],
        }),
      ];

      const result = applyCollectionFilters(collection, {
        ...defaultFilters,
        query: '  Mickey  ',
      });
      expect(result).toHaveLength(1);
    });
  });

  describe('color filter', () => {
    it('should filter by color (OR logic within colors)', () => {
      const collection = [
        createCollectionItem({ id: 'col-amber' }, { colors: ['Amber'] }),
        createCollectionItem({ id: 'col-steel' }, { id: 'c2', colors: ['Steel'] }),
        createCollectionItem({ id: 'col-ruby' }, { id: 'c3', colors: ['Ruby'] }),
      ];

      const result = applyCollectionFilters(collection, {
        ...defaultFilters,
        colors: ['Amber', 'Steel'],
      });
      expect(result).toHaveLength(2);
    });

    it('should return all when colors filter is empty', () => {
      const collection = [
        createCollectionItem({ id: 'col-1' }, { colors: ['Amber'] }),
        createCollectionItem({ id: 'col-2' }, { id: 'c2', colors: ['Steel'] }),
      ];

      const result = applyCollectionFilters(collection, {
        ...defaultFilters,
        colors: [],
      });
      expect(result).toHaveLength(2);
    });
  });

  describe('rarity filter', () => {
    it('should filter by rarity', () => {
      const collection = [
        createCollectionItem({ id: 'col-c' }, { rarity: CardRarity.COMMON }),
        createCollectionItem({ id: 'col-r' }, { id: 'c2', rarity: CardRarity.RARE }),
        createCollectionItem({ id: 'col-l' }, { id: 'c3', rarity: CardRarity.LEGENDARY }),
      ];

      const result = applyCollectionFilters(collection, {
        ...defaultFilters,
        rarities: [CardRarity.RARE, CardRarity.LEGENDARY],
      });
      expect(result).toHaveLength(2);
    });
  });

  describe('type filter', () => {
    it('should filter by card type', () => {
      const collection = [
        createCollectionItem({ id: 'col-char' }, { type: CardType.CHARACTER }),
        createCollectionItem({ id: 'col-act' }, { id: 'c2', type: CardType.ACTION }),
        createCollectionItem({ id: 'col-item' }, { id: 'c3', type: CardType.ITEM }),
      ];

      const result = applyCollectionFilters(collection, {
        ...defaultFilters,
        types: [CardType.CHARACTER],
      });
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('col-char');
    });
  });

  describe('cost filter', () => {
    it('should filter by cost', () => {
      const collection = [
        createCollectionItem({ id: 'col-1' }, { cost: 2 }),
        createCollectionItem({ id: 'col-2' }, { id: 'c2', cost: 5 }),
        createCollectionItem({ id: 'col-3' }, { id: 'c3', cost: 3 }),
      ];

      const result = applyCollectionFilters(collection, {
        ...defaultFilters,
        costs: [2, 3],
      });
      expect(result).toHaveLength(2);
    });

    it('should use -1 for null costs', () => {
      const collection = [
        createCollectionItem({ id: 'col-1' }, { cost: null as unknown as number }),
        createCollectionItem({ id: 'col-2' }, { id: 'c2', cost: 3 }),
      ];

      const result = applyCollectionFilters(collection, {
        ...defaultFilters,
        costs: [-1],
      });
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('col-1');
    });
  });

  describe('foil mode filter', () => {
    it('should filter foil-only cards', () => {
      const collection = [
        createCollectionItem({ id: 'col-1', quantity: 1, foilQuantity: 0 }),
        createCollectionItem({ id: 'col-2', quantity: 0, foilQuantity: 2 }),
      ];

      const result = applyCollectionFilters(collection, {
        ...defaultFilters,
        foilMode: 'foil',
      });
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('col-2');
    });

    it('should filter non-foil cards', () => {
      const collection = [
        createCollectionItem({ id: 'col-1', quantity: 1, foilQuantity: 0 }),
        createCollectionItem({ id: 'col-2', quantity: 0, foilQuantity: 2 }),
      ];

      const result = applyCollectionFilters(collection, {
        ...defaultFilters,
        foilMode: 'non-foil',
      });
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('col-1');
    });

    it('should show all in all mode', () => {
      const collection = [
        createCollectionItem({ id: 'col-1', quantity: 1, foilQuantity: 0 }),
        createCollectionItem({ id: 'col-2', quantity: 0, foilQuantity: 2 }),
      ];

      const result = applyCollectionFilters(collection, {
        ...defaultFilters,
        foilMode: 'all',
      });
      expect(result).toHaveLength(2);
    });
  });

  describe('show mode filter', () => {
    it('should show only owned cards', () => {
      const collection = [
        createCollectionItem({ id: 'col-owned', quantity: 3, foilQuantity: 0 }),
        createCollectionItem({ id: 'col-missing', quantity: 0, foilQuantity: 0 }),
      ];

      const result = applyCollectionFilters(collection, {
        ...defaultFilters,
        showMode: 'owned',
      });
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('col-owned');
    });

    it('should consider foil-only cards as owned', () => {
      const collection = [
        createCollectionItem({ id: 'col-foil', quantity: 0, foilQuantity: 1 }),
      ];

      const result = applyCollectionFilters(collection, {
        ...defaultFilters,
        showMode: 'owned',
      });
      expect(result).toHaveLength(1);
    });

    it('should show only missing cards', () => {
      const collection = [
        createCollectionItem({ id: 'col-owned', quantity: 3, foilQuantity: 0 }),
        createCollectionItem({ id: 'col-missing', quantity: 0, foilQuantity: 0 }),
      ];

      const result = applyCollectionFilters(collection, {
        ...defaultFilters,
        showMode: 'missing',
      });
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('col-missing');
    });
  });

  describe('combined filters (AND logic)', () => {
    it('should apply all filters together', () => {
      const collection = [
        createCollectionItem(
          { id: 'col-1', quantity: 2, foilQuantity: 0 },
          { colors: ['Amber'], rarity: CardRarity.RARE, cost: 3 }
        ),
        createCollectionItem(
          { id: 'col-2', quantity: 0, foilQuantity: 0 },
          { id: 'c2', colors: ['Amber'], rarity: CardRarity.RARE, cost: 3 }
        ),
        createCollectionItem(
          { id: 'col-3', quantity: 2, foilQuantity: 0 },
          { id: 'c3', colors: ['Steel'], rarity: CardRarity.RARE, cost: 3 }
        ),
      ];

      const result = applyCollectionFilters(collection, {
        ...defaultFilters,
        colors: ['Amber'],
        rarities: [CardRarity.RARE],
        showMode: 'owned',
      });
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('col-1');
    });
  });
});

describe('hasActiveFilters', () => {
  it('should return false for default filters', () => {
    expect(hasActiveFilters(defaultFilters)).toBe(false);
  });

  it('should return true when query is set', () => {
    expect(hasActiveFilters({ ...defaultFilters, query: 'Mickey' })).toBe(true);
  });

  it('should return false for empty/whitespace query', () => {
    expect(hasActiveFilters({ ...defaultFilters, query: '   ' })).toBe(false);
  });

  it('should return true when colors are set', () => {
    expect(
      hasActiveFilters({ ...defaultFilters, colors: ['Amber'] })
    ).toBe(true);
  });

  it('should return true when rarities are set', () => {
    expect(
      hasActiveFilters({ ...defaultFilters, rarities: [CardRarity.RARE] })
    ).toBe(true);
  });

  it('should return true when types are set', () => {
    expect(
      hasActiveFilters({ ...defaultFilters, types: [CardType.CHARACTER] })
    ).toBe(true);
  });

  it('should return true when costs are set', () => {
    expect(hasActiveFilters({ ...defaultFilters, costs: [3] })).toBe(true);
  });

  it('should return true when foilMode is not all', () => {
    expect(
      hasActiveFilters({ ...defaultFilters, foilMode: 'foil' })
    ).toBe(true);
  });

  it('should return false when foilMode is all', () => {
    expect(
      hasActiveFilters({ ...defaultFilters, foilMode: 'all' })
    ).toBe(false);
  });

  it('should return true when showMode is not all', () => {
    expect(
      hasActiveFilters({ ...defaultFilters, showMode: 'owned' })
    ).toBe(true);
  });

  it('should return false when showMode is all', () => {
    expect(
      hasActiveFilters({ ...defaultFilters, showMode: 'all' })
    ).toBe(false);
  });
});
