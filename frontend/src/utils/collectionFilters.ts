import type { UserCardCollection, CollectionFilters } from '../types/collection.types';

/**
 * Apply filters to a collection
 * Returns only the cards that match ALL active filters
 */
export function applyCollectionFilters(
  collection: UserCardCollection[],
  filters: CollectionFilters
): UserCardCollection[] {
  return collection.filter((item) => {
    // Filter by query (search in card name)
    if (filters.query && filters.query.trim() !== '') {
      const searchQuery = filters.query.replace(/^["']|["']$/g, '').toLowerCase().trim();
      const cardName = item.card.translations
        .map((t) => t.fullName?.toLowerCase() || '')
        .join(' ');

      if (!cardName.includes(searchQuery)) {
        return false;
      }
    }

    // Filter by colors
    if (filters.colors && filters.colors.length > 0) {
      const hasMatchingColor = filters.colors.some((filterColor) =>
        item.card.colors.includes(filterColor)
      );
      if (!hasMatchingColor) {
        return false;
      }
    }

    // Filter by rarities
    if (filters.rarities && filters.rarities.length > 0) {
      if (!filters.rarities.includes(item.card.rarity)) {
        return false;
      }
    }

    // Filter by types
    if (filters.types && filters.types.length > 0) {
      if (!filters.types.includes(item.card.type)) {
        return false;
      }
    }

    // Filter by costs
    if (filters.costs && filters.costs.length > 0) {
      const cardCost = item.card.cost ?? -1; // Use -1 for null costs
      if (!filters.costs.includes(cardCost)) {
        return false;
      }
    }

    // Filter by foil mode
    if (filters.foilMode) {
      if (filters.foilMode === 'foil' && item.foilQuantity === 0) {
        return false;
      }
      if (filters.foilMode === 'non-foil' && item.quantity === 0) {
        return false;
      }
      // 'all' mode: no filtering
    }

    // Filter by show mode (owned/missing)
    if (filters.showMode) {
      const isOwned = item.quantity > 0 || item.foilQuantity > 0;

      if (filters.showMode === 'owned' && !isOwned) {
        return false;
      }
      if (filters.showMode === 'missing' && isOwned) {
        return false;
      }
      // 'all' mode: no filtering
    }

    return true;
  });
}

/**
 * Check if any filters are active (not default values)
 */
export function hasActiveFilters(filters: CollectionFilters): boolean {
  return !!(
    (filters.query && filters.query.trim() !== '') ||
    (filters.colors && filters.colors.length > 0) ||
    (filters.rarities && filters.rarities.length > 0) ||
    (filters.types && filters.types.length > 0) ||
    (filters.costs && filters.costs.length > 0) ||
    (filters.foilMode && filters.foilMode !== 'all') ||
    (filters.showMode && filters.showMode !== 'all')
  );
}
