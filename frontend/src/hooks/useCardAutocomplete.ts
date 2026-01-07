import { useQuery } from '@tanstack/react-query';
import { cardService } from '../services/cardService';

export interface AutocompleteResult {
  cards: string[];
  abilities: string[];
  subtypes: string[];
  licenses: string[];
}

export function useCardAutocomplete(query: string, language: string = 'en') {
  return useQuery<AutocompleteResult>({
    queryKey: ['card-autocomplete', query, language],
    queryFn: () => cardService.autocomplete(query, language),
    enabled: query.length >= 2,
    staleTime: 5 * 60 * 1000, // Cache 5 minutes
  });
}
