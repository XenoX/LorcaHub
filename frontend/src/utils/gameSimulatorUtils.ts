import type { DeckWithCards } from '../types/deck.types';
import type { CardInGame, CardProbability, DeckPosition } from '../types/simulator.types';
import { CardType } from '../types/card.types';

/**
 * Generate a unique ID for card instances
 */
function generateInstanceId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Fisher-Yates shuffle algorithm
 * Shuffles an array in place
 * Also resets isSeen and isSeenBottom flags on CardInGame items
 */
export function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];

  // Reset isSeen and isSeenBottom flags if shuffling CardInGame items
  for (let i = 0; i < shuffled.length; i++) {
    const item = shuffled[i];
    if (item && typeof item === 'object' && 'instanceId' in item) {
      // This is a CardInGame, reset flags
      (shuffled[i] as any).isSeen = false;
      (shuffled[i] as any).isSeenBottom = false;
    }
  }

  // Fisher-Yates shuffle
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled;
}

/**
 * Create all card instances from a deck
 * Each physical card gets a unique instance ID
 */
export function createDeckInstances(deck: DeckWithCards): CardInGame[] {
  const instances: CardInGame[] = [];

  for (const deckCard of deck.deckCards) {
    for (let i = 0; i < deckCard.quantity; i++) {
      instances.push({
        instanceId: generateInstanceId(),
        deckCardId: deckCard.id,
        card: deckCard.card,
      });
    }
  }

  return instances;
}

/**
 * Initialize a new game
 * Creates deck instances, shuffles, and draws initial hand
 */
export function initializeGame(deck: DeckWithCards): { deck: CardInGame[]; hand: CardInGame[] } {
  const allCards = createDeckInstances(deck);
  const shuffledDeck = shuffleArray(allCards);

  // Draw 7 cards for opening hand
  const hand = shuffledDeck.slice(0, 7);
  const remainingDeck = shuffledDeck.slice(7);

  return {
    deck: remainingDeck,
    hand,
  };
}

/**
 * Draw N cards from the top of the deck
 */
export function drawCards(deck: CardInGame[], count: number): {
  drawnCards: CardInGame[];
  remainingDeck: CardInGame[];
} {
  const drawnCards = deck.slice(0, count);
  const remainingDeck = deck.slice(count);

  return {
    drawnCards,
    remainingDeck,
  };
}

/**
 * Process mulligan
 * - Remove selected cards from hand
 * - Draw the same number of cards
 * - Put mulliganed cards back in deck
 * - Shuffle the deck
 */
export function processMulligan(
  hand: CardInGame[],
  deck: CardInGame[],
  cardsToMulligan: CardInGame[]
): {
  newHand: CardInGame[];
  newDeck: CardInGame[];
} {
  // Remove mulliganed cards from hand
  const remainingHand = hand.filter(
    (card) => !cardsToMulligan.some((m) => m.instanceId === card.instanceId)
  );

  // Draw new cards
  const { drawnCards, remainingDeck } = drawCards(deck, cardsToMulligan.length);

  // Put mulliganed cards back into deck
  const deckWithMulliganed = [...remainingDeck, ...cardsToMulligan];

  // Shuffle the deck
  const shuffledDeck = shuffleArray(deckWithMulliganed);

  // New hand = remaining cards + newly drawn cards
  const newHand = [...remainingHand, ...drawnCards];

  return {
    newHand,
    newDeck: shuffledDeck,
  };
}

/**
 * Return a card from discard to deck at specified position
 */
export function returnCardToDeck(
  card: CardInGame,
  deck: CardInGame[],
  position: DeckPosition
): CardInGame[] {
  switch (position) {
    case 'top':
      // Mark card as seen when placed on top
      return [{ ...card, isSeen: true, isSeenBottom: false }, ...deck];
    case 'bottom':
      // Mark card as seen at bottom when placed at bottom
      return [...deck, { ...card, isSeen: false, isSeenBottom: true }];
    case 'random':
      // Random position: card is unknown, reset flags before shuffling
      return shuffleArray([...deck, { ...card, isSeen: false, isSeenBottom: false }]);
    default:
      return deck;
  }
}

/**
 * Calculate probabilities for each unique card in the deck
 * Only cards with isSeen=true at the top show 100% probability
 * Cards with isSeenBottom=true are excluded from probability calculations
 */
