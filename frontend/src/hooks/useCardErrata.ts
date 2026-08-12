import { useQuery } from '@tanstack/react-query';
import { errataService } from '../services/errataService';

/**
 * Fetches the errata entries linked to a card, scoped to a language, for
 * display on card detail views. Shared by CardDetailsModal and CardDetailPage
 * to avoid duplicating the fetch logic.
 */
export function useCardErrata(cardId: string | undefined, language: string) {
  return useQuery({
    queryKey: ['card-errata', cardId, language],
    queryFn: () => errataService.getErrataForCard(cardId!, language),
    enabled: !!cardId,
    staleTime: 5 * 60 * 1000,
  });
}
