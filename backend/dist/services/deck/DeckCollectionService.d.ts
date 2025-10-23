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
export declare class DeckCollectionService {
    /**
     * Get collection stats for a specific deck
     * Returns how many cards the user owns vs how many the deck requires
     * Takes into account reprints (same fullName, different sets)
     */
    static getDeckCollectionStats(userId: string, deckId: string): Promise<DeckCollectionStats>;
    /**
     * Calculate collection percentage for a single deck
     * Used for list views where we just need the percentage
     */
    static calculateDeckCollectionPercentage(userId: string, deckId: string): Promise<number>;
    /**
     * Calculate collection percentage for multiple decks
     * Returns a map of deckId -> percentage
     * Takes into account reprints (same fullName, different sets)
     */
    static calculateMultipleDeckPercentages(userId: string, deckIds: string[]): Promise<Map<string, number>>;
}
//# sourceMappingURL=DeckCollectionService.d.ts.map