import type { DeckWithCards } from '../types/deck.types';

export interface DeckFormatValidity {
  coreValid: boolean;
  infinityValid: boolean;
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

  // Check max 4 copies rule
  const respectsCopyLimit = mainDeckCards.every((deckCard) => {
    const cardName = deckCard.card.translations[0]?.name || '';
    // Dalmatian Puppy special rule
    if (cardName.includes('Dalmatian Puppy')) {
      return true;
    }
    return deckCard.quantity <= 4;
  });

  // Check color restrictions (1-2 colors)
  const colorsInDeck = new Set<string>();
  for (const deckCard of mainDeckCards) {
    const card = deckCard.card;
    // Skip inkwell cards for color checking
    if (!card.inkwell && card.colors) {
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
