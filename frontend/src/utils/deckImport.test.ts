import { describe, it, expect } from 'vitest';
import {
  parseDeckFromJSON,
  detectDeckColorsFromResults,
  detectDeckFormatFromResults,
  detectDeckColors,
  detectDeckFormat,
} from './deckImport';
import type { CardSearchResult } from './deckImport';
import { createMockCard } from '@/test-utils/mocks';

describe('parseDeckFromJSON', () => {
  it('should parse valid JSON with all fields', async () => {
    const json = JSON.stringify({
      name: 'My Deck',
      description: 'A great deck',
      format: 'CORE',
      colors: ['Amber', 'Steel'],
      archetypes: ['Aggro'],
      cards: [
        { cardId: 'card-1', quantity: 4 },
        { cardId: 'card-2', quantity: 2 },
      ],
    });

    const result = await parseDeckFromJSON(json);
    expect(result.name).toBe('My Deck');
    expect(result.description).toBe('A great deck');
    expect(result.format).toBe('CORE');
    expect(result.colors).toEqual(['Amber', 'Steel']);
    expect(result.archetypes).toEqual(['Aggro']);
    expect(result.cards).toHaveLength(2);
    expect(result.cards[0]).toEqual({ cardId: 'card-1', quantity: 4 });
  });

  it('should parse JSON without optional format field', async () => {
    const json = JSON.stringify({
      name: 'My Deck',
      colors: ['Amber'],
      cards: [{ cardId: 'card-1', quantity: 4 }],
    });

    const result = await parseDeckFromJSON(json);
    expect(result.format).toBeUndefined();
  });

  it('should handle sideboard cards', async () => {
    const json = JSON.stringify({
      name: 'My Deck',
      colors: ['Amber'],
      cards: [
        { cardId: 'card-1', quantity: 4, isSideboard: true },
        { cardId: 'card-2', quantity: 2, isSideboard: false },
      ],
    });

    const result = await parseDeckFromJSON(json);
    expect(result.cards[0]).toEqual({ cardId: 'card-1', quantity: 4, isSideboard: true });
    expect(result.cards[1]).toEqual({ cardId: 'card-2', quantity: 2 });
  });

  it('should default archetypes to empty array', async () => {
    const json = JSON.stringify({
      name: 'My Deck',
      colors: ['Amber'],
      cards: [{ cardId: 'card-1', quantity: 1 }],
    });

    const result = await parseDeckFromJSON(json);
    expect(result.archetypes).toEqual([]);
  });

  describe('error handling', () => {
    it('should throw on invalid JSON syntax', async () => {
      await expect(parseDeckFromJSON('not json')).rejects.toThrow('Invalid JSON format');
    });

    it('should throw on missing name', async () => {
      const json = JSON.stringify({
        colors: ['Amber'],
        cards: [{ cardId: 'card-1', quantity: 1 }],
      });

      await expect(parseDeckFromJSON(json)).rejects.toThrow(
        'Invalid JSON: missing or invalid "name" field'
      );
    });

    it('should throw on non-string name', async () => {
      const json = JSON.stringify({
        name: 123,
        colors: ['Amber'],
        cards: [{ cardId: 'card-1', quantity: 1 }],
      });

      await expect(parseDeckFromJSON(json)).rejects.toThrow(
        'Invalid JSON: missing or invalid "name" field'
      );
    });

    it('should throw on invalid format', async () => {
      const json = JSON.stringify({
        name: 'Deck',
        format: 'INVALID',
        colors: ['Amber'],
        cards: [{ cardId: 'card-1', quantity: 1 }],
      });

      await expect(parseDeckFromJSON(json)).rejects.toThrow(
        'Invalid JSON: invalid "format" field'
      );
    });

    it('should throw on missing colors', async () => {
      const json = JSON.stringify({
        name: 'Deck',
        cards: [{ cardId: 'card-1', quantity: 1 }],
      });

      await expect(parseDeckFromJSON(json)).rejects.toThrow(
        'Invalid JSON: missing or invalid "colors" field'
      );
    });

    it('should throw on non-array colors', async () => {
      const json = JSON.stringify({
        name: 'Deck',
        colors: 'Amber',
        cards: [{ cardId: 'card-1', quantity: 1 }],
      });

      await expect(parseDeckFromJSON(json)).rejects.toThrow(
        'Invalid JSON: missing or invalid "colors" field'
      );
    });

    it('should throw on missing cards array', async () => {
      const json = JSON.stringify({
        name: 'Deck',
        colors: ['Amber'],
      });

      await expect(parseDeckFromJSON(json)).rejects.toThrow(
        'Invalid JSON: missing or invalid "cards" field'
      );
    });

    it('should throw on card with invalid quantity', async () => {
      const json = JSON.stringify({
        name: 'Deck',
        colors: ['Amber'],
        cards: [{ cardId: 'card-1', quantity: 0 }],
      });

      await expect(parseDeckFromJSON(json)).rejects.toThrow(
        'Invalid JSON: each card must have a valid "quantity" field'
      );
    });

    it('should throw on card with missing cardId', async () => {
      const json = JSON.stringify({
        name: 'Deck',
        colors: ['Amber'],
        cards: [{ quantity: 4 }],
      });

      await expect(parseDeckFromJSON(json)).rejects.toThrow(
        'Invalid JSON: each card must have a valid "cardId" field'
      );
    });
  });
});

