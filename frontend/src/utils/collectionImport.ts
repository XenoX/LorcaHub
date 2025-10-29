import { cardService } from '@/services/cardService';
import type { Card } from '@/types/card.types';

export interface CollectionImportData {
  id: string; // Card database ID (unique)
  quantity: number;
  foilQuantity: number;
}

export interface CollectionImportResultItem {
  cardId: string | null;
  cardName: string;
  quantity: number;
  foilQuantity: number;
  found: boolean;
  error?: string;
}

export interface CollectionImportResult {
  items: CollectionImportResultItem[];
  totalSuccess: number;
  totalFailed: number;
}

/**
 * Parse collection from JSON format
 * Format: [{ id, quantity, foilQuantity }, ...]
 * Note: Uses card.id (unique database ID) instead of globalId since cards can appear in multiple sets
 */
export async function parseCollectionFromJSON(jsonContent: string): Promise<CollectionImportData[]> {
  try {
    const data = JSON.parse(jsonContent);

    // Validate that it's an array
    if (!Array.isArray(data)) {
      throw new Error('Invalid JSON: must be an array');
    }

    // Validate each item
    const collection: CollectionImportData[] = [];
    for (let i = 0; i < data.length; i++) {
      const item = data[i];

      // Accept both 'id' (new format) and 'globalId' (legacy format for backwards compatibility)
      if (typeof item.id !== 'string' && typeof item.globalId !== 'number') {
        throw new Error(`Invalid JSON: item ${i} missing "id" field (must be a string)`);
      }

      if (typeof item.quantity !== 'number' || item.quantity < 0) {
        throw new Error(`Invalid JSON: item ${i} missing or invalid "quantity" field (must be a number >= 0)`);
      }

      if (typeof item.foilQuantity !== 'number' || item.foilQuantity < 0) {
        throw new Error(`Invalid JSON: item ${i} missing or invalid "foilQuantity" field (must be a number >= 0)`);
      }

      collection.push({
        id: item.id || item.globalId?.toString(), // Legacy support: convert globalId to string
        quantity: item.quantity,
        foilQuantity: item.foilQuantity,
      });
    }

    return collection;
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error('Invalid JSON format');
    }
    throw error;
  }
}

/**
 * Parse CSV line taking into account quoted values
 */
export function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    const nextChar = line[i + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        // Escaped quote
        current += '"';
        i++; // Skip next quote
      } else {
        // Toggle quote mode
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      // End of field
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }

  // Add last field
  result.push(current.trim());

  return result;
}

/**
 * Parse CSV to import data format (without API calls)
 * Format: Normal,Foil,Name,Set,Card Number,Color,Rarity
 * Returns data ready to send to backend API
 * Note: name is included for fallback search when setCode+number doesn't match
 */
export function parseCSVToImportData(csvContent: string): Array<{
  name: string;
  setCode: string;
  number: number | undefined;
  variant: string | null;
  quantity: number;
  foilQuantity: number;
}> {
  const lines = csvContent.split('\n').filter((line) => line.trim());

  if (lines.length === 0) {
    throw new Error('CSV is empty');
  }

  // Skip header (first line)
  const dataLines = lines.slice(1);

  const items: Array<{
    name: string;
    setCode: string;
    number: number | undefined;
    variant: string | null;
    quantity: number;
    foilQuantity: number;
  }> = [];

  for (let i = 0; i < dataLines.length; i++) {
    const line = dataLines[i];
    const fields = parseCSVLine(line);

    if (fields.length < 7) {
      throw new Error(`Invalid CSV format at line ${i + 2}: not enough columns`);
    }

    const [normalStr, foilStr, name, setCode, cardNumberStr, , ] = fields;
    // name field is now included for fallback search

    const quantity = parseInt(normalStr, 10);
    const foilQuantity = parseInt(foilStr, 10);

    // Extract number and variant from cardNumberStr
    // Supports formats: "4", "4a", "4.0a", "2/P3", "2/D23" (any multi-char variant with slash)
    let cardNumber: number;
    let cardVariant: string | null = null;

    // Check for multi-character variant format: "2/P3", "2/D23" etc (case insensitive)
    const multiCharMatch = cardNumberStr.match(/^(\d+)\/([A-Z]\w+)$/i);
    if (multiCharMatch) {
      cardNumber = parseInt(multiCharMatch[1], 10);
      cardVariant = multiCharMatch[2].toLowerCase(); // "2/P3" → variant="p3", "2/D23" → variant="d23"
    } else {
      // Regular format: "4", "4a", "4.0a" (single letter variant)
      const regularMatch = cardNumberStr.match(/^(\d+)(?:\.0)?([a-z])?$/i);
      cardNumber = regularMatch ? parseInt(regularMatch[1], 10) : parseInt(cardNumberStr, 10);
      cardVariant = regularMatch && regularMatch[2] ? regularMatch[2].toLowerCase() : null;
    }

    if (isNaN(quantity) || isNaN(foilQuantity)) {
      throw new Error(`Invalid quantity values at line ${i + 2}`);
    }

    // Skip if both quantities are 0
    if (quantity === 0 && foilQuantity === 0) {
      continue;
    }

    items.push({
      name,
      setCode,
      number: isNaN(cardNumber) ? undefined : cardNumber,
      variant: cardVariant,
      quantity,
      foilQuantity,
    });
  }

  return items;
}

/**
 * Search for a card by name in all languages, with optional set code, card number and variant
 */
