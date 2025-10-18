import { describe, it, expect } from 'vitest';
import {
  exportCollectionAsJSON,
  exportCollectionAsCSV,
} from './collectionExport';
import type { UserCardCollection } from '../types/collection.types';

describe('collectionExport', () => {
  const mockCollection: UserCardCollection[] = [
    {
      cardId: 'card1',
      quantity: 4,
      foilQuantity: 1,
      card: {
        id: 'card1',
        globalId: 1,
        setCode: '001',
        number: 1,
        rarity: 'RARE',
        colors: ['Amber'],
        translations: [
          {
            language: 'en',
            fullName: 'Mickey Mouse - Brave Little Tailor',
            name: 'Mickey Mouse',
            title: 'Brave Little Tailor',
          },
          {
            language: 'fr',
            fullName: 'Mickey Mouse - Le Brave Petit Tailleur',
            name: 'Mickey Mouse',
            title: 'Le Brave Petit Tailleur',
          },
        ],
      },
    },
    {
      cardId: 'card2',
      quantity: 0,
      foilQuantity: 2,
      card: {
        id: 'card2',
        globalId: 2,
        setCode: '001',
        number: 5,
        rarity: 'LEGENDARY',
        colors: ['Ruby', 'Steel'],
        translations: [
          {
            language: 'en',
            fullName: 'Elsa - Ice Queen',
            name: 'Elsa',
            title: 'Ice Queen',
          },
          {
            language: 'fr',
            fullName: 'Elsa - Reine des Neiges',
            name: 'Elsa',
            title: 'Reine des Neiges',
          },
        ],
      },
    },
    {
      cardId: 'card3',
      quantity: 0,
      foilQuantity: 0,
      card: {
        id: 'card3',
        globalId: 3,
        setCode: '002',
        number: 10,
        rarity: 'COMMON',
        colors: ['Sapphire'],
        translations: [
          {
            language: 'en',
            fullName: 'Test Card',
            name: 'Test Card',
            title: '',
          },
        ],
      },
    },
  ];

  describe('exportCollectionAsJSON', () => {
    it('should export collection as JSON with globalId, quantity, and foilQuantity', () => {
      const result = exportCollectionAsJSON(mockCollection);
      const parsed = JSON.parse(result);

      expect(parsed).toEqual([
        {
          globalId: 1,
          quantity: 4,
          foilQuantity: 1,
        },
        {
          globalId: 2,
          quantity: 0,
          foilQuantity: 2,
        },
      ]);
    });

    it('should filter out cards with 0 quantity and 0 foilQuantity', () => {
      const result = exportCollectionAsJSON(mockCollection);
      const parsed = JSON.parse(result);

      expect(parsed).toHaveLength(2);
      expect(parsed.find((item: any) => item.globalId === 3)).toBeUndefined();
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
      const unsortedCollection: UserCardCollection[] = [
        {
          cardId: 'card2',
          quantity: 1,
          foilQuantity: 0,
          card: {
            id: 'card2',
            globalId: 2,
            setCode: '002',
            number: 5,
            rarity: 'RARE',
            colors: ['Amber'],
            translations: [
              {
                language: 'en',
                fullName: 'Card B',
                name: 'Card B',
                title: '',
              },
            ],
          },
        },
        {
          cardId: 'card1',
          quantity: 1,
          foilQuantity: 0,
          card: {
            id: 'card1',
            globalId: 1,
            setCode: '001',
            number: 10,
            rarity: 'RARE',
            colors: ['Amber'],
            translations: [
              {
                language: 'en',
                fullName: 'Card A',
                name: 'Card A',
                title: '',
              },
            ],
          },
        },
        {
          cardId: 'card3',
          quantity: 1,
          foilQuantity: 0,
          card: {
            id: 'card3',
            globalId: 3,
            setCode: '001',
            number: 1,
            rarity: 'RARE',
            colors: ['Amber'],
            translations: [
              {
                language: 'en',
                fullName: 'Card C',
                name: 'Card C',
                title: '',
              },
            ],
          },
        },
      ];

      const result = exportCollectionAsCSV(unsortedCollection, 'en');
      const lines = result.split('\n');

      expect(lines[1]).toContain('Card C'); // 001/1
      expect(lines[2]).toContain('Card A'); // 001/10
      expect(lines[3]).toContain('Card B'); // 002/5
    });

    it('should escape CSV values with commas', () => {
      const collectionWithCommas: UserCardCollection[] = [
        {
          cardId: 'card1',
          quantity: 1,
          foilQuantity: 0,
          card: {
            id: 'card1',
            globalId: 1,
            setCode: '001',
            number: 1,
            rarity: 'RARE',
            colors: ['Ruby', 'Steel'],
            translations: [
              {
                language: 'en',
                fullName: 'Test, Card',
                name: 'Test, Card',
                title: '',
              },
            ],
          },
        },
      ];

      const result = exportCollectionAsCSV(collectionWithCommas, 'en');
      const lines = result.split('\n');

      expect(lines[1]).toBe('1,0,"Test, Card",001,1,"Ruby, Steel",RARE');
    });

    it('should escape CSV values with quotes', () => {
      const collectionWithQuotes: UserCardCollection[] = [
        {
          cardId: 'card1',
          quantity: 1,
          foilQuantity: 0,
          card: {
            id: 'card1',
            globalId: 1,
            setCode: '001',
            number: 1,
            rarity: 'RARE',
            colors: ['Amber'],
            translations: [
              {
                language: 'en',
                fullName: 'Card "The Best"',
                name: 'Card "The Best"',
                title: '',
              },
            ],
          },
        },
      ];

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
      const collectionWithMissingTranslation: UserCardCollection[] = [
        {
          cardId: 'card1',
          quantity: 1,
          foilQuantity: 0,
          card: {
            id: 'card1',
            globalId: 1,
            setCode: '001',
            number: 1,
            rarity: 'RARE',
            colors: ['Amber'],
            translations: [
              {
                language: 'en',
                fullName: 'English Name',
                name: 'English Name',
                title: '',
              },
            ],
          },
        },
      ];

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
  });
});
