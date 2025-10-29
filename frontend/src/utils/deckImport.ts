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
 * Search for a card by full name in all languages
 * If multiple cards match, return the one with the highest setCode
 */
async function searchCardByFullName(fullName: string): Promise<Card | null> {
  // Try to search in all languages
  const languages = ['en', 'fr', 'de', 'it'];

  for (const language of languages) {
    try {
      const result = await cardService.searchCards({
        query: fullName,
        language,
        limit: 50, // Get more results to find exact match
      });

      if (result.cards.length > 0) {
        // Find all exact matches (case insensitive)
        const exactMatches = result.cards.filter((card) => {
          const translation = card.translations.find((t) => t.language === language);
          return translation?.fullName.toLowerCase() === fullName.toLowerCase();
        });

        if (exactMatches.length > 0) {
          // Sort by setCode descending (highest first) and return the first one
          const sortedMatches = exactMatches.sort((a, b) => {
            const setCodeA = parseInt(a.setCode, 10);
            const setCodeB = parseInt(b.setCode, 10);
            return setCodeB - setCodeA; // Descending order
          });
          return sortedMatches[0];
        }

        // If no exact match, try partial match as fallback
        const partialMatches = result.cards.filter((card) => {
          const translation = card.translations.find((t) => t.language === language);
          return translation?.fullName.toLowerCase().includes(fullName.toLowerCase());
        });

        if (partialMatches.length > 0) {
          // Sort by setCode descending (highest first) and return the first one
          const sortedMatches = partialMatches.sort((a, b) => {
            const setCodeA = parseInt(a.setCode, 10);
            const setCodeB = parseInt(b.setCode, 10);
            return setCodeB - setCodeA; // Descending order
          });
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
  const cards: CardSearchResult[] = [];
  const errors: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const parsed = parseCardLine(line);

    if (!parsed) {
      if (line.trim()) {
        errors.push(`Line ${i + 1}: Invalid format "${line}"`);
      }
      continue;
    }

    try {
      const card = await searchCardByFullName(parsed.fullName);

      if (card) {
        cards.push({
          cardId: card.id,
          quantity: parsed.quantity,
          name: parsed.fullName,
          found: true,
        });
      } else {
        cards.push({
          cardId: '',
          quantity: parsed.quantity,
          name: parsed.fullName,
          found: false,
        });
        errors.push(`Line ${i + 1}: Card "${parsed.fullName}" not found`);
      }
    } catch (error) {
      errors.push(`Line ${i + 1}: Error searching card "${parsed.fullName}"`);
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
