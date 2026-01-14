import { useState, useRef, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { cardService } from '../services/cardService';
import type { CardFilters, Card } from '../types/card.types';

interface UseInfiniteCardScrollProps {
  filters: CardFilters;
  enabled: boolean;
}

export function useInfiniteCardScroll({ filters, enabled }: UseInfiniteCardScrollProps) {
  const [allCards, setAllCards] = useState<Card[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const sentinelRef = useRef<HTMLDivElement>(null);
  const isLoadingRef = useRef(false);
  const allCardsLengthRef = useRef(0);

  // Exclude client-side only filters from the API query
  // Use JSON.stringify for stable comparison to avoid re-fetches when showOnlyOwned toggles
  const apiFiltersKey = useMemo(() => {
    const { showOnlyOwned, ...rest } = filters;
    return JSON.stringify(rest);
  }, [filters]);

  const apiFilters = useMemo(() => {
    return JSON.parse(apiFiltersKey) as Omit<CardFilters, 'showOnlyOwned'>;
  }, [apiFiltersKey]);

  // Fetch available cards
  const { data: cardsData, isLoading: cardsLoading } = useQuery({
    queryKey: ['cards', apiFiltersKey],
    queryFn: () => cardService.searchCards(apiFilters),
    enabled: enabled && !!filters.language,
  });

  // Reset allCards when API filters change (except offset)
  const resetKey = useMemo(() => {
    const { showOnlyOwned, offset, ...rest } = filters;
    return JSON.stringify(rest);
  }, [filters]);

  useEffect(() => {
    setAllCards([]);
    allCardsLengthRef.current = 0;
    setHasMore(true);
  }, [resetKey]);

  // Update allCards when cardsData changes
  useEffect(() => {
    if (cardsData?.cards) {
      setAllCards(prev => {
        // If offset is 0, replace all cards
        if (apiFilters.offset === 0) {
          allCardsLengthRef.current = cardsData.cards.length;
          return cardsData.cards;
        }

        // Otherwise, append new cards (avoid duplicates)
        const existingIds = new Set(prev.map(c => c.id));
        const newCards = cardsData.cards.filter(c => !existingIds.has(c.id));
        const updated = [...prev, ...newCards];
        allCardsLengthRef.current = updated.length;
        return updated;
      });

      // Update hasMore based on whether we received a full page
      setHasMore(cardsData.cards.length === (apiFilters.limit || 40));
      setIsLoadingMore(false);
      isLoadingRef.current = false;
    }
  }, [cardsData, apiFilters.offset, apiFilters.limit]);

  const loadMoreCards = () => {
    if (isLoadingRef.current || !hasMore || cardsLoading) {
      return;
    }

    isLoadingRef.current = true;
    setIsLoadingMore(true);
  };

  return {
    allCards,
    hasMore,
    isLoadingMore,
    cardsLoading,
    sentinelRef,
    allCardsLengthRef,
    loadMoreCards,
    setAllCards,
    setHasMore,
  };
}
