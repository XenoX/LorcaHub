import type { DeckWithCards, DeckCard } from '../types/deck.types';

export interface CardComparison {
  cardId: string;
  card: DeckCard['card'];
  deck1Quantity: number | null;
  deck2Quantity: number | null;
}

export interface DeckComparisonResult {
  onlyInDeck1: CardComparison[];
  onlyInDeck2: CardComparison[];
  common: CardComparison[];
  quantityDiffs: CardComparison[];
}

export interface DeckStats {
  totalCards: number;
  uniqueCards: number;
  manaCurve: Record<number, number>; // cost -> count
  typeDistribution: Record<string, number>; // type -> count
  colorDistribution: Record<string, number>; // color -> count
  averageCost: number;
  inkableCards: number;
  nonInkableCards: number;
  subtypeDistribution: Record<string, number>; // subtype -> count
}

/**
 * Compare two decks and categorize their cards
 * Note: Only main deck cards are compared (sideboard cards are excluded)
 */
export function compareDeckCards(deck1: DeckWithCards, deck2: DeckWithCards): DeckComparisonResult {
  const deck1Map = new Map<string, DeckCard>();
  const deck2Map = new Map<string, DeckCard>();

  // Build maps for efficient lookup (excluding sideboard cards)
  deck1.deckCards.filter(dc => !dc.isSideboard).forEach((dc) => deck1Map.set(dc.cardId, dc));
  deck2.deckCards.filter(dc => !dc.isSideboard).forEach((dc) => deck2Map.set(dc.cardId, dc));

  const allCardIds = new Set([...deck1Map.keys(), ...deck2Map.keys()]);

  const onlyInDeck1: CardComparison[] = [];
  const onlyInDeck2: CardComparison[] = [];
  const common: CardComparison[] = [];
  const quantityDiffs: CardComparison[] = [];

  allCardIds.forEach((cardId) => {
    const dc1 = deck1Map.get(cardId);
    const dc2 = deck2Map.get(cardId);

    // Get the card from whichever deck has it
    const card = dc1?.card || dc2?.card;

    // Skip if no card found (shouldn't happen but be safe)
    if (!card) {
      return;
    }

    const comparison: CardComparison = {
      cardId,
      card,
      deck1Quantity: dc1?.quantity || null,
      deck2Quantity: dc2?.quantity || null,
    };

    if (dc1 && !dc2) {
      onlyInDeck1.push(comparison);
    } else if (!dc1 && dc2) {
      onlyInDeck2.push(comparison);
    } else if (dc1 && dc2) {
      common.push(comparison);
      if (dc1.quantity !== dc2.quantity) {
        quantityDiffs.push(comparison);
      }
    }
  });

  // Sort by card cost, then by name
  const sortFn = (a: CardComparison, b: CardComparison) => {
    // Safety check
    if (!a.card || !b.card) {
      return 0;
    }

    if (a.card.cost !== b.card.cost) {
      return a.card.cost - b.card.cost;
    }
    const nameA = a.card.translations[0]?.name || '';
    const nameB = b.card.translations[0]?.name || '';
    return nameA.localeCompare(nameB);
  };

  onlyInDeck1.sort(sortFn);
  onlyInDeck2.sort(sortFn);
  common.sort(sortFn);
  quantityDiffs.sort(sortFn);

  return {
    onlyInDeck1,
    onlyInDeck2,
    common,
    quantityDiffs,
  };
}

/**
 * Calculate statistics for a deck
 * Note: Only main deck cards are included in statistics (sideboard cards are excluded)
 */
export function calculateDeckStats(deck: DeckWithCards): DeckStats {
  const manaCurve: Record<number, number> = {};
  const typeDistribution: Record<string, number> = {};
  const colorDistribution: Record<string, number> = {};
  const subtypeDistribution: Record<string, number> = {};
  let totalCards = 0;
  let totalCost = 0;
  let inkableCards = 0;
  let nonInkableCards = 0;

  // Only calculate stats for main deck cards (exclude sideboard)
  deck.deckCards.filter(dc => !dc.isSideboard).forEach((dc) => {
    const { card, quantity } = dc;
    totalCards += quantity;
    totalCost += card.cost * quantity;

    // Mana curve
    manaCurve[card.cost] = (manaCurve[card.cost] || 0) + quantity;

    // Check if card is a song (ACTION with "Song" subtype)
    const isSong = card.type === 'ACTION' &&
      card.translations.some(t => t.subtypes?.some(s => s.toLowerCase() === 'song'));

    // Type distribution
    if (isSong) {
      typeDistribution['SONG'] = (typeDistribution['SONG'] || 0) + quantity;
    } else {
      typeDistribution[card.type] = (typeDistribution[card.type] || 0) + quantity;
    }

    // Color distribution
    card.colors.forEach((color) => {
      colorDistribution[color] = (colorDistribution[color] || 0) + quantity;
    });

    // Inkable vs Non-inkable
    if (card.inkwell) {
      inkableCards += quantity;
    } else {
      nonInkableCards += quantity;
    }

    // Subtype distribution (only for CHARACTER type cards that have subtypes)
    const subtypes = card.translations[0]?.subtypes;
    if (card.type === 'CHARACTER' && subtypes && subtypes.length > 0) {
      subtypes.forEach((subtype) => {
        subtypeDistribution[subtype] = (subtypeDistribution[subtype] || 0) + quantity;
      });
    }
  });

  return {
    totalCards,
    uniqueCards: deck.deckCards.filter(dc => !dc.isSideboard).length,
    manaCurve,
    typeDistribution,
    colorDistribution,
    averageCost: totalCards > 0 ? totalCost / totalCards : 0,
    inkableCards,
    nonInkableCards,
    subtypeDistribution,
  };
}

/**
 * Get mana curve data for charting (0-10+ costs)
 */
export function getManaCurveData(stats: DeckStats): { cost: string; count: number }[] {
  const data: { cost: string; count: number }[] = [];

  for (let i = 0; i <= 10; i++) {
    if (i === 10) {
      // 10+ grouping
      let count = 0;
      for (let j = 10; j <= 20; j++) {
        count += stats.manaCurve[j] || 0;
      }
      if (count > 0) {
        data.push({ cost: '10+', count });
      }
    } else {
      data.push({ cost: i.toString(), count: stats.manaCurve[i] || 0 });
    }
  }

  return data;
}
