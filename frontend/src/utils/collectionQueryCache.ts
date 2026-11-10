import type { Query, QueryClient } from '@tanstack/react-query';
import type { ChapterCardsResponse } from '@/types/collection.types';

// Query key of the "all chapters" collection view (shares the 'chapterCards' prefix)
export const ALL_COLLECTION_CARDS_QUERY_KEY = ['chapterCards', 'all'] as const;

/**
 * Apply a card quantity change to the cached "all chapters" list in place.
 * That list holds thousands of cards, so it is patched instead of refetched on every change.
 */
export function patchAllCollectionCardsCache(
  queryClient: QueryClient,
  cardId: string,
  quantity: number,
  foilQuantity: number,
) {
  queryClient.setQueryData<ChapterCardsResponse>(ALL_COLLECTION_CARDS_QUERY_KEY, (old) => {
    if (!old) return old;
    return {
      ...old,
      cards: old.cards.map(item => item.card.id === cardId ? { ...item, quantity, foilQuantity } : item),
    };
  });
}

// Matches every chapter view query except the "all chapters" one
export const isSingleChapterQuery = (query: Query) => query.queryKey[1] !== ALL_COLLECTION_CARDS_QUERY_KEY[1];
