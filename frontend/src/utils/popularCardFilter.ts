import { CardFilters, DeckFormat, PopularCard } from '@/types/card.types';

/**
 * Filter popular cards client-side using CardFilters.
 * PopularCard has a flat structure (no .card nesting), so we can't reuse filterAndSortCollectionCards.
 * Sorting is not applied since popular cards are already sorted by popularity from the server.
 */
export function filterPopularCards<T extends PopularCard>(
  cards: T[],
  filters: CardFilters,
  _language?: string,
): T[] {
  return cards.filter(card => {
    // Query search (on fullName only, since PopularCard doesn't have translations)
    if (filters.query) {
      const q = filters.query.replace(/^["']|["']$/g, '').toLowerCase();
      if (!card.fullName.toLowerCase().includes(q)) return false;
    }

    // Colors
    if ((filters.colors && filters.colors.length > 0) || filters.bicolorOnly) {
      const cardColors = card.colors || [];
      if (filters.bicolorOnly && cardColors.length < 2) return false;
      if (filters.colors && filters.colors.length > 0) {
        if (!filters.colors.some(c => cardColors.includes(c))) return false;
      }
    }

    // Rarities
    if (filters.rarities && filters.rarities.length > 0) {
      if (!filters.rarities.includes(card.rarity)) return false;
    }

    // Costs
    if (filters.costs && filters.costs.length > 0) {
      const costMatches = filters.costs.some(c => {
        if (c === 10) return card.cost >= 10;
        return card.cost === c;
      });
      if (!costMatches) return false;
    }

    // Types
    if (filters.types && filters.types.length > 0) {
      if (!filters.types.includes(card.type)) return false;
    }

    // Songs (ACTION with subtype - PopularCard doesn't have subtypes, skip)
    // includeSongs is not applicable for PopularCard

    // Format
    if (filters.format) {
      if (filters.format === DeckFormat.CORE && !card.coreAllowed) return false;
      if (filters.format === DeckFormat.INFINITY && !card.infinityAllowed) return false;
    }

    // Set codes
    if (filters.setCodes && filters.setCodes.length > 0) {
      if (!filters.setCodes.includes(card.setCode)) return false;
    }

    // Inkwell - PopularCard doesn't have inkwell field, skip

    // Numeric stats - PopularCard doesn't have strength/willpower/lore, skip

    return true;
  });
}