describe('detectDeckColorsFromResults', () => {
  it('should collect colors from found cards', () => {
    const cards: CardSearchResult[] = [
      { cardId: '1', quantity: 4, name: 'Card 1', found: true, colors: ['Amber'] },
      { cardId: '2', quantity: 4, name: 'Card 2', found: true, colors: ['Steel'] },
    ];

    expect(detectDeckColorsFromResults(cards)).toEqual(['Amber', 'Steel']);
  });

  it('should ignore unfound cards', () => {
    const cards: CardSearchResult[] = [
      { cardId: '1', quantity: 4, name: 'Card 1', found: true, colors: ['Amber'] },
      { cardId: '', quantity: 4, name: 'Not Found', found: false, colors: ['Ruby'] },
    ];

    expect(detectDeckColorsFromResults(cards)).toEqual(['Amber']);
  });

  it('should sort colors in Lorcana canonical order', () => {
    const cards: CardSearchResult[] = [
      { cardId: '1', quantity: 4, name: 'Card 1', found: true, colors: ['Steel'] },
      { cardId: '2', quantity: 4, name: 'Card 2', found: true, colors: ['Amber'] },
      { cardId: '3', quantity: 4, name: 'Card 3', found: true, colors: ['Ruby'] },
    ];

    expect(detectDeckColorsFromResults(cards)).toEqual(['Amber', 'Ruby', 'Steel']);
  });

  it('should deduplicate colors', () => {
    const cards: CardSearchResult[] = [
      { cardId: '1', quantity: 4, name: 'Card 1', found: true, colors: ['Amber'] },
      { cardId: '2', quantity: 4, name: 'Card 2', found: true, colors: ['Amber'] },
    ];

    expect(detectDeckColorsFromResults(cards)).toEqual(['Amber']);
  });

  it('should return empty array for no found cards', () => {
    expect(detectDeckColorsFromResults([])).toEqual([]);
  });
});

describe('detectDeckFormatFromResults', () => {
  it('should return CORE if all found cards are core allowed', () => {
    const cards: CardSearchResult[] = [
      { cardId: '1', quantity: 4, name: 'Card 1', found: true, coreAllowed: true },
      { cardId: '2', quantity: 4, name: 'Card 2', found: true, coreAllowed: true },
    ];

    expect(detectDeckFormatFromResults(cards)).toBe('CORE');
  });

  it('should return INFINITY if any found card is not core allowed', () => {
    const cards: CardSearchResult[] = [
      { cardId: '1', quantity: 4, name: 'Card 1', found: true, coreAllowed: true },
      { cardId: '2', quantity: 4, name: 'Card 2', found: true, coreAllowed: false },
    ];

    expect(detectDeckFormatFromResults(cards)).toBe('INFINITY');
  });

  it('should return INFINITY when no found cards', () => {
    expect(detectDeckFormatFromResults([])).toBe('INFINITY');
  });

  it('should ignore unfound cards for format detection', () => {
    const cards: CardSearchResult[] = [
      { cardId: '1', quantity: 4, name: 'Card 1', found: true, coreAllowed: true },
      { cardId: '', quantity: 4, name: 'Not Found', found: false, coreAllowed: false },
    ];

    expect(detectDeckFormatFromResults(cards)).toBe('CORE');
  });
});

describe('detectDeckColors (deprecated)', () => {
  it('should collect and sort colors from cards', () => {
    const cards = [
      createMockCard({ colors: ['Steel'] }),
      createMockCard({ id: 'c2', colors: ['Amber'] }),
    ];

    expect(detectDeckColors(cards)).toEqual(['Amber', 'Steel']);
  });

  it('should deduplicate colors', () => {
    const cards = [
      createMockCard({ colors: ['Amber'] }),
      createMockCard({ id: 'c2', colors: ['Amber'] }),
    ];

    expect(detectDeckColors(cards)).toEqual(['Amber']);
  });
});

describe('detectDeckFormat (deprecated)', () => {
  it('should return CORE when all cards are core allowed', () => {
    const cards = [
      createMockCard({ coreAllowed: true }),
      createMockCard({ id: 'c2', coreAllowed: true }),
    ];

    expect(detectDeckFormat(cards)).toBe('CORE');
  });

  it('should return INFINITY when any card is not core allowed', () => {
    const cards = [
      createMockCard({ coreAllowed: true }),
      createMockCard({ id: 'c2', coreAllowed: false }),
    ];

    expect(detectDeckFormat(cards)).toBe('INFINITY');
  });
});
