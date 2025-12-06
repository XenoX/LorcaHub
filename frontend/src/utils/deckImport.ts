import type { Card } from '@/types/card.types';
import { cardService } from '@/services/cardService';

export interface DeckImportData {
  name: string;
  description?: string;
  format?: 'CORE' | 'INFINITY'; // Optional, will be calculated if not provided
  colors: string[];
  archetypes?: string[];
  cards: { cardId: string; quantity: number }[];
}

export interface CardSearchResult {
  cardId: string;
  quantity: number;
  name: string;
  found: boolean;
}

/**
 * Parse a JSON file for deck import
 * Format field is optional and will be calculated from cards if not provided
 */
export async function parseDeckFromJSON(jsonContent: string): Promise<DeckImportData> {
  try {
    const data = JSON.parse(jsonContent);

    // Validate required fields
    if (!data.name || typeof data.name !== 'string') {
      throw new Error('Invalid JSON: missing or invalid "name" field');
    }

    // Format is now optional, but if provided, validate it
    if (data.format !== undefined && !['CORE', 'INFINITY'].includes(data.format)) {
      throw new Error('Invalid JSON: invalid "format" field (must be CORE or INFINITY)');
    }

    if (!Array.isArray(data.colors)) {
      throw new Error('Invalid JSON: missing or invalid "colors" field (must be an array)');
    }

    if (!Array.isArray(data.cards)) {
      throw new Error('Invalid JSON: missing or invalid "cards" field (must be an array)');
    }

    // Validate and parse cards array
    const cards = data.cards.map((card: any) => {
      // Validate card data
      if (!card.quantity || typeof card.quantity !== 'number' || card.quantity < 1) {
        throw new Error('Invalid JSON: each card must have a valid "quantity" field (number >= 1)');
      }

      if (!card.cardId || typeof card.cardId !== 'string') {
        throw new Error('Invalid JSON: each card must have a valid "cardId" field (string)');
      }

      return { cardId: card.cardId, quantity: card.quantity };
    });

    return {
      name: data.name,
      description: data.description,
      format: data.format, // Optional, will be calculated later if undefined
      colors: data.colors,
      archetypes: data.archetypes || [],
      cards,
    };
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error('Invalid JSON format');
    }
    throw error;
  }
}

/**
 * Parse card text line (format: "2 Mickey Mouse - Brave Little Tailor")
 */
function parseCardLine(line: string): { quantity: number; fullName: string } | null {
  const trimmed = line.trim();
  if (!trimmed) return null;

  // Match format: "number cardname"
  const match = trimmed.match(/^(\d+)\s+(.+)$/);
  if (!match) return null;

  const quantity = parseInt(match[1], 10);
  const fullName = match[2].trim();

  if (quantity < 1 || quantity > 4 || !fullName) return null;

  return { quantity, fullName };
}

/**
 * Rarity priority order for card selection
 * Higher index = higher priority
 */
const RARITY_PRIORITY: Record<string, number> = {
  common: 5,
  uncommon: 4,
  rare: 3,
  super_rare: 2,
  legendary: 1,
  enchanted: 0,
  special: 0,
  promo: 0,
};

/**
 * Sort cards by rarity priority (common > uncommon > rare > super_rare > legendary)
 * and by setCode (highest first), then by number (lowest first)
 */
function sortCardsByPriority(cards: Card[]): Card[] {
  return cards.sort((a, b) => {
    // First, sort by rarity priority
    const rarityA = RARITY_PRIORITY[a.rarity] ?? -1;
    const rarityB = RARITY_PRIORITY[b.rarity] ?? -1;

    if (rarityA !== rarityB) {
      return rarityB - rarityA; // Higher priority first
    }

    // If same rarity, sort by setCode (highest first)
    const setCodeA = parseInt(a.setCode, 10);
    const setCodeB = parseInt(b.setCode, 10);

    if (setCodeA !== setCodeB) {
      return setCodeB - setCodeA; // Descending order
    }

    // If same setCode, sort by number (lowest first)
    return a.number - b.number; // Ascending order
  });
}

/**
 * Search for a card by full name in all languages
 * If multiple cards match, return the one with:
 * 1. Non-promo variant (exclude p1, p2, p3, etc.)
 * 2. Priority rarities (common > uncommon > rare > super_rare > legendary)
 * 3. Highest setCode (most recent)
 * 4. Lowest number (when setCode is the same)
 */
