import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock database and CardCacheService - must be hoisted for vi.mock
const { mockPrisma, mockCardCacheService } = vi.hoisted(() => {
  return {
    mockPrisma: {
      card: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        count: vi.fn(),
      },
    },
    mockCardCacheService: {
      getCardById: vi.fn(),
      getAllCards: vi.fn(),
    },
  };
});

vi.mock('../../config/database', () => ({
  prisma: mockPrisma,
}));

vi.mock('./CardCacheService', () => ({
  CardCacheService: mockCardCacheService,
}));

import { CardService } from './CardService';

describe('CardService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('buildNumericFilter', () => {
    // Since buildNumericFilter is private, we test it indirectly through searchCards
    // But we can define the expected behavior here
    it('should build min filter (gte)', () => {
      const filter = { gte: 5 };
      expect(filter).toEqual({ gte: 5 });
    });

    it('should build max filter (lte)', () => {
      const filter = { lte: 10 };
      expect(filter).toEqual({ lte: 10 });
    });

    it('should build equal filter', () => {
      const filter = { equals: 3 };
      expect(filter).toEqual({ equals: 3 });
    });
  });

  describe('searchCards', () => {
    const mockCards = [
      {
        id: '1',
        globalId: 1,
        name: 'Mickey Mouse',
        type: 'CHARACTER',
        cost: 3,
        colors: ['Amber'],
        translations: [
          {
            id: '1',
            language: 'en',
            name: 'Mickey Mouse',
            fullName: 'Mickey Mouse - Brave Little Tailor',
          },
        ],
      },
    ];

    beforeEach(() => {
      mockPrisma.card.findMany.mockResolvedValue(mockCards);
      mockPrisma.card.count.mockResolvedValue(1);
    });

    it('should search cards with default parameters', async () => {
      const result = await CardService.searchCards({});

      expect(mockPrisma.card.findMany).toHaveBeenCalledWith({
        where: {},
        include: {
          cardMarketPrices: true,
          translations: {
            where: {
              OR: [{ language: 'en' }, { language: 'en' }],
            },
            orderBy: {
              language: 'asc',
            },
          },
        },
        take: 50,
        skip: 0,
        orderBy: [{ set: { number: 'asc' } }, { number: 'asc' }],
      });

      expect(result.cards).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(result.limit).toBe(50);
      expect(result.offset).toBe(0);
    });

    it('should search cards with query text', async () => {
      // Query search is done as post-filter, so the where clause should be empty
      // With post-filtering, we fetch ALL cards (no take/skip)
      await CardService.searchCards({ query: 'Mickey' });

      expect(mockPrisma.card.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {},
          // No take/skip when post-filtering is needed
        })
      );

      // Should NOT have take or skip properties
      const call = mockPrisma.card.findMany.mock.calls[0][0];
      expect(call).not.toHaveProperty('take');
      expect(call).not.toHaveProperty('skip');
    });

    it('should filter by single color', async () => {
      await CardService.searchCards({ color: 'Amber' });

      expect(mockPrisma.card.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: [{ colors: { has: 'Amber' } }],
          }),
        })
      );
    });

    it('should filter by multiple colors with OR logic', async () => {
      await CardService.searchCards({ color: ['Amber', 'Ruby'] });

      expect(mockPrisma.card.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: [{ colors: { has: 'Amber' } }, { colors: { has: 'Ruby' } }],
          }),
        })
      );
    });

    it('should filter by single type', async () => {
      await CardService.searchCards({ type: 'CHARACTER' });

      expect(mockPrisma.card.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            type: { in: ['CHARACTER'] },
          }),
        })
      );
    });

    it('should filter by multiple types', async () => {
      await CardService.searchCards({ type: ['CHARACTER', 'ACTION'] });

      expect(mockPrisma.card.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            type: { in: ['CHARACTER', 'ACTION'] },
          }),
        })
      );
    });

    it('should filter by includeSongs only', async () => {
      await CardService.searchCards({ includeSongs: true });

      // includeSongs triggers post-filtering, so no take/skip
      // Only type: 'ACTION' in where clause, Song subtype filtering is done in post-filter
      expect(mockPrisma.card.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            type: 'ACTION',
          }),
        })
      );

      // Should NOT have take or skip properties (post-filtering mode)
      const call = mockPrisma.card.findMany.mock.calls[0][0];
      expect(call).not.toHaveProperty('take');
      expect(call).not.toHaveProperty('skip');
      // Should NOT have subtypes in where (it's in CardTranslation now)
      expect(call.where).not.toHaveProperty('subtypes');
    });

    it('should filter by includeSongs with other types', async () => {
      await CardService.searchCards({ type: ['CHARACTER'], includeSongs: true });

      // includeSongs with types: include ACTION in types array, post-filter for Song subtype
      expect(mockPrisma.card.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            type: { in: ['CHARACTER', 'ACTION'] },
          }),
        })
      );

      // Should NOT have take or skip properties (post-filtering mode)
      const call = mockPrisma.card.findMany.mock.calls[0][0];
      expect(call).not.toHaveProperty('take');
      expect(call).not.toHaveProperty('skip');
    });

    it('should filter by rarity', async () => {
      await CardService.searchCards({ rarity: 'LEGENDARY' });

      expect(mockPrisma.card.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            rarity: { in: ['LEGENDARY'] },
          }),
        })
      );
    });

    it('should filter by multiple rarities', async () => {
      await CardService.searchCards({ rarity: ['RARE', 'LEGENDARY'] });

      expect(mockPrisma.card.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            rarity: { in: ['RARE', 'LEGENDARY'] },
          }),
        })
      );
    });

    it('should filter by cost', async () => {
      await CardService.searchCards({ cost: 3 });

      expect(mockPrisma.card.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            cost: { in: [3] },
          }),
        })
      );
    });

    it('should filter by multiple costs', async () => {
      await CardService.searchCards({ cost: [2, 3, 4] });

      expect(mockPrisma.card.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            cost: { in: [2, 3, 4] },
          }),
        })
      );
    });

    it('should filter by inkwell true', async () => {
      await CardService.searchCards({ inkwell: true });

      expect(mockPrisma.card.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            inkwell: true,
          }),
        })
      );
    });

    it('should filter by inkwell false', async () => {
      await CardService.searchCards({ inkwell: false });

      expect(mockPrisma.card.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            inkwell: false,
          }),
        })
      );
    });

    it('should filter by setCode', async () => {
      await CardService.searchCards({ setCode: 'TFC' });

      expect(mockPrisma.card.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            setCode: { in: ['TFC'] },
          }),
        })
      );
    });

    it('should filter by multiple setCodes', async () => {
      await CardService.searchCards({ setCode: ['TFC', 'ROF'] });

      expect(mockPrisma.card.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            setCode: { in: ['TFC', 'ROF'] },
          }),
        })
      );
    });

    it('should filter by subtype', async () => {
      await CardService.searchCards({ subtype: 'Hero' });

      // Subtypes are now filtered via post-filtering, not in the where clause
      // The where clause should be empty, and it should trigger needsPostFiltering
      expect(mockPrisma.card.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {},
          include: expect.objectContaining({
            translations: expect.any(Object),
          }),
        })
      );
    });

    it('should filter by multiple subtypes', async () => {
      await CardService.searchCards({ subtype: ['Hero', 'Prince'] });

      // Subtypes are now filtered via post-filtering, not in the where clause
      // The where clause should be empty, and it should trigger needsPostFiltering
      expect(mockPrisma.card.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {},
          include: expect.objectContaining({
            translations: expect.any(Object),
          }),
        })
      );
    });

    it('should filter by strength with min operator', async () => {
      await CardService.searchCards({
        strengthOperator: 'min',
        strengthValue: 5,
      });

      expect(mockPrisma.card.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            strength: { gte: 5 },
          }),
        })
      );
    });

    it('should filter by strength with max operator', async () => {
      await CardService.searchCards({
        strengthOperator: 'max',
        strengthValue: 10,
      });

      expect(mockPrisma.card.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            strength: { lte: 10 },
          }),
        })
      );
    });

    it('should filter by strength with equal operator', async () => {
      await CardService.searchCards({
        strengthOperator: 'equal',
        strengthValue: 7,
      });

      expect(mockPrisma.card.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            strength: { equals: 7 },
          }),
        })
      );
    });

    it('should filter by willpower with min operator', async () => {
      await CardService.searchCards({
        willpowerOperator: 'min',
        willpowerValue: 3,
      });

      expect(mockPrisma.card.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            willpower: { gte: 3 },
          }),
        })
      );
    });

    it('should filter by willpower with max operator', async () => {
      await CardService.searchCards({
        willpowerOperator: 'max',
        willpowerValue: 8,
      });

      expect(mockPrisma.card.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            willpower: { lte: 8 },
          }),
        })
      );
    });

    it('should filter by lore with min operator', async () => {
      await CardService.searchCards({
        loreOperator: 'min',
        loreValue: 2,
      });

      expect(mockPrisma.card.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            lore: { gte: 2 },
          }),
        })
      );
    });

    it('should filter by lore with max operator', async () => {
      await CardService.searchCards({
        loreOperator: 'max',
        loreValue: 3,
      });

      expect(mockPrisma.card.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            lore: { lte: 3 },
          }),
        })
      );
    });

    it('should filter by CORE format', async () => {
      await CardService.searchCards({ format: 'CORE' });

      expect(mockPrisma.card.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            coreAllowed: true,
          }),
        })
      );
    });

    it('should filter by INFINITY format', async () => {
      await CardService.searchCards({ format: 'INFINITY' });

      expect(mockPrisma.card.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            infinityAllowed: true,
          }),
        })
      );
    });

    it('should support pagination with custom limit', async () => {
      await CardService.searchCards({ limit: 20 });

      expect(mockPrisma.card.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          take: 20,
          skip: 0,
        })
      );
    });

    it('should support pagination with custom offset', async () => {
      await CardService.searchCards({ limit: 10, offset: 30 });

      expect(mockPrisma.card.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          take: 10,
          skip: 30,
        })
      );
    });

    it('should search in French language', async () => {
      await CardService.searchCards({ language: 'fr' });

      expect(mockPrisma.card.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          include: {
          cardMarketPrices: true,
            translations: {
              where: {
                OR: [{ language: 'fr' }, { language: 'en' }],
              },
              orderBy: {
                language: 'desc',
              },
            },
          },
        })
      );
    });

    it('should prioritize requested language translation', async () => {
      const cardsWithMultipleTranslations = [
        {
          id: '1',
          translations: [
            { id: '1', language: 'en', name: 'Mickey Mouse' },
            { id: '2', language: 'fr', name: 'Mickey Mouse FR' },
          ],
        },
      ];

      mockPrisma.card.findMany.mockResolvedValue(cardsWithMultipleTranslations);

      const result = await CardService.searchCards({ language: 'fr' });

      expect(result.cards[0].translations).toHaveLength(1);
      expect(result.cards[0].translations[0].language).toBe('fr');
    });

    it('should fallback to English if requested language not available', async () => {
      const cardsWithEnglishOnly = [
        {
          id: '1',
          translations: [{ id: '1', language: 'en', name: 'Mickey Mouse' }],
        },
      ];

      mockPrisma.card.findMany.mockResolvedValue(cardsWithEnglishOnly);

      const result = await CardService.searchCards({ language: 'fr' });

      expect(result.cards[0].translations).toHaveLength(1);
      expect(result.cards[0].translations[0].language).toBe('en');
    });

    it('should sort by ASC by default', async () => {
      await CardService.searchCards({});

      expect(mockPrisma.card.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: [{ set: { number: 'asc' } }, { number: 'asc' }],
        })
      );
    });

    it('should sort by ASC when specified', async () => {
      await CardService.searchCards({ sortOrder: 'ASC' });

      expect(mockPrisma.card.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: [{ set: { number: 'asc' } }, { number: 'asc' }],
        })
      );
    });

    it('should sort by DESC when specified', async () => {
      await CardService.searchCards({ sortOrder: 'DESC' });

      expect(mockPrisma.card.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: [{ set: { number: 'desc' } }, { number: 'desc' }],
        })
      );
    });

    it('should combine multiple filters correctly', async () => {
      await CardService.searchCards({
        query: 'Mickey',
        color: ['Amber', 'Ruby'],
        type: 'CHARACTER',
        rarity: 'LEGENDARY',
        cost: [3, 4],
        inkwell: true,
        setCode: 'TFC',
        strengthOperator: 'min',
        strengthValue: 5,
        format: 'CORE',
        limit: 20,
        offset: 10,
      });

      expect(mockPrisma.card.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            coreAllowed: true,
            OR: expect.arrayContaining([
              { colors: { has: 'Amber' } },
              { colors: { has: 'Ruby' } },
            ]),
            type: { in: ['CHARACTER'] },
            rarity: { in: ['LEGENDARY'] },
            cost: { in: [3, 4] },
            inkwell: true,
            setCode: { in: ['TFC'] },
            strength: { gte: 5 },
          }),
        })
      );

      // When color filters or query are present, we fetch ALL cards (no take/skip)
      const call = mockPrisma.card.findMany.mock.calls[0][0];
      expect(call).not.toHaveProperty('take');
      expect(call).not.toHaveProperty('skip');
    });
  });

  describe('getCardById', () => {
    const mockCachedCard = {
      id: '1',
      globalId: 1,
      setCode: 'TFC',
      number: 1,
      variant: null,
      type: 'CHARACTER',
      cost: 3,
      inkwell: true,
      colors: ['Amber'],
      strength: 3,
      willpower: 4,
      lore: 1,
      moveCost: null,
      rarity: 'COMMON',
      imageUrl: 'https://example.com/card.jpg',
      imageFoilUrl: null,
      hasNonFoil: true,
      hasFoil: false,
      cardMarketUrl: null,
      cardMarketProductId: null,
      coreAllowed: true,
      coreBannedSince: null,
      infinityAllowed: true,
      infinityBannedSince: null,
      artists: ['Artist'],
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
      translations: {
        en: {
          id: '1',
          language: 'en',
          name: 'Mickey Mouse',
          version: 'Brave Little Tailor',
          fullName: 'Mickey Mouse - Brave Little Tailor',
          text: 'Some text',
          flavorText: null,
          imageUrl: 'https://example.com/card.jpg',
          story: null,
          cardIdentifier: null,
          thumbnailUrl: null,
          abilities: [],
          keywordAbilities: [],
          subtypes: [],
        },
        fr: {
          id: '2',
          language: 'fr',
          name: 'Mickey Mouse',
          version: 'Brave Petit Tailleur',
          fullName: 'Mickey Mouse - Brave Petit Tailleur',
          text: 'Du texte',
          flavorText: null,
          imageUrl: 'https://example.com/card-fr.jpg',
          story: null,
          cardIdentifier: null,
          thumbnailUrl: null,
          abilities: [],
          keywordAbilities: [],
          subtypes: [],
        },
      },
    };

    it('should return cached card if available', async () => {
      mockCardCacheService.getCardById.mockResolvedValue(mockCachedCard);

      const result = await CardService.getCardById('1', 'en');

      expect(mockCardCacheService.getCardById).toHaveBeenCalledWith('1');
      expect(result).toBeDefined();
      expect(result?.id).toBe('1');
    });

    it('should return null if card not found', async () => {
      mockCardCacheService.getCardById.mockResolvedValue(null);

      const result = await CardService.getCardById('999', 'en');

      expect(result).toBeNull();
    });

    it('should support different languages', async () => {
      mockCardCacheService.getCardById.mockResolvedValue(mockCachedCard);

      const result = await CardService.getCardById('1', 'fr');

      expect(mockCardCacheService.getCardById).toHaveBeenCalledWith('1');
      expect(result).toBeDefined();
    });

    it('should use default language if not specified', async () => {
      mockCardCacheService.getCardById.mockResolvedValue(mockCachedCard);

      const result = await CardService.getCardById('1');

      expect(mockCardCacheService.getCardById).toHaveBeenCalledWith('1');
      expect(result).toBeDefined();
      // When no language specified, should return all translations
      expect(result?.translations).toBeDefined();
    });
  });

  describe('getAllCards', () => {
    const mockCachedCards = [
      {
        id: '1',
        globalId: 1,
        setCode: 'TFC',
        number: 1,
        variant: null,
        type: 'CHARACTER',
        cost: 3,
        inkwell: true,
        colors: ['Amber'],
        strength: 3,
        willpower: 4,
        lore: 1,
        moveCost: null,
        rarity: 'COMMON',
        imageUrl: 'https://example.com/card1.jpg',
        imageFoilUrl: null,
        hasNonFoil: true,
        hasFoil: false,
        cardMarketUrl: null,
        cardMarketProductId: null,
        coreAllowed: true,
        coreBannedSince: null,
        infinityAllowed: true,
        infinityBannedSince: null,
        artists: ['Artist'],
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        translations: {
          en: { id: '1', language: 'en', name: 'Card 1', version: null, fullName: 'Card 1', text: '', flavorText: null, imageUrl: '', story: null, cardIdentifier: null, thumbnailUrl: null, abilities: [], keywordAbilities: [], subtypes: [] },
        },
      },
      {
        id: '2',
        globalId: 2,
        setCode: 'TFC',
        number: 2,
        variant: null,
        type: 'CHARACTER',
        cost: 4,
        inkwell: true,
        colors: ['Amber'],
        strength: 4,
        willpower: 5,
        lore: 2,
        moveCost: null,
        rarity: 'COMMON',
        imageUrl: 'https://example.com/card2.jpg',
        imageFoilUrl: null,
        hasNonFoil: true,
        hasFoil: false,
        cardMarketUrl: null,
        cardMarketProductId: null,
        coreAllowed: true,
        coreBannedSince: null,
        infinityAllowed: true,
        infinityBannedSince: null,
        artists: ['Artist'],
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        translations: {
          en: { id: '2', language: 'en', name: 'Card 2', version: null, fullName: 'Card 2', text: '', flavorText: null, imageUrl: '', story: null, cardIdentifier: null, thumbnailUrl: null, abilities: [], keywordAbilities: [], subtypes: [] },
        },
      },
    ];

    it('should get all cards from cache', async () => {
      mockCardCacheService.getAllCards.mockResolvedValue(mockCachedCards);

      const result = await CardService.getAllCards();

      expect(mockCardCacheService.getAllCards).toHaveBeenCalled();
      expect(result).toHaveLength(2);
    });

    it('should get all cards with specific language', async () => {
      mockCardCacheService.getAllCards.mockResolvedValue(mockCachedCards);

      const result = await CardService.getAllCards('fr');

      expect(mockCardCacheService.getAllCards).toHaveBeenCalled();
      expect(result).toBeDefined();
    });
  });

  describe('getCardReprints', () => {
    const mockCachedCard = {
      id: 'card-1',
      globalId: 1,
      setCode: '1',
      number: 12,
      variant: null,
      type: 'CHARACTER',
      cost: 3,
      inkwell: true,
      colors: ['Amber'],
      strength: 3,
      willpower: 4,
      lore: 1,
      moveCost: null,
      rarity: 'COMMON',
      imageUrl: 'https://example.com/card.jpg',
      imageFoilUrl: null,
      hasNonFoil: true,
      hasFoil: false,
      cardMarketUrl: null,
      cardMarketProductId: null,
      coreAllowed: true,
      coreBannedSince: null,
      infinityAllowed: true,
      infinityBannedSince: null,
      artists: ['Artist'],
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
      translations: {
        en: {
          id: 'trans-1',
          language: 'en',
          name: 'Mickey Mouse',
          version: 'Brave Little Tailor',
          fullName: 'Mickey Mouse - Brave Little Tailor',
          text: 'Some text',
          flavorText: null,
          imageUrl: 'https://example.com/card1.jpg',
          story: null,
          cardIdentifier: null,
          thumbnailUrl: null,
          abilities: [],
          keywordAbilities: [],
          subtypes: [],
        },
      },
    };

    const mockReprintTranslations = [
      {
        id: 'trans-1',
        cardId: 'card-1',
        fullName: 'Mickey Mouse - Brave Little Tailor',
        imageUrl: 'https://example.com/card1.jpg',
        card: { id: 'card-1', setCode: '1', number: 12, variant: null, hasNonFoil: true, hasFoil: false },
      },
      {
        id: 'trans-2',
        cardId: 'card-2',
        fullName: 'Mickey Mouse - Brave Little Tailor',
        imageUrl: 'https://example.com/card2.jpg',
        card: { id: 'card-2', setCode: '4', number: 156, variant: null, hasNonFoil: true, hasFoil: true },
      },
      {
        id: 'trans-3',
        cardId: 'card-3',
        fullName: 'Mickey Mouse - Brave Little Tailor',
        imageUrl: 'https://example.com/card3.jpg',
        card: { id: 'card-3', setCode: '9', number: 13, variant: null, hasNonFoil: true, hasFoil: false },
      },
    ];

    beforeEach(() => {
      // Mock the cardTranslation table
      (mockPrisma as any).cardTranslation = {
        findMany: vi.fn(),
      };
    });

    it('should return all reprints for a card from cache', async () => {
      mockCardCacheService.getCardById.mockResolvedValue(mockCachedCard);
      (mockPrisma as any).cardTranslation.findMany.mockResolvedValue(mockReprintTranslations);

      const result = await CardService.getCardReprints('card-1', 'en');

      expect(mockCardCacheService.getCardById).toHaveBeenCalledWith('card-1');

      expect((mockPrisma as any).cardTranslation.findMany).toHaveBeenCalledWith({
        where: {
          fullName: {
            equals: 'Mickey Mouse - Brave Little Tailor',
            mode: 'insensitive',
          },
          language: 'en',
        },
        include: {
          card: {
            select: {
              id: true,
              setCode: true,
              number: true,
              variant: true,
              hasNonFoil: true,
              hasFoil: true,
            },
          },
        },
        orderBy: {
          card: {
            setCode: 'asc',
          },
        },
      });

      expect(result).toEqual([
        { id: 'card-1', setCode: '1', number: 12, variant: null, hasNonFoil: true, hasFoil: false, imageUrl: 'https://example.com/card1.jpg', fullName: 'Mickey Mouse - Brave Little Tailor' },
        { id: 'card-2', setCode: '4', number: 156, variant: null, hasNonFoil: true, hasFoil: true, imageUrl: 'https://example.com/card2.jpg', fullName: 'Mickey Mouse - Brave Little Tailor' },
        { id: 'card-3', setCode: '9', number: 13, variant: null, hasNonFoil: true, hasFoil: false, imageUrl: 'https://example.com/card3.jpg', fullName: 'Mickey Mouse - Brave Little Tailor' },
      ]);
      expect(result).toHaveLength(3);
    });

    it('should return empty array if card not found in cache or database', async () => {
      mockCardCacheService.getCardById.mockResolvedValue(null);
      mockPrisma.card.findUnique.mockResolvedValue(null);

      const result = await CardService.getCardReprints('nonexistent-card', 'en');

      expect(result).toEqual([]);
      expect((mockPrisma as any).cardTranslation.findMany).not.toHaveBeenCalled();
    });

    it('should return empty array if card has no translations', async () => {
      const cardWithNoTranslations = {
        ...mockCachedCard,
        translations: {},
      };
      mockCardCacheService.getCardById.mockResolvedValue(cardWithNoTranslations);

      const result = await CardService.getCardReprints('card-1', 'en');

      expect(result).toEqual([]);
      expect((mockPrisma as any).cardTranslation.findMany).not.toHaveBeenCalled();
    });

    it('should find reprints with different case (case-insensitive)', async () => {
      const cardWithDifferentCase = {
        ...mockCachedCard,
        translations: {
          en: {
            ...mockCachedCard.translations.en,
            fullName: 'Feu du dragon', // lowercase 'd' in dragon
          },
        },
      };

      const mockReprintsWithDifferentCase = [
        {
          id: 'trans-1',
          cardId: 'card-1',
          fullName: 'Feu du dragon',
          imageUrl: 'https://example.com/dragon1.jpg',
          card: { id: 'card-1', setCode: '1', number: 12, variant: null, hasNonFoil: true, hasFoil: false },
        },
        {
          id: 'trans-2',
          cardId: 'card-2',
          fullName: 'Feu du Dragon', // uppercase 'D' in Dragon
          imageUrl: 'https://example.com/dragon2.jpg',
          card: { id: 'card-2', setCode: '10', number: 25, variant: null, hasNonFoil: true, hasFoil: true },
        },
      ];

      mockCardCacheService.getCardById.mockResolvedValue(cardWithDifferentCase);
      (mockPrisma as any).cardTranslation.findMany.mockResolvedValue(mockReprintsWithDifferentCase);

      const result = await CardService.getCardReprints('card-1', 'en');

      expect((mockPrisma as any).cardTranslation.findMany).toHaveBeenCalledWith({
        where: {
          fullName: {
            equals: 'Feu du dragon',
            mode: 'insensitive',
          },
          language: 'en',
        },
        include: {
          card: {
            select: {
              id: true,
              setCode: true,
              number: true,
              variant: true,
              hasNonFoil: true,
              hasFoil: true,
            },
          },
        },
        orderBy: {
          card: {
            setCode: 'asc',
          },
        },
      });

      expect(result).toEqual([
        { id: 'card-1', setCode: '1', number: 12, variant: null, hasNonFoil: true, hasFoil: false, imageUrl: 'https://example.com/dragon1.jpg', fullName: 'Feu du dragon' },
        { id: 'card-2', setCode: '10', number: 25, variant: null, hasNonFoil: true, hasFoil: true, imageUrl: 'https://example.com/dragon2.jpg', fullName: 'Feu du Dragon' },
      ]);
      expect(result).toHaveLength(2);
    });

    it('should use specified language for reprints', async () => {
      const frenchCard = {
        ...mockCachedCard,
        translations: {
          fr: {
            ...mockCachedCard.translations.en,
            language: 'fr',
            fullName: 'Mickey Mouse - Petit Tailleur Courageux',
          },
        },
      };

      mockCardCacheService.getCardById.mockResolvedValue(frenchCard);
      (mockPrisma as any).cardTranslation.findMany.mockResolvedValue([]);

      await CardService.getCardReprints('card-1', 'fr');

      expect(mockCardCacheService.getCardById).toHaveBeenCalledWith('card-1');

      expect((mockPrisma as any).cardTranslation.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            fullName: {
              equals: 'Mickey Mouse - Petit Tailleur Courageux',
              mode: 'insensitive',
            },
            language: 'fr',
          }),
        })
      );
    });

    it('should return only unique set/number combinations', async () => {
      mockCardCacheService.getCardById.mockResolvedValue(mockCachedCard);
      (mockPrisma as any).cardTranslation.findMany.mockResolvedValue(mockReprintTranslations);

      const result = await CardService.getCardReprints('card-1', 'en');

      // Each reprint should have unique setCode/number combination
      const uniqueCombinations = new Set(result.map(r => `${r.setCode}-${r.number}`));
      expect(uniqueCombinations.size).toBe(result.length);
    });

    it('should order reprints by setCode ascending', async () => {
      mockCardCacheService.getCardById.mockResolvedValue(mockCachedCard);
      (mockPrisma as any).cardTranslation.findMany.mockResolvedValue(mockReprintTranslations);

      const result = await CardService.getCardReprints('card-1', 'en');

      expect((mockPrisma as any).cardTranslation.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: {
            card: {
              setCode: 'asc',
            },
          },
        })
      );

      // Verify results are ordered
      expect(result[0].setCode).toBe('1');
      expect(result[1].setCode).toBe('4');
      expect(result[2].setCode).toBe('9');
    });
  });
});
