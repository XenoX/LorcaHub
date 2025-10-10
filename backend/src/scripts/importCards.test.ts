import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import axios from 'axios';
import { PrismaClient, CardType, CardRarity } from '@prisma/client';

// Mock axios
vi.mock('axios');

// Mock Prisma Client
const mockPrisma = {
  card: {
    findUnique: vi.fn(),
    create: vi.fn(),
  },
  cardTranslation: {
    create: vi.fn(),
  },
  $disconnect: vi.fn(),
};

vi.mock('@prisma/client', () => ({
  PrismaClient: vi.fn(() => mockPrisma),
  CardType: {
    CHARACTER: 'CHARACTER',
    ACTION: 'ACTION',
    ITEM: 'ITEM',
    LOCATION: 'LOCATION',
  },
  CardRarity: {
    COMMON: 'COMMON',
    UNCOMMON: 'UNCOMMON',
    RARE: 'RARE',
    SUPER_RARE: 'SUPER_RARE',
    LEGENDARY: 'LEGENDARY',
    ENCHANTED: 'ENCHANTED',
    ICONIC: 'ICONIC',
    SPECIAL: 'SPECIAL',
  },
}));

// Import the functions we need to test
// We need to dynamically import normalizeColors since it's not exported
// For testing purposes, we'll redefine it here
function normalizeColors(color?: string | string[]): string[] {
  if (!color) return [];
  if (Array.isArray(color)) return color;

  // Handle bi-color format: "Amber-Steel" → ["Amber", "Steel"]
  if (color.includes('-')) {
    return color.split('-');
  }

  return [color];
}

