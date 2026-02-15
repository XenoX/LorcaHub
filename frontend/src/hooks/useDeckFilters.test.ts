import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useDeckFilters } from './useDeckFilters';
import { createMockDeck } from '@/test-utils/mocks';
import { CardRarity, SortOrder } from '@/types/card.types';

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return function Wrapper({ children }: { children: React.ReactNode }) {
    return React.createElement(
      QueryClientProvider,
      { client: queryClient },
      children
    );
  };
}

describe('useDeckFilters', () => {
  it('should return initial filters with language and defaults', () => {
    const { result } = renderHook(
      () => useDeckFilters({ deck: undefined, language: 'en', deckId: undefined }),
      { wrapper: createWrapper() }
    );

    expect(result.current.filters.language).toBe('en');
    expect(result.current.filters.limit).toBe(40);
    expect(result.current.filters.offset).toBe(0);
    expect(result.current.filters.sortBy).toBe('popularity');
    expect(result.current.filters.sortOrder).toBe(SortOrder.DESC);
    expect(result.current.filters.minimal).toBe(true);
    expect(result.current.filtersReady).toBe(false);
  });

  it('should initialize filters from deck when deck loads', () => {
    const deck = createMockDeck({
      colors: ['Amber', 'Steel'],
      format: 'CORE' as any,
    });

    const { result } = renderHook(
      () => useDeckFilters({ deck, language: 'en', deckId: 'deck-1' }),
      { wrapper: createWrapper() }
    );

    expect(result.current.filtersReady).toBe(true);
    expect(result.current.filters.colors).toEqual(['Amber', 'Steel']);
    expect(result.current.filters.format).toBe('CORE');
    expect(result.current.filters.setType).toEqual(['expansion']);
    expect(result.current.filters.rarities).toEqual([
      CardRarity.COMMON,
      CardRarity.UNCOMMON,
      CardRarity.RARE,
      CardRarity.SUPER_RARE,
      CardRarity.LEGENDARY,
    ]);
  });

  it('should not set colors filter for deck with no colors', () => {
    const deck = createMockDeck({ colors: [] });

    const { result } = renderHook(
      () => useDeckFilters({ deck, language: 'en', deckId: 'deck-1' }),
      { wrapper: createWrapper() }
    );

    expect(result.current.filters.colors).toBeUndefined();
  });

  it('should reset filters when deckId changes', () => {
    const deck1 = createMockDeck({ id: 'deck-1', colors: ['Amber'] });

    const { result, rerender } = renderHook(
      ({ deck, deckId }) => useDeckFilters({ deck, language: 'en', deckId }),
      {
        wrapper: createWrapper(),
        initialProps: { deck: deck1, deckId: 'deck-1' as string | undefined },
      }
    );

    expect(result.current.filtersReady).toBe(true);

    // Change deck ID
    rerender({ deck: undefined as any, deckId: 'deck-2' });

    expect(result.current.filtersReady).toBe(false);
  });

  it('should allow manual filter updates', () => {
    const { result } = renderHook(
      () => useDeckFilters({ deck: undefined, language: 'en', deckId: undefined }),
      { wrapper: createWrapper() }
    );

    act(() => {
      result.current.setFilters({
        ...result.current.filters,
        query: 'Mickey',
      });
    });

    expect(result.current.filters.query).toBe('Mickey');
  });

  it('should update language in filters when language changes', () => {
    const { result, rerender } = renderHook(
      ({ language }) => useDeckFilters({ deck: undefined, language, deckId: undefined }),
      {
        wrapper: createWrapper(),
        initialProps: { language: 'en' },
      }
    );

    expect(result.current.filters.language).toBe('en');

    rerender({ language: 'fr' });

    expect(result.current.filters.language).toBe('fr');
    expect(result.current.filters.offset).toBe(0);
  });
});
