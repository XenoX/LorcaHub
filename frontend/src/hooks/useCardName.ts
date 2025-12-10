import { useQuery, useQueryClient } from '@tanstack/react-query';
import { cardService } from '../services/cardService';
import { useLanguage } from '../i18n/LanguageContext';
import type { Card } from '../types/card.types';

/**
 * Hook to get a translated card name by card ID
 * Uses React Query for caching to avoid repeated API calls
 */
export function useCardName(cardId: string | undefined, fallbackName?: string) {
  const { language } = useLanguage();

  const { data: card } = useQuery<Card>({
    queryKey: ['card', cardId, language],
    queryFn: async () => {
      if (!cardId) throw new Error('No card ID');
      return await cardService.getCardById(cardId, language);
    },
    enabled: !!cardId,
    staleTime: 1000 * 60 * 60, // 1 hour - card data rarely changes
  });

  if (card) {
    const translation = card.translations.find((t) => t.language === language) || card.translations[0];
    return translation?.fullName || translation?.name || fallbackName || 'Card';
  }

  return fallbackName || 'Card';
}

/**
 * Utility function to get translated card name - can be used outside of React components
 * Uses the query client to check cache first, then fetches if needed
 */
export function getTranslatedCardName(
  queryClient: ReturnType<typeof useQueryClient>,
  cardId: string,
  language: string,
  fallbackName?: string
): string {
  // Try to get from cache first
  const cached = queryClient.getQueryData<Card>(['card', cardId, language]);
  if (cached) {
    const translation = cached.translations.find((t) => t.language === language) || cached.translations[0];
    return translation?.fullName || translation?.name || fallbackName || 'Card';
  }

  // Prefetch for future use (non-blocking)
  queryClient.prefetchQuery({
    queryKey: ['card', cardId, language],
    queryFn: () => cardService.getCardById(cardId, language),
    staleTime: 1000 * 60 * 60,
  });

  // Return fallback for now
  return fallbackName || 'Card';
}

/**
 * Async version of getTranslatedCardName that waits for data to be fetched
 * Use this when you need to ensure the translated name is available before proceeding
 */
export async function getTranslatedCardNameAsync(
  queryClient: ReturnType<typeof useQueryClient>,
  cardId: string,
  language: string,
  fallbackName?: string
): Promise<string> {
  // Try to get from cache first
  const cached = queryClient.getQueryData<Card>(['card', cardId, language]);
  if (cached) {
    const translation = cached.translations.find((t) => t.language === language) || cached.translations[0];
    return translation?.fullName || translation?.name || fallbackName || 'Card';
  }

  // Fetch and wait for result
  try {
    const card = await queryClient.fetchQuery({
      queryKey: ['card', cardId, language],
      queryFn: () => cardService.getCardById(cardId, language),
      staleTime: 1000 * 60 * 60,
    });
    const translation = card.translations.find((t) => t.language === language) || card.translations[0];
    return translation?.fullName || translation?.name || fallbackName || 'Card';
  } catch {
    return fallbackName || 'Card';
  }
}

/**
 * Prefetch card data for multiple card IDs at once
 * Call this when the game state is synced to populate the cache
 * so that translated names are available immediately when cards are revealed
 */
export function prefetchCardNames(
  queryClient: ReturnType<typeof useQueryClient>,
  cardIds: (string | undefined)[],
  language: string
): void {
  // Get unique card IDs that are not already cached (filter out undefined/null values)
  const uniqueCardIds = [...new Set(cardIds)].filter(
    (cardId): cardId is string => !!cardId && !queryClient.getQueryData<Card>(['card', cardId, language])
  );

  // Prefetch each card (non-blocking)
  for (const cardId of uniqueCardIds) {
    queryClient.prefetchQuery({
      queryKey: ['card', cardId, language],
      queryFn: () => cardService.getCardById(cardId, language),
      staleTime: 1000 * 60 * 60,
    });
  }
}
