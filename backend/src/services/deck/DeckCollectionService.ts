import { prisma } from '../../config/database';

export interface DeckCardCollectionInfo {
  cardId: string;
  quantityInDeck: number;
  quantityOwned: number;
  foilQuantityOwned: number;
}

export interface DeckCollectionStats {
  cards: DeckCardCollectionInfo[];
  totalOwned: number;
  totalRequired: number;
  percentage: number;
}

export class DeckCollectionService {
  /**
   * Get collection stats for a specific deck
   * Returns how many cards the user owns vs how many the deck requires
   */
  static async getDeckCollectionStats(userId: string, deckId: string): Promise<DeckCollectionStats> {
    // Get the deck with all its cards
    const deck = await prisma.deck.findUnique({
      where: { id: deckId },
      include: {
        deckCards: {
          include: {
            card: true,
          },
        },
      },
    });

    if (!deck) {
      throw new Error('Deck not found');
    }

    // Get user's collection
    const userCollection = await prisma.userCardCollection.findMany({
      where: {
        userId,
        cardId: {
          in: deck.deckCards.map((dc) => dc.cardId),
        },
      },
    });

    // Create a map for quick lookup
    const collectionMap = new Map(
      userCollection.map((uc) => [uc.cardId, { quantity: uc.quantity, foilQuantity: uc.foilQuantity }])
    );

    // Calculate stats for each card
    const cards: DeckCardCollectionInfo[] = [];
    let totalOwned = 0;
    let totalRequired = 0;

    for (const deckCard of deck.deckCards) {
      const collection = collectionMap.get(deckCard.cardId);
      const quantityOwned = collection ? collection.quantity : 0;
      const foilQuantityOwned = collection ? collection.foilQuantity : 0;
      const totalPossessed = quantityOwned + foilQuantityOwned;
      const quantityInDeck = deckCard.quantity;

      cards.push({
        cardId: deckCard.cardId,
        quantityInDeck,
        quantityOwned,
        foilQuantityOwned,
      });

      // For percentage calculation: count min(possessed, required)
      totalOwned += Math.min(totalPossessed, quantityInDeck);
      totalRequired += quantityInDeck;
    }

    const percentage = totalRequired > 0 ? Math.round((totalOwned / totalRequired) * 100) : 0;

    return {
      cards,
      totalOwned,
      totalRequired,
      percentage,
    };
  }

  /**
   * Calculate collection percentage for a single deck
   * Used for list views where we just need the percentage
   */
  static async calculateDeckCollectionPercentage(userId: string, deckId: string): Promise<number> {
    const stats = await this.getDeckCollectionStats(userId, deckId);
    return stats.percentage;
  }

  /**
   * Calculate collection percentage for multiple decks
   * Returns a map of deckId -> percentage
   */
  static async calculateMultipleDeckPercentages(
    userId: string,
    deckIds: string[]
  ): Promise<Map<string, number>> {
    if (deckIds.length === 0) {
      return new Map();
    }

    // Get all decks with their cards
    const decks = await prisma.deck.findMany({
      where: {
        id: { in: deckIds },
      },
      include: {
        deckCards: true,
      },
    });

    // Get all unique card IDs from all decks
    const allCardIds = new Set<string>();
    decks.forEach((deck) => {
      deck.deckCards.forEach((dc) => allCardIds.add(dc.cardId));
    });

    // Get user's collection for all these cards in one query
    const userCollection = await prisma.userCardCollection.findMany({
      where: {
        userId,
        cardId: { in: Array.from(allCardIds) },
      },
    });

    // Create a map for quick lookup
    const collectionMap = new Map(
      userCollection.map((uc) => [
        uc.cardId,
        { quantity: uc.quantity, foilQuantity: uc.foilQuantity },
      ])
    );

    // Calculate percentage for each deck
    const percentages = new Map<string, number>();

    for (const deck of decks) {
      let totalOwned = 0;
      let totalRequired = 0;

      for (const deckCard of deck.deckCards) {
        const collection = collectionMap.get(deckCard.cardId);
        const totalPossessed = collection
          ? collection.quantity + collection.foilQuantity
          : 0;

        totalOwned += Math.min(totalPossessed, deckCard.quantity);
        totalRequired += deckCard.quantity;
      }

      const percentage = totalRequired > 0 ? Math.round((totalOwned / totalRequired) * 100) : 0;
      percentages.set(deck.id, percentage);
    }

    return percentages;
  }
}