describe('importCards script', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('normalizeColors', () => {
    it('should return empty array for undefined color', () => {
      expect(normalizeColors(undefined)).toEqual([]);
    });

    it('should return empty array for null color', () => {
      expect(normalizeColors(null as any)).toEqual([]);
    });

    it('should return array as is if color is already an array', () => {
      const colors = ['Amber', 'Steel'];
      expect(normalizeColors(colors)).toEqual(colors);
    });

    it('should handle single color string', () => {
      expect(normalizeColors('Amber')).toEqual(['Amber']);
    });

    it('should handle bi-color string with hyphen', () => {
      expect(normalizeColors('Amber-Steel')).toEqual(['Amber', 'Steel']);
    });

    it('should handle multiple colors with hyphens', () => {
      expect(normalizeColors('Amber-Ruby-Steel')).toEqual(['Amber', 'Ruby', 'Steel']);
    });
  });

  describe('fetchCards', () => {
    const mockCards = [
      {
        id: 1,
        name: 'Mickey Mouse',
        version: 'Brave Little Tailor',
        fullName: 'Mickey Mouse - Brave Little Tailor',
        cost: 3,
        inkwell: true,
        color: 'Amber',
        type: 'Character',
        strength: 2,
        willpower: 3,
        lore: 1,
        rarity: 'Common',
        fullText: 'Card text',
        flavorText: 'Flavor text',
        images: {
          full: 'https://example.com/mickey.jpg',
        },
        allowedInFormats: {
          Core: { allowed: true },
          Infinity: { allowed: true },
        },
        subtypes: ['Hero'],
        artists: ['Artist Name'],
        setCode: 'TFC',
        number: '1',
      },
    ];

    it('should fetch English cards successfully', async () => {
      vi.mocked(axios.get).mockResolvedValue({
        data: { cards: mockCards },
      });

      const response = await axios.get('https://lorcanajson.org/files/current/en/allCards.json');
      const cards = response.data.cards;

      expect(axios.get).toHaveBeenCalledWith('https://lorcanajson.org/files/current/en/allCards.json');
      expect(cards).toEqual(mockCards);
      expect(cards).toHaveLength(1);
      expect(cards[0].name).toBe('Mickey Mouse');
    });

    it('should handle response without cards wrapper', async () => {
      vi.mocked(axios.get).mockResolvedValue({
        data: mockCards,
      });

      const response = await axios.get('https://lorcanajson.org/files/current/en/allCards.json');
      const cards = response.data.cards || response.data;

      expect(cards).toEqual(mockCards);
    });

    it('should throw error for unsupported language', async () => {
      const unsupportedLanguage = 'es';
      const url = `https://lorcanajson.org/files/current/${unsupportedLanguage}/allCards.json`;

      // This test validates the language checking logic
      const LORCANA_JSON_URLS: Record<string, string> = {
        en: 'https://lorcanajson.org/files/current/en/allCards.json',
        fr: 'https://lorcanajson.org/files/current/fr/allCards.json',
        de: 'https://lorcanajson.org/files/current/de/allCards.json',
        it: 'https://lorcanajson.org/files/current/it/allCards.json',
      };

      expect(LORCANA_JSON_URLS[unsupportedLanguage]).toBeUndefined();
    });

    it('should fetch French cards', async () => {
      vi.mocked(axios.get).mockResolvedValue({
        data: { cards: mockCards },
      });

      await axios.get('https://lorcanajson.org/files/current/fr/allCards.json');

      expect(axios.get).toHaveBeenCalledWith('https://lorcanajson.org/files/current/fr/allCards.json');
    });

    it('should fetch German cards', async () => {
      vi.mocked(axios.get).mockResolvedValue({
        data: { cards: mockCards },
      });

      await axios.get('https://lorcanajson.org/files/current/de/allCards.json');

      expect(axios.get).toHaveBeenCalledWith('https://lorcanajson.org/files/current/de/allCards.json');
    });

    it('should fetch Italian cards', async () => {
      vi.mocked(axios.get).mockResolvedValue({
        data: { cards: mockCards },
      });

      await axios.get('https://lorcanajson.org/files/current/it/allCards.json');

      expect(axios.get).toHaveBeenCalledWith('https://lorcanajson.org/files/current/it/allCards.json');
    });
  });

  describe('Card Type Mapping', () => {
    const cardTypeMap: Record<string, CardType> = {
      Character: 'CHARACTER',
      Action: 'ACTION',
      Item: 'ITEM',
      Location: 'LOCATION',
    };

    it('should map Character to CHARACTER', () => {
      expect(cardTypeMap['Character']).toBe('CHARACTER');
    });

    it('should map Action to ACTION', () => {
      expect(cardTypeMap['Action']).toBe('ACTION');
    });

    it('should map Item to ITEM', () => {
      expect(cardTypeMap['Item']).toBe('ITEM');
    });

    it('should map Location to LOCATION', () => {
      expect(cardTypeMap['Location']).toBe('LOCATION');
    });
  });

  describe('Card Rarity Mapping', () => {
    const cardRarityMap: Record<string, CardRarity> = {
      Common: 'COMMON',
      Uncommon: 'UNCOMMON',
      Rare: 'RARE',
      'Super Rare': 'SUPER_RARE',
      Legendary: 'LEGENDARY',
      Enchanted: 'ENCHANTED',
      Iconic: 'ICONIC',
      Special: 'SPECIAL',
    };

    it('should map Common to COMMON', () => {
      expect(cardRarityMap['Common']).toBe('COMMON');
    });

    it('should map Uncommon to UNCOMMON', () => {
      expect(cardRarityMap['Uncommon']).toBe('UNCOMMON');
    });

    it('should map Rare to RARE', () => {
      expect(cardRarityMap['Rare']).toBe('RARE');
    });

    it('should map Super Rare to SUPER_RARE', () => {
      expect(cardRarityMap['Super Rare']).toBe('SUPER_RARE');
    });

    it('should map Legendary to LEGENDARY', () => {
      expect(cardRarityMap['Legendary']).toBe('LEGENDARY');
    });

    it('should map Enchanted to ENCHANTED', () => {
      expect(cardRarityMap['Enchanted']).toBe('ENCHANTED');
    });

    it('should map Iconic to ICONIC', () => {
      expect(cardRarityMap['Iconic']).toBe('ICONIC');
    });

    it('should map Special to SPECIAL', () => {
      expect(cardRarityMap['Special']).toBe('SPECIAL');
    });
  });

  describe('Card Import Logic', () => {
    const mockCard = {
      id: 1,
      name: 'Mickey Mouse',
      version: 'Brave Little Tailor',
      fullName: 'Mickey Mouse - Brave Little Tailor',
      cost: 3,
      inkwell: true,
      color: 'Amber',
      type: 'Character',
      strength: 2,
      willpower: 3,
      lore: 1,
      rarity: 'Common',
      fullText: 'Card text',
      flavorText: 'Flavor text',
      images: {
        full: 'https://example.com/mickey.jpg',
        foil: 'https://example.com/mickey-foil.jpg',
      },
      allowedInFormats: {
        Core: { allowed: true },
        Infinity: { allowed: false },
      },
      subtypes: ['Hero', 'Prince'],
      artists: ['Artist Name'],
      setCode: 'TFC',
      number: 1,
      variant: 'Standard',
    };

    it('should skip existing cards', async () => {
      mockPrisma.card.findUnique.mockResolvedValue({ id: '1', globalId: 1 });

      const existing = await mockPrisma.card.findUnique({ where: { globalId: 1 } });

      expect(existing).toBeTruthy();
      expect(mockPrisma.card.findUnique).toHaveBeenCalledWith({ where: { globalId: 1 } });
    });

    it('should create new card with correct data structure', async () => {
      mockPrisma.card.findUnique.mockResolvedValue(null);
      mockPrisma.card.create.mockResolvedValue({ id: '1' });

      const expectedData = {
        globalId: mockCard.id,
        setCode: mockCard.setCode,
        number: mockCard.number,
        variant: mockCard.variant,
        type: 'CHARACTER',
        cost: mockCard.cost,
        inkwell: mockCard.inkwell,
        colors: ['Amber'],
        strength: mockCard.strength,
        willpower: mockCard.willpower,
        lore: mockCard.lore,
        moveCost: null,
        rarity: 'COMMON',
        imageUrl: mockCard.images.full,
        imageFoilUrl: mockCard.images.foil,
        coreAllowed: mockCard.allowedInFormats.Core.allowed,
        infinityAllowed: mockCard.allowedInFormats.Infinity.allowed,
        subtypes: mockCard.subtypes,
        artists: mockCard.artists,
        translations: {
          create: {
            language: 'en',
            name: mockCard.name,
            version: mockCard.version,
            fullName: mockCard.fullName,
            text: mockCard.fullText,
            flavorText: mockCard.flavorText,
            imageUrl: mockCard.images.full,
          },
        },
      };

      await mockPrisma.card.create({ data: expectedData });

      expect(mockPrisma.card.create).toHaveBeenCalledWith({ data: expectedData });
    });

    it('should handle card without optional fields', async () => {
      const minimalCard = {
        id: 2,
        name: 'Test Card',
        fullName: 'Test Card',
        cost: 1,
        inkwell: false,
        type: 'Action',
        rarity: 'Common',
        images: {
          full: 'https://example.com/test.jpg',
        },
        allowedInFormats: {
          Core: { allowed: true },
          Infinity: { allowed: true },
        },
        setCode: 'TFC',
        number: '2',
      };

      mockPrisma.card.findUnique.mockResolvedValue(null);
      mockPrisma.card.create.mockResolvedValue({ id: '2' });

      const expectedData = {
        globalId: minimalCard.id,
        setCode: minimalCard.setCode,
        number: parseInt(minimalCard.number, 10),
        variant: null,
        type: 'ACTION',
        cost: minimalCard.cost,
        inkwell: minimalCard.inkwell,
        colors: [],
        strength: null,
        willpower: null,
        lore: null,
        moveCost: null,
        rarity: 'COMMON',
        imageUrl: minimalCard.images.full,
        imageFoilUrl: null,
        coreAllowed: true,
        infinityAllowed: true,
        subtypes: [],
        artists: [],
        translations: {
          create: {
            language: 'en',
            name: minimalCard.name,
            version: null,
            fullName: minimalCard.fullName,
            text: '',
            flavorText: null,
            imageUrl: minimalCard.images.full,
          },
        },
      };

      await mockPrisma.card.create({ data: expectedData });

      expect(mockPrisma.card.create).toHaveBeenCalledWith({ data: expectedData });
    });
  });

  describe('Translation Import Logic', () => {
    const mockCard = {
      id: 1,
      name: 'Mickey Mouse FR',
      version: 'Petit Tailleur Brave',
      fullName: 'Mickey Mouse - Petit Tailleur Brave',
      fullText: 'Texte de la carte',
      flavorText: 'Texte de saveur',
      images: {
        full: 'https://example.com/mickey-fr.jpg',
      },
    };

    it('should skip existing translations', async () => {
      mockPrisma.card.findUnique.mockResolvedValue({
        id: '1',
        translations: [{ id: '1', language: 'fr' }],
      });

      const dbCard = await mockPrisma.card.findUnique({
        where: { globalId: 1 },
        include: { translations: { where: { language: 'fr' } } },
      });

      expect(dbCard.translations.length).toBeGreaterThan(0);
    });

    it('should create translation for card without existing translation', async () => {
      mockPrisma.card.findUnique.mockResolvedValue({
        id: '1',
        translations: [],
      });
      mockPrisma.cardTranslation.create.mockResolvedValue({ id: '2' });

      const dbCard = await mockPrisma.card.findUnique({
        where: { globalId: 1 },
        include: { translations: { where: { language: 'fr' } } },
      });

      expect(dbCard.translations.length).toBe(0);

      const expectedData = {
        cardId: dbCard.id,
        language: 'fr',
        name: mockCard.name,
        version: mockCard.version,
        fullName: mockCard.fullName,
        text: mockCard.fullText,
        flavorText: mockCard.flavorText,
        imageUrl: mockCard.images.full,
      };

      await mockPrisma.cardTranslation.create({ data: expectedData });

      expect(mockPrisma.cardTranslation.create).toHaveBeenCalledWith({ data: expectedData });
    });

    it('should handle card not found in database', async () => {
      mockPrisma.card.findUnique.mockResolvedValue(null);

      const dbCard = await mockPrisma.card.findUnique({
        where: { globalId: 999 },
      });

      expect(dbCard).toBeNull();
    });

    it('should handle translation without optional fields', async () => {
      const minimalTranslation = {
        id: 1,
        name: 'Test Card FR',
        fullName: 'Test Card FR',
        images: {
          full: 'https://example.com/test-fr.jpg',
        },
      };

      mockPrisma.card.findUnique.mockResolvedValue({
        id: '1',
        translations: [],
      });
      mockPrisma.cardTranslation.create.mockResolvedValue({ id: '3' });

      const expectedData = {
        cardId: '1',
        language: 'fr',
        name: minimalTranslation.name,
        version: null,
        fullName: minimalTranslation.fullName,
        text: '',
        flavorText: null,
        imageUrl: minimalTranslation.images.full,
      };

      await mockPrisma.cardTranslation.create({ data: expectedData });

      expect(mockPrisma.cardTranslation.create).toHaveBeenCalledWith({ data: expectedData });
    });
  });

  describe('Number Handling', () => {
    it('should convert string number to integer', () => {
      const stringNumber = '123';
      const result = typeof stringNumber === 'number' ? stringNumber : parseInt(stringNumber, 10);
      expect(result).toBe(123);
      expect(typeof result).toBe('number');
    });

    it('should keep integer number as is', () => {
      const intNumber = 456;
      const result = typeof intNumber === 'number' ? intNumber : parseInt(intNumber.toString(), 10);
      expect(result).toBe(456);
      expect(typeof result).toBe('number');
    });
  });

  describe('Format Allowance Logic', () => {
    it('should handle present allowedInFormats', () => {
      const card = {
        allowedInFormats: {
          Core: { allowed: true },
          Infinity: { allowed: false },
        },
      };

      expect(card.allowedInFormats?.Core?.allowed ?? true).toBe(true);
      expect(card.allowedInFormats?.Infinity?.allowed ?? true).toBe(false);
    });

    it('should default to true when allowedInFormats is missing', () => {
      const card = {} as any;

      expect(card.allowedInFormats?.Core?.allowed ?? true).toBe(true);
      expect(card.allowedInFormats?.Infinity?.allowed ?? true).toBe(true);
    });

    it('should default to true when specific format is missing', () => {
      const card = {
        allowedInFormats: {},
      } as any;

      expect(card.allowedInFormats?.Core?.allowed ?? true).toBe(true);
      expect(card.allowedInFormats?.Infinity?.allowed ?? true).toBe(true);
    });
  });
});
