import type { QueryClient } from '@tanstack/react-query';

/** Refresh folder lists and every deck list that shows folders or filters by them. */
export function invalidateDeckFolderQueries(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: ['deckFolders'] }),
    queryClient.invalidateQueries({ queryKey: ['decks'] }),
    queryClient.invalidateQueries({ queryKey: ['teamDecks'] }),
    queryClient.invalidateQueries({ queryKey: ['teamDecksForUser'] }),
  ]);
}

/** Read the API error code of a failed request, if any */
export function getApiErrorCode(error: unknown): string | undefined {
  return (error as { response?: { data?: { error?: string } } })?.response?.data?.error;
}
