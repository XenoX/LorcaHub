import type { UserCardCollection } from '../types/collection.types';

/**
 * Export collection as JSON format
 * Format: [{ globalId, quantity, foilQuantity }, ...]
 */
export function exportCollectionAsJSON(collection: UserCardCollection[]): string {
  const collectionExport = collection
    .filter((item) => item.quantity > 0 || item.foilQuantity > 0) // Only export cards with quantity
    .map((item) => ({
      globalId: item.card.globalId,
      quantity: item.quantity,
      foilQuantity: item.foilQuantity,
    }));

  return JSON.stringify(collectionExport, null, 2);
}

/**
 * Escape CSV value
 * Wraps value in quotes if it contains comma, quote, or newline
 */
function escapeCSVValue(value: string | number): string {
  const strValue = String(value);

  // If value contains comma, quote, or newline, wrap in quotes and escape internal quotes
  if (strValue.includes(',') || strValue.includes('"') || strValue.includes('\n')) {
    return `"${strValue.replace(/"/g, '""')}"`;
  }

  return strValue;
}

/**
 * Export collection as CSV format
 * Format: Normal,Foil,Name,Set,Card Number,Color,Rarity
 */
export function exportCollectionAsCSV(collection: UserCardCollection[], language: string): string {
  const lines: string[] = [];

  // Header
  lines.push('Normal,Foil,Name,Set,Card Number,Color,Rarity');

  // Filter cards with quantity and sort by set and card number
  const cardsWithQuantity = collection
    .filter((item) => item.quantity > 0 || item.foilQuantity > 0)
    .sort((a, b) => {
      // Sort by set code first
      const setCompare = a.card.setCode.localeCompare(b.card.setCode);
      if (setCompare !== 0) return setCompare;

      // Then by card number
      return a.card.number - b.card.number;
    });

  // Add card rows
  for (const item of cardsWithQuantity) {
    const translation = item.card.translations.find((t) => t.language === language);
    const fullName = translation?.fullName || item.card.translations[0]?.fullName || 'Unknown Card';

    // Format colors with comma separator
    const colors = item.card.colors.join(', ');

    const row = [
      item.quantity,
      item.foilQuantity,
      escapeCSVValue(fullName),
      item.card.setCode,
      `${item.card.number}${item.card.variant || ''}`,
      escapeCSVValue(colors),
      item.card.rarity,
    ].join(',');

    lines.push(row);
  }

  return lines.join('\n');
}

/**
 * Download CSV file
 */
export function downloadCSV(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

/**
 * Download JSON file
 */
export function downloadJSON(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
