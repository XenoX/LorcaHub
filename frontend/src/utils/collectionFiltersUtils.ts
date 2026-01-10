import type { CollectionFilters } from '@/types/collection.types';
import type { ChapterFiltersType } from '@/components/collection/ChapterFilters';

const DEFAULT_COLLECTION_FILTERS = {
  foilMode: 'all',
  collectionMode: 'master',
  playsetQuantity: 4,
};

const DEFAULT_CHAPTER_FILTERS = {
  foilMode: 'all',
  collectionMode: 'master',
  playsetQuantity: 4,
  showMode: 'all',
};

/**
 * Count the number of active filters (filters that differ from defaults)
 */
export function countActiveCollectionFilters(filters: CollectionFilters): number {
  let count = 0;

  // Check if query is active
  if (filters.query && filters.query.trim() !== '') {
    count++;
  }

  // Check if colors filter is active
  if (filters.colors && filters.colors.length > 0) {
    count++;
  }

  // Check if rarities filter is active
  if (filters.rarities && filters.rarities.length > 0) {
    count++;
  }

  // Check if types filter is active
  if (filters.types && filters.types.length > 0) {
    count++;
  }

  // Check if costs filter is active
  if (filters.costs && filters.costs.length > 0) {
    count++;
  }

  // Check if foilMode differs from default
  if (filters.foilMode && filters.foilMode !== DEFAULT_COLLECTION_FILTERS.foilMode) {
    count++;
  }

  // Check if collectionMode differs from default
  if (filters.collectionMode && filters.collectionMode !== DEFAULT_COLLECTION_FILTERS.collectionMode) {
    count++;
  }

  // Check if playsetQuantity differs from default
  if (filters.playsetQuantity && filters.playsetQuantity !== DEFAULT_COLLECTION_FILTERS.playsetQuantity) {
    count++;
  }

  // Check if considerReprints is active
  if (filters.considerReprints) {
    count++;
  }

  return count;
}

/**
 * Count the number of active filters for chapter filters (includes showMode)
 */
export function countActiveChapterFilters(filters: ChapterFiltersType): number {
  // Count the collection filters (cast to CollectionFilters since ChapterFiltersType extends it)
  let count = countActiveCollectionFilters(filters as CollectionFilters);

  // Check if showMode differs from default
  if (filters.showMode && filters.showMode !== DEFAULT_CHAPTER_FILTERS.showMode) {
    count++;
  }

  return count;
}
