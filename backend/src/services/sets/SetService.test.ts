import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock ReferenceDataCacheService - must be hoisted for vi.mock
const { mockReferenceDataCacheService, mockPrisma } = vi.hoisted(() => {
  return {
    mockReferenceDataCacheService: {
      getAllSets: vi.fn(),
      getSetByCode: vi.fn(),
    },
    mockPrisma: {
      card: {
        groupBy: vi.fn(),
        count: vi.fn(),
      },
    },
  };
});

vi.mock('../cards/ReferenceDataCacheService', () => ({
  ReferenceDataCacheService: mockReferenceDataCacheService,
}));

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
    const mockCachedSets = [
      {
        id: '1',
        number: 1,
        setCode: '1',
        type: 'expansion',
        name: 'The First Chapter',
        releaseDate: '2023-09-01T00:00:00.000Z',
        prereleaseDate: '2023-08-18T00:00:00.000Z',
        hasAllCards: true,
        coreAllowed: false,
        infinityAllowed: true,
      },
      {
        id: '2',
        number: 2,
        setCode: '2',
        type: 'expansion',
        name: 'Rise of the Floodborn',
        releaseDate: '2023-12-01T00:00:00.000Z',
        prereleaseDate: '2023-11-17T00:00:00.000Z',
        hasAllCards: true,
        coreAllowed: false,
        infinityAllowed: true,
      },
    ];

    const mockCardCounts = [
      { setCode: '1', _count: { id: 204 } },
      { setCode: '2', _count: { id: 204 } },
    ];

    beforeEach(() => {
      mockReferenceDataCacheService.getAllSets.mockResolvedValue(mockCachedSets);
      mockPrisma.card.groupBy.mockResolvedValue(mockCardCounts);
    });

    it('should get all sets with English translations by default', async () => {
      const result = await SetService.getAllSets();

      expect(mockReferenceDataCacheService.getAllSets).toHaveBeenCalledWith('en');
      expect(mockPrisma.card.groupBy).toHaveBeenCalledWith({
        by: ['setCode'],
        _count: { id: true },
      });

      expect(result).toHaveLength(2);
      expect(result[0].setCode).toBe('1');
      expect(result[0].name).toBe('The First Chapter');
    });

    it('should get all sets with specific language', async () => {
      const mockFrenchSets = [
        {
          ...mockCachedSets[0],
          name: 'Le Premier Chapitre',
        },
      ];

      mockReferenceDataCacheService.getAllSets.mockResolvedValue(mockFrenchSets);
      mockPrisma.card.groupBy.mockResolvedValue([{ setCode: '1', _count: { id: 204 } }]);

      const result = await SetService.getAllSets('fr');

      expect(mockReferenceDataCacheService.getAllSets).toHaveBeenCalledWith('fr');
      expect(result[0].name).toBe('Le Premier Chapitre');
    });

    it('should include card counts from database', async () => {
      const result = await SetService.getAllSets();

      expect(result[0].cardCount).toBe(204);
      expect(result[1].cardCount).toBe(204);
    });

    it('should map set data correctly', async () => {
      const result = await SetService.getAllSets();

      expect(result[0]).toEqual({
        id: '1',
        number: 1,
        setCode: '1',
        type: 'expansion',
        name: 'The First Chapter',
        releaseDate: '2023-09-01T00:00:00.000Z',
        prereleaseDate: '2023-08-18T00:00:00.000Z',
        hasAllCards: true,
        coreAllowed: false,
        infinityAllowed: true,
        cardCount: 204,
      });
    });

    it('should handle sets without card counts', async () => {
      mockPrisma.card.groupBy.mockResolvedValue([]);

      const result = await SetService.getAllSets();

      expect(result[0].cardCount).toBe(0);
      expect(result[1].cardCount).toBe(0);
    });
  });

  describe('getSetByCode', () => {
    const mockCachedSet = {
      id: '1',
      number: 1,
      setCode: '1',
      type: 'expansion',
      name: 'The First Chapter',
      releaseDate: '2023-09-01T00:00:00.000Z',
      prereleaseDate: '2023-08-18T00:00:00.000Z',
      hasAllCards: true,
      coreAllowed: false,
      infinityAllowed: true,
    };

    beforeEach(() => {
      mockReferenceDataCacheService.getSetByCode.mockResolvedValue(mockCachedSet);
      mockPrisma.card.count.mockResolvedValue(204);
    });

    it('should get a set by setCode with English translation by default', async () => {
      const result = await SetService.getSetByCode('1');

      expect(mockReferenceDataCacheService.getSetByCode).toHaveBeenCalledWith('1', 'en');
      expect(mockPrisma.card.count).toHaveBeenCalledWith({
        where: { setCode: '1' },
      });

      expect(result).not.toBeNull();
      expect(result?.setCode).toBe('1');
      expect(result?.name).toBe('The First Chapter');
    });

    it('should get a set by setCode with specific language', async () => {
      const mockFrenchSet = {
        ...mockCachedSet,
        name: 'Le Premier Chapitre',
      };

      mockReferenceDataCacheService.getSetByCode.mockResolvedValue(mockFrenchSet);

      const result = await SetService.getSetByCode('1', 'fr');

      expect(mockReferenceDataCacheService.getSetByCode).toHaveBeenCalledWith('1', 'fr');
      expect(result?.name).toBe('Le Premier Chapitre');
    });

    it('should return null if set not found', async () => {
      mockReferenceDataCacheService.getSetByCode.mockResolvedValue(null);

      const result = await SetService.getSetByCode('999');

      expect(result).toBeNull();
      expect(mockPrisma.card.count).not.toHaveBeenCalled();
    });

    it('should map set data correctly', async () => {
      const result = await SetService.getSetByCode('1');

      expect(result).toEqual({
        id: '1',
        number: 1,
        setCode: '1',
        type: 'expansion',
        name: 'The First Chapter',
        releaseDate: '2023-09-01T00:00:00.000Z',
        prereleaseDate: '2023-08-18T00:00:00.000Z',
        hasAllCards: true,
        coreAllowed: false,
        infinityAllowed: true,
        cardCount: 204,
      });
    });

    it('should include card count from database', async () => {
      mockPrisma.card.count.mockResolvedValue(150);

      const result = await SetService.getSetByCode('1');

      expect(result?.cardCount).toBe(150);
    });
  });
});
