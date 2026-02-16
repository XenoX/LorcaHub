import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  exportDeckAsText,
  exportDeckToDreambornFormat,
  generateInkTableUrl,
  generateLorcanitoUrl,
  generateDuelsInkUrl,
  exportDeckAsJSON,
  exportDecksAsJSON,
  downloadJSON,
  copyToClipboard,
} from './deckExport';
import type { DeckWithCards } from '../types/deck.types';
import { DeckFormat } from '../types/deck.types';
import { CardType, CardRarity } from '../types/card.types';

describe('deckExport', () => {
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
    sharedWithTeam: true,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    deckCards: [
      {
        id: 'dc-1',
        deckId: 'deck-1',
        cardId: 'card-1',
        quantity: 2,
        isSideboard: false,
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
    hasNonFoil: true,
    hasFoil: false,
          coreAllowed: true,
          coreBannedSince: null,
          infinityAllowed: true,
          infinityBannedSince: null,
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
              abilities: [],
              keywordAbilities: [],
          subtypes: [],
            },
            {
              id: 'trans-2',
              cardId: 'card-1',
              language: 'fr',
              name: 'Mickey Mouse',
              version: 'Brave Petit Tailleur',
              fullName: 'Mickey Mouse - Brave Petit Tailleur',
              text: 'Texte de capacité',
              flavorText: 'Texte d\'ambiance',
              imageUrl: 'http://example.com/card1-fr.jpg',
              abilities: [],
              keywordAbilities: [],
          subtypes: [],
            },
          ],
        },
      },
      {
        id: 'dc-2',
        deckId: 'deck-1',
        cardId: 'card-2',
        quantity: 4,
        isSideboard: false,
        card: {
          id: 'card-2',
          globalId: 2,
          setCode: '1',
          number: 2,
          variant: null,
          type: CardType.ACTION,
          cost: 1,
          inkwell: false,
          colors: ['Steel'],
          strength: null,
          willpower: null,
          lore: null,
          moveCost: null,
          rarity: CardRarity.UNCOMMON,
          imageUrl: 'http://example.com/card2.jpg',
          imageFoilUrl: null,
    hasNonFoil: true,
    hasFoil: false,
          coreAllowed: true,
          coreBannedSince: null,
          infinityAllowed: true,
          infinityBannedSince: null,
          artists: ['Artist 2'],
          createdAt: new Date('2024-01-01'),
          updatedAt: new Date('2024-01-01'),
          translations: [
            {
              id: 'trans-3',
              cardId: 'card-2',
              language: 'en',
              name: 'Smash',
              version: null,
              fullName: 'Smash',
              text: 'Deal damage',
              flavorText: null,
              imageUrl: 'http://example.com/card2.jpg',
              abilities: [],
              keywordAbilities: [],
          subtypes: [],
            },
            {
              id: 'trans-4',
              cardId: 'card-2',
              language: 'fr',
              name: 'Fracas',
              version: null,
              fullName: 'Fracas',
              text: 'Inflige des dégâts',
              flavorText: null,
              imageUrl: 'http://example.com/card2-fr.jpg',
              abilities: [],
              keywordAbilities: [],
          subtypes: [],
            },
          ],
        },
      },
    ],
  };

  describe('exportDeckAsText', () => {
    it('should export deck as text with English translations by default', () => {
      const result = exportDeckAsText(mockDeck);

      expect(result).toBe('2 Mickey Mouse - Brave Little Tailor\n4 Smash');
    });

    it('should export deck as text with French translations', () => {
      const result = exportDeckAsText(mockDeck, 'fr');

      expect(result).toBe('2 Mickey Mouse - Brave Petit Tailleur\n4 Fracas');
    });

    it('should handle cards without translation in requested language', () => {
      const deckWithMissingTranslation: DeckWithCards = {
        ...mockDeck,
        deckCards: [
          {
            ...mockDeck.deckCards[0],
            card: {
              ...mockDeck.deckCards[0].card,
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
                  abilities: [],
                  keywordAbilities: [],
          subtypes: [],
                },
              ],
            },
          },
        ],
      };

      const result = exportDeckAsText(deckWithMissingTranslation, 'de');

      // Should fall back to first translation (English)
      expect(result).toContain('Mickey Mouse - Brave Little Tailor');
    });

    it('should handle cards with no translations gracefully', () => {
      const deckWithNoTranslations: DeckWithCards = {
        ...mockDeck,
        deckCards: [
          {
            ...mockDeck.deckCards[0],
            card: {
              ...mockDeck.deckCards[0].card,
              translations: [],
            },
          },
        ],
      };

      const result = exportDeckAsText(deckWithNoTranslations);

      expect(result).toBe('2 Unknown Card');
    });

    it('should export only missing cards when exportOnlyMissing is true', () => {
      const collectionStats = {
        deckId: 'deck-1',
        totalRequired: 6,
        totalOwned: 4,
        percentage: 67,
        cards: [
          {
            cardId: 'card-1',
            quantityInDeck: 2,
            quantityOwned: 2,
            foilQuantityOwned: 0,
          },
          {
            cardId: 'card-2',
            quantityInDeck: 4,
            quantityOwned: 2,
            foilQuantityOwned: 0,
          },
        ],
      };

      const result = exportDeckAsText(mockDeck, 'en', collectionStats, true);

      // Should only include card-2 with missing quantity (4 required - 2 owned = 2 missing)
      expect(result).toBe('2 Smash');
    });

    it('should skip fully owned cards when exportOnlyMissing is true', () => {
      const collectionStats = {
        deckId: 'deck-1',
        totalRequired: 6,
        totalOwned: 6,
        percentage: 100,
        cards: [
          {
            cardId: 'card-1',
            quantityInDeck: 2,
            quantityOwned: 2,
            foilQuantityOwned: 0,
          },
          {
            cardId: 'card-2',
            quantityInDeck: 4,
            quantityOwned: 4,
            foilQuantityOwned: 0,
          },
        ],
      };

      const result = exportDeckAsText(mockDeck, 'en', collectionStats, true);

      // Should return empty string as all cards are owned
      expect(result).toBe('');
    });

    it('should export all cards when exportOnlyMissing is false', () => {
      const collectionStats = {
        deckId: 'deck-1',
        totalRequired: 6,
        totalOwned: 4,
        percentage: 67,
        cards: [
          {
            cardId: 'card-1',
            quantityInDeck: 2,
            quantityOwned: 2,
            foilQuantityOwned: 0,
          },
          {
            cardId: 'card-2',
            quantityInDeck: 4,
            quantityOwned: 2,
            foilQuantityOwned: 0,
          },
        ],
      };

      const result = exportDeckAsText(mockDeck, 'en', collectionStats, false);

      // Should include all cards with full quantities
      expect(result).toBe('2 Mickey Mouse - Brave Little Tailor\n4 Smash');
    });

    it('should count foil cards when calculating missing cards', () => {
      const collectionStats = {
        deckId: 'deck-1',
        totalRequired: 6,
        totalOwned: 6,
        percentage: 100,
        cards: [
          {
            cardId: 'card-1',
            quantityInDeck: 2,
            quantityOwned: 1,
            foilQuantityOwned: 1,
          },
          {
            cardId: 'card-2',
            quantityInDeck: 4,
            quantityOwned: 2,
            foilQuantityOwned: 2,
          },
        ],
      };

      const result = exportDeckAsText(mockDeck, 'en', collectionStats, true);

      // Should return empty as foil + regular = total required
      expect(result).toBe('');
    });

    it('should export with adjusted quantities for partially owned cards', () => {
      const collectionStats = {
        deckId: 'deck-1',
        totalRequired: 6,
        totalOwned: 3,
        percentage: 50,
        cards: [
          {
            cardId: 'card-1',
            quantityInDeck: 2,
            quantityOwned: 1,
            foilQuantityOwned: 0,
          },
          {
            cardId: 'card-2',
            quantityInDeck: 4,
            quantityOwned: 2,
            foilQuantityOwned: 0,
          },
        ],
      };

      const result = exportDeckAsText(mockDeck, 'en', collectionStats, true);

      // Should show 1 missing Mickey (2 req - 1 owned) and 2 missing Smash (4 req - 2 owned)
      expect(result).toBe('1 Mickey Mouse - Brave Little Tailor\n2 Smash');
    });
  });

  describe('exportDeckToDreambornFormat', () => {
    it('should export deck in Dreamborn format', () => {
      const result = exportDeckToDreambornFormat(mockDeck);

      expect(result).toBe('Mickey Mouse_Brave Little Tailor$2|Smash$4');
    });

    it('should keep spaces in name and use underscore to separate name from version', () => {
      const result = exportDeckToDreambornFormat(mockDeck);

      // Name keeps spaces, underscore separates name from version
      expect(result).toContain('Mickey Mouse_Brave Little Tailor');
    });

    it('should handle cards without version', () => {
      const result = exportDeckToDreambornFormat(mockDeck);

      expect(result).toContain('Smash$4');
    });

    it('should skip cards without English translation', () => {
      const deckWithoutEnglish: DeckWithCards = {
        ...mockDeck,
        deckCards: [
          {
            ...mockDeck.deckCards[0],
            card: {
              ...mockDeck.deckCards[0].card,
              translations: [
                {
                  id: 'trans-2',
                  cardId: 'card-1',
                  language: 'fr',
                  name: 'Mickey Mouse',
                  version: 'Brave Petit Tailleur',
                  fullName: 'Mickey Mouse - Brave Petit Tailleur',
                  text: 'Texte',
                  flavorText: null,
                  imageUrl: 'http://example.com/card1-fr.jpg',
                  abilities: [],
                  keywordAbilities: [],
          subtypes: [],
                },
              ],
            },
          },
        ],
      };

      const result = exportDeckToDreambornFormat(deckWithoutEnglish);

      // Should not include the card without English translation
      expect(result).not.toContain('Mickey');
    });

    it('should exclude sideboard cards from export', () => {
      const deckWithSideboard: DeckWithCards = {
        ...mockDeck,
        deckCards: [
          ...mockDeck.deckCards,
          {
            id: 'dc-3',
            deckId: 'deck-1',
            cardId: 'card-3',
            quantity: 3,
            isSideboard: true,
            card: {
              id: 'card-3',
              globalId: 3,
              setCode: '1',
              number: 3,
              variant: null,
              type: CardType.CHARACTER,
              cost: 2,
              inkwell: true,
              colors: ['Amber'],
              strength: 1,
              willpower: 2,
              lore: 1,
              moveCost: null,
              rarity: CardRarity.COMMON,
              imageUrl: 'http://example.com/card3.jpg',
              imageFoilUrl: null,
    hasNonFoil: true,
    hasFoil: false,
              coreAllowed: true,
              coreBannedSince: null,
              infinityAllowed: true,
              infinityBannedSince: null,
              artists: ['Artist 3'],
              createdAt: new Date('2024-01-01'),
              updatedAt: new Date('2024-01-01'),
              translations: [
                {
                  id: 'trans-5',
                  cardId: 'card-3',
                  language: 'en',
                  name: 'Donald Duck',
                  version: 'Sideboard Card',
                  fullName: 'Donald Duck - Sideboard Card',
                  text: 'Sideboard ability',
                  flavorText: null,
                  imageUrl: 'http://example.com/card3.jpg',
                  abilities: [],
                  keywordAbilities: [],
          subtypes: [],
                },
              ],
            },
          },
        ],
      };

      const result = exportDeckToDreambornFormat(deckWithSideboard);

      // Should only include main deck cards, not sideboard
      expect(result).toBe('Mickey Mouse_Brave Little Tailor$2|Smash$4');
      expect(result).not.toContain('Donald Duck');
    });
  });

  describe('generateInkTableUrl', () => {
    it('should generate correct Ink Table import URL', () => {
      const result = generateInkTableUrl(mockDeck);

      expect(result).toContain('https://inktable.net/lor/import');
      expect(result).toContain('svc=dreamborn');
      expect(result).toContain('name=Test%20Deck');
      expect(result).toContain('id=');

      // Should contain base64 encoded deck list
      const urlParams = new URL(result).searchParams;
      const base64List = urlParams.get('id');
      expect(base64List).toBeTruthy();

      // Decode and verify it contains the expected format
      const decodedList = atob(base64List!);
      expect(decodedList).toContain('Mickey Mouse');
      expect(decodedList).toContain('Smash');
    });

    it('should URL encode deck name properly', () => {
      const deckWithSpecialChars: DeckWithCards = {
        ...mockDeck,
        name: 'Test & Deck #1',
      };

      const result = generateInkTableUrl(deckWithSpecialChars);

      expect(result).toContain('name=Test%20%26%20Deck%20%231');
    });
  });

  describe('generateLorcanitoUrl', () => {
    it('should generate correct Lorcanito import URL', () => {
      const result = generateLorcanitoUrl(mockDeck);

      expect(result).toContain('https://db.lorcanito.com/decks/import');
      expect(result).toContain('source=LorcaHub');
      expect(result).toContain('name=Test%20Deck');
      expect(result).toContain('list=');

      // Should contain base64 encoded deck list
      const urlParams = new URL(result).searchParams;
      const base64List = urlParams.get('list');
      expect(base64List).toBeTruthy();

      // Decode and verify it contains the expected format
      const decodedList = atob(base64List!);
      expect(decodedList).toContain('Mickey Mouse');
      expect(decodedList).toContain('Smash');
    });
  });

  describe('generateDuelsInkUrl', () => {
    it('should generate correct duels.ink import URL', () => {
      const result = generateDuelsInkUrl(mockDeck);

      expect(result).toContain('https://duels.ink/decks/new');
      expect(result).toContain('import=');

      // Should contain base64 encoded deck list
      const urlParams = new URL(result).searchParams;
      const base64List = urlParams.get('import');
      expect(base64List).toBeTruthy();

      // Decode and verify it contains the expected format with card IDs
      const decodedList = atob(base64List!);
      expect(decodedList).toContain('2 Mickey Mouse - Brave Little Tailor (1-1)');
      expect(decodedList).toContain('4 Smash (1-2)');
    });

    it('should format decklist with SETCODE-NUMBER', () => {
      const result = generateDuelsInkUrl(mockDeck);

      const urlParams = new URL(result).searchParams;
      const base64List = urlParams.get('import');
      const decodedList = atob(base64List!);

      // Each line should be: QUANTITY FULLNAME (SETCODE-NUMBER)
      const lines = decodedList.split('\n');
      expect(lines).toHaveLength(2);
      expect(lines[0]).toBe('2 Mickey Mouse - Brave Little Tailor (1-1)');
      expect(lines[1]).toBe('4 Smash (1-2)');
    });

    it('should exclude sideboard cards', () => {
      const deckWithSideboard: DeckWithCards = {
        ...mockDeck,
        deckCards: [
          ...mockDeck.deckCards,
          {
            id: 'dc-3',
            deckId: 'deck-1',
            cardId: 'card-3',
            quantity: 3,
            isSideboard: true,
            card: {
              id: 'card-3',
              globalId: 3,
              setCode: '2',
              number: 5,
              variant: null,
              type: CardType.CHARACTER,
              cost: 2,
              inkwell: true,
              colors: ['Amber'],
              strength: 1,
              willpower: 2,
              lore: 1,
              moveCost: null,
              rarity: CardRarity.COMMON,
              imageUrl: 'http://example.com/card3.jpg',
              imageFoilUrl: null,
              hasNonFoil: true,
              hasFoil: false,
              coreAllowed: true,
              coreBannedSince: null,
              infinityAllowed: true,
              infinityBannedSince: null,
              artists: ['Artist 3'],
              createdAt: new Date('2024-01-01'),
              updatedAt: new Date('2024-01-01'),
              translations: [
                {
                  id: 'trans-5',
                  cardId: 'card-3',
                  language: 'en',
                  name: 'Donald Duck',
                  version: 'Sideboard Card',
                  fullName: 'Donald Duck - Sideboard Card',
                  text: 'Sideboard ability',
                  flavorText: null,
                  imageUrl: 'http://example.com/card3.jpg',
                  abilities: [],
                  keywordAbilities: [],
                  subtypes: [],
                },
              ],
            },
          },
        ],
      };

      const result = generateDuelsInkUrl(deckWithSideboard);

      const urlParams = new URL(result).searchParams;
      const base64List = urlParams.get('import');
      const decodedList = atob(base64List!);

      expect(decodedList).not.toContain('Donald Duck');
      expect(decodedList.split('\n')).toHaveLength(2);
    });
  });

  describe('exportDeckAsJSON', () => {
    it('should export deck as JSON with all required fields including cardName', () => {
      const result = exportDeckAsJSON(mockDeck);
      const parsed = JSON.parse(result);

      expect(parsed).toEqual({
        name: 'Test Deck',
        colors: ['Amber', 'Steel'],
        archetypes: ['Aggro'],
        description: 'A test deck',
        cards: [
          { cardId: 'card-1', cardName: 'Mickey Mouse - Brave Little Tailor', quantity: 2 },
          { cardId: 'card-2', cardName: 'Smash', quantity: 4 },
        ],
      });
    });

    it('should use French translation when language is fr', () => {
      const result = exportDeckAsJSON(mockDeck, 'fr');
      const parsed = JSON.parse(result);

      expect(parsed.cards[0].cardName).toBe('Mickey Mouse - Brave Petit Tailleur');
      expect(parsed.cards[1].cardName).toBe('Fracas');
    });

    it('should fall back to English when requested language is not available', () => {
      const result = exportDeckAsJSON(mockDeck, 'de');
      const parsed = JSON.parse(result);

      // Should fall back to English
      expect(parsed.cards[0].cardName).toBe('Mickey Mouse - Brave Little Tailor');
    });

    it('should not export format field', () => {
      const result = exportDeckAsJSON(mockDeck);
      const parsed = JSON.parse(result);

      expect(parsed.format).toBeUndefined();
    });

    it('should omit description if undefined', () => {
      const deckWithoutDescription: DeckWithCards = {
        ...mockDeck,
        description: undefined,
      };

      const result = exportDeckAsJSON(deckWithoutDescription);
      const parsed = JSON.parse(result);

      expect(parsed.description).toBeUndefined();
    });

    it('should format JSON with indentation', () => {
      const result = exportDeckAsJSON(mockDeck);

      // Check for pretty printing (indentation)
      expect(result).toContain('\n  ');
    });
  });

  describe('exportDecksAsJSON', () => {
    it('should export multiple decks as JSON array with cardName', () => {
      const deck2: DeckWithCards = {
        ...mockDeck,
        id: 'deck-2',
        name: 'Second Deck',
        colors: ['Ruby'],
        archetypes: ['Control'],
      };

      const result = exportDecksAsJSON([mockDeck, deck2]);
      const parsed = JSON.parse(result);

      expect(Array.isArray(parsed)).toBe(true);
      expect(parsed).toHaveLength(2);
      expect(parsed[0].name).toBe('Test Deck');
      expect(parsed[0].cards[0].cardName).toBe('Mickey Mouse - Brave Little Tailor');
      expect(parsed[1].name).toBe('Second Deck');
    });

    it('should export empty array for no decks', () => {
      const result = exportDecksAsJSON([]);
      const parsed = JSON.parse(result);

      expect(parsed).toEqual([]);
    });
  });

  describe('downloadJSON', () => {
    let createElementSpy: any;
    let clickSpy: any;
    let revokeObjectURLSpy: any;
    let createObjectURLSpy: any;

    beforeEach(() => {
      // Mock URL methods if they don't exist
      if (!globalThis.URL.createObjectURL) {
        globalThis.URL.createObjectURL = vi.fn();
      }
      if (!globalThis.URL.revokeObjectURL) {
        globalThis.URL.revokeObjectURL = vi.fn();
      }

      clickSpy = vi.fn();
      createElementSpy = vi.spyOn(document, 'createElement').mockReturnValue({
        click: clickSpy,
        href: '',
        download: '',
      } as any);
      createObjectURLSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-url');
      revokeObjectURLSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('should create and download JSON file', () => {
      const content = '{"test": "data"}';
      const filename = 'test.json';

      downloadJSON(content, filename);

      expect(createElementSpy).toHaveBeenCalledWith('a');
      expect(createObjectURLSpy).toHaveBeenCalled();
      expect(clickSpy).toHaveBeenCalled();
      expect(revokeObjectURLSpy).toHaveBeenCalledWith('blob:mock-url');
    });

    it('should set correct download filename', () => {
      const mockLink = { click: vi.fn(), href: '', download: '' };
      createElementSpy.mockReturnValue(mockLink);

      downloadJSON('{"test": "data"}', 'my-deck.json');

      expect(mockLink.download).toBe('my-deck.json');
    });
  });

  describe('copyToClipboard', () => {
    beforeEach(() => {
      // Mock the clipboard API
      Object.assign(navigator, {
        clipboard: {
          writeText: vi.fn(),
        },
      });
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('should copy text to clipboard and return true on success', async () => {
      vi.mocked(navigator.clipboard.writeText).mockResolvedValue(undefined);

      const result = await copyToClipboard('test text');

      expect(navigator.clipboard.writeText).toHaveBeenCalledWith('test text');
      expect(result).toBe(true);
    });

    it('should return false on clipboard error', async () => {
      vi.mocked(navigator.clipboard.writeText).mockRejectedValue(new Error('Permission denied'));
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const result = await copyToClipboard('test text');

      expect(result).toBe(false);
      expect(consoleErrorSpy).toHaveBeenCalled();
      consoleErrorSpy.mockRestore();
    });

    it('should handle empty string', async () => {
      vi.mocked(navigator.clipboard.writeText).mockResolvedValue(undefined);

      const result = await copyToClipboard('');

      expect(navigator.clipboard.writeText).toHaveBeenCalledWith('');
      expect(result).toBe(true);
    });
  });
});
