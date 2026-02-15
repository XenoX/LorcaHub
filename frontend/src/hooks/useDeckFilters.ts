import { useState, useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { CardFilters } from '../types/card.types';
import type { DeckWithCards } from '../types/deck.types';
import { CardRarity, SortOrder } from '../types/card.types';

interface UseDeckFiltersProps {
  deck: DeckWithCards | undefined;
  language: string;
  deckId: string | undefined;
}

export function useDeckFilters({ deck, language, deckId }: UseDeckFiltersProps) {
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState<CardFilters>({
    language,
    limit: 40,
    offset: 0,
    sortBy: 'popularity',
    sortOrder: SortOrder.DESC,
    minimal: true,
  });
  const [filtersReady, setFiltersReady] = useState(false);

  const filtersInitialized = useRef(false);
  const currentDeckId = useRef<string | undefined>(undefined);

  // Reset filtersInitialized when deck ID changes
  useEffect(() => {
    if (deckId !== currentDeckId.current) {
      filtersInitialized.current = false;
      setFiltersReady(false);
      currentDeckId.current = deckId;
      // Remove all cards queries from cache to force a fresh fetch
      queryClient.removeQueries({ queryKey: ['cards'] });
    }
  }, [deckId, queryClient]);

  // Update filters when deck is loaded (only once per deck)
  useEffect(() => {
    if (deck && !filtersInitialized.current) {
      // Initialize filters with deck's colors and format
      const newFilters: CardFilters = {
        language,
        limit: 40,
        offset: 0,
        sortBy: 'popularity',
        sortOrder: SortOrder.DESC,
        colors: deck.colors.length > 0 ? deck.colors : undefined,
        format: deck.format,
        setType: ['expansion'],
        rarities: [
          CardRarity.COMMON,
          CardRarity.UNCOMMON,
          CardRarity.RARE,
          CardRarity.SUPER_RARE,
          CardRarity.LEGENDARY,
        ],
        minimal: true,
      };

      setFilters(newFilters);
      filtersInitialized.current = true;
      setFiltersReady(true);

      // Force query client to refetch cards with new filters
      queryClient.invalidateQueries({ queryKey: ['cards'] });
    }
  }, [deck, language, queryClient]);

  // Update language in filters when language changes
  useEffect(() => {
    setFilters(prev => ({
      ...prev,
      language,
      offset: 0,
    }));
  }, [language]);

  return { filters, setFilters, filtersReady };
}
