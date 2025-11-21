import { prisma } from '../../config/database';

export interface AutocompleteResult {
  cards: string[];
  abilities: string[];
  subtypes: string[];
}

/**
 * Autocomplete search for cards, abilities, and subtypes
 */
export async function autocomplete(
  query: string,
  language: string = 'en'
): Promise<AutocompleteResult> {
  if (!query || query.length < 2) {
    return { cards: [], abilities: [], subtypes: [] };
  }

  const searchPattern = query.toLowerCase();

  // Execute queries in parallel
  const [cardsRaw, abilities, subtypes] = await Promise.all([
    // Search card names (DISTINCT, fetch more to allow sorting)
    prisma.cardTranslation.findMany({
      where: {
        language,
        name: {
          contains: searchPattern,
          mode: 'insensitive',
        },
      },
      select: { name: true },
      distinct: ['name'],
      take: 30, // Fetch more results to sort properly
      orderBy: { name: 'asc' },
    }),

    // Search abilities (max 3)
    prisma.abilityTranslation.findMany({
      where: {
        language,
        name: {
          contains: searchPattern,
          mode: 'insensitive',
        },
      },
      select: { name: true },
      take: 3,
      orderBy: { name: 'asc' },
    }),

    // Search subtypes (max 3)
    prisma.subtypeTranslation.findMany({
      where: {
        language,
        name: {
          contains: searchPattern,
          mode: 'insensitive',
        },
      },
      select: { name: true },
      take: 3,
      orderBy: { name: 'asc' },
    }),
  ]);

  // Sort cards: prioritize names that start with the query
  const sortedCards = cardsRaw
    .map((c) => c.name)
    .sort((a, b) => {
      const aLower = a.toLowerCase();
      const bLower = b.toLowerCase();
      const aStarts = aLower.startsWith(searchPattern);
      const bStarts = bLower.startsWith(searchPattern);

      // Prioritize cards that start with the query
      if (aStarts && !bStarts) return -1;
      if (!aStarts && bStarts) return 1;

      // Otherwise, sort alphabetically
      return a.localeCompare(b);
    })
    .slice(0, 5); // Take only top 5 results

  return {
    cards: sortedCards,
    abilities: abilities.map((a) => a.name),
    subtypes: subtypes.map((s) => s.name),
  };
}
