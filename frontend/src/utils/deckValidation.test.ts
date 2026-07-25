import { describe, it, expect } from 'vitest';
import { calculateDeckFormatValidity } from './deckValidation';
import { createMockCard, createMockDeckCard, createMockDeck, createMockCardTranslation } from '@/test-utils/mocks';
import { HUNNY_ENABLER_CARD_ID } from './cardUtils';

function makeDeckCards(
  count: number,
  cardOverrides: Parameters<typeof createMockCard>[0] = {},
  deckCardOverrides: Parameters<typeof createMockDeckCard>[0] = {}
) {
  const cards = [];
  for (let i = 0; i < count; i++) {
    cards.push(
      createMockDeckCard({
        id: `dc-${i}`,
        cardId: `card-${i}`,
        quantity: 4,
        isSideboard: false,
        card: createMockCard({
          id: `card-${i}`,
          colors: ['Amber'],
          coreAllowed: true,
          infinityAllowed: true,
          translations: [
            {
              id: `t-${i}`,
              cardId: `card-${i}`,
              language: 'en',
              name: `Card ${i}`,
              fullName: `Card ${i} - Version`,
              text: '',
              imageUrl: '',
              abilities: [],
              keywordAbilities: [],
              subtypes: [],
              version: null,
              flavorText: null,
            },
          ],
          ...cardOverrides,
        }),
        ...deckCardOverrides,
      })
    );
  }
  return cards;
}

