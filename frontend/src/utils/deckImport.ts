import type { Card } from '@/types/card.types';
import { cardService } from '@/services/cardService';
import { setService } from '@/services/setService';

export interface DeckImportData {
  name: string;
  description?: string;
  format?: 'CORE' | 'INFINITY'; // Optional, will be calculated if not provided
  colors: string[];
  archetypes?: string[];
  cards: { cardId: string; quantity: number; isSideboard?: boolean }[];
  isPublic?: boolean;
  sharedWithTeam?: boolean;
}

export interface CardSearchResult {
  cardId: string;
  quantity: number;
  name: string;
  found: boolean;
  colors?: string[];
  coreAllowed?: boolean;
  cost?: number;
  fullName?: string; // Full card name from translation (e.g., "Prince Philippe - Héros Audacieux")
  shortName?: string; // Card name without version (e.g., "Prince Philippe")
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

      return {
        cardId: card.cardId,
        quantity: card.quantity,
        ...(card.isSideboard && { isSideboard: true }),
      };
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
 * Parse deck from text format (card list)
 * Format: "2 Mickey Mouse - Brave Little Tailor\n4 Smash"
 * Uses batch search endpoint for optimized performance
 */
export async function parseDeckFromText(
  textContent: string,
  language = 'en'
): Promise<{ cards: CardSearchResult[]; errors: string[] }> {
  const lines = textContent.split('\n');
  const errors: string[] = [];

  // Parse all lines first
  const parsedLines: Array<{ fullName: string; quantity: number; index: number }> = [];

  lines.forEach((line, index) => {
    const parsed = parseCardLine(line);
    if (parsed) {
      parsedLines.push({
        fullName: parsed.fullName,
        quantity: parsed.quantity,
        index,
      });
    } else if (line.trim()) {
      errors.push(`Line ${index + 1}: Invalid format "${line}"`);
    }
  });

  if (parsedLines.length === 0) {
    return { cards: [], errors };
  }

  // Use batch search endpoint - single request instead of N requests
  try {
    const { results } = await cardService.searchCardsByFullName(
      parsedLines.map(p => ({ fullName: p.fullName, quantity: p.quantity })),
      language
    );

    // Map results back with original line indices for error reporting
    const cards: CardSearchResult[] = [];

    results.forEach((result, i) => {
      const originalLine = parsedLines[i];

      if (result.found && result.card) {
        // Get full name from translation in the user's language (or fallback to first translation)
        const translation = result.card.translations?.find(t => t.language === language)
          || result.card.translations?.[0];
        const cardFullName = translation?.fullName || result.fullName;
        const cardShortName = translation?.name || cardFullName; // Just the name without version

        cards.push({
          cardId: result.card.id,
          quantity: result.quantity,
          name: cardFullName, // Use translated name for display
          found: true,
          colors: result.card.colors,
          coreAllowed: result.card.coreAllowed,
          cost: result.card.cost,
          fullName: cardFullName,
          shortName: cardShortName,
        });
      } else {
        cards.push({
          cardId: '',
          quantity: result.quantity,
          name: result.fullName,
          found: false,
        });
        errors.push(`Line ${originalLine.index + 1}: Card "${result.fullName}" not found`);
      }
    });

    return { cards, errors };
  } catch (error) {
    // Fallback error
    errors.push('Error searching cards. Please try again.');
    return { cards: [], errors };
  }
}

/**
 * Detect deck colors from card search results
 */
export function detectDeckColorsFromResults(cards: CardSearchResult[]): string[] {
  const colorsSet = new Set<string>();

  for (const card of cards) {
    if (card.found && card.colors) {
      for (const color of card.colors) {
        colorsSet.add(color);
      }
    }
  }

  // Sort colors in Lorcana order
  const colorOrder = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];
  return Array.from(colorsSet).sort((a, b) => colorOrder.indexOf(a) - colorOrder.indexOf(b));
}

/**
 * Detect deck format from card search results
 */
export function detectDeckFormatFromResults(cards: CardSearchResult[]): 'CORE' | 'INFINITY' {
  // If all found cards are core allowed, format is CORE, otherwise INFINITY
  const foundCards = cards.filter((c) => c.found);
  if (foundCards.length === 0) return 'INFINITY';
  const allCoreAllowed = foundCards.every((card) => card.coreAllowed === true);
  return allCoreAllowed ? 'CORE' : 'INFINITY';
}

/**
 * Detect deck colors from cards
 * @deprecated Use detectDeckColorsFromResults instead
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
 * @deprecated Use detectDeckFormatFromResults instead
 */
export function detectDeckFormat(cards: Card[]): 'CORE' | 'INFINITY' {
  // If all cards are core allowed, format is CORE, otherwise INFINITY
  const allCoreAllowed = cards.every((card) => card.coreAllowed);
  return allCoreAllowed ? 'CORE' : 'INFINITY';
}

/**
 * Color translation type for generating localized deck names
 */
export type ColorTranslations = {
  Amber: string;
  Amethyst: string;
  Emerald: string;
  Ruby: string;
  Sapphire: string;
  Steel: string;
};

/**
 * Get the current chapter number based on set pre-release dates
 * Returns the number of the latest set whose pre-release date has passed
 * Used for tournaments where legality is based on pre-release date
 */
