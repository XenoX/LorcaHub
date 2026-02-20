import type { DeckWithCards, DeckCollectionStats } from '../types/deck.types';
import type { TournamentStanding } from '../types/tournament.types';

/**
 * Export deck as text format (for clipboard)
 * Format: Quantity FullName (one card per line)
 */
export function exportDeckAsText(
  deck: DeckWithCards,
  language: string = 'en',
  collectionStats?: DeckCollectionStats,
  exportOnlyMissing: boolean = false
): string {
  const lines: string[] = [];

  // Create collection map if filtering
  const collectionMap = exportOnlyMissing && collectionStats
    ? new Map(collectionStats.cards.map((c) => [c.cardId, c]))
    : null;

  // Filter out sideboard cards - only main deck cards are exported
  const mainDeckCards = deck.deckCards.filter(dc => !dc.isSideboard);

  mainDeckCards.forEach((deckCard) => {
    const translation = deckCard.card.translations.find((t) => t.language === language);
    const fullName = translation?.fullName || deckCard.card.translations[0]?.fullName || 'Unknown Card';

    let quantity = deckCard.quantity;

    // If exporting only missing cards, adjust quantity
    if (exportOnlyMissing && collectionMap) {
      const cardCollectionInfo = collectionMap.get(deckCard.cardId);
      if (cardCollectionInfo) {
        const totalOwned = cardCollectionInfo.quantityOwned + cardCollectionInfo.foilQuantityOwned;
        const required = cardCollectionInfo.quantityInDeck;
        const missingQuantity = Math.max(0, required - totalOwned);

        if (missingQuantity === 0) {
          return; // Skip this card, we have all we need
        }
        quantity = missingQuantity;
      }
    }

    lines.push(`${quantity} ${fullName}`);
  });

  return lines.join('\n');
}

/**
 * Export deck to Dreamborn format (for Ink Table and Lorcanito)
 * Format: Name with spaces_Version with spaces$Quantity|...
 * Note: Spaces are kept in name and version, only underscore separates name from version
 * Note: Only main deck cards are exported (sideboard cards are excluded)
 */
export function exportDeckToDreambornFormat(deck: DeckWithCards): string {
  const cards: string[] = [];

  // Filter out sideboard cards - only main deck cards are exported
  const mainDeckCards = deck.deckCards.filter(dc => !dc.isSideboard);

  mainDeckCards.forEach((deckCard) => {
    // Use English translation for exports
    const translation = deckCard.card.translations.find((t) => t.language === 'en');
    if (!translation) return;

    // Keep spaces in both name and version - only underscore separates them
    const name = translation.name;
    const version = translation.version || '';

    // Format: Name with spaces_Version with spaces$Quantity
    const cardString = version ? `${name}_${version}$${deckCard.quantity}` : `${name}$${deckCard.quantity}`;
    cards.push(cardString);
  });

  return cards.join('|');
}

/**
 * Generate Ink Table import URL
 */
export function generateInkTableUrl(deck: DeckWithCards): string {
  const baseUrl = 'https://inktable.net/lor/import';
  const deckList = exportDeckToDreambornFormat(deck);
  const encodedName = encodeURIComponent(deck.name);
  // UTF-8 safe Base64 encoding
  const base64List = btoa(
    Array.from(new TextEncoder().encode(deckList), (byte) => String.fromCodePoint(byte)).join('')
  );

  return `${baseUrl}?svc=dreamborn&name=${encodedName}&id=${base64List}`;
}

/**
 * Generate Lorcanito import URL
 */
export function generateLorcanitoUrl(deck: DeckWithCards): string {
  const baseUrl = 'https://db.lorcanito.com/decks/import';
  const deckList = exportDeckToDreambornFormat(deck);
  const encodedName = encodeURIComponent(deck.name);
  // UTF-8 safe Base64 encoding
  const base64List = btoa(
    Array.from(new TextEncoder().encode(deckList), (byte) => String.fromCodePoint(byte)).join('')
  );

  return `${baseUrl}?source=LorcaHub&name=${encodedName}&list=${base64List}`;
}

/**
 * Generate duels.ink import URL
 * Format: QUANTITY FULLNAME (SETCODE-NUMBER) per line, Base64 encoded
 * Note: Only main deck cards are exported (sideboard cards are excluded)
 */
export function generateDuelsInkUrl(deck: DeckWithCards): string {
  const baseUrl = 'https://duels.ink/decks/new';
  const lines: string[] = [];

  // Filter out sideboard cards - only main deck cards are exported
  const mainDeckCards = deck.deckCards.filter(dc => !dc.isSideboard);

  mainDeckCards.forEach((deckCard) => {
    // Use English translation for exports
    const translation = deckCard.card.translations.find((t) => t.language === 'en');
    if (!translation) return;

    const fullName = translation.fullName;
    const setCode = deckCard.card.setCode;
    const number = deckCard.card.number;

    lines.push(`${deckCard.quantity} ${fullName} (${setCode}-${number})`);
  });

  const deckList = lines.join('\n');
  // UTF-8 safe Base64 encoding
  const base64List = btoa(
    Array.from(new TextEncoder().encode(deckList), (byte) => String.fromCodePoint(byte)).join('')
  );

  return `${baseUrl}?import=${base64List}`;
}

