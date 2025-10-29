import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock database - must be hoisted for vi.mock
const { mockPrisma } = vi.hoisted(() => {
  return {
    mockPrisma: {
      set: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
      },
    },
  };
});

vi.mock('../../config/database', () => ({
  prisma: mockPrisma,
}));

import { SetService } from './SetService';

describe('SetService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getAllSets', () => {
    const mockSets = [
      {
        id: '1',
        number: 1,
        setCode: '1',
        type: 'expansion',
        releaseDate: new Date('2023-09-01'),
        prereleaseDate: new Date('2023-08-18'),
        hasAllCards: true,
        coreAllowed: false,
        infinityAllowed: true,
        translations: [
          {
            id: '1',
            setId: '1',
            language: 'en',
            name: 'The First Chapter',
          },
        ],
        _count: {
          cards: 204,
        },
      },
      {
        id: '2',
        number: 2,
        setCode: '2',
        type: 'expansion',
        releaseDate: new Date('2023-12-01'),
        prereleaseDate: new Date('2023-11-17'),
        hasAllCards: true,
        coreAllowed: false,
        infinityAllowed: true,
        translations: [
          {
            id: '2',
            setId: '2',
            language: 'en',
            name: 'Rise of the Floodborn',
          },
        ],
        _count: {
          cards: 204,
        },
      },
    ];

    beforeEach(() => {
      mockPrisma.set.findMany.mockResolvedValue(mockSets);
    });

    it('should get all sets with English translations by default', async () => {
      const result = await SetService.getAllSets();

      expect(mockPrisma.set.findMany).toHaveBeenCalledWith({
        include: {
          translations: {
            where: {
              language: 'en',
            },
          },
          _count: {
            select: {
              cards: true,
            },
          },
        },
        orderBy: {
          number: 'asc',
        },
      });

      expect(result).toHaveLength(2);
      expect(result[0].setCode).toBe('1');
      expect(result[0].name).toBe('The First Chapter');
    });

    it('should get all sets with specific language', async () => {
      const mockFrenchSets = [
        {
          ...mockSets[0],
          translations: [
            {
              id: '1',
              setId: '1',
              language: 'fr',
              name: 'Le Premier Chapitre',
            },
          ],
        },
      ];

      mockPrisma.set.findMany.mockResolvedValue(mockFrenchSets);

      const result = await SetService.getAllSets('fr');

      expect(mockPrisma.set.findMany).toHaveBeenCalledWith({
        include: {
          translations: {
            where: {
              language: 'fr',
            },
          },
          _count: {
            select: {
              cards: true,
            },
          },
        },
        orderBy: {
          number: 'asc',
        },
      });

      expect(result[0].name).toBe('Le Premier Chapitre');
    });

    it('should order sets by number ascending', async () => {
      await SetService.getAllSets();

      expect(mockPrisma.set.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: {
            number: 'asc',
          },
        })
      );
    });

    it('should map set data correctly', async () => {
      const result = await SetService.getAllSets();

      expect(result[0]).toEqual({
        id: '1',
        number: 1,
        setCode: '1',
        type: 'expansion',
        name: 'The First Chapter',
        releaseDate: expect.any(Date),
        prereleaseDate: expect.any(Date),
        hasAllCards: true,
        coreAllowed: false,
        infinityAllowed: true,
        cardCount: 204,
      });
    });

    it('should handle empty translations gracefully', async () => {
      const setsWithoutTranslations = [
        {
          ...mockSets[0],
          translations: [],
        },
      ];

      mockPrisma.set.findMany.mockResolvedValue(setsWithoutTranslations);

      const result = await SetService.getAllSets();

      expect(result[0].name).toBe('');
    });
  });

  describe('getSetByCode', () => {
    const mockSet = {
      id: '1',
      number: 1,
      setCode: '1',
      type: 'expansion',
      releaseDate: new Date('2023-09-01'),
      prereleaseDate: new Date('2023-08-18'),
      hasAllCards: true,
      coreAllowed: false,
      infinityAllowed: true,
      translations: [
        {
          id: '1',
          setId: '1',
          language: 'en',
          name: 'The First Chapter',
        },
      ],
      _count: {
        cards: 204,
      },
    };

    beforeEach(() => {
      mockPrisma.set.findUnique.mockResolvedValue(mockSet);
    });

    it('should get a set by setCode with English translation by default', async () => {
      const result = await SetService.getSetByCode('1');

      expect(mockPrisma.set.findUnique).toHaveBeenCalledWith({
        where: {
          setCode: '1',
        },
        include: {
          translations: {
            where: {
              language: 'en',
            },
          },
          _count: {
            select: {
              cards: true,
            },
          },
        },
      });

      expect(result).not.toBeNull();
      expect(result?.setCode).toBe('1');
      expect(result?.name).toBe('The First Chapter');
    });

    it('should get a set by setCode with specific language', async () => {
      const mockFrenchSet = {
        ...mockSet,
        translations: [
          {
            id: '1',
            setId: '1',
            language: 'fr',
            name: 'Le Premier Chapitre',
          },
        ],
      };

      mockPrisma.set.findUnique.mockResolvedValue(mockFrenchSet);

      const result = await SetService.getSetByCode('1', 'fr');

      expect(mockPrisma.set.findUnique).toHaveBeenCalledWith({
        where: {
          setCode: '1',
        },
        include: {
          translations: {
            where: {
              language: 'fr',
            },
          },
          _count: {
            select: {
              cards: true,
            },
          },
        },
      });

      expect(result?.name).toBe('Le Premier Chapitre');
    });

    it('should return null if set not found', async () => {
      mockPrisma.set.findUnique.mockResolvedValue(null);

      const result = await SetService.getSetByCode('999');

      expect(result).toBeNull();
    });

    it('should map set data correctly', async () => {
      const result = await SetService.getSetByCode('1');

      expect(result).toEqual({
        id: '1',
        number: 1,
        setCode: '1',
        type: 'expansion',
        name: 'The First Chapter',
        releaseDate: expect.any(Date),
        prereleaseDate: expect.any(Date),
        hasAllCards: true,
        coreAllowed: false,
        infinityAllowed: true,
        cardCount: 204,
      });
    });

    it('should handle empty translations gracefully', async () => {
      const setWithoutTranslations = {
        ...mockSet,
        translations: [],
      };

      mockPrisma.set.findUnique.mockResolvedValue(setWithoutTranslations);

      const result = await SetService.getSetByCode('1');

      expect(result?.name).toBe('');
    });
  });
});
