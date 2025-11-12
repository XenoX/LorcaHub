import { describe, it, expect } from 'vitest';
import {
  exportCollectionAsJSON,
  exportCollectionAsCSV,
} from './collectionExport';
import type { UserCardCollection } from '../types/collection.types';
import { CardRarity, CardType, type CardTranslation, type Card } from '../types/card.types';

const createTranslation = (partial: Partial<CardTranslation>): CardTranslation => ({
  id: partial.id || 'trans-1',
  cardId: partial.cardId || 'card1',
  language: partial.language || 'en',
  name: partial.name || '',
  version: partial.version || null,
  fullName: partial.fullName || '',
  text: partial.text || '',
  flavorText: partial.flavorText || null,
  imageUrl: partial.imageUrl || '',
  abilities: partial.abilities || [],
  keywordAbilities: partial.keywordAbilities || [],
  subtypes: partial.subtypes || [],
});

const createMockCard = (partial: Partial<Card>): Card => ({
  id: partial.id || 'card-1',
  globalId: partial.globalId || 1,
  setCode: partial.setCode || '001',
  number: partial.number || 1,
  variant: partial.variant || null,
  type: partial.type || CardType.CHARACTER,
  cost: partial.cost || 2,
  inkwell: partial.inkwell ?? true,
  colors: partial.colors || ['Amber'],
  strength: partial.strength ?? null,
  willpower: partial.willpower ?? null,
  lore: partial.lore ?? null,
  moveCost: partial.moveCost ?? null,
  rarity: partial.rarity || CardRarity.COMMON,
  imageUrl: partial.imageUrl || 'https://example.com/card.jpg',
  imageFoilUrl: partial.imageFoilUrl || null,
  hasNonFoil: partial.hasNonFoil ?? true,
  hasFoil: partial.hasFoil ?? false,
  coreAllowed: partial.coreAllowed ?? true,
  coreBannedSince: partial.coreBannedSince || null,
  infinityAllowed: partial.infinityAllowed ?? true,
  infinityBannedSince: partial.infinityBannedSince || null,
  subtypes: partial.subtypes || [],
  artists: partial.artists || ['Artist 1'],
  translations: partial.translations || [],
  createdAt: partial.createdAt || new Date('2024-01-01T00:00:00.000Z'),
  updatedAt: partial.updatedAt || new Date('2024-01-01T00:00:00.000Z'),
});

