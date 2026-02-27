import { useState } from 'react';
import { CardFilters, SortOrder } from '@/types/card.types';
import type { CardSortBy } from '@/types/card.types';

interface UseListFiltersOptions {
  hiddenSortOptions?: CardSortBy[];
  defaultSortOrder?: SortOrder;
}

export function useListFilters(options?: UseListFiltersOptions) {
  const defaultOrder = options?.defaultSortOrder ?? SortOrder.DESC;
  const [filters, setFilters] = useState<CardFilters>({
    sortBy: 'set',
    sortOrder: defaultOrder,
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
    hiddenSortOptions: options?.hiddenSortOptions,
  };

  return { filters, setFilters, displayOptions };
}
