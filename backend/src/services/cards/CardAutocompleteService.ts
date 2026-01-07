import { prisma } from '../../config/database';
import { ReferenceDataCacheService } from './ReferenceDataCacheService';

export interface AutocompleteResult {
  cards: string[];
  abilities: string[];
  subtypes: string[];
  licenses: string[];
}

/**
 * Remove accents from a string for comparison
 */
function removeAccents(str: string): string {
  return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/**
 * Deduplicate names that are similar (ignoring accents), keeping the accented version
 */
function deduplicateNames(names: string[]): string[] {
  const normalizedMap = new Map<string, string>();

  for (const name of names) {
    const normalized = removeAccents(name).toLowerCase();
    const existing = normalizedMap.get(normalized);

    if (!existing) {
      normalizedMap.set(normalized, name);
    } else {
      // Keep the version with more characters (likely has accents)
      // or if same length, keep the one with non-ASCII characters
      const existingHasAccents = existing !== removeAccents(existing);
      const nameHasAccents = name !== removeAccents(name);

      if (nameHasAccents && !existingHasAccents) {
        normalizedMap.set(normalized, name);
      }
    }
  }

  return Array.from(normalizedMap.values());
}

/**
 * Autocomplete search for cards, abilities, and subtypes
 */
export async function autocomplete(
  query: string,
  language: string = 'en'
): Promise<AutocompleteResult> {
  if (!query || query.length < 2) {
    return { cards: [], abilities: [], subtypes: [], licenses: [] };
  }

  const searchPattern = query.toLowerCase();

  // Execute queries in parallel - cards from DB, abilities/subtypes from cache, licenses from DB
  const [cardsRaw, abilities, subtypes, licensesRaw] = await Promise.all([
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

    // Search abilities from cache (max 3)
    ReferenceDataCacheService.searchAbilities(query, language, 3),

    // Search subtypes from cache (max 3)
    ReferenceDataCacheService.searchSubtypes(query, language, 3),

    // Search licenses/franchises (story field)
    prisma.cardTranslation.findMany({
      where: {
        language,
        story: {
          not: null,
          contains: searchPattern,
          mode: 'insensitive',
        },
      },
      select: { story: true },
      distinct: ['story'],
      take: 20, // Fetch more to sort properly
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
    });

  // Deduplicate similar names (e.g., "Hades" vs "Hadès"), keeping accented version
  const deduplicatedCards = deduplicateNames(sortedCards).slice(0, 5);

  // Sort licenses: prioritize names that start with the query
  const sortedLicenses = licensesRaw
    .map((c) => c.story!)
    .sort((a, b) => {
      const aLower = a.toLowerCase();
      const bLower = b.toLowerCase();
      const aStarts = aLower.startsWith(searchPattern);
      const bStarts = bLower.startsWith(searchPattern);

      // Prioritize licenses that start with the query
      if (aStarts && !bStarts) return -1;
      if (!aStarts && bStarts) return 1;

      // Otherwise, sort alphabetically
      return a.localeCompare(b);
    });

  // Deduplicate similar licenses
  const deduplicatedLicenses = deduplicateNames(sortedLicenses).slice(0, 3);

  return {
    cards: deduplicatedCards,
    abilities,
    subtypes,
    licenses: deduplicatedLicenses,
  };
}