describe('collectionExport', () => {
  const mockCollection = [
    {
      cardId: 'card1',
      quantity: 4,
      foilQuantity: 1,
      card: createMockCard({
        id: 'card1',
        globalId: 1,
        setCode: '001',
        number: 1,
        rarity: CardRarity.RARE,
        colors: ['Amber'],
        translations: [
          createTranslation({
            id: 'trans-en-1',
            cardId: 'card1',
            language: 'en',
            fullName: 'Mickey Mouse - Brave Little Tailor',
            name: 'Mickey Mouse',
            version: 'Brave Little Tailor',
          }),
          createTranslation({
            language: 'fr',
            fullName: 'Mickey Mouse - Le Brave Petit Tailleur',
            name: 'Mickey Mouse',
            version: 'Le Brave Petit Tailleur',
          }),
        ],
      }),
    },
    {
      cardId: 'card2',
      quantity: 0,
      foilQuantity: 2,
      card: createMockCard({
        id: 'card2',
        globalId: 2,
        setCode: '001',
        number: 5,
        rarity: CardRarity.LEGENDARY,
        colors: ['Ruby', 'Steel'],
        translations: [
          createTranslation({
            language: 'en',
            fullName: 'Elsa - Ice Queen',
            name: 'Elsa',
            version: 'Ice Queen',
          }),
          createTranslation({
            language: 'fr',
            fullName: 'Elsa - Reine des Neiges',
            name: 'Elsa',
            version: 'Reine des Neiges',
          }),
        ],
      }),
    },
    {
      cardId: 'card3',
      quantity: 0,
      foilQuantity: 0,
      card: createMockCard({
        id: 'card3',
        globalId: 3,
        setCode: '002',
        number: 10,
        rarity: CardRarity.COMMON,
        colors: ['Sapphire'],
        translations: [
          createTranslation({
            language: 'en',
            fullName: 'Test Card',
            name: 'Test Card',
            version: '',
          }),
        ],
      }),
    },
  ] as UserCardCollection[];

  describe('exportCollectionAsJSON', () => {
    it('should export collection as JSON with id, quantity, and foilQuantity', () => {
      const result = exportCollectionAsJSON(mockCollection);
      const parsed = JSON.parse(result);

      expect(parsed).toEqual([
        {
          id: 'card1',
          quantity: 4,
          foilQuantity: 1,
        },
        {
          id: 'card2',
          quantity: 0,
          foilQuantity: 2,
        },
      ]);
    });

    it('should filter out cards with 0 quantity and 0 foilQuantity', () => {
      const result = exportCollectionAsJSON(mockCollection);
      const parsed = JSON.parse(result);

      expect(parsed).toHaveLength(2);
      expect(parsed.find((item: any) => item.id === 'card3')).toBeUndefined();
    });

    it('should format JSON with proper indentation', () => {
      const result = exportCollectionAsJSON(mockCollection);
      expect(result).toContain('\n  ');
    });

    it('should handle empty collection', () => {
      const result = exportCollectionAsJSON([]);
      expect(JSON.parse(result)).toEqual([]);
    });
  });

  describe('exportCollectionAsCSV', () => {
    it('should export collection as CSV with correct header', () => {
      const result = exportCollectionAsCSV(mockCollection, 'en');
      const lines = result.split('\n');

      expect(lines[0]).toBe('Normal,Foil,Name,Set,Card Number,Color,Rarity');
    });

    it('should export card data in correct format with English names', () => {
      const result = exportCollectionAsCSV(mockCollection, 'en');
      const lines = result.split('\n');

      expect(lines[1]).toBe('4,1,Mickey Mouse - Brave Little Tailor,001,1,Amber,RARE');
      expect(lines[2]).toBe('0,2,Elsa - Ice Queen,001,5,"Ruby, Steel",LEGENDARY');
    });

    it('should export card data with French names when language is fr', () => {
      const result = exportCollectionAsCSV(mockCollection, 'fr');
      const lines = result.split('\n');

      expect(lines[1]).toBe('4,1,Mickey Mouse - Le Brave Petit Tailleur,001,1,Amber,RARE');
      expect(lines[2]).toBe('0,2,Elsa - Reine des Neiges,001,5,"Ruby, Steel",LEGENDARY');
    });

    it('should filter out cards with 0 quantity and 0 foilQuantity', () => {
      const result = exportCollectionAsCSV(mockCollection, 'en');
      const lines = result.split('\n');

      // Header + 2 cards (card3 should be filtered out)
      expect(lines).toHaveLength(3);
    });

    it('should sort cards by setCode then by card number', () => {
      const unsortedCollection = [
        {
          cardId: 'card2',
          quantity: 1,
          foilQuantity: 0,
          card: createMockCard({
            id: 'card2',
            globalId: 2,
            setCode: '002',
            number: 5,
            rarity: CardRarity.RARE,
            colors: ['Amber'],
            translations: [
              createTranslation({
                language: 'en',
                fullName: 'Card B',
                name: 'Card B',
                version: '',
              }),
            ],
          }),
        },
        {
          cardId: 'card1',
          quantity: 1,
          foilQuantity: 0,
          card: createMockCard({
            id: 'card1',
            globalId: 1,
            setCode: '001',
            number: 10,
            rarity: CardRarity.RARE,
            colors: ['Amber'],
            translations: [
              createTranslation({
                language: 'en',
                fullName: 'Card A',
                name: 'Card A',
                version: '',
              }),
            ],
          }),
        },
        {
          cardId: 'card3',
          quantity: 1,
          foilQuantity: 0,
          card: createMockCard({
            id: 'card3',
            globalId: 3,
            setCode: '001',
            number: 1,
            rarity: CardRarity.RARE,
            colors: ['Amber'],
            translations: [
              createTranslation({
                language: 'en',
                fullName: 'Card C',
                name: 'Card C',
                version: '',
              }),
            ],
          }),
        },
      ] as UserCardCollection[];

      const result = exportCollectionAsCSV(unsortedCollection, 'en');
      const lines = result.split('\n');

      expect(lines[1]).toContain('Card C'); // 001/1
      expect(lines[2]).toContain('Card A'); // 001/10
      expect(lines[3]).toContain('Card B'); // 002/5
    });

    it('should escape CSV values with commas', () => {
      const collectionWithCommas = [
        {
          cardId: 'card1',
          quantity: 1,
          foilQuantity: 0,
          card: createMockCard({
            id: 'card1',
            globalId: 1,
            setCode: '001',
            number: 1,
            rarity: CardRarity.RARE,
            colors: ['Ruby', 'Steel'],
            translations: [
              createTranslation({
                language: 'en',
                fullName: 'Test, Card',
                name: 'Test, Card',
                version: '',
              }),
            ],
          }),
        },
      ] as UserCardCollection[];

      const result = exportCollectionAsCSV(collectionWithCommas, 'en');
      const lines = result.split('\n');

      expect(lines[1]).toBe('1,0,"Test, Card",001,1,"Ruby, Steel",RARE');
    });

    it('should escape CSV values with quotes', () => {
      const collectionWithQuotes = [
        {
          cardId: 'card1',
          quantity: 1,
          foilQuantity: 0,
          card: createMockCard({
            id: 'card1',
            globalId: 1,
            setCode: '001',
            number: 1,
            rarity: CardRarity.RARE,
            colors: ['Amber'],
            translations: [
              createTranslation({
                language: 'en',
                fullName: 'Card "The Best"',
                name: 'Card "The Best"',
                version: '',
              }),
            ],
          }),
        },
      ] as UserCardCollection[];

      const result = exportCollectionAsCSV(collectionWithQuotes, 'en');
      const lines = result.split('\n');

      expect(lines[1]).toBe('1,0,"Card ""The Best""",001,1,Amber,RARE');
    });

    it('should handle cards with single color', () => {
      const result = exportCollectionAsCSV(mockCollection, 'en');
      const lines = result.split('\n');

      expect(lines[1]).toContain(',Amber,');
    });

    it('should handle cards with multiple colors with comma separation', () => {
      const result = exportCollectionAsCSV(mockCollection, 'en');
      const lines = result.split('\n');

      expect(lines[2]).toContain('"Ruby, Steel"');
    });

    it('should use fallback name if translation not found', () => {
      const collectionWithMissingTranslation = [
        {
          cardId: 'card1',
          quantity: 1,
          foilQuantity: 0,
          card: createMockCard({
            id: 'card1',
            globalId: 1,
            setCode: '001',
            number: 1,
            rarity: CardRarity.RARE,
            colors: ['Amber'],
            translations: [
              createTranslation({
                language: 'en',
                fullName: 'English Name',
                name: 'English Name',
                version: '',
              }),
            ],
          }),
        },
      ] as UserCardCollection[];

      const result = exportCollectionAsCSV(collectionWithMissingTranslation, 'de');
      const lines = result.split('\n');

      // Should fall back to first available translation (English)
      expect(lines[1]).toContain('English Name');
    });

    it('should handle empty collection', () => {
      const result = exportCollectionAsCSV([], 'en');
      const lines = result.split('\n');

      expect(lines).toHaveLength(1);
      expect(lines[0]).toBe('Normal,Foil,Name,Set,Card Number,Color,Rarity');
    });

    it('should export card variants in "4.0a" format', () => {
      const collectionWithVariants = [
        {
          cardId: 'card1',
          quantity: 2,
          foilQuantity: 0,
          card: createMockCard({
            id: 'card1',
            globalId: 1,
            setCode: '009',
            number: 4,
            variant: 'a',
            rarity: CardRarity.RARE,
            colors: ['Amber'],
            translations: [
              createTranslation({
                language: 'en',
                fullName: 'Card Variant A',
                name: 'Card Variant A',
                version: '',
              }),
            ],
          }),
        },
        {
          cardId: 'card2',
          quantity: 1,
          foilQuantity: 0,
          card: createMockCard({
            id: 'card2',
            globalId: 2,
            setCode: '009',
            number: 4,
            variant: 'b',
            rarity: CardRarity.RARE,
            colors: ['Ruby'],
            translations: [
              createTranslation({
                language: 'en',
                fullName: 'Card Variant B',
                name: 'Card Variant B',
                version: '',
              }),
            ],
          }),
        },
      ] as UserCardCollection[];

      const result = exportCollectionAsCSV(collectionWithVariants, 'en');
      const lines = result.split('\n');

      expect(lines[1]).toBe('2,0,Card Variant A,009,4.0a,Amber,RARE');
      expect(lines[2]).toBe('1,0,Card Variant B,009,4.0b,Ruby,RARE');
    });

    it('should export cards without variants as plain numbers', () => {
      const collectionWithoutVariants = [
        {
          cardId: 'card1',
          quantity: 1,
          foilQuantity: 0,
          card: createMockCard({
            id: 'card1',
            globalId: 1,
            setCode: '009',
            number: 2,
            variant: null,
            rarity: CardRarity.RARE,
            colors: ['Amber'],
            translations: [
              createTranslation({
                language: 'en',
                fullName: 'Regular Card',
                name: 'Regular Card',
                version: '',
              }),
            ],
          }),
        },
      ] as UserCardCollection[];

      const result = exportCollectionAsCSV(collectionWithoutVariants, 'en');
      const lines = result.split('\n');

      expect(lines[1]).toBe('1,0,Regular Card,009,2,Amber,RARE');
    });

    it('should export promo cards in "X/PY" format', () => {
      const collectionWithPromos = [
        {
          cardId: 'card1',
          quantity: 1,
          foilQuantity: 0,
          card: createMockCard({
            id: 'card1',
            globalId: 1,
            setCode: '9',
            number: 2,
            variant: 'p3',
            rarity: CardRarity.SPECIAL,
            colors: ['Amber'],
            translations: [
              createTranslation({
                language: 'en',
                fullName: 'Alice - Accidentally Adrift',
                name: 'Alice',
                version: 'Accidentally Adrift',
              }),
            ],
          }),
        },
      ] as UserCardCollection[];

      const result = exportCollectionAsCSV(collectionWithPromos, 'en');
      const lines = result.split('\n');

      expect(lines[1]).toBe('1,0,Alice - Accidentally Adrift,9,2/P3,Amber,SPECIAL');
    });

    it('should export multiple promo cards correctly', () => {
      const collectionWithMultiplePromos = [
        {
          cardId: 'card1',
          quantity: 2,
          foilQuantity: 1,
          card: createMockCard({
            id: 'card1',
            globalId: 1,
            setCode: '9',
            number: 2,
            variant: 'p3',
            rarity: CardRarity.SPECIAL,
            colors: ['Amber'],
            translations: [
              createTranslation({
                language: 'en',
                fullName: 'Promo Card 1',
                name: 'Promo Card 1',
                version: '',
              }),
            ],
          }),
        },
        {
          cardId: 'card2',
          quantity: 0,
          foilQuantity: 3,
          card: createMockCard({
            id: 'card2',
            globalId: 2,
            setCode: '9',
            number: 5,
            variant: 'p1',
            rarity: CardRarity.SPECIAL,
            colors: ['Ruby'],
            translations: [
              createTranslation({
                language: 'en',
                fullName: 'Promo Card 2',
                name: 'Promo Card 2',
                version: '',
              }),
            ],
          }),
        },
      ] as UserCardCollection[];

      const result = exportCollectionAsCSV(collectionWithMultiplePromos, 'en');
      const lines = result.split('\n');

      expect(lines[1]).toBe('2,1,Promo Card 1,9,2/P3,Amber,SPECIAL');
      expect(lines[2]).toBe('0,3,Promo Card 2,9,5/P1,Ruby,SPECIAL');
    });

    it('should export mixed regular, variant, and promo cards correctly', () => {
      const collectionMixed = [
        {
          cardId: 'card1',
          quantity: 4,
          foilQuantity: 1,
          card: createMockCard({
            id: 'card1',
            globalId: 1,
            setCode: '9',
            number: 2,
            variant: null,
            rarity: CardRarity.RARE,
            colors: ['Amber'],
            translations: [
              createTranslation({
                language: 'en',
                fullName: 'Regular Card',
                name: 'Regular Card',
                version: '',
              }),
            ],
          }),
        },
        {
          cardId: 'card2',
          quantity: 2,
          foilQuantity: 0,
          card: createMockCard({
            id: 'card2',
            globalId: 2,
            setCode: '9',
            number: 2,
            variant: 'p3',
            rarity: CardRarity.SPECIAL,
            colors: ['Ruby'],
            translations: [
              createTranslation({
                language: 'en',
                fullName: 'Promo Card',
                name: 'Promo Card',
                version: '',
              }),
            ],
          }),
        },
        {
          cardId: 'card3',
          quantity: 1,
          foilQuantity: 1,
          card: createMockCard({
            id: 'card3',
            globalId: 3,
            setCode: '9',
            number: 4,
            variant: 'a',
            rarity: CardRarity.RARE,
            colors: ['Sapphire'],
            translations: [
              createTranslation({
                language: 'en',
                fullName: 'Variant Card',
                name: 'Variant Card',
                version: '',
              }),
            ],
          }),
        },
      ] as UserCardCollection[];

      const result = exportCollectionAsCSV(collectionMixed, 'en');
      const lines = result.split('\n');

      expect(lines[1]).toBe('4,1,Regular Card,9,2,Amber,RARE');
      expect(lines[2]).toBe('2,0,Promo Card,9,2/P3,Ruby,SPECIAL');
      expect(lines[3]).toBe('1,1,Variant Card,9,4.0a,Sapphire,RARE');
    });
  });
});
