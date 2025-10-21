"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeckValidator = void 0;
class DeckValidator {
    static validateDeck(deck) {
        const { deckCards, format } = deck;
        // Calculate total cards
        const totalCards = deckCards.reduce((sum, dc) => sum + dc.quantity, 0);
        // Rule 1: Deck must have at least 60 cards
        if (totalCards < 60) {
            return false;
        }
        // Rule 2: Max 4 copies of any card (except Dalmatian Puppy which can have 99)
        for (const deckCard of deckCards) {
            const cardName = deckCard.card.translations[0]?.name || '';
            if (cardName.includes('Dalmatian Puppy')) {
                // Dalmatian Puppy special rule
                continue;
            }
            if (deckCard.quantity > 4) {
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
        // Rule 4: All non-inkwell cards must be of the same 1-2 ink colors
        // Get all colors in the deck
        const colorsInDeck = new Set();
        for (const deckCard of deckCards) {
            const card = deckCard.card;
            // Skip inkwell cards for color checking
            if (!card.inkwell && card.colors) {
                // Add all colors from this card (handles both mono and dual-color cards)
                card.colors.forEach((color) => colorsInDeck.add(color));
            }
        }
        // Must have 1 or 2 colors
        if (colorsInDeck.size > 2) {
            return false;
        }
        return true;
    }
    static getDeckValidationErrors(deck) {
        const errors = [];
        const { deckCards, format } = deck;
        // Calculate total cards
        const totalCards = deckCards.reduce((sum, dc) => sum + dc.quantity, 0);
        if (totalCards < 60) {
            errors.push(`Deck must have at least 60 cards (current: ${totalCards})`);
        }
        // Check card quantity limits
        for (const deckCard of deckCards) {
            const cardName = deckCard.card.translations[0]?.name || 'Unknown';
            if (!cardName.includes('Dalmatian Puppy') && deckCard.quantity > 4) {
                errors.push(`${cardName}: Maximum 4 copies allowed (current: ${deckCard.quantity})`);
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
        // Check color restrictions
        const colorsInDeck = new Set();
        for (const deckCard of deckCards) {
            const card = deckCard.card;
            if (!card.inkwell && card.colors) {
                // Add all colors from this card (handles both mono and dual-color cards)
                card.colors.forEach((color) => colorsInDeck.add(color));
            }
        }
        if (colorsInDeck.size > 2) {
            errors.push(`Deck can only contain 1-2 ink colors (current: ${Array.from(colorsInDeck).join(', ')})`);
        }
        return errors;
    }
}
exports.DeckValidator = DeckValidator;
//# sourceMappingURL=DeckValidator.js.map