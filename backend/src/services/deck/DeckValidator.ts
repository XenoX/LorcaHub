export class DeckValidator {
  /**
   * Get the English card name from translations
   */
  private static getEnglishCardName(translations: Array<{ language: string; name?: string }>): string {
    // Try to find English translation (case-insensitive)
    const enTranslation = translations.find(t => t.language?.toLowerCase() === 'en');
    if (enTranslation?.name) {
      return enTranslation.name;
    }
    // Fallback to first translation
    return translations[0]?.name || '';
  }

  /**
   * Get the maximum quantity allowed for a card based on its name
   * - Default: 4 copies
   * - Dalmatian Puppy: 99 copies
   * - The Glass Slipper: 2 copies
   */
  private static getCardQuantityLimit(cardName: string): number {
    if (cardName.includes('Dalmatian Puppy')) {
      return 99;
    }
    if (cardName.includes('Glass Slipper')) {
      return 2;
    }
    return 4;
  }

  // Christopher Robin - Sage mellifique ("GATHER THE PARTY"): other Hunny characters in the
  // deck don't count toward the color limit, regardless of their ink color.
  private static readonly HUNNY_ENABLER_CARD_ID = 'cmqsql0kt0088hvzk8uy5atp8';

  private static hasEnglishSubtype(
    translations: Array<{ language?: string; subtypes?: string[] }>,
    subtype: string
  ): boolean {
    const en = translations.find(t => t.language?.toLowerCase() === 'en');
    return en?.subtypes?.includes(subtype) ?? false;
  }

  /**
   * Colors of every card in the deck, except cards exempted by the Hunny enabler
   * (present in the deck + card itself has the Hunny subtype + is not the enabler card).
   */
  private static computeColorsInDeck(deckCards: any[]): Set<string> {
    const hasEnabler = deckCards.some((dc: any) => dc.cardId === this.HUNNY_ENABLER_CARD_ID);
    const colors = new Set<string>();

    for (const deckCard of deckCards) {
      const isEnablerCard = deckCard.cardId === this.HUNNY_ENABLER_CARD_ID;
      const isExempt = hasEnabler && !isEnablerCard &&
        this.hasEnglishSubtype(deckCard.card.translations, 'Hunny');

      if (isExempt) continue;

      deckCard.card.colors?.forEach((color: string) => colors.add(color));
    }

    return colors;
  }

  static validateDeck(deck: any): boolean {
    const { deckCards, format } = deck;

    // Calculate total cards
    const totalCards = deckCards.reduce(
      (sum: number, dc: any) => sum + dc.quantity,
      0
    );

    // Rule 1: Deck must have at least 60 cards
    if (totalCards < 60) {
      return false;
    }

    // Rule 2: Check card quantity limits (varies by card)
    for (const deckCard of deckCards) {
      const cardName = this.getEnglishCardName(deckCard.card.translations);
      const limit = this.getCardQuantityLimit(cardName);

      if (deckCard.quantity > limit) {
        return false;
      }
    }

    // Rule 3: All cards must be legal in the format
    for (const deckCard of deckCards) {
      const card = deckCard.card;

      if (format === 'CORE' && !card.coreAllowed) {
        return false;
      }

      if (format === 'INFINITY' && !card.infinityAllowed) {
        return false;
      }
    }

    // Rule 4: All cards must be of the same 1-2 ink colors (Hunny-exempt cards excluded)
    const colorsInDeck = this.computeColorsInDeck(deckCards);

    // Must have 1 or 2 colors
    if (colorsInDeck.size > 2) {
      return false;
    }

    return true;
  }

  static getDeckValidationErrors(deck: any): string[] {
    const errors: string[] = [];
    const { deckCards, format } = deck;

    // Calculate total cards
    const totalCards = deckCards.reduce(
      (sum: number, dc: any) => sum + dc.quantity,
      0
    );

    if (totalCards < 60) {
      errors.push(`Deck must have at least 60 cards (current: ${totalCards})`);
    }

    // Check card quantity limits
    for (const deckCard of deckCards) {
      const cardName = this.getEnglishCardName(deckCard.card.translations);
      const limit = this.getCardQuantityLimit(cardName);

      if (deckCard.quantity > limit) {
        errors.push(`${cardName}: Maximum ${limit} copies allowed (current: ${deckCard.quantity})`);
      }
    }

    // Check format legality
    for (const deckCard of deckCards) {
      const card = deckCard.card;
      const cardName = card.translations[0]?.name || 'Unknown';

      if (format === 'CORE' && !card.coreAllowed) {
        errors.push(`${cardName} is not legal in Core format`);
      }

      if (format === 'INFINITY' && !card.infinityAllowed) {
        errors.push(`${cardName} is not legal in Infinity format`);
      }
    }

    // Check color restrictions (Hunny-exempt cards excluded)
    const colorsInDeck = this.computeColorsInDeck(deckCards);

    if (colorsInDeck.size > 2) {
      errors.push(
        `Deck can only contain 1-2 ink colors (current: ${Array.from(colorsInDeck).join(', ')})`
      );
    }

    return errors;
  }
}
