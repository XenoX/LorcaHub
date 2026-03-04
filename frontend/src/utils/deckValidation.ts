import type { DeckWithCards } from '../types/deck.types';

export interface DeckFormatValidity {
  coreValid: boolean;
  infinityValid: boolean;
}

/**
 * Get the English card name from translations
 */
export function getEnglishCardName(translations: Array<{ language: string; name?: string }>): string {
  const enTranslation = translations.find(t => t.language?.toLowerCase() === 'en');
  if (enTranslation?.name) {
    return enTranslation.name;
  }
  return translations[0]?.name || '';
}

/**
 * Get the maximum quantity allowed for a card based on its name
 * - Default: 4 copies
 * - Dalmatian Puppy: 99 copies
 * - The Glass Slipper: 2 copies
 */
export function getCardQuantityLimit(cardName: string): number {
  if (cardName.includes('Dalmatian Puppy')) {
    return 99;
  }
  if (cardName.includes('Glass Slipper')) {
    return 2;
  }
  return 4;
}

/**
 * Calculate if a deck is valid in CORE and/or INFINITY formats
 * A deck valid in CORE is automatically valid in INFINITY
 */
export function calculateDeckFormatValidity(deck: DeckWithCards): DeckFormatValidity {
  // Exclude sideboard cards from validation
  const mainDeckCards = deck.deckCards.filter(dc => !dc.isSideboard);

  // Calculate total cards
  const totalCards = mainDeckCards.reduce((sum, dc) => sum + dc.quantity, 0);

  // Basic validation rules (apply to both formats)
  const hasEnoughCards = totalCards >= 60;

  // Check card quantity limits
  const respectsCopyLimit = mainDeckCards.every((deckCard) => {
    const cardName = getEnglishCardName(deckCard.card.translations);
    const limit = getCardQuantityLimit(cardName);
    return deckCard.quantity <= limit;
  });

  // Check color restrictions (1-2 colors)
  const colorsInDeck = new Set<string>();
  for (const deckCard of mainDeckCards) {
    const card = deckCard.card;
    if (card.colors) {
      card.colors.forEach((color) => colorsInDeck.add(color));
    }
  }
  const respectsColorLimit = colorsInDeck.size <= 2;

  // Base validation (must pass for both formats)
  const baseValid = hasEnoughCards && respectsCopyLimit && respectsColorLimit;

  if (!baseValid) {
    return { coreValid: false, infinityValid: false };
  }

  // Check CORE format legality
  const allCardsCoreLegal = mainDeckCards.every((deckCard) => deckCard.card.coreAllowed);
  const coreValid = allCardsCoreLegal;

  // Check INFINITY format legality
  // If deck is valid in CORE, it's automatically valid in INFINITY
  const allCardsInfinityLegal = mainDeckCards.every((deckCard) => deckCard.card.infinityAllowed);
  const infinityValid = coreValid || allCardsInfinityLegal;

  return {
    coreValid,
    infinityValid,
  };
}