async function searchCardByFullName(fullName: string): Promise<Card | null> {
  // Try to search in all languages
  const languages = ['en', 'fr', 'de', 'it'];

  // Normalize the fullName: replace non-breaking spaces with regular spaces
  // This is common in French text where NBSP is used before punctuation like ! and ?
  const normalizedFullName = fullName.replace(/\u00A0/g, ' ');

  // Remove trailing punctuation (like !) from search query to avoid URL encoding issues
  // but keep the normalized fullName for exact matching
  const searchQuery = normalizedFullName.replace(/[!?]+$/, '').trim();

  for (const language of languages) {
    try {
      const result = await cardService.searchCards({
        query: searchQuery,
        language,
        limit: 50, // Get more results to find exact match
      });

      if (result.cards.length > 0) {
        // Find all exact matches (case insensitive)
        let exactMatches = result.cards.filter((card) => {
          const translation = card.translations.find((t) => t.language === language);
          return translation?.fullName.toLowerCase() === normalizedFullName.toLowerCase();
        });

        if (exactMatches.length > 0) {
          // Exclude promo variants (p1, p2, p3, etc.) if non-promo versions exist
          const nonPromoMatches = exactMatches.filter((card) => !card.variant);
          if (nonPromoMatches.length > 0) {
            exactMatches = nonPromoMatches;
          }

          // Sort by rarity priority, setCode, and number, then return the first one
          const sortedMatches = sortCardsByPriority(exactMatches);
          return sortedMatches[0];
        }

        // If no exact match, try partial match as fallback
        let partialMatches = result.cards.filter((card) => {
          const translation = card.translations.find((t) => t.language === language);
          return translation?.fullName.toLowerCase().includes(normalizedFullName.toLowerCase());
        });

        if (partialMatches.length > 0) {
          // Exclude promo variants (p1, p2, p3, etc.) if non-promo versions exist
          const nonPromoMatches = partialMatches.filter((card) => !card.variant);
          if (nonPromoMatches.length > 0) {
            partialMatches = nonPromoMatches;
          }

          // Sort by rarity priority, setCode, and number, then return the first one
          const sortedMatches = sortCardsByPriority(partialMatches);
          return sortedMatches[0];
        }
      }
    } catch (error) {
      // Continue to next language
      console.warn(`Failed to search card "${fullName}" in ${language}:`, error);
    }
  }

  return null;
}

/**
 * Parse deck from text format (card list)
 * Format: "2 Mickey Mouse - Brave Little Tailor\n4 Smash"
 */
export async function parseDeckFromText(
  textContent: string
): Promise<{ cards: CardSearchResult[]; errors: string[] }> {
  const lines = textContent.split('\n');
  const errors: string[] = [];

  // Parse all lines first
  const parsedLines = lines
    .map((line, index) => ({ line, index }))
    .map(({ line, index }) => {
      const parsed = parseCardLine(line);
      if (!parsed && line.trim()) {
        errors.push(`Line ${index + 1}: Invalid format "${line}"`);
      }
      return { parsed, index };
    })
    .filter(({ parsed }) => parsed !== null);

  // Search all cards in parallel
  const searchPromises = parsedLines.map(async ({ parsed, index }) => {
    if (!parsed) return null;

    try {
      const card = await searchCardByFullName(parsed.fullName);

      if (card) {
        return {
          result: {
            cardId: card.id,
            quantity: parsed.quantity,
            name: parsed.fullName,
            found: true,
          },
          error: null,
        };
      } else {
        return {
          result: {
            cardId: '',
            quantity: parsed.quantity,
            name: parsed.fullName,
            found: false,
          },
          error: `Line ${index + 1}: Card "${parsed.fullName}" not found`,
        };
      }
    } catch (error) {
      return {
        result: {
          cardId: '',
          quantity: parsed.quantity,
          name: parsed.fullName,
          found: false,
        },
        error: `Line ${index + 1}: Error searching card "${parsed.fullName}"`,
      };
    }
  });

  // Wait for all searches to complete
  const results = await Promise.all(searchPromises);

  // Collect cards and errors
  const cards: CardSearchResult[] = [];
  for (const result of results) {
    if (result) {
      cards.push(result.result);
      if (result.error) {
        errors.push(result.error);
      }
    }
  }

  return { cards, errors };
}

/**
 * Detect deck colors from cards
 */
export function detectDeckColors(cards: Card[]): string[] {
  const colorsSet = new Set<string>();

  for (const card of cards) {
    for (const color of card.colors) {
      colorsSet.add(color);
    }
  }

  // Sort colors in Lorcana order
  const colorOrder = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];
  return Array.from(colorsSet).sort((a, b) => colorOrder.indexOf(a) - colorOrder.indexOf(b));
}

/**
 * Detect deck format from cards
 */
export function detectDeckFormat(cards: Card[]): 'CORE' | 'INFINITY' {
  // If all cards are core allowed, format is CORE, otherwise INFINITY
  const allCoreAllowed = cards.every((card) => card.coreAllowed);
  return allCoreAllowed ? 'CORE' : 'INFINITY';
}