export async function getCurrentChapterNumber(): Promise<number | null> {
  try {
    const sets = await setService.getAllSets();
    const now = new Date();

    // Filter to expansion sets and sort by setCode (chapter number) descending
    // setCode is the actual chapter number (1, 2, 3, ..., 10)
    const expansionSets = sets
      .filter(set => set.type === 'expansion' && set.prereleaseDate && !isNaN(parseInt(set.setCode)))
      .sort((a, b) => parseInt(b.setCode) - parseInt(a.setCode));

    // Find the latest set whose pre-release date has passed
    for (const set of expansionSets) {
      if (set.prereleaseDate) {
        const prereleaseDate = new Date(set.prereleaseDate);
        if (prereleaseDate <= now) {
          return parseInt(set.setCode);
        }
      }
    }

    // Fallback: return the highest set number if no pre-release date found
    return expansionSets.length > 0 ? parseInt(expansionSets[0].setCode) : null;
  } catch {
    return null;
  }
}

/**
 * Get the latest chapter number that has cards available
 * Returns the number of the latest set that has at least 1 card
 * Used for deck creation (cards are available ~1 month before pre-release)
 */
export async function getLatestChapterWithCards(): Promise<number | null> {
  try {
    const sets = await setService.getAllSets();

    // Filter to expansion sets with cards and sort by setCode (chapter number) descending
    const expansionSetsWithCards = sets
      .filter(set => set.type === 'expansion' && set.cardCount > 0 && !isNaN(parseInt(set.setCode)))
      .sort((a, b) => parseInt(b.setCode) - parseInt(a.setCode));

    // Return the highest chapter number that has cards
    return expansionSetsWithCards.length > 0 ? parseInt(expansionSetsWithCards[0].setCode) : null;
  } catch {
    return null;
  }
}

/**
 * Generate a deck name from selected colors and archetypes (for deck creation)
 * Format: "Set X - Color1/Color2 - Archetype1/Archetype2" (e.g., "Set 10 - Ambre/Acier - Aggro/Fun")
 * @param colors - Selected colors
 * @param archetypes - Selected archetypes
 * @param colorTranslations - Optional color translations for localized names
 */
export async function generateDeckNameFromSelection(
  colors: string[],
  archetypes: string[],
  colorTranslations?: ColorTranslations
): Promise<string> {
  const chapterNumber = await getLatestChapterWithCards();
  const parts: string[] = [];

  // Set prefix
  if (chapterNumber) {
    parts.push(`Set ${chapterNumber}`);
  }

  // Colors (sorted in canonical order: Amber, Amethyst, Emerald, Ruby, Sapphire, Steel)
  if (colors.length > 0) {
    const colorOrder = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];
    const sortedColors = [...colors].sort((a, b) => colorOrder.indexOf(a) - colorOrder.indexOf(b));
    const translatedColors = colorTranslations
      ? sortedColors.map(color => colorTranslations[color as keyof ColorTranslations] || color)
      : sortedColors;
    parts.push(translatedColors.join('/'));
  }

  // Archetypes
  if (archetypes.length > 0) {
    parts.push(archetypes.join('/'));
  }

  return parts.join(' - ');
}

/**
 * Generate a deck name based on colors and the highest cost card
 * Format: "Set X - Color1/Color2 - CardName" (e.g., "Set 10 - Ambre/Acier - Prince Philippe")
 * Name is truncated to 60 characters maximum to match backend validation
 * @param cards - The cards in the deck
 * @param colorTranslations - Optional color translations for localized names
 */
export async function generateDeckName(cards: CardSearchResult[], colorTranslations?: ColorTranslations): Promise<string> {
  const MAX_NAME_LENGTH = 60;
  const foundCards = cards.filter((c) => c.found);
  if (foundCards.length === 0) {
    return 'Imported Deck';
  }

  // Get latest chapter with cards available
  const chapterNumber = await getLatestChapterWithCards();
  const chapterPrefix = chapterNumber ? `Set ${chapterNumber} - ` : '';

  // Get colors and translate them if translations are provided
  const colors = detectDeckColorsFromResults(foundCards);
  const translatedColors = colorTranslations
    ? colors.map(color => colorTranslations[color as keyof ColorTranslations] || color)
    : colors;
  const colorString = translatedColors.length > 0 ? translatedColors.join('/') : 'Colorless';

  // Find the card with the highest cost
  let highestCostCard: CardSearchResult | null = null;
  let highestCost = -1;

  for (const card of foundCards) {
    if (card.cost !== undefined && card.cost > highestCost) {
      highestCost = card.cost;
      highestCostCard = card;
    }
  }

  // Generate name using shortName (just the card name, not the full name with version)
  let name: string;
  if (highestCostCard && highestCostCard.shortName) {
    name = `${chapterPrefix}${colorString} - ${highestCostCard.shortName}`;
  } else {
    name = `${chapterPrefix}${colorString} Deck`;
  }

  // Truncate to max length if needed
  if (name.length > MAX_NAME_LENGTH) {
    return name.slice(0, MAX_NAME_LENGTH - 3) + '...';
  }

  return name;
}
