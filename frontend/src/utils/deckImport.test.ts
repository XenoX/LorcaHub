import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  parseDeckFromJSON,
  parseDeckFromUrlImport,
  parseCardLineWithId,
  detectDeckColorsFromResults,
  detectDeckFormatFromResults,
  detectDeckColors,
  detectDeckFormat,
} from './deckImport';
import type { CardSearchResult } from './deckImport';
import { createMockCard, createMockCardTranslation } from '@/test-utils/mocks';

// Mock cardService
vi.mock('@/services/cardService', () => ({
  cardService: {
    searchCardsByFullName: vi.fn(),
    searchCardsBySetCodeAndNumber: vi.fn(),
  },
}));

import { cardService } from '@/services/cardService';

const mockSearchCardsByFullName = vi.mocked(cardService.searchCardsByFullName);
const mockSearchCardsBySetCodeAndNumber = vi.mocked(cardService.searchCardsBySetCodeAndNumber);

describe('parseDeckFromJSON', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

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
    expect(result.deckData.name).toBe('My Deck');
    expect(result.deckData.description).toBe('A great deck');
    expect(result.deckData.format).toBe('CORE');
    expect(result.deckData.colors).toEqual(['Amber', 'Steel']);
    expect(result.deckData.archetypes).toEqual(['Aggro']);
    expect(result.deckData.cards).toHaveLength(2);
    expect(result.deckData.cards[0]).toEqual({ cardId: 'card-1', quantity: 4 });
    expect(result.cardSearchResults).toBeNull();
    expect(result.nameResolutionErrors).toEqual([]);
  });

  it('should parse JSON without optional format field', async () => {
    const json = JSON.stringify({
      name: 'My Deck',
      colors: ['Amber'],
      cards: [{ cardId: 'card-1', quantity: 4 }],
    });

    const result = await parseDeckFromJSON(json);
    expect(result.deckData.format).toBeUndefined();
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
    expect(result.deckData.cards[0]).toEqual({ cardId: 'card-1', quantity: 4, isSideboard: true });
    expect(result.deckData.cards[1]).toEqual({ cardId: 'card-2', quantity: 2 });
  });

  it('should default archetypes to empty array', async () => {
    const json = JSON.stringify({
      name: 'My Deck',
      colors: ['Amber'],
      cards: [{ cardId: 'card-1', quantity: 1 }],
    });

    const result = await parseDeckFromJSON(json);
    expect(result.deckData.archetypes).toEqual([]);
  });

  describe('cardName resolution', () => {
    it('should resolve cardName via batch search', async () => {
      mockSearchCardsByFullName.mockResolvedValue({
        results: [
          {
            fullName: 'Mickey Mouse - Brave Little Tailor',
            quantity: 4,
            card: {
              ...createMockCard({ id: 'resolved-1' }),
              translations: [
                {
                  id: 't1',
                  cardId: 'resolved-1',
                  language: 'en',
                  name: 'Mickey Mouse',
                  version: 'Brave Little Tailor',
                  fullName: 'Mickey Mouse - Brave Little Tailor',
                  text: '',
                  flavorText: null,
                  imageUrl: '',
                  abilities: [],
                  keywordAbilities: [],
                  subtypes: [],
                },
              ],
            },
            found: true,
          },
        ],
      });

      const json = JSON.stringify({
        name: 'My Deck',
        colors: ['Amber'],
        cards: [{ cardName: 'Mickey Mouse - Brave Little Tailor', quantity: 4 }],
      });

      const result = await parseDeckFromJSON(json, 'en');
      expect(result.deckData.cards).toHaveLength(1);
      expect(result.deckData.cards[0].cardId).toBe('resolved-1');
      expect(result.deckData.cards[0].quantity).toBe(4);
      expect(result.cardSearchResults).not.toBeNull();
      expect(result.cardSearchResults![0].found).toBe(true);
      expect(result.cardSearchResults![0].cardId).toBe('resolved-1');
      expect(result.nameResolutionErrors).toEqual([]);
    });

    it('should prioritize cardName when both cardId and cardName are present', async () => {
      mockSearchCardsByFullName.mockResolvedValue({
        results: [
          {
            fullName: 'Some Name',
            quantity: 4,
            card: {
              ...createMockCard({ id: 'resolved-1' }),
              translations: [
                {
                  ...createMockCardTranslation(),
                  language: 'en',
                  fullName: 'Some Name',
                  name: 'Some',
                },
              ],
            },
            found: true,
          },
        ],
      });

      const json = JSON.stringify({
        name: 'My Deck',
        colors: ['Amber'],
        cards: [{ cardId: 'card-1', cardName: 'Some Name', quantity: 4 }],
      });

      const result = await parseDeckFromJSON(json);
      expect(result.deckData.cards[0].cardId).toBe('resolved-1');
      expect(result.cardSearchResults).not.toBeNull();
      expect(mockSearchCardsByFullName).toHaveBeenCalled();
    });

    it('should ignore stale cardId and resolve via cardName when both are present', async () => {
      mockSearchCardsByFullName.mockResolvedValue({
        results: [
          {
            fullName: 'Mickey Mouse - Brave Little Tailor',
            quantity: 4,
            card: {
              ...createMockCard({ id: 'new-valid-id' }),
              translations: [
                {
                  ...createMockCardTranslation(),
                  language: 'en',
                  fullName: 'Mickey Mouse - Brave Little Tailor',
                  name: 'Mickey Mouse',
                },
              ],
            },
            found: true,
          },
        ],
      });

      const json = JSON.stringify({
        name: 'My Deck',
        colors: ['Amber'],
        cards: [{ cardId: 'stale-old-id', cardName: 'Mickey Mouse - Brave Little Tailor', quantity: 4 }],
      });

      const result = await parseDeckFromJSON(json, 'en');
      // Should use the resolved ID from name search, not the stale cardId
      expect(result.deckData.cards[0].cardId).toBe('new-valid-id');
      expect(result.deckData.cards[0].cardId).not.toBe('stale-old-id');
      expect(mockSearchCardsByFullName).toHaveBeenCalled();
    });

    it('should use cardId only when no cardName is available', async () => {
      const json = JSON.stringify({
        name: 'My Deck',
        colors: ['Amber'],
        cards: [{ cardId: 'card-1', quantity: 3 }],
      });

      const result = await parseDeckFromJSON(json);
      expect(result.deckData.cards[0].cardId).toBe('card-1');
      expect(result.cardSearchResults).toBeNull();
      expect(mockSearchCardsByFullName).not.toHaveBeenCalled();
    });

    it('should handle mixed cards (some with cardId, some with cardName)', async () => {
      mockSearchCardsByFullName.mockResolvedValue({
        results: [
          {
            fullName: 'Smash',
            quantity: 4,
            card: {
              ...createMockCard({ id: 'resolved-smash' }),
              translations: [
                {
                  id: 't1',
                  cardId: 'resolved-smash',
                  language: 'en',
                  name: 'Smash',
                  version: null,
                  fullName: 'Smash',
                  text: '',
                  flavorText: null,
                  imageUrl: '',
                  abilities: [],
                  keywordAbilities: [],
                  subtypes: [],
                },
              ],
            },
            found: true,
          },
        ],
      });

      const json = JSON.stringify({
        name: 'My Deck',
        colors: ['Amber', 'Steel'],
        cards: [
          { cardId: 'card-1', quantity: 2 },
          { cardName: 'Smash', quantity: 4 },
        ],
      });

      const result = await parseDeckFromJSON(json, 'en');
      expect(result.deckData.cards).toHaveLength(2);
      expect(result.deckData.cards[0].cardId).toBe('card-1');
      expect(result.deckData.cards[1].cardId).toBe('resolved-smash');
      expect(result.cardSearchResults).not.toBeNull();
      expect(result.cardSearchResults).toHaveLength(1);
    });

    it('should report card not found in nameResolutionErrors', async () => {
      mockSearchCardsByFullName.mockResolvedValue({
        results: [
          {
            fullName: 'Nonexistent Card',
            quantity: 2,
            card: null,
            found: false,
          },
        ],
      });

      const json = JSON.stringify({
        name: 'My Deck',
        colors: ['Amber'],
        cards: [{ cardName: 'Nonexistent Card', quantity: 2 }],
      });

      const result = await parseDeckFromJSON(json, 'en');
      expect(result.deckData.cards).toHaveLength(0);
      expect(result.nameResolutionErrors).toEqual(['Card "Nonexistent Card" not found']);
      expect(result.cardSearchResults![0].found).toBe(false);
    });

    it('should preserve isSideboard on cards resolved by name', async () => {
      mockSearchCardsByFullName.mockResolvedValue({
        results: [
          {
            fullName: 'Smash',
            quantity: 2,
            card: {
              ...createMockCard({ id: 'resolved-smash' }),
              translations: [
                {
                  id: 't1',
                  cardId: 'resolved-smash',
                  language: 'en',
                  name: 'Smash',
                  version: null,
                  fullName: 'Smash',
                  text: '',
                  flavorText: null,
                  imageUrl: '',
                  abilities: [],
                  keywordAbilities: [],
                  subtypes: [],
                },
              ],
            },
            found: true,
          },
        ],
      });

      const json = JSON.stringify({
        name: 'My Deck',
        colors: ['Steel'],
        cards: [{ cardName: 'Smash', quantity: 2, isSideboard: true }],
      });

      const result = await parseDeckFromJSON(json, 'en');
      expect(result.deckData.cards[0].isSideboard).toBe(true);
    });

    it('should throw when card has neither cardId nor cardName', async () => {
      const json = JSON.stringify({
        name: 'Deck',
        colors: ['Amber'],
        cards: [{ quantity: 4 }],
      });

      await expect(parseDeckFromJSON(json)).rejects.toThrow(
        'Invalid JSON: each card must have a valid "cardId" (string) or "cardName" (string)'
      );
    });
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

    it('should throw on card with missing cardId and cardName', async () => {
      const json = JSON.stringify({
        name: 'Deck',
        colors: ['Amber'],
        cards: [{ quantity: 4 }],
      });

      await expect(parseDeckFromJSON(json)).rejects.toThrow(
        'Invalid JSON: each card must have a valid "cardId" (string) or "cardName" (string)'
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

describe('parseCardLineWithId', () => {
  it('should parse a valid line with numeric setCode', () => {
    const result = parseCardLineWithId('2 Mickey Mouse - Brave Little Tailor (1-1)');
    expect(result).toEqual({
      quantity: 2,
      fullName: 'Mickey Mouse - Brave Little Tailor',
      setCode: '1',
      number: 1,
    });
  });

  it('should parse a line with non-numeric setCode', () => {
    const result = parseCardLineWithId('3 Elsa - Snow Queen (Q1-5)');
    expect(result).toEqual({
      quantity: 3,
      fullName: 'Elsa - Snow Queen',
      setCode: 'Q1',
      number: 5,
    });
  });

  it('should parse a simple card name', () => {
    const result = parseCardLineWithId('4 Smash (1-2)');
    expect(result).toEqual({
      quantity: 4,
      fullName: 'Smash',
      setCode: '1',
      number: 2,
    });
  });

  it('should return null for empty line', () => {
    expect(parseCardLineWithId('')).toBeNull();
    expect(parseCardLineWithId('   ')).toBeNull();
  });

  it('should return null for line without setCode-number', () => {
    expect(parseCardLineWithId('2 Mickey Mouse')).toBeNull();
  });

  it('should return null for zero quantity', () => {
    expect(parseCardLineWithId('0 Smash (1-2)')).toBeNull();
  });
});

describe('parseDeckFromUrlImport', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should decode base64 and resolve cards', async () => {
    const deckText = '2 Mickey Mouse - Brave Little Tailor (1-1)\n4 Smash (1-2)';
    const base64 = btoa(deckText);

    mockSearchCardsBySetCodeAndNumber.mockResolvedValue({
      results: [
        {
          setCode: '1',
          number: 1,
          quantity: 2,
          card: {
            ...createMockCard({ id: 'card-mickey' }),
            translations: [{
              ...createMockCardTranslation(),
              language: 'en',
              fullName: 'Mickey Mouse - Brave Little Tailor',
              name: 'Mickey Mouse',
            }],
          },
          found: true,
        },
        {
          setCode: '1',
          number: 2,
          quantity: 4,
          card: {
            ...createMockCard({ id: 'card-smash' }),
            translations: [{
              ...createMockCardTranslation(),
              language: 'en',
              fullName: 'Smash',
              name: 'Smash',
            }],
          },
          found: true,
        },
      ],
    });

    const result = await parseDeckFromUrlImport(base64, 'en');
    expect(result.cards).toHaveLength(2);
    expect(result.cards[0].cardId).toBe('card-mickey');
    expect(result.cards[0].quantity).toBe(2);
    expect(result.cards[0].found).toBe(true);
    expect(result.cards[1].cardId).toBe('card-smash');
    expect(result.cards[1].quantity).toBe(4);
    expect(result.errors).toEqual([]);
  });

  it('should report errors for not found cards', async () => {
    const deckText = '2 Unknown Card (99-99)';
    const base64 = btoa(deckText);

    mockSearchCardsBySetCodeAndNumber.mockResolvedValue({
      results: [
        {
          setCode: '99',
          number: 99,
          quantity: 2,
          card: null,
          found: false,
        },
      ],
    });

    const result = await parseDeckFromUrlImport(base64, 'en');
    expect(result.cards).toHaveLength(1);
    expect(result.cards[0].found).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it('should handle invalid base64 data', async () => {
    const result = await parseDeckFromUrlImport('!!!invalid!!!', 'en');
    expect(result.cards).toEqual([]);
    expect(result.errors).toContain('Invalid base64 data');
  });

  it('should handle empty content after decode', async () => {
    const base64 = btoa('');
    const result = await parseDeckFromUrlImport(base64, 'en');
    expect(result.cards).toEqual([]);
  });
});