describe('calculateDeckFormatValidity', () => {
  describe('minimum card count', () => {
    it('should be invalid with fewer than 60 cards', () => {
      const deck = createMockDeck({
        deckCards: makeDeckCards(14), // 14 * 4 = 56 cards
      });

      const result = calculateDeckFormatValidity(deck);
      expect(result.coreValid).toBe(false);
      expect(result.infinityValid).toBe(false);
    });

    it('should be valid with exactly 60 cards', () => {
      const deck = createMockDeck({
        deckCards: makeDeckCards(15), // 15 * 4 = 60 cards
      });

      const result = calculateDeckFormatValidity(deck);
      expect(result.coreValid).toBe(true);
      expect(result.infinityValid).toBe(true);
    });

    it('should be valid with more than 60 cards', () => {
      const deck = createMockDeck({
        deckCards: makeDeckCards(16), // 16 * 4 = 64 cards
      });

      const result = calculateDeckFormatValidity(deck);
      expect(result.coreValid).toBe(true);
      expect(result.infinityValid).toBe(true);
    });
  });

  describe('sideboard exclusion', () => {
    it('should exclude sideboard cards from validation', () => {
      // 14 main deck cards (56 total) + sideboard cards
      const mainCards = makeDeckCards(14);
      const sideboardCards = makeDeckCards(2, {}, { isSideboard: true });

      const deck = createMockDeck({
        deckCards: [...mainCards, ...sideboardCards],
      });

      const result = calculateDeckFormatValidity(deck);
      // Only 56 main deck cards, so invalid
      expect(result.coreValid).toBe(false);
      expect(result.infinityValid).toBe(false);
    });
  });

  describe('copy limits', () => {
    it('should allow max 4 copies of regular cards', () => {
      const cards = makeDeckCards(15);
      // Set one card to 5 copies
      cards[0] = createMockDeckCard({
        id: 'dc-over',
        quantity: 5,
        card: createMockCard({
          translations: [
            {
              id: 't-over',
              cardId: 'card-over',
              language: 'en',
              name: 'Regular Card',
              fullName: 'Regular Card',
              text: '',
              imageUrl: '',
              abilities: [],
              keywordAbilities: [],
              subtypes: [],
              version: null,
              flavorText: null,
            },
          ],
        }),
      });

      const deck = createMockDeck({ deckCards: cards });
      const result = calculateDeckFormatValidity(deck);
      expect(result.coreValid).toBe(false);
      expect(result.infinityValid).toBe(false);
    });

    it('should allow 99 copies of Dalmatian Puppy', () => {
      const cards = makeDeckCards(14);
      cards.push(
        createMockDeckCard({
          id: 'dc-dalmatian',
          quantity: 99,
          card: createMockCard({
            translations: [
              {
                id: 't-dalmatian',
                cardId: 'card-dalmatian',
                language: 'en',
                name: 'Dalmatian Puppy',
                fullName: 'Dalmatian Puppy - Tail Wagger',
                text: '',
                imageUrl: '',
                abilities: [],
                keywordAbilities: [],
                subtypes: [],
                version: null,
                flavorText: null,
              },
            ],
          }),
        })
      );

      const deck = createMockDeck({ deckCards: cards });
      const result = calculateDeckFormatValidity(deck);
      expect(result.coreValid).toBe(true);
      expect(result.infinityValid).toBe(true);
    });

    it('should allow max 2 copies of The Glass Slipper', () => {
      const cards = makeDeckCards(15);
      cards.push(
        createMockDeckCard({
          id: 'dc-slipper',
          quantity: 3,
          card: createMockCard({
            translations: [
              {
                id: 't-slipper',
                cardId: 'card-slipper',
                language: 'en',
                name: 'The Glass Slipper',
                fullName: 'The Glass Slipper',
                text: '',
                imageUrl: '',
                abilities: [],
                keywordAbilities: [],
                subtypes: [],
                version: null,
                flavorText: null,
              },
            ],
          }),
        })
      );

      const deck = createMockDeck({ deckCards: cards });
      const result = calculateDeckFormatValidity(deck);
      expect(result.coreValid).toBe(false);
      expect(result.infinityValid).toBe(false);
    });

    it('should allow exactly 2 copies of The Glass Slipper', () => {
      const cards = makeDeckCards(15);
      cards.push(
        createMockDeckCard({
          id: 'dc-slipper',
          quantity: 2,
          card: createMockCard({
            translations: [
              {
                id: 't-slipper',
                cardId: 'card-slipper',
                language: 'en',
                name: 'The Glass Slipper',
                fullName: 'The Glass Slipper',
                text: '',
                imageUrl: '',
                abilities: [],
                keywordAbilities: [],
                subtypes: [],
                version: null,
                flavorText: null,
              },
            ],
          }),
        })
      );

      const deck = createMockDeck({ deckCards: cards });
      const result = calculateDeckFormatValidity(deck);
      expect(result.coreValid).toBe(true);
      expect(result.infinityValid).toBe(true);
    });
  });

  describe('color restrictions', () => {
    it('should allow a single-color deck', () => {
      const deck = createMockDeck({
        deckCards: makeDeckCards(15, { colors: ['Amber'] }),
      });

      const result = calculateDeckFormatValidity(deck);
      expect(result.coreValid).toBe(true);
      expect(result.infinityValid).toBe(true);
    });

    it('should allow a two-color deck', () => {
      const amberCards = makeDeckCards(8, { colors: ['Amber'] });
      const steelCards = makeDeckCards(7, { colors: ['Steel'] }).map(
        (dc, i) => ({
          ...dc,
          id: `dc-steel-${i}`,
          cardId: `card-steel-${i}`,
          card: { ...dc.card, id: `card-steel-${i}`, colors: ['Steel'] },
        })
      );

      const deck = createMockDeck({
        deckCards: [...amberCards, ...steelCards],
      });

      const result = calculateDeckFormatValidity(deck);
      expect(result.coreValid).toBe(true);
      expect(result.infinityValid).toBe(true);
    });

    it('should be invalid with more than 2 colors', () => {
      const amberCards = makeDeckCards(5, { colors: ['Amber'] });
      const steelCards = makeDeckCards(5, { colors: ['Steel'] }).map(
        (dc, i) => ({
          ...dc,
          id: `dc-steel-${i}`,
          card: { ...dc.card, colors: ['Steel'] },
        })
      );
      const rubyCards = makeDeckCards(5, { colors: ['Ruby'] }).map(
        (dc, i) => ({
          ...dc,
          id: `dc-ruby-${i}`,
          card: { ...dc.card, colors: ['Ruby'] },
        })
      );

      const deck = createMockDeck({
        deckCards: [...amberCards, ...steelCards, ...rubyCards],
      });

      const result = calculateDeckFormatValidity(deck);
      expect(result.coreValid).toBe(false);
      expect(result.infinityValid).toBe(false);
    });

    // Christopher Robin - "GATHER THE PARTY": other Hunny characters don't count toward
    // the color limit when he's in the deck.
    function hunnyCards(color: string, count: number, prefix: string) {
      return makeDeckCards(count, {
        colors: [color],
        translations: [createMockCardTranslation({ language: 'en', subtypes: ['Hunny'], name: `${color} Hunny` })],
      }).map((dc, i) => ({
        ...dc,
        id: `dc-${prefix}-${i}`,
        cardId: `card-${prefix}-${i}`,
        card: { ...dc.card, id: `card-${prefix}-${i}` },
      }));
    }

    it('should allow more than 2 colors when the Hunny enabler is present', () => {
      const enablerCard = createMockDeckCard({
        id: 'dc-enabler',
        cardId: HUNNY_ENABLER_CARD_ID,
        quantity: 4,
        card: createMockCard({
          id: HUNNY_ENABLER_CARD_ID,
          colors: ['Amethyst', 'Sapphire'],
          translations: [createMockCardTranslation({ language: 'en', subtypes: ['Dreamborn', 'Hero', 'Hunny'], name: 'Christopher Robin' })],
        }),
      });

      const deck = createMockDeck({
        deckCards: [
          enablerCard,
          ...hunnyCards('Ruby', 4, 'ruby'),
          ...hunnyCards('Steel', 4, 'steel'),
          ...hunnyCards('Emerald', 3, 'emerald'),
          ...hunnyCards('Amber', 3, 'amber'),
          // Total = 1 + 4 + 4 + 3 + 3 = 15 deck cards * 4 = 60, 5 distinct colors
        ],
      });

      const result = calculateDeckFormatValidity(deck);
      expect(result.coreValid).toBe(true);
      expect(result.infinityValid).toBe(true);
    });

    it('should NOT exempt Hunny cards from the color limit when the enabler is absent', () => {
      const notEnablerCard = createMockDeckCard({
        id: 'dc-not-enabler',
        cardId: 'not-the-enabler',
        quantity: 4,
        card: createMockCard({
          id: 'not-the-enabler',
          colors: ['Amethyst', 'Sapphire'],
          translations: [createMockCardTranslation({ language: 'en', subtypes: ['Dreamborn', 'Hero', 'Hunny'], name: 'Some Other Hunny Legend' })],
        }),
      });

      const deck = createMockDeck({
        deckCards: [
          notEnablerCard,
          ...hunnyCards('Ruby', 4, 'ruby'),
          ...hunnyCards('Steel', 4, 'steel'),
          ...hunnyCards('Emerald', 3, 'emerald'),
          ...hunnyCards('Amber', 3, 'amber'),
        ],
      });

      const result = calculateDeckFormatValidity(deck);
      expect(result.coreValid).toBe(false);
      expect(result.infinityValid).toBe(false);
    });

    it('should NOT exempt a non-Hunny card of a third color even with the enabler present', () => {
      const enablerCard = createMockDeckCard({
        id: 'dc-enabler',
        cardId: HUNNY_ENABLER_CARD_ID,
        quantity: 4,
        card: createMockCard({
          id: HUNNY_ENABLER_CARD_ID,
          colors: ['Amethyst', 'Sapphire'],
          translations: [createMockCardTranslation({ language: 'en', subtypes: ['Dreamborn', 'Hero', 'Hunny'], name: 'Christopher Robin' })],
        }),
      });

      const nonHunnyEmerald = makeDeckCards(14, {
        colors: ['Emerald'],
        translations: [createMockCardTranslation({ language: 'en', subtypes: ['Storyborn', 'Hero'], name: 'Non-Hunny Emerald Card' })],
      }).map((dc, i) => ({
        ...dc,
        id: `dc-emerald-${i}`,
        cardId: `card-emerald-${i}`,
        card: { ...dc.card, id: `card-emerald-${i}` },
      }));

      const deck = createMockDeck({
        deckCards: [enablerCard, ...nonHunnyEmerald],
      });

      const result = calculateDeckFormatValidity(deck);
      expect(result.coreValid).toBe(false);
      expect(result.infinityValid).toBe(false);
    });
  });

  describe('format legality', () => {
    it('should mark CORE-valid deck as automatically INFINITY-valid', () => {
      const deck = createMockDeck({
        deckCards: makeDeckCards(15, {
          coreAllowed: true,
          infinityAllowed: true,
        }),
      });

      const result = calculateDeckFormatValidity(deck);
      expect(result.coreValid).toBe(true);
      expect(result.infinityValid).toBe(true);
    });

    it('should be INFINITY-valid but not CORE-valid with non-core cards', () => {
      const coreCards = makeDeckCards(10, {
        coreAllowed: true,
        infinityAllowed: true,
      });
      const nonCoreCards = makeDeckCards(5, {
        coreAllowed: false,
        infinityAllowed: true,
      }).map((dc, i) => ({
        ...dc,
        id: `dc-nc-${i}`,
        card: {
          ...dc.card,
          id: `card-nc-${i}`,
          coreAllowed: false,
          infinityAllowed: true,
        },
      }));

      const deck = createMockDeck({
        deckCards: [...coreCards, ...nonCoreCards],
      });

      const result = calculateDeckFormatValidity(deck);
      expect(result.coreValid).toBe(false);
      expect(result.infinityValid).toBe(true);
    });

    it('should be invalid in both formats with banned cards', () => {
      const deck = createMockDeck({
        deckCards: makeDeckCards(15, {
          coreAllowed: false,
          infinityAllowed: false,
        }),
      });

      const result = calculateDeckFormatValidity(deck);
      expect(result.coreValid).toBe(false);
      expect(result.infinityValid).toBe(false);
    });
  });
});
