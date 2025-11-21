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
