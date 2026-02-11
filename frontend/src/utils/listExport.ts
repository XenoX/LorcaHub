import type { UserCardCollection } from '../types/collection.types';
import { copyToClipboard, downloadJSON } from './deckExport';
import { getSetSuffix } from './sets';

/**
 * Export a wishlist/trade list as text format (for clipboard)
 * Format: "Quantity x FullName" per line, with separate foil section
 */
export function exportListAsText(
  items: UserCardCollection[],
  listType: 'wishlist' | 'trade',
  language: string
): string {
  const lines: string[] = [];
  const foilLines: string[] = [];

  const title = listType === 'wishlist' ? 'Wishlist' : 'Trade List';
  lines.push(`${title} - LorcaHub`);
  lines.push('---');

  items.forEach((item) => {
    const translation = item.card.translations?.find((t) => t.language === language)
      || item.card.translations?.[0];
    const fullName = translation?.fullName || translation?.name || 'Unknown Card';

    const qty = listType === 'wishlist' ? item.wishQuantity : item.tradeQuantity;
    const foilQty = listType === 'wishlist' ? item.wishFoilQuantity : item.tradeFoilQuantity;

    // Append set name suffix for CardMarket compatibility
    const suffix = getSetSuffix(item.card.setCode, item.card.variant, item.card.rarity);
    const setSuffix = suffix ? ` ${suffix}` : '';

    if (qty > 0) {
      lines.push(`${qty}x ${fullName}${setSuffix}`);
    }
    if (foilQty > 0) {
      foilLines.push(`${foilQty}x ${fullName}${setSuffix} (Foil)`);
    }
  });

  if (foilLines.length > 0) {
    lines.push('---');
    lines.push('Foil:');
    lines.push(...foilLines);
  }

  return lines.join('\n');
}

/**
 * Export a wishlist/trade list as JSON format
 */
export function exportListAsJSON(
  items: UserCardCollection[],
  listType: 'wishlist' | 'trade',
  language: string
): string {
  const cards = items
    .map((item) => {
      const translation = item.card.translations?.find((t) => t.language === language)
        || item.card.translations?.[0];
      const fullName = translation?.fullName || translation?.name || 'Unknown Card';

      const qty = listType === 'wishlist' ? item.wishQuantity : item.tradeQuantity;
      const foilQty = listType === 'wishlist' ? item.wishFoilQuantity : item.tradeFoilQuantity;

      if (qty === 0 && foilQty === 0) return null;

      return {
        fullName,
        setCode: item.card.setCode,
        number: item.card.number,
        quantity: qty,
        foilQuantity: foilQty,
      };
    })
    .filter((card): card is NonNullable<typeof card> => card !== null);

  const exportData = {
    type: listType,
    exportDate: new Date().toISOString().split('T')[0],
    cards,
  };

  return JSON.stringify(exportData, null, 2);
}

// Re-export utilities from deckExport
export { copyToClipboard, downloadJSON };
