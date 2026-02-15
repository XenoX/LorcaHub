import { useState } from 'react';
import { CardFilters, SortOrder } from '@/types/card.types';
import type { CardSortBy } from '@/types/card.types';

export function useListFilters() {
  const [filters, setFilters] = useState<CardFilters>({
    sortBy: 'set',
    sortOrder: SortOrder.DESC,
  });

  const displayOptions = {
    sortBy: filters.sortBy || ('set' as const),
    sortOrder: filters.sortOrder || SortOrder.DESC,
    onSortByChange: (sortBy: CardSortBy) => {
      setFilters(prev => ({ ...prev, sortBy }));
    },
    onSortOrderChange: (sortOrder: SortOrder) => {
      setFilters(prev => ({ ...prev, sortOrder }));
    },
    showLimitOption: false,
  };

  return { filters, setFilters, displayOptions };
}