async function searchCardByNameAndSet(
  name: string,
  setCode?: string,
  cardNumber?: number,
  cardVariant?: string | null
): Promise<Card | null> {
  // Try to search in all languages
  const languages = ['en', 'fr', 'de', 'it'];

  for (const language of languages) {
    try {
      const result = await cardService.searchCards({
        query: name,
        language,
        limit: 50, // Get more results to find exact match
      });

      if (result.cards.length > 0) {
        // Find all exact matches (case insensitive)
        let exactMatches = result.cards.filter((card) => {
          const translation = card.translations.find((t) => t.language === language);
          return translation?.fullName.toLowerCase() === name.toLowerCase();
        });

        // If we have set code and card number, use them to filter further
        if (setCode && cardNumber !== undefined && exactMatches.length > 1) {
          const setMatches = exactMatches.filter(
            (card) => card.setCode === setCode && card.number === cardNumber && card.variant === cardVariant
          );
          if (setMatches.length > 0) {
            exactMatches = setMatches;
          }
        }

        if (exactMatches.length > 0) {
          // Return the first exact match (or the one matching set/number)
          return exactMatches[0];
        }

        // If no exact match, try partial match as fallback
        const partialMatches = result.cards.filter((card) => {
          const translation = card.translations.find((t) => t.language === language);
          return translation?.fullName.toLowerCase().includes(name.toLowerCase());
        });

        if (partialMatches.length > 0) {
          // If we have set code and card number, use them to filter
          if (setCode && cardNumber !== undefined) {
            const setMatches = partialMatches.filter(
              (card) => card.setCode === setCode && card.number === cardNumber && card.variant === cardVariant
            );
            if (setMatches.length > 0) {
              return setMatches[0];
            }
          }

          return partialMatches[0];
        }
      }
    } catch (error) {
      // Continue to next language
      console.warn(`Failed to search card "${name}" in ${language}:`, error);
    }
  }

  return null;
}

/**
 * Parse collection from CSV format
 * Format: Normal,Foil,Name,Set,Card Number,Color,Rarity
 */
export async function parseCollectionFromCSV(csvContent: string): Promise<CollectionImportResult> {
  const lines = csvContent.split('\n').filter((line) => line.trim());

  if (lines.length === 0) {
    throw new Error('CSV is empty');
  }

  // Skip header (first line)
  const dataLines = lines.slice(1);

  const items: CollectionImportResultItem[] = [];
  let totalSuccess = 0;
  let totalFailed = 0;

  for (let i = 0; i < dataLines.length; i++) {
    const line = dataLines[i];
    const fields = parseCSVLine(line);

    if (fields.length < 7) {
      items.push({
        cardId: null,
        cardName: `Line ${i + 2}`,
        quantity: 0,
        foilQuantity: 0,
        found: false,
        error: 'Invalid CSV format: not enough columns',
      });
      totalFailed++;
      continue;
    }

    const [normalStr, foilStr, name, setCode, cardNumberStr, , ] = fields;
    // name is used later in the function for error messages and card search

    const quantity = parseInt(normalStr, 10);
    const foilQuantity = parseInt(foilStr, 10);

    // Extract number and variant from cardNumberStr
    // Supports formats: "4", "4a", "4.0a", "2/P3", "2/D23" (any multi-char variant with slash)
    let cardNumber: number;
    let cardVariant: string | null = null;

    // Check for multi-character variant format: "2/P3", "2/D23" etc (case insensitive)
    const multiCharMatch = cardNumberStr.match(/^(\d+)\/([A-Z]\w+)$/i);
    if (multiCharMatch) {
      cardNumber = parseInt(multiCharMatch[1], 10);
      cardVariant = multiCharMatch[2].toLowerCase(); // "2/P3" → variant="p3", "2/D23" → variant="d23"
    } else {
      // Regular format: "4", "4a", "4.0a" (single letter variant)
      const regularMatch = cardNumberStr.match(/^(\d+)(?:\.0)?([a-z])?$/i);
      cardNumber = regularMatch ? parseInt(regularMatch[1], 10) : parseInt(cardNumberStr, 10);
      cardVariant = regularMatch && regularMatch[2] ? regularMatch[2].toLowerCase() : null;
    }

    if (isNaN(quantity) || isNaN(foilQuantity)) {
      items.push({
        cardId: null,
        cardName: name || `Line ${i + 2}`,
        quantity: 0,
        foilQuantity: 0,
        found: false,
        error: 'Invalid quantity values',
      });
      totalFailed++;
      continue;
    }

    // Skip if both quantities are 0
    if (quantity === 0 && foilQuantity === 0) {
      continue;
    }

    try {
      const card = await searchCardByNameAndSet(name, setCode, cardNumber, cardVariant);

      if (card) {
        items.push({
          cardId: card.id,
          cardName: name,
          quantity,
          foilQuantity,
          found: true,
        });
        totalSuccess++;
      } else {
        items.push({
          cardId: null,
          cardName: name,
          quantity,
          foilQuantity,
          found: false,
          error: 'Card not found',
        });
        totalFailed++;
      }
    } catch (error) {
      items.push({
        cardId: null,
        cardName: name,
        quantity,
        foilQuantity,
        found: false,
        error: 'Error searching card',
      });
      totalFailed++;
    }
  }

  return {
    items,
    totalSuccess,
    totalFailed,
  };
}

/**
 * Convert collection import data to a format that can be used with collectionService
 * Note: Now uses card.id directly (no API call needed)
 */
export async function convertImportDataToCollection(
  data: CollectionImportData[]
): Promise<Array<{ cardId: string; quantity: number; foilQuantity: number }>> {
  const result: Array<{ cardId: string; quantity: number; foilQuantity: number }> = [];

  for (const item of data) {
    // Use the id directly - it's already a card ID string
    result.push({
      cardId: item.id,
      quantity: item.quantity,
      foilQuantity: item.foilQuantity,
    });
  }

  return result;
}