/**
 * Export deck as JSON format (for import)
 * Format: { name, colors, archetypes, cards: [{ cardId, cardName?, quantity, isSideboard? }] }
 * Note: Uses card.id (unique database ID) instead of globalId since cards can appear in multiple sets
 * Note: format is not exported as it must be calculated dynamically
 */
export function exportDeckAsJSON(deck: DeckWithCards, language = 'en'): string {
  const deckExport = {
    name: deck.name,
    colors: deck.colors,
    archetypes: deck.archetypes,
    description: deck.description || undefined,
    cards: deck.deckCards.map((deckCard) => {
      const translation = deckCard.card.translations?.find(t => t.language === language)
        || deckCard.card.translations?.find(t => t.language === 'en')
        || deckCard.card.translations?.[0];
      return {
        cardId: deckCard.card.id,
        cardName: translation?.fullName,
        quantity: deckCard.quantity,
        ...(deckCard.isSideboard && { isSideboard: true }),
      };
    }),
  };

  return JSON.stringify(deckExport, null, 2);
}

/**
 * Export multiple decks as JSON array
 * Format: [{ name, colors, archetypes, cards: [{ cardId, cardName?, quantity, isSideboard? }] }, ...]
 * Note: Uses card.id (unique database ID) instead of globalId since cards can appear in multiple sets
 * Note: format is not exported as it must be calculated dynamically
 */
export function exportDecksAsJSON(decks: DeckWithCards[], language = 'en'): string {
  const decksExport = decks.map((deck) => ({
    name: deck.name,
    colors: deck.colors,
    archetypes: deck.archetypes,
    description: deck.description || undefined,
    cards: deck.deckCards.map((deckCard) => {
      const translation = deckCard.card.translations?.find(t => t.language === language)
        || deckCard.card.translations?.find(t => t.language === 'en')
        || deckCard.card.translations?.[0];
      return {
        cardId: deckCard.card.id,
        cardName: translation?.fullName,
        quantity: deckCard.quantity,
        ...(deckCard.isSideboard && { isSideboard: true }),
      };
    }),
  }));

  return JSON.stringify(decksExport, null, 2);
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

/**
 * Copy text to clipboard
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {
    console.error('Failed to copy to clipboard:', err);
    return false;
  }
}

/**
 * Interface for tournament deck export data
 */
export interface TournamentDeckExportData {
  standing: TournamentStanding;
  deck: DeckWithCards;
}

/**
 * Generate deck name for tournament export
 * Format: "{tournamentName} - {placement} - {username}" or "{placement} - {username}"
 * Truncates to 60 characters if needed
 */
export function generateTournamentDeckName(
  placement: number,
  username: string,
  tournamentName?: string
): string {
  const MAX_NAME_LENGTH = 60;

  let name: string;
  if (tournamentName && tournamentName.trim()) {
    name = `${tournamentName.trim()} - ${placement} - ${username}`;
  } else {
    name = `${placement} - ${username}`;
  }

  // Truncate if needed
  if (name.length > MAX_NAME_LENGTH) {
    return name.substring(0, MAX_NAME_LENGTH - 3) + '...';
  }

  return name;
}

/**
 * Export tournament decks as JSON array with renamed deck names
 * Format: [{ name, colors, archetypes, cards: [{ cardId, quantity }] }, ...]
 *
 * @param data - Array of standings with their full deck data
 * @param tournamentName - Optional tournament name to prefix deck names
 * @param topN - Optional limit to export only top N decks
 */
export function exportTournamentDecksAsJSON(
  data: TournamentDeckExportData[],
  tournamentName?: string,
  topN?: number,
  language = 'en'
): string {
  // Sort by placement (ascending) - lower placement = better rank
  let sortedData = [...data].sort((a, b) => {
    const placementA = a.standing.finalPlacement ?? Infinity;
    const placementB = b.standing.finalPlacement ?? Infinity;
    return placementA - placementB;
  });

  // Limit to top N if specified
  if (topN && topN > 0) {
    sortedData = sortedData.slice(0, topN);
  }

  const decksExport = sortedData.map((item, index) => {
    const placement = item.standing.finalPlacement ?? (index + 1);
    const username = item.standing.participant?.user?.username ||
                     item.standing.participant?.user?.discordUsername ||
                     'Unknown';

    return {
      name: generateTournamentDeckName(placement, username, tournamentName),
      colors: item.deck.colors,
      archetypes: item.deck.archetypes,
      description: item.deck.description || undefined,
      cards: item.deck.deckCards.map((deckCard) => {
        const translation = deckCard.card.translations?.find(t => t.language === language)
          || deckCard.card.translations?.find(t => t.language === 'en')
          || deckCard.card.translations?.[0];
        return {
          cardId: deckCard.card.id,
          cardName: translation?.fullName,
          quantity: deckCard.quantity,
        };
      }),
    };
  });

  return JSON.stringify(decksExport, null, 2);
}
