import { describe, it, expect } from 'vitest';
import { filterAndSortCollectionCards, FilterableCardItem } from './collectionCardFilter';
import { CardFilters, SortOrder } from '@/types/card.types';
import { createMockCard } from '@/test-utils/mocks';

function createItem(setCode: string, number: number): FilterableCardItem {
  return { card: createMockCard({ setCode, number }) };
}

const baseFilters: CardFilters = {};

describe('filterAndSortCollectionCards - sort by set', () => {
  it('groups cards by set (chronological), not just by card number, when sorted ascending', () => {
    // Wishlist with cards from set 1, set 2 and set 10, in a shuffled order,
    // mirroring a real wishlist built from cards added across multiple sets.
    const items = [
      createItem('10', 5),
      createItem('1', 50),
      createItem('2', 5),
      createItem('1', 5),
      createItem('2', 50),
      createItem('10', 50),
    ];

    const result = filterAndSortCollectionCards(items, { ...baseFilters, sortBy: 'set', sortOrder: SortOrder.ASC }, 'en');

    const order = result.map(i => `${i.card.setCode}#${i.card.number}`);
    expect(order).toEqual(['1#5', '1#50', '2#5', '2#50', '10#5', '10#50']);
  });

  it('keeps non-numeric sets grouped and after numeric sets', () => {
    const items = [
      createItem('Q2', 1),
      createItem('Q1', 2),
      createItem('3', 1),
      createItem('Q1', 1),
      createItem('Q2', 2),
    ];

    const result = filterAndSortCollectionCards(items, { ...baseFilters, sortBy: 'set', sortOrder: SortOrder.ASC }, 'en');

    const order = result.map(i => `${i.card.setCode}#${i.card.number}`);
    expect(order).toEqual(['3#1', 'Q1#1', 'Q1#2', 'Q2#1', 'Q2#2']);
  });
});
