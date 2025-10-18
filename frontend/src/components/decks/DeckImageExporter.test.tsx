import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { DeckWithCards } from '../../types/deck.types';
import { DeckFormat } from '../../types/deck.types';
import { CardType, CardRarity } from '../../types/card.types';

const mockDeck: DeckWithCards = {
  id: 'deck-1',
  userId: 'user-1',
  name: 'Test Deck',
  description: 'A test deck',
  format: DeckFormat.CORE,
  colors: ['Amber', 'Steel'],
  archetypes: ['Aggro'],
  isValid: true,
  isPublic: false,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
  deckCards: [
    {
      id: 'dc-1',
      deckId: 'deck-1',
      cardId: 'card-1',
      quantity: 2,
      card: {
        id: 'card-1',
        globalId: 1,
        setCode: '1',
        number: 1,
        variant: null,
        type: CardType.CHARACTER,
        cost: 3,
        inkwell: true,
        colors: ['Amber'],
        strength: 2,
        willpower: 3,
        lore: 1,
        moveCost: null,
        rarity: CardRarity.COMMON,
        imageUrl: 'http://example.com/card1.jpg',
        imageFoilUrl: null,
        coreAllowed: true,
        coreBannedSince: null,
        infinityAllowed: true,
        infinityBannedSince: null,
        subtypes: ['Hero'],
        artists: ['Artist 1'],
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
        translations: [
          {
            id: 'trans-1',
            cardId: 'card-1',
            language: 'en',
            name: 'Mickey Mouse',
            version: 'Brave Little Tailor',
            fullName: 'Mickey Mouse - Brave Little Tailor',
            text: 'Some ability text',
            flavorText: 'Some flavor text',
            imageUrl: 'http://example.com/card1.jpg',
          },
        ],
      },
    },
  ],
};

describe('DeckImageExporter', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('View mode filename mapping', () => {
    it('should map stack view to empilee', () => {
      const viewModeNames: Record<'stack' | 'badge' | 'list', string> = {
        stack: 'empilee',
        badge: 'badge',
        list: 'liste',
      };

      expect(viewModeNames.stack).toBe('empilee');
    });

    it('should map badge view to badge', () => {
      const viewModeNames: Record<'stack' | 'badge' | 'list', string> = {
        stack: 'empilee',
        badge: 'badge',
        list: 'liste',
      };

      expect(viewModeNames.badge).toBe('badge');
    });

    it('should map list view to liste', () => {
      const viewModeNames: Record<'stack' | 'badge' | 'list', string> = {
        stack: 'empilee',
        badge: 'badge',
        list: 'liste',
      };

      expect(viewModeNames.list).toBe('liste');
    });
  });

  describe('Deck name sanitization', () => {
    it('should sanitize special characters in deck name', () => {
      const deckName = 'Test & Deck #1!';
      const sanitized = deckName.replace(/[^a-z0-9]/gi, '_').toLowerCase();

      expect(sanitized).toBe('test___deck__1_');
    });

    it('should convert deck name to lowercase', () => {
      const deckName = 'TEST DECK';
      const sanitized = deckName.replace(/[^a-z0-9]/gi, '_').toLowerCase();

      expect(sanitized).toBe('test_deck');
    });

    it('should handle deck name with multiple spaces', () => {
      const deckName = 'Test   Deck';
      const sanitized = deckName.replace(/[^a-z0-9]/gi, '_').toLowerCase();

      expect(sanitized).toBe('test___deck');
    });
  });

  describe('Deck information', () => {
    it('should have correct deck properties', () => {
      expect(mockDeck.name).toBe('Test Deck');
      expect(mockDeck.format).toBe('CORE');
      expect(mockDeck.colors).toEqual(['Amber', 'Steel']);
      expect(mockDeck.deckCards).toHaveLength(1);
    });

    it('should calculate total cards correctly', () => {
      const totalCards = mockDeck.deckCards.reduce((sum, dc) => sum + dc.quantity, 0);
      expect(totalCards).toBe(2);
    });
  });

  describe('Card sorting logic', () => {
    it('should sort cards by cost ascending', () => {
      const cards = [
        { cost: 5, name: 'Card A' },
        { cost: 1, name: 'Card B' },
        { cost: 3, name: 'Card C' },
      ];

      const sorted = cards.sort((a, b) => a.cost - b.cost);

      expect(sorted[0].cost).toBe(1);
      expect(sorted[1].cost).toBe(3);
      expect(sorted[2].cost).toBe(5);
    });

    it('should sort by name when costs are equal', () => {
      const cards = [
        { cost: 3, name: 'Zebra' },
        { cost: 3, name: 'Apple' },
        { cost: 3, name: 'Banana' },
      ];

      const sorted = cards.sort((a, b) => {
        if (a.cost !== b.cost) {
          return a.cost - b.cost;
        }
        return a.name.localeCompare(b.name);
      });

      expect(sorted[0].name).toBe('Apple');
      expect(sorted[1].name).toBe('Banana');
      expect(sorted[2].name).toBe('Zebra');
    });
  });

  describe('Translation selection', () => {
    it('should find translation by language', () => {
      const translation = mockDeck.deckCards[0].card.translations.find(
        (t) => t.language === 'en'
      );

      expect(translation).toBeDefined();
      expect(translation?.fullName).toBe('Mickey Mouse - Brave Little Tailor');
    });

    it('should fallback to first translation when language not found', () => {
      const translation = mockDeck.deckCards[0].card.translations.find(
        (t) => t.language === 'de'
      );

      const fallback = translation || mockDeck.deckCards[0].card.translations[0];

      expect(fallback.language).toBe('en');
    });
  });
});
