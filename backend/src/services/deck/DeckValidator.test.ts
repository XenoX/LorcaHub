import { describe, it, expect } from 'vitest';
import { DeckValidator } from './DeckValidator';

describe('DeckValidator', () => {
  describe('validateDeck', () => {
    it('should return true for a valid deck with 60 cards', () => {
      const deck = {
        format: 'CORE',
        deckCards: [
          // 10 Amber cards x 4 = 40
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Amber 1' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Amber 2' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Amber 3' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Amber 4' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Amber 5' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Amber 6' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Amber 7' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Amber 8' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Amber 9' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Amber 10' }] } },
          // 5 Steel cards x 4 = 20
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Steel'], translations: [{ name: 'Steel 1' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Steel'], translations: [{ name: 'Steel 2' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Steel'], translations: [{ name: 'Steel 3' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Steel'], translations: [{ name: 'Steel 4' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Steel'], translations: [{ name: 'Steel 5' }] } }
          // Total = 60 cards, 2 colors (Amber + Steel)
        ]
      };

      expect(DeckValidator.validateDeck(deck)).toBe(true);
    });

    it('should return false for a deck with less than 60 cards', () => {
      const deck = {
        format: 'CORE',
        deckCards: [
          {
            quantity: 30,
            card: {
              coreAllowed: true,
              infinityAllowed: true,
              inkwell: false,
              colors: ['Amber'],
              translations: [{ name: 'Test Card' }]
            }
          }
        ]
      };

      expect(DeckValidator.validateDeck(deck)).toBe(false);
    });

    it('should return false for a deck with more than 4 copies of a card', () => {
      const deck = {
        format: 'CORE',
        deckCards: [
          {
            quantity: 5,
            card: {
              coreAllowed: true,
              infinityAllowed: true,
              inkwell: false,
              colors: ['Amber'],
              translations: [{ name: 'Test Card' }]
            }
          },
          {
            quantity: 55,
            card: {
              coreAllowed: true,
              infinityAllowed: true,
              inkwell: false,
              colors: ['Amber'],
              translations: [{ name: 'Other Card' }]
            }
          }
        ]
      };

      expect(DeckValidator.validateDeck(deck)).toBe(false);
    });

    it('should allow 99 copies of Dalmatian Puppy', () => {
      const deck = {
        format: 'CORE',
        deckCards: [
          {
            quantity: 99,
            card: {
              coreAllowed: true,
              infinityAllowed: true,
              inkwell: false,
              colors: ['Amber'],
              translations: [{ name: 'Dalmatian Puppy' }]
            }
          }
        ]
      };

      expect(DeckValidator.validateDeck(deck)).toBe(true);
    });

    it('should allow max 2 copies of The Glass Slipper', () => {
      const deck = {
        format: 'CORE',
        deckCards: [
          {
            quantity: 2,
            card: {
              coreAllowed: true,
              infinityAllowed: true,
              inkwell: false,
              colors: ['Sapphire'],
              translations: [{ name: 'The Glass Slipper' }]
            }
          },
          {
            quantity: 4,
            card: {
              coreAllowed: true,
              infinityAllowed: true,
              inkwell: false,
              colors: ['Sapphire'],
              translations: [{ name: 'Card A' }]
            }
          },
          {
            quantity: 54,
            card: {
              coreAllowed: true,
              infinityAllowed: true,
              inkwell: false,
              colors: ['Sapphire'],
              translations: [{ name: 'Dalmatian Puppy' }]
            }
          }
        ]
      };

      expect(DeckValidator.validateDeck(deck)).toBe(true);
    });

    it('should return false for more than 2 copies of The Glass Slipper', () => {
      const deck = {
        format: 'CORE',
        deckCards: [
          {
            quantity: 3,
            card: {
              coreAllowed: true,
              infinityAllowed: true,
              inkwell: false,
              colors: ['Sapphire'],
              translations: [{ name: 'The Glass Slipper' }]
            }
          },
          {
            quantity: 4,
            card: {
              coreAllowed: true,
              infinityAllowed: true,
              inkwell: false,
              colors: ['Sapphire'],
              translations: [{ name: 'Card A' }]
            }
          },
          {
            quantity: 53,
            card: {
              coreAllowed: true,
              infinityAllowed: true,
              inkwell: false,
              colors: ['Sapphire'],
              translations: [{ name: 'Dalmatian Puppy' }]
            }
          }
        ]
      };

      expect(DeckValidator.validateDeck(deck)).toBe(false);
    });

    it('should return false for CORE deck with non-core cards', () => {
      const deck = {
        format: 'CORE',
        deckCards: [
          {
            quantity: 60,
            card: {
              coreAllowed: false,
              infinityAllowed: true,
              inkwell: false,
              colors: ['Amber'],
              translations: [{ name: 'Banned Card' }]
            }
          }
        ]
      };

      expect(DeckValidator.validateDeck(deck)).toBe(false);
    });

    it('should return false for INFINITY deck with non-infinity cards', () => {
      const deck = {
        format: 'INFINITY',
        deckCards: [
          {
            quantity: 60,
            card: {
              coreAllowed: true,
              infinityAllowed: false,
              inkwell: false,
              colors: ['Amber'],
              translations: [{ name: 'Banned Card' }]
            }
          }
        ]
      };

      expect(DeckValidator.validateDeck(deck)).toBe(false);
    });

    it('should return false for deck with more than 2 colors', () => {
      const deck = {
        format: 'CORE',
        deckCards: [
          {
            quantity: 20,
            card: {
              coreAllowed: true,
              infinityAllowed: true,
              inkwell: false,
              colors: ['Amber'],
              translations: [{ name: 'Amber Card' }]
            }
          },
          {
            quantity: 20,
            card: {
              coreAllowed: true,
              infinityAllowed: true,
              inkwell: false,
              colors: ['Steel'],
              translations: [{ name: 'Steel Card' }]
            }
          },
          {
            quantity: 20,
            card: {
              coreAllowed: true,
              infinityAllowed: true,
              inkwell: false,
              colors: ['Ruby'],
              translations: [{ name: 'Ruby Card' }]
            }
          }
        ]
      };

      expect(DeckValidator.validateDeck(deck)).toBe(false);
    });

    it('should return true for deck with exactly 2 colors', () => {
      const deck = {
        format: 'CORE',
        deckCards: [
          // 8 Amber cards x 4 = 32
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Amber Card 1' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Amber Card 2' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Amber Card 3' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Amber Card 4' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: true, colors: ['Amber'], translations: [{ name: 'Amber Inkwell 1' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: true, colors: ['Amber'], translations: [{ name: 'Amber Inkwell 2' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Amber Card 5' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Amber Card 6' }] } },
          // 7 Steel cards x 4 = 28
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Steel'], translations: [{ name: 'Steel Card 1' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Steel'], translations: [{ name: 'Steel Card 2' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Steel'], translations: [{ name: 'Steel Card 3' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: true, colors: ['Steel'], translations: [{ name: 'Steel Inkwell 1' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Steel'], translations: [{ name: 'Steel Card 4' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Steel'], translations: [{ name: 'Steel Card 5' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Steel'], translations: [{ name: 'Steel Card 6' }] } }
          // Total = 60 cards, 2 colors (Amber + Steel)
        ]
      };

      expect(DeckValidator.validateDeck(deck)).toBe(true);
    });

    it('should handle dual-color cards correctly', () => {
      const deck = {
        format: 'CORE',
        deckCards: [
          // 15 different dual-color cards x 4 copies = 60
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber', 'Steel'], translations: [{ name: 'Dual Color 1' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber', 'Steel'], translations: [{ name: 'Dual Color 2' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber', 'Steel'], translations: [{ name: 'Dual Color 3' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber', 'Steel'], translations: [{ name: 'Dual Color 4' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber', 'Steel'], translations: [{ name: 'Dual Color 5' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber', 'Steel'], translations: [{ name: 'Dual Color 6' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber', 'Steel'], translations: [{ name: 'Dual Color 7' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber', 'Steel'], translations: [{ name: 'Dual Color 8' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber', 'Steel'], translations: [{ name: 'Dual Color 9' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber', 'Steel'], translations: [{ name: 'Dual Color 10' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber', 'Steel'], translations: [{ name: 'Dual Color 11' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber', 'Steel'], translations: [{ name: 'Dual Color 12' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber', 'Steel'], translations: [{ name: 'Dual Color 13' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber', 'Steel'], translations: [{ name: 'Dual Color 14' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber', 'Steel'], translations: [{ name: 'Dual Color 15' }] } }
        ]
      };

      expect(DeckValidator.validateDeck(deck)).toBe(true);
    });

    it('should allow more than 2 colors when the Hunny enabler is in the deck', () => {
      const HUNNY_ENABLER_CARD_ID = 'cmqsql0kt0088hvzk8uy5atp8';
      const hunny = (name: string) => [{ name, language: 'en', subtypes: ['Dreamborn', 'Hero', 'Hunny'] }];

      const deck = {
        format: 'CORE',
        deckCards: [
          { quantity: 4, cardId: HUNNY_ENABLER_CARD_ID, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amethyst', 'Sapphire'], translations: hunny('Christopher Robin') } },
          { quantity: 4, cardId: 'hunny-ruby-1', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Ruby'], translations: hunny('Ruby Hunny 1') } },
          { quantity: 4, cardId: 'hunny-ruby-2', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Ruby'], translations: hunny('Ruby Hunny 2') } },
          { quantity: 4, cardId: 'hunny-ruby-3', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Ruby'], translations: hunny('Ruby Hunny 3') } },
          { quantity: 4, cardId: 'hunny-steel-1', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Steel'], translations: hunny('Steel Hunny 1') } },
          { quantity: 4, cardId: 'hunny-steel-2', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Steel'], translations: hunny('Steel Hunny 2') } },
          { quantity: 4, cardId: 'hunny-steel-3', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Steel'], translations: hunny('Steel Hunny 3') } },
          { quantity: 4, cardId: 'hunny-emerald-1', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Emerald'], translations: hunny('Emerald Hunny 1') } },
          { quantity: 4, cardId: 'hunny-emerald-2', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Emerald'], translations: hunny('Emerald Hunny 2') } },
          { quantity: 4, cardId: 'hunny-amber-1', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: hunny('Amber Hunny 1') } },
          { quantity: 4, cardId: 'hunny-amber-2', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: hunny('Amber Hunny 2') } },
          { quantity: 4, cardId: 'hunny-amethyst-1', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amethyst'], translations: hunny('Amethyst Hunny 1') } },
          { quantity: 4, cardId: 'hunny-sapphire-1', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Sapphire'], translations: hunny('Sapphire Hunny 1') } },
          { quantity: 4, cardId: 'hunny-sapphire-2', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Sapphire'], translations: hunny('Sapphire Hunny 2') } },
          { quantity: 4, cardId: 'hunny-sapphire-3', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Sapphire'], translations: hunny('Sapphire Hunny 3') } },
          // Total = 60 cards, 6 distinct colors, all legal because Christopher Robin exempts the other Hunny cards
        ]
      };

      expect(DeckValidator.validateDeck(deck)).toBe(true);
    });

    it('should NOT exempt Hunny cards from the color limit when the enabler is absent', () => {
      const hunny = (name: string) => [{ name, language: 'en', subtypes: ['Dreamborn', 'Hero', 'Hunny'] }];

      const deck = {
        format: 'CORE',
        deckCards: [
          // Same deck as above, but the first card is NOT the Hunny enabler (different cardId)
          { quantity: 4, cardId: 'not-the-enabler', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amethyst', 'Sapphire'], translations: hunny('Some Other Hunny Legend') } },
          { quantity: 4, cardId: 'hunny-ruby-1', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Ruby'], translations: hunny('Ruby Hunny 1') } },
          { quantity: 4, cardId: 'hunny-ruby-2', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Ruby'], translations: hunny('Ruby Hunny 2') } },
          { quantity: 4, cardId: 'hunny-ruby-3', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Ruby'], translations: hunny('Ruby Hunny 3') } },
          { quantity: 4, cardId: 'hunny-steel-1', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Steel'], translations: hunny('Steel Hunny 1') } },
          { quantity: 4, cardId: 'hunny-steel-2', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Steel'], translations: hunny('Steel Hunny 2') } },
          { quantity: 4, cardId: 'hunny-steel-3', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Steel'], translations: hunny('Steel Hunny 3') } },
          { quantity: 4, cardId: 'hunny-emerald-1', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Emerald'], translations: hunny('Emerald Hunny 1') } },
          { quantity: 4, cardId: 'hunny-emerald-2', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Emerald'], translations: hunny('Emerald Hunny 2') } },
          { quantity: 4, cardId: 'hunny-amber-1', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: hunny('Amber Hunny 1') } },
          { quantity: 4, cardId: 'hunny-amber-2', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: hunny('Amber Hunny 2') } },
          { quantity: 4, cardId: 'hunny-amethyst-1', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amethyst'], translations: hunny('Amethyst Hunny 1') } },
          { quantity: 4, cardId: 'hunny-sapphire-1', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Sapphire'], translations: hunny('Sapphire Hunny 1') } },
          { quantity: 4, cardId: 'hunny-sapphire-2', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Sapphire'], translations: hunny('Sapphire Hunny 2') } },
          { quantity: 4, cardId: 'hunny-sapphire-3', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Sapphire'], translations: hunny('Sapphire Hunny 3') } },
        ]
      };

      expect(DeckValidator.validateDeck(deck)).toBe(false);
    });

    it('should NOT exempt a non-Hunny card of a third color even with the enabler present', () => {
      const HUNNY_ENABLER_CARD_ID = 'cmqsql0kt0088hvzk8uy5atp8';
      const hunny = (name: string) => [{ name, language: 'en', subtypes: ['Dreamborn', 'Hero', 'Hunny'] }];
      const notHunny = (name: string) => [{ name, language: 'en', subtypes: ['Storyborn', 'Hero'] }];

      const deck = {
        format: 'CORE',
        deckCards: [
          { quantity: 4, cardId: HUNNY_ENABLER_CARD_ID, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amethyst', 'Sapphire'], translations: hunny('Christopher Robin') } },
          { quantity: 4, cardId: 'hunny-ruby-1', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Ruby'], translations: hunny('Ruby Hunny 1') } },
          // Non-Hunny card in a 3rd color (Emerald) — must still count toward the color limit
          { quantity: 4, cardId: 'not-hunny-emerald', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Emerald'], translations: notHunny('Non-Hunny Emerald Card') } },
          { quantity: 4, cardId: 'amethyst-2', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amethyst'], translations: notHunny('Amethyst Card 2') } },
          { quantity: 4, cardId: 'amethyst-3', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amethyst'], translations: notHunny('Amethyst Card 3') } },
          { quantity: 4, cardId: 'amethyst-4', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amethyst'], translations: notHunny('Amethyst Card 4') } },
          { quantity: 4, cardId: 'sapphire-2', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Sapphire'], translations: notHunny('Sapphire Card 2') } },
          { quantity: 4, cardId: 'sapphire-3', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Sapphire'], translations: notHunny('Sapphire Card 3') } },
          { quantity: 4, cardId: 'sapphire-4', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Sapphire'], translations: notHunny('Sapphire Card 4') } },
          { quantity: 4, cardId: 'sapphire-5', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Sapphire'], translations: notHunny('Sapphire Card 5') } },
          { quantity: 4, cardId: 'sapphire-6', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Sapphire'], translations: notHunny('Sapphire Card 6') } },
          { quantity: 4, cardId: 'sapphire-7', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Sapphire'], translations: notHunny('Sapphire Card 7') } },
          { quantity: 4, cardId: 'sapphire-8', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Sapphire'], translations: notHunny('Sapphire Card 8') } },
          { quantity: 4, cardId: 'sapphire-9', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Sapphire'], translations: notHunny('Sapphire Card 9') } },
          { quantity: 4, cardId: 'sapphire-10', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Sapphire'], translations: notHunny('Sapphire Card 10') } },
          // Total = 60 cards: Amethyst + Sapphire (normal) + Emerald (non-Hunny, not exempt) = 3 colors -> invalid
        ]
      };

      expect(DeckValidator.validateDeck(deck)).toBe(false);
    });
  });

  describe('getDeckValidationErrors', () => {
    it('should return empty array for valid deck', () => {
      const deck = {
        format: 'CORE',
        deckCards: [
          // 15 different cards x 4 copies = 60
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Card 1' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Card 2' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Card 3' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Card 4' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Card 5' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Card 6' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Card 7' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Card 8' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Card 9' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Card 10' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Card 11' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Card 12' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Card 13' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Card 14' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Card 15' }] } }
        ]
      };

      const errors = DeckValidator.getDeckValidationErrors(deck);
      expect(errors).toEqual([]);
    });

    it('should return error for less than 60 cards', () => {
      const deck = {
        format: 'CORE',
        deckCards: [
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Card 1' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Card 2' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Card 3' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Card 4' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Card 5' }] } },
          { quantity: 4, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Card 6' }] } },
          { quantity: 2, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: [{ name: 'Card 7' }] } }
          // Total = 26 cards
        ]
      };

      const errors = DeckValidator.getDeckValidationErrors(deck);
      expect(errors).toHaveLength(1);
      expect(errors[0]).toContain('must have at least 60 cards');
      expect(errors[0]).toContain('26');
    });

    it('should return error for more than 4 copies', () => {
      const deck = {
        format: 'CORE',
        deckCards: [
          {
            quantity: 5,
            card: {
              coreAllowed: true,
              infinityAllowed: true,
              inkwell: false,
              colors: ['Amber'],
              translations: [{ name: 'Test Card' }]
            }
          },
          {
            quantity: 55,
            card: {
              coreAllowed: true,
              infinityAllowed: true,
              inkwell: false,
              colors: ['Amber'],
              translations: [{ name: 'Other Card' }]
            }
          }
        ]
      };

      const errors = DeckValidator.getDeckValidationErrors(deck);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some(e => e.includes('Test Card'))).toBe(true);
      expect(errors.some(e => e.includes('Maximum 4 copies'))).toBe(true);
    });

    it('should not return error for 99 Dalmatian Puppies', () => {
      const deck = {
        format: 'CORE',
        deckCards: [
          {
            quantity: 99,
            card: {
              coreAllowed: true,
              infinityAllowed: true,
              inkwell: false,
              colors: ['Amber'],
              translations: [{ name: 'Dalmatian Puppy' }]
            }
          }
        ]
      };

      const errors = DeckValidator.getDeckValidationErrors(deck);
      const copyErrors = errors.filter(e => e.includes('Maximum'));
      expect(copyErrors).toHaveLength(0);
    });

    it('should return error for more than 2 Glass Slippers', () => {
      const deck = {
        format: 'CORE',
        deckCards: [
          {
            quantity: 3,
            card: {
              coreAllowed: true,
              infinityAllowed: true,
              inkwell: false,
              colors: ['Sapphire'],
              translations: [{ name: 'The Glass Slipper' }]
            }
          },
          {
            quantity: 4,
            card: {
              coreAllowed: true,
              infinityAllowed: true,
              inkwell: false,
              colors: ['Sapphire'],
              translations: [{ name: 'Card A' }]
            }
          },
          {
            quantity: 53,
            card: {
              coreAllowed: true,
              infinityAllowed: true,
              inkwell: false,
              colors: ['Sapphire'],
              translations: [{ name: 'Dalmatian Puppy' }]
            }
          }
        ]
      };

      const errors = DeckValidator.getDeckValidationErrors(deck);
      expect(errors.some(e => e.includes('Glass Slipper'))).toBe(true);
      expect(errors.some(e => e.includes('Maximum 2 copies'))).toBe(true);
    });

    it('should not return error for 2 Glass Slippers', () => {
      const deck = {
        format: 'CORE',
        deckCards: [
          {
            quantity: 2,
            card: {
              coreAllowed: true,
              infinityAllowed: true,
              inkwell: false,
              colors: ['Sapphire'],
              translations: [{ name: 'The Glass Slipper' }]
            }
          },
          {
            quantity: 4,
            card: {
              coreAllowed: true,
              infinityAllowed: true,
              inkwell: false,
              colors: ['Sapphire'],
              translations: [{ name: 'Card A' }]
            }
          },
          {
            quantity: 54,
            card: {
              coreAllowed: true,
              infinityAllowed: true,
              inkwell: false,
              colors: ['Sapphire'],
              translations: [{ name: 'Dalmatian Puppy' }]
            }
          }
        ]
      };

      const errors = DeckValidator.getDeckValidationErrors(deck);
      const copyErrors = errors.filter(e => e.includes('Glass Slipper'));
      expect(copyErrors).toHaveLength(0);
    });

    it('should return error for non-core card in CORE format', () => {
      const deck = {
        format: 'CORE',
        deckCards: [
          {
            quantity: 60,
            card: {
              coreAllowed: false,
              infinityAllowed: true,
              inkwell: false,
              colors: ['Amber'],
              translations: [{ name: 'Banned Card' }]
            }
          }
        ]
      };

      const errors = DeckValidator.getDeckValidationErrors(deck);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some(e => e.includes('not legal in Core format'))).toBe(true);
    });

    it('should return error for non-infinity card in INFINITY format', () => {
      const deck = {
        format: 'INFINITY',
        deckCards: [
          {
            quantity: 60,
            card: {
              coreAllowed: true,
              infinityAllowed: false,
              inkwell: false,
              colors: ['Amber'],
              translations: [{ name: 'Banned Card' }]
            }
          }
        ]
      };

      const errors = DeckValidator.getDeckValidationErrors(deck);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some(e => e.includes('not legal in Infinity format'))).toBe(true);
    });

    it('should return error for more than 2 colors', () => {
      const deck = {
        format: 'CORE',
        deckCards: [
          {
            quantity: 20,
            card: {
              coreAllowed: true,
              infinityAllowed: true,
              inkwell: false,
              colors: ['Amber'],
              translations: [{ name: 'Amber Card' }]
            }
          },
          {
            quantity: 20,
            card: {
              coreAllowed: true,
              infinityAllowed: true,
              inkwell: false,
              colors: ['Steel'],
              translations: [{ name: 'Steel Card' }]
            }
          },
          {
            quantity: 20,
            card: {
              coreAllowed: true,
              infinityAllowed: true,
              inkwell: false,
              colors: ['Ruby'],
              translations: [{ name: 'Ruby Card' }]
            }
          }
        ]
      };

      const errors = DeckValidator.getDeckValidationErrors(deck);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some(e => e.includes('1-2 ink colors'))).toBe(true);
      expect(errors.some(e => e.includes('Amber'))).toBe(true);
      expect(errors.some(e => e.includes('Steel'))).toBe(true);
      expect(errors.some(e => e.includes('Ruby'))).toBe(true);
    });

    it('should not return a color error when the Hunny enabler exempts the other colors', () => {
      const HUNNY_ENABLER_CARD_ID = 'cmqsql0kt0088hvzk8uy5atp8';
      const hunny = (name: string) => [{ name, language: 'en', subtypes: ['Dreamborn', 'Hero', 'Hunny'] }];

      const deck = {
        format: 'CORE',
        deckCards: [
          { quantity: 4, cardId: HUNNY_ENABLER_CARD_ID, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amethyst', 'Sapphire'], translations: hunny('Christopher Robin') } },
          { quantity: 4, cardId: 'hunny-ruby-1', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Ruby'], translations: hunny('Ruby Hunny 1') } },
          { quantity: 4, cardId: 'hunny-ruby-2', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Ruby'], translations: hunny('Ruby Hunny 2') } },
          { quantity: 4, cardId: 'hunny-ruby-3', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Ruby'], translations: hunny('Ruby Hunny 3') } },
          { quantity: 4, cardId: 'hunny-steel-1', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Steel'], translations: hunny('Steel Hunny 1') } },
          { quantity: 4, cardId: 'hunny-steel-2', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Steel'], translations: hunny('Steel Hunny 2') } },
          { quantity: 4, cardId: 'hunny-steel-3', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Steel'], translations: hunny('Steel Hunny 3') } },
          { quantity: 4, cardId: 'hunny-emerald-1', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Emerald'], translations: hunny('Emerald Hunny 1') } },
          { quantity: 4, cardId: 'hunny-emerald-2', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Emerald'], translations: hunny('Emerald Hunny 2') } },
          { quantity: 4, cardId: 'hunny-amber-1', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: hunny('Amber Hunny 1') } },
          { quantity: 4, cardId: 'hunny-amber-2', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amber'], translations: hunny('Amber Hunny 2') } },
          { quantity: 4, cardId: 'hunny-amethyst-1', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amethyst'], translations: hunny('Amethyst Hunny 1') } },
          { quantity: 4, cardId: 'hunny-sapphire-1', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Sapphire'], translations: hunny('Sapphire Hunny 1') } },
          { quantity: 4, cardId: 'hunny-sapphire-2', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Sapphire'], translations: hunny('Sapphire Hunny 2') } },
          { quantity: 4, cardId: 'hunny-sapphire-3', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Sapphire'], translations: hunny('Sapphire Hunny 3') } },
        ]
      };

      const errors = DeckValidator.getDeckValidationErrors(deck);
      expect(errors.some(e => e.includes('1-2 ink colors'))).toBe(false);
    });

    it('should still return a color error for a non-Hunny card of a third color despite the enabler', () => {
      const HUNNY_ENABLER_CARD_ID = 'cmqsql0kt0088hvzk8uy5atp8';
      const hunny = (name: string) => [{ name, language: 'en', subtypes: ['Dreamborn', 'Hero', 'Hunny'] }];
      const notHunny = (name: string) => [{ name, language: 'en', subtypes: ['Storyborn', 'Hero'] }];

      const deck = {
        format: 'CORE',
        deckCards: [
          { quantity: 4, cardId: HUNNY_ENABLER_CARD_ID, card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Amethyst', 'Sapphire'], translations: hunny('Christopher Robin') } },
          { quantity: 4, cardId: 'not-hunny-emerald', card: { coreAllowed: true, infinityAllowed: true, inkwell: false, colors: ['Emerald'], translations: notHunny('Non-Hunny Emerald Card') } },
        ]
      };

      const errors = DeckValidator.getDeckValidationErrors(deck);
      expect(errors.some(e => e.includes('1-2 ink colors'))).toBe(true);
      expect(errors.some(e => e.includes('Emerald'))).toBe(true);
    });

    it('should return multiple errors for deck with multiple issues', () => {
      const deck = {
        format: 'CORE',
        deckCards: [
          {
            quantity: 5,
            card: {
              coreAllowed: false,
              infinityAllowed: true,
              inkwell: false,
              colors: ['Amber'],
              translations: [{ name: 'Invalid Card 1' }]
            }
          },
          {
            quantity: 20,
            card: {
              coreAllowed: true,
              infinityAllowed: true,
              inkwell: false,
              colors: ['Steel'],
              translations: [{ name: 'Valid Card' }]
            }
          },
          {
            quantity: 20,
            card: {
              coreAllowed: true,
              infinityAllowed: true,
              inkwell: false,
              colors: ['Ruby'],
              translations: [{ name: 'Another Valid Card' }]
            }
          }
        ]
      };

      const errors = DeckValidator.getDeckValidationErrors(deck);
      expect(errors.length).toBeGreaterThanOrEqual(3); // Less than 60 cards + too many copies + not legal in format + too many colors
      expect(errors.some(e => e.includes('at least 60 cards'))).toBe(true);
      expect(errors.some(e => e.includes('Maximum 4 copies'))).toBe(true);
      expect(errors.some(e => e.includes('not legal in Core format'))).toBe(true);
      expect(errors.some(e => e.includes('1-2 ink colors'))).toBe(true);
    });

    it('should handle card with missing translations gracefully', () => {
      const deck = {
        format: 'CORE',
        deckCards: [
          {
            quantity: 60,
            card: {
              coreAllowed: true,
              infinityAllowed: true,
              inkwell: false,
              colors: ['Amber'],
              translations: []
            }
          }
        ]
      };

      // Should not throw error
      const errors = DeckValidator.getDeckValidationErrors(deck);
      expect(Array.isArray(errors)).toBe(true);
    });
  });
});
