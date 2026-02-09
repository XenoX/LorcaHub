import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useDeckModifications } from './useDeckModifications';

// Mock deckService
vi.mock('../services/deckService', () => ({
  deckService: {
    addCardToDeck: vi.fn().mockResolvedValue({}),
    removeCardFromDeck: vi.fn().mockResolvedValue({}),
    moveCardToSideboard: vi.fn().mockResolvedValue({}),
    moveCardToDeck: vi.fn().mockResolvedValue({}),
  },
}));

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

describe('useDeckModifications', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should initialize with empty state', () => {
    const { result } = renderHook(
      () => useDeckModifications({ deckId: 'deck-1', language: 'en' }),
      { wrapper: createWrapper() }
    );

    expect(result.current.optimisticQuantities).toEqual({});
    expect(result.current.newlyAddedCards.size).toBe(0);
    expect(result.current.actionHistory).toEqual([]);
    expect(result.current.isModifying).toBe(false);
  });

  describe('handleAddCard', () => {
    it('should apply optimistic update', () => {
      const { result } = renderHook(
        () => useDeckModifications({ deckId: 'deck-1', language: 'en' }),
        { wrapper: createWrapper() }
      );

      act(() => {
        result.current.handleAddCard('card-1', 1, false, false, 2);
      });

      expect(result.current.optimisticQuantities['card-1']).toBe(3);
    });

    it('should track newly added cards', () => {
      const { result } = renderHook(
        () => useDeckModifications({ deckId: 'deck-1', language: 'en' }),
        { wrapper: createWrapper() }
      );

      act(() => {
        result.current.handleAddCard('card-1');
      });

      expect(result.current.newlyAddedCards.has('card-1')).toBe(true);
    });

    it('should store inverse action in history for undo', () => {
      const { result } = renderHook(
        () => useDeckModifications({ deckId: 'deck-1', language: 'en' }),
        { wrapper: createWrapper() }
      );

      act(() => {
        result.current.handleAddCard('card-1', 2);
      });

      expect(result.current.actionHistory).toHaveLength(1);
      expect(result.current.actionHistory[0]).toEqual({
        type: 'remove', // Inverse of add
        cardId: 'card-1',
        quantity: 2,
        isSideboard: false,
      });
    });

    it('should skip history when skipHistory is true', () => {
      const { result } = renderHook(
        () => useDeckModifications({ deckId: 'deck-1', language: 'en' }),
        { wrapper: createWrapper() }
      );

      act(() => {
        result.current.handleAddCard('card-1', 1, false, false, undefined, true);
      });

      expect(result.current.actionHistory).toHaveLength(0);
    });

    it('should use sideboard key for sideboard cards', () => {
      const { result } = renderHook(
        () => useDeckModifications({ deckId: 'deck-1', language: 'en' }),
        { wrapper: createWrapper() }
      );

      act(() => {
        result.current.handleAddCard('card-1', 1, false, true, 0);
      });

      expect(result.current.optimisticQuantities['card-1_sideboard']).toBe(1);
    });
  });

  describe('handleRemoveCard', () => {
    it('should apply optimistic update (decrease)', () => {
      const { result } = renderHook(
        () => useDeckModifications({ deckId: 'deck-1', language: 'en' }),
        { wrapper: createWrapper() }
      );

      act(() => {
        result.current.handleRemoveCard('card-1', 1, false, false, 3);
      });

      expect(result.current.optimisticQuantities['card-1']).toBe(2);
    });

    it('should not go below 0', () => {
      const { result } = renderHook(
        () => useDeckModifications({ deckId: 'deck-1', language: 'en' }),
        { wrapper: createWrapper() }
      );

      act(() => {
        result.current.handleRemoveCard('card-1', 5, false, false, 2);
      });

      expect(result.current.optimisticQuantities['card-1']).toBe(0);
    });

    it('should store inverse action (add) in history', () => {
      const { result } = renderHook(
        () => useDeckModifications({ deckId: 'deck-1', language: 'en' }),
        { wrapper: createWrapper() }
      );

      act(() => {
        result.current.handleRemoveCard('card-1', 1);
      });

      expect(result.current.actionHistory[0]).toEqual({
        type: 'add', // Inverse of remove
        cardId: 'card-1',
        quantity: 1,
        isSideboard: false,
      });
    });
  });

  describe('handleUndo', () => {
    it('should do nothing when history is empty', () => {
      const onSuccess = vi.fn();
      const { result } = renderHook(
        () => useDeckModifications({ deckId: 'deck-1', language: 'en', onSuccess }),
        { wrapper: createWrapper() }
      );

      act(() => {
        result.current.handleUndo();
      });

      // No undo callback should be called because history is empty
      expect(onSuccess).not.toHaveBeenCalled();
    });

    it('should pop last action and execute inverse', () => {
      const onSuccess = vi.fn();
      const { result } = renderHook(
        () => useDeckModifications({ deckId: 'deck-1', language: 'en', onSuccess }),
        { wrapper: createWrapper() }
      );

      // Add a card (stores 'remove' in history)
      act(() => {
        result.current.handleAddCard('card-1', 1);
      });

      expect(result.current.actionHistory).toHaveLength(1);

      // Undo
      act(() => {
        result.current.handleUndo();
      });

      expect(result.current.actionHistory).toHaveLength(0);
      expect(onSuccess).toHaveBeenCalledWith('undo');
    });
  });

  describe('onSuccess callback', () => {
    it('should call onSuccess with action type on add', async () => {
      const onSuccess = vi.fn();
      const { result } = renderHook(
        () => useDeckModifications({ deckId: 'deck-1', language: 'en', onSuccess }),
        { wrapper: createWrapper() }
      );

      act(() => {
        result.current.handleAddCard('card-1');
      });

      // Wait for mutation to settle
      await vi.waitFor(() => {
        expect(onSuccess).toHaveBeenCalledWith('add');
      });
    });

    it('should call onSuccess with action type on remove', async () => {
      const onSuccess = vi.fn();
      const { result } = renderHook(
        () => useDeckModifications({ deckId: 'deck-1', language: 'en', onSuccess }),
        { wrapper: createWrapper() }
      );

      act(() => {
        result.current.handleRemoveCard('card-1');
      });

      await vi.waitFor(() => {
        expect(onSuccess).toHaveBeenCalledWith('remove');
      });
    });
  });
});
