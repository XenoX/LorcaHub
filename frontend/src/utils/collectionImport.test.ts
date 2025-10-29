import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  parseCollectionFromJSON,
  parseCSVToImportData,
  parseCSVLine,
  convertImportDataToCollection,
  type CollectionImportData,
} from './collectionImport';

describe('collectionImport', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('parseCollectionFromJSON', () => {
    it('should parse valid JSON collection with id format', async () => {
      const jsonContent = JSON.stringify([
        { id: 'card-1', quantity: 4, foilQuantity: 1 },
        { id: 'card-2', quantity: 0, foilQuantity: 2 },
      ]);

      const result = await parseCollectionFromJSON(jsonContent);

      expect(result).toEqual([
        { id: 'card-1', quantity: 4, foilQuantity: 1 },
        { id: 'card-2', quantity: 0, foilQuantity: 2 },
      ]);
    });

    it('should parse legacy globalId format and convert to id', async () => {
      const jsonContent = JSON.stringify([
        { globalId: 1, quantity: 4, foilQuantity: 1 },
        { globalId: 2, quantity: 0, foilQuantity: 2 },
      ]);

      const result = await parseCollectionFromJSON(jsonContent);

      expect(result).toEqual([
        { id: '1', quantity: 4, foilQuantity: 1 },
        { id: '2', quantity: 0, foilQuantity: 2 },
      ]);
    });

    it('should throw error for non-array JSON', async () => {
      const jsonContent = JSON.stringify({ id: 'card-1', quantity: 4, foilQuantity: 1 });

      await expect(parseCollectionFromJSON(jsonContent)).rejects.toThrow('Invalid JSON: must be an array');
    });

    it('should throw error for invalid JSON syntax', async () => {
      const jsonContent = '{ invalid json }';

      await expect(parseCollectionFromJSON(jsonContent)).rejects.toThrow('Invalid JSON format');
    });

    it('should throw error for missing id and globalId', async () => {
      const jsonContent = JSON.stringify([
        { quantity: 4, foilQuantity: 1 },
      ]);

      await expect(parseCollectionFromJSON(jsonContent)).rejects.toThrow(
        'Invalid JSON: item 0 missing "id" field'
      );
    });

    it('should throw error for missing quantity', async () => {
      const jsonContent = JSON.stringify([
        { id: 'card-1', foilQuantity: 1 },
      ]);

      await expect(parseCollectionFromJSON(jsonContent)).rejects.toThrow(
        'Invalid JSON: item 0 missing or invalid "quantity" field'
      );
    });

    it('should throw error for negative quantity', async () => {
      const jsonContent = JSON.stringify([
        { id: 'card-1', quantity: -1, foilQuantity: 1 },
      ]);

      await expect(parseCollectionFromJSON(jsonContent)).rejects.toThrow(
        'Invalid JSON: item 0 missing or invalid "quantity" field'
      );
    });

    it('should throw error for missing foilQuantity', async () => {
      const jsonContent = JSON.stringify([
        { id: 'card-1', quantity: 4 },
      ]);

      await expect(parseCollectionFromJSON(jsonContent)).rejects.toThrow(
        'Invalid JSON: item 0 missing or invalid "foilQuantity" field'
      );
    });

    it('should throw error for negative foilQuantity', async () => {
      const jsonContent = JSON.stringify([
        { id: 'card-1', quantity: 4, foilQuantity: -1 },
      ]);

      await expect(parseCollectionFromJSON(jsonContent)).rejects.toThrow(
        'Invalid JSON: item 0 missing or invalid "foilQuantity" field'
      );
    });

    it('should accept quantity and foilQuantity of 0', async () => {
      const jsonContent = JSON.stringify([
        { id: 'card-1', quantity: 0, foilQuantity: 0 },
      ]);

      const result = await parseCollectionFromJSON(jsonContent);

      expect(result).toEqual([
        { id: 'card-1', quantity: 0, foilQuantity: 0 },
      ]);
    });

    it('should parse multiple items correctly', async () => {
      const jsonContent = JSON.stringify([
        { id: 'card-1', quantity: 4, foilQuantity: 1 },
        { id: 'card-5', quantity: 2, foilQuantity: 0 },
        { id: 'card-10', quantity: 0, foilQuantity: 3 },
      ]);

      const result = await parseCollectionFromJSON(jsonContent);

      expect(result).toHaveLength(3);
      expect(result[1]).toEqual({ id: 'card-5', quantity: 2, foilQuantity: 0 });
    });

    it('should handle empty array', async () => {
      const jsonContent = JSON.stringify([]);

      const result = await parseCollectionFromJSON(jsonContent);

      expect(result).toEqual([]);
    });
  });

  describe('parseCSVLine', () => {
    it('should parse simple CSV line', () => {
      const line = '4,1,Mickey Mouse,001,1,Amber,RARE';
      const result = parseCSVLine(line);
      expect(result).toEqual(['4', '1', 'Mickey Mouse', '001', '1', 'Amber', 'RARE']);
    });

    it('should handle quoted values with commas', () => {
      const line = '4,1,"Card, With Comma",001,1,"Ruby, Steel",RARE';
      const result = parseCSVLine(line);
      expect(result).toEqual(['4', '1', 'Card, With Comma', '001', '1', 'Ruby, Steel', 'RARE']);
    });

    it('should handle escaped quotes', () => {
      const line = '4,1,"Card ""The Best""",001,1,Amber,RARE';
      const result = parseCSVLine(line);
      expect(result).toEqual(['4', '1', 'Card "The Best"', '001', '1', 'Amber', 'RARE']);
    });

    it('should trim whitespace', () => {
      const line = ' 4 , 1 , Mickey Mouse , 001 , 1 , Amber , RARE ';
      const result = parseCSVLine(line);
      expect(result).toEqual(['4', '1', 'Mickey Mouse', '001', '1', 'Amber', 'RARE']);
    });
  });

  describe('parseCSVToImportData', () => {
    it('should parse valid CSV correctly', () => {
      const csvContent = `Normal,Foil,Name,Set,Card Number,Color,Rarity
4,1,Mickey Mouse - Brave Little Tailor,001,1,Amber,RARE
0,2,Elsa - Ice Queen,9,5,Ruby,LEGENDARY`;

      const result = parseCSVToImportData(csvContent);

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({
        name: 'Mickey Mouse - Brave Little Tailor',
        setCode: '001',
        number: 1,
        variant: null,
        quantity: 4,
        foilQuantity: 1,
      });
      expect(result[1]).toEqual({
        name: 'Elsa - Ice Queen',
        setCode: '9',
        number: 5,
        variant: null,
        quantity: 0,
        foilQuantity: 2,
      });
    });

    it('should skip cards with 0 quantity and 0 foilQuantity', () => {
      const csvContent = `Normal,Foil,Name,Set,Card Number,Color,Rarity
0,0,Skip Card,001,1,Amber,RARE
4,1,Include Card,001,2,Ruby,LEGENDARY`;

      const result = parseCSVToImportData(csvContent);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        name: 'Include Card',
        setCode: '001',
        number: 2,
        variant: null,
        quantity: 4,
        foilQuantity: 1,
      });
    });

    it('should throw error for invalid CSV format (not enough columns)', () => {
      const csvContent = `Normal,Foil,Name,Set,Card Number,Color,Rarity
4,1,Card Name,001`;

      expect(() => parseCSVToImportData(csvContent)).toThrow('Invalid CSV format at line 2: not enough columns');
    });

    it('should throw error for invalid quantity values', () => {
      const csvContent = `Normal,Foil,Name,Set,Card Number,Color,Rarity
abc,1,Card Name,001,1,Amber,RARE`;

      expect(() => parseCSVToImportData(csvContent)).toThrow('Invalid quantity values at line 2');
    });

    it('should handle CSV with quoted values', () => {
      const csvContent = `Normal,Foil,Name,Set,Card Number,Color,Rarity
4,1,"Card, With Comma",001,1,"Ruby, Steel",RARE`;

      const result = parseCSVToImportData(csvContent);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        name: 'Card, With Comma',
        setCode: '001',
        number: 1,
        variant: null,
        quantity: 4,
        foilQuantity: 1,
      });
    });

    it('should handle CSV with set codes with leading zeros', () => {
      const csvContent = `Normal,Foil,Name,Set,Card Number,Color,Rarity
4,1,Mickey Mouse,009,1,Amber,RARE
2,0,Elsa,001,5,Ruby,LEGENDARY`;

      const result = parseCSVToImportData(csvContent);

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({
        name: 'Mickey Mouse',
        setCode: '009',
        number: 1,
        variant: null,
        quantity: 4,
        foilQuantity: 1,
      });
      expect(result[1]).toEqual({
        name: 'Elsa',
        setCode: '001',
        number: 5,
        variant: null,
        quantity: 2,
        foilQuantity: 0,
      });
    });

    it('should handle Q-prefixed set codes', () => {
      const csvContent = `Normal,Foil,Name,Set,Card Number,Color,Rarity
4,1,Promo Card,Q1,1,Amber,RARE`;

      const result = parseCSVToImportData(csvContent);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        name: 'Promo Card',
        setCode: 'Q1',
        number: 1,
        variant: null,
        quantity: 4,
        foilQuantity: 1,
      });
    });

    it('should handle empty CSV (only header)', () => {
      const csvContent = `Normal,Foil,Name,Set,Card Number,Color,Rarity`;

      const result = parseCSVToImportData(csvContent);

      expect(result).toHaveLength(0);
    });

    it('should throw error for completely empty CSV', () => {
      const csvContent = '';

      expect(() => parseCSVToImportData(csvContent)).toThrow('CSV is empty');
    });

    it('should handle card numbers without # symbol', () => {
      const csvContent = `Normal,Foil,Name,Set,Card Number,Color,Rarity
4,1,Test Card,9,0,Amber,RARE`;

      const result = parseCSVToImportData(csvContent);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        name: 'Test Card',
        setCode: '9',
        number: 0,
        variant: null,
        quantity: 4,
        foilQuantity: 1,
      });
    });

    it('should handle card variants with "4a" format', () => {
      const csvContent = `Normal,Foil,Name,Set,Card Number,Color,Rarity
2,0,Card Variant A,9,4a,Amber,RARE
1,0,Card Variant B,9,4b,Ruby,RARE`;

      const result = parseCSVToImportData(csvContent);

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({
        name: 'Card Variant A',
        setCode: '9',
        number: 4,
        variant: 'a',
        quantity: 2,
        foilQuantity: 0,
      });
      expect(result[1]).toEqual({
        name: 'Card Variant B',
        setCode: '9',
        number: 4,
        variant: 'b',
        quantity: 1,
        foilQuantity: 0,
      });
    });

    it('should handle card variants with "4.0a" format', () => {
      const csvContent = `Normal,Foil,Name,Set,Card Number,Color,Rarity
2,0,Card Variant A,9,4.0a,Amber,RARE
1,0,Card Variant B,9,4.0b,Ruby,RARE`;

      const result = parseCSVToImportData(csvContent);

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({
        name: 'Card Variant A',
        setCode: '9',
        number: 4,
        variant: 'a',
        quantity: 2,
        foilQuantity: 0,
      });
      expect(result[1]).toEqual({
        name: 'Card Variant B',
        setCode: '9',
        number: 4,
        variant: 'b',
        quantity: 1,
        foilQuantity: 0,
      });
    });

    it('should handle promo card format "2/P3"', () => {
      const csvContent = `Normal,Foil,Name,Set,Card Number,Color,Rarity
1,0,Alice - Accidentally Adrift,9,2/P3,Amber,SPECIAL`;

      const result = parseCSVToImportData(csvContent);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        name: 'Alice - Accidentally Adrift',
        setCode: '9',
        number: 2,
        variant: 'p3',
        quantity: 1,
        foilQuantity: 0,
      });
    });

    it('should handle multiple promo cards with different promo numbers', () => {
      const csvContent = `Normal,Foil,Name,Set,Card Number,Color,Rarity
2,1,Promo Card 1,9,2/P3,Amber,SPECIAL
0,3,Promo Card 2,9,5/P1,Ruby,SPECIAL`;

      const result = parseCSVToImportData(csvContent);

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({
        name: 'Promo Card 1',
        setCode: '9',
        number: 2,
        variant: 'p3',
        quantity: 2,
        foilQuantity: 1,
      });
      expect(result[1]).toEqual({
        name: 'Promo Card 2',
        setCode: '9',
        number: 5,
        variant: 'p1',
        quantity: 0,
        foilQuantity: 3,
      });
    });

    it('should handle mixed regular and promo cards', () => {
      const csvContent = `Normal,Foil,Name,Set,Card Number,Color,Rarity
4,1,Regular Card,9,2,Amber,RARE
2,0,Promo Card,9,2/P3,Ruby,SPECIAL
1,1,Variant Card,9,4.0a,Sapphire,RARE`;

      const result = parseCSVToImportData(csvContent);

      expect(result).toHaveLength(3);
      expect(result[0]).toEqual({
        name: 'Regular Card',
        setCode: '9',
        number: 2,
        variant: null,
        quantity: 4,
        foilQuantity: 1,
      });
      expect(result[1]).toEqual({
        name: 'Promo Card',
        setCode: '9',
        number: 2,
        variant: 'p3',
        quantity: 2,
        foilQuantity: 0,
      });
      expect(result[2]).toEqual({
        name: 'Variant Card',
        setCode: '9',
        number: 4,
        variant: 'a',
        quantity: 1,
        foilQuantity: 1,
      });
    });
  });

  describe('convertImportDataToCollection', () => {
    it('should convert import data to collection format', async () => {
      const importData: CollectionImportData[] = [
        { id: 'card1', quantity: 4, foilQuantity: 1 },
        { id: 'card2', quantity: 0, foilQuantity: 2 },
      ];

      const result = await convertImportDataToCollection(importData);

      expect(result).toEqual([
        { cardId: 'card1', quantity: 4, foilQuantity: 1 },
        { cardId: 'card2', quantity: 0, foilQuantity: 2 },
      ]);
    });

    it('should include all cards without validation', async () => {
      const importData: CollectionImportData[] = [
        { id: 'card1', quantity: 4, foilQuantity: 1 },
        { id: 'invalid-card-id', quantity: 2, foilQuantity: 0 },
      ];

      const result = await convertImportDataToCollection(importData);

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({ cardId: 'card1', quantity: 4, foilQuantity: 1 });
      expect(result[1]).toEqual({ cardId: 'invalid-card-id', quantity: 2, foilQuantity: 0 });
    });

    it('should handle empty import data', async () => {
      const importData: CollectionImportData[] = [];

      const result = await convertImportDataToCollection(importData);

      expect(result).toEqual([]);
    });

    it('should pass through all IDs without validation', async () => {
      const importData: CollectionImportData[] = [
        { id: 'invalid-1', quantity: 4, foilQuantity: 1 },
        { id: 'invalid-2', quantity: 2, foilQuantity: 0 },
      ];

      const result = await convertImportDataToCollection(importData);

      expect(result).toEqual([
        { cardId: 'invalid-1', quantity: 4, foilQuantity: 1 },
        { cardId: 'invalid-2', quantity: 2, foilQuantity: 0 },
      ]);
    });
  });
});