export function calculateProbabilities(deck: CardInGame[]): CardProbability[] {
  if (deck.length === 0) {
    return [];
  }

  // Check if ALL cards have isSeenBottom = true
  const allCardsAreBottom = deck.every((card) => card.isSeenBottom === true);

  // Filter out cards that are at the bottom (unless all cards are at bottom)
  const cardsForProbability = allCardsAreBottom
    ? deck
    : deck.filter((card) => !card.isSeenBottom);

  // Find how many cards at the top are marked as seen
  let seenTopCardsCount = 0;
  for (let i = 0; i < deck.length; i++) {
    if (deck[i].isSeen === true) {
      seenTopCardsCount++;
    } else {
      // Stop as soon as we find a card that's not seen
      break;
    }
  }

  // Check if there are any cards marked as seen at the top
  const hasSeenTopCards = seenTopCardsCount > 0;

  // Map to track first occurrence of seen cards in top positions
  const seenCardPositions = new Map<number, number>(); // globalId -> first position (1-indexed)

  for (let i = 0; i < seenTopCardsCount; i++) {
    const cardInstance = deck[i];
    const globalId = cardInstance.card.globalId;

    // Only store first occurrence of this card
    if (!seenCardPositions.has(globalId)) {
      seenCardPositions.set(globalId, i + 1); // 1-indexed position
    }
  }

  // Group cards by globalId (using cardsForProbability for counting)
  const cardCounts = new Map<number, { card: CardInGame; count: number }>();

  for (const cardInstance of cardsForProbability) {
    const globalId = cardInstance.card.globalId;
    const existing = cardCounts.get(globalId);

    if (existing) {
      existing.count++;
    } else {
      cardCounts.set(globalId, { card: cardInstance, count: 1 });
    }
  }

  // Count how many copies of each card are at the bottom
  const bottomCounts = new Map<number, number>();
  for (const cardInstance of deck) {
    if (cardInstance.isSeenBottom === true) {
      const globalId = cardInstance.card.globalId;
      bottomCounts.set(globalId, (bottomCounts.get(globalId) || 0) + 1);
    }
  }

  // Calculate probabilities based on cardsForProbability
  const totalCards = cardsForProbability.length;
  const probabilities: CardProbability[] = [];

  // First, add all cards from cardCounts
  for (const { card, count } of cardCounts.values()) {
    const globalId = card.card.globalId;
    const seenPosition = seenCardPositions.get(globalId);
    const bottomCount = bottomCounts.get(globalId);

    // If this card is in a seen top position, show 100% with draw order
    if (seenPosition !== undefined) {
      probabilities.push({
        card: card.card,
        count,
        probability: 100,
        nextDrawPosition: seenPosition,
        bottomCount,
      });
    } else {
      // If there are cards at known top positions, all other cards have 0% probability
      // Otherwise, calculate normal probability
      const probability = hasSeenTopCards ? 0 : (totalCards > 0 ? (count / totalCards) * 100 : 0);

      probabilities.push({
        card: card.card,
        count,
        probability,
        bottomCount,
      });
    }
  }

  // Add cards that are ONLY at the bottom (not in cardCounts)
  for (const [globalId, bottomCount] of bottomCounts.entries()) {
    if (!cardCounts.has(globalId)) {
      // Find a card instance with this globalId
      const cardInstance = deck.find((c) => c.card.globalId === globalId);
      if (cardInstance) {
        probabilities.push({
          card: cardInstance.card,
          count: 0, // No copies in drawable deck
          probability: 0,
          bottomCount,
        });
      }
    }
  }

  // Sort: cards with nextDrawPosition first (by position), then by probability descending
  return probabilities.sort((a, b) => {
    if (a.nextDrawPosition !== undefined && b.nextDrawPosition !== undefined) {
      return a.nextDrawPosition - b.nextDrawPosition;
    }
    if (a.nextDrawPosition !== undefined) return -1;
    if (b.nextDrawPosition !== undefined) return 1;
    return b.probability - a.probability;
  });
}

/**
 * Get card name in the current language
 */
export function getCardName(card: CardInGame, language: string): string {
  const translation = card.card.translations.find((t) => t.language === language);
  return translation?.fullName || card.card.translations[0]?.fullName || 'Unknown Card';
}

/**
 * Check if a card should go to the board when played
 * CHARACTER, ITEM, and LOCATION cards go to board
 * ACTION cards go to discard after animation
 */
export function shouldGoToBoard(card: CardInGame): boolean {
  return (
    card.card.type === CardType.CHARACTER ||
    card.card.type === CardType.ITEM ||
    card.card.type === CardType.LOCATION
  );
}

/**
 * Check if a card is an action card
 */
export function isActionCard(card: CardInGame): boolean {
  return card.card.type === CardType.ACTION;
}
