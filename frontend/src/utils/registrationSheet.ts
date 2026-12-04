import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import type { DeckWithCards } from '../types/deck.types';
import { DeckFormat } from '../types/deck.types';
import { getEffectiveDeckColors } from './cardUtils';

export interface CoreValidationError {
  code: 'FORMAT' | 'MIN_CARDS' | 'MAX_COLORS' | 'NON_CORE_CARDS' | 'MAX_COPIES';
  params?: Record<string, string | number>;
}

export interface CoreValidationResult {
  isValid: boolean;
  errors: CoreValidationError[];
}

/**
 * Validates if a deck is valid for CORE format tournaments
 * Note: Only main deck cards are considered (sideboard cards are excluded)
 */
export function validateCoreFormat(deck: DeckWithCards): CoreValidationResult {
  const errors: CoreValidationError[] = [];

  // Filter out sideboard cards - only main deck cards are used for tournaments
  const mainDeckCards = deck.deckCards.filter(dc => !dc.isSideboard);

  // Check if deck format is CORE
  if (deck.format !== DeckFormat.CORE) {
    errors.push({ code: 'FORMAT' });
  }

  // Check minimum 60 cards (main deck only)
  const totalCards = mainDeckCards.reduce((sum, dc) => sum + dc.quantity, 0);
  if (totalCards < 60) {
    errors.push({ code: 'MIN_CARDS', params: { count: totalCards } });
  }

  // Check maximum 2 colors (Hunny-exempt cards excluded, recomputed from actual cards
  // rather than trusting the stored deck.colors field)
  const colorsInDeck = getEffectiveDeckColors(mainDeckCards);
  if (colorsInDeck.size > 2) {
    errors.push({ code: 'MAX_COLORS', params: { count: colorsInDeck.size } });
  }

  // Check all cards are core allowed (main deck only)
  const nonCoreCards = mainDeckCards.filter(dc => !dc.card.coreAllowed);
  if (nonCoreCards.length > 0) {
    const cardNames = nonCoreCards.map(dc => {
      const translation = dc.card.translations.find(t => t.language === 'en');
      return translation?.fullName || dc.card.translations[0]?.fullName || 'Unknown';
    }).join(', ');
    errors.push({ code: 'NON_CORE_CARDS', params: { cards: cardNames } });
  }

  // Check maximum 4 of same card (by fullName) (main deck only)
  const cardCounts = new Map<string, number>();
  mainDeckCards.forEach(dc => {
    const translation = dc.card.translations.find(t => t.language === 'en');
    const cardFullName = translation?.fullName || dc.card.translations[0]?.fullName || 'Unknown';
    cardCounts.set(cardFullName, (cardCounts.get(cardFullName) || 0) + dc.quantity);
  });

  const overLimitCards: string[] = [];
  cardCounts.forEach((count, name) => {
    if (count > 4) {
      overLimitCards.push(`${name} (${count})`);
    }
  });

  if (overLimitCards.length > 0) {
    errors.push({ code: 'MAX_COPIES', params: { cards: overLimitCards.join(', ') } });
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Generates a PDF registration sheet for official tournaments
 * Note: Only main deck cards are included (sideboard cards are excluded)
 * @param deck - The deck to export
 * @param language - The language code for card names (default: 'en')
 */
export async function generateRegistrationSheet(deck: DeckWithCards, language: string = 'en'): Promise<Uint8Array> {
  // Load the official registration sheet template
  const templateUrl = '/registration-sheet.pdf';
  const existingPdfBytes = await fetch(templateUrl).then(res => res.arrayBuffer());
  const pdfDoc = await PDFDocument.load(existingPdfBytes);

  const page = pdfDoc.getPage(0);

  // Embed font
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const fontSize = 9;

  // Filter out sideboard cards - only main deck cards are used for tournaments
  const mainDeckCards = deck.deckCards.filter(dc => !dc.isSideboard);

  // Sort cards by name for better readability
  const sortedCards = [...mainDeckCards].sort((a, b) => {
    const aName = a.card.translations.find(t => t.language === language)?.fullName || '';
    const bName = b.card.translations.find(t => t.language === language)?.fullName || '';
    return aName.localeCompare(bName);
  });

  // Fill in cards in two columns
  // Left column: qty at x: 87, name at x: 128
  // Right column: qty at x: 362, name at x: 400
  // First line starts at y: 614
  const leftColumnQtyX = 87;
  const leftColumnX = 128;
  const rightColumnQtyX = 362;
  const rightColumnX = 400;
  const startY = 614;
  const lineHeight = 19.5;
  const maxLinesPerColumn = 24;

  sortedCards.forEach((deckCard, index) => {
    const translation = deckCard.card.translations.find(t => t.language === language);
    const cardName = translation?.fullName || deckCard.card.translations[0]?.fullName || 'Unknown Card';

    const isRightColumn = index >= maxLinesPerColumn;
    const lineIndex = isRightColumn ? index - maxLinesPerColumn : index;

    if (lineIndex < maxLinesPerColumn) {
      const yPosition = startY - (lineIndex * lineHeight);

      if (isRightColumn) {
        // Draw quantity for right column
        page.drawText(deckCard.quantity.toString(), {
          x: rightColumnQtyX,
          y: yPosition,
          size: fontSize,
          font,
          color: rgb(0, 0, 0),
        });

        // Draw card name for right column
        const maxNameLength = 35;
        const displayName = cardName.length > maxNameLength
          ? cardName.substring(0, maxNameLength) + '...'
          : cardName;

        page.drawText(displayName, {
          x: rightColumnX,
          y: yPosition,
          size: fontSize,
          font,
          color: rgb(0, 0, 0),
        });
      } else {
        // Draw quantity for left column
        page.drawText(deckCard.quantity.toString(), {
          x: leftColumnQtyX,
          y: yPosition,
          size: fontSize,
          font,
          color: rgb(0, 0, 0),
        });

        // Draw card name for left column
        const maxNameLength = 35;
        const displayName = cardName.length > maxNameLength
          ? cardName.substring(0, maxNameLength) + '...'
          : cardName;

        page.drawText(displayName, {
          x: leftColumnX,
          y: yPosition,
          size: fontSize,
          font,
          color: rgb(0, 0, 0),
        });
      }
    }
  });

  // Fill in total number of cards (main deck only)
  const totalCards = mainDeckCards.reduce((sum, dc) => sum + dc.quantity, 0);
  page.drawText(totalCards.toString(), {
    x: 306,
    y: 92,
    size: fontSize + 1,
    font,
    color: rgb(0, 0, 0),
  });

  // Save the PDF
  const pdfBytes = await pdfDoc.save();
  return pdfBytes;
}

/**
 * Downloads the registration sheet PDF
 */
export function downloadRegistrationSheet(pdfBytes: Uint8Array, deckName: string): void {
  const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${deckName.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_registration_sheet.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
