import { describe, it, expect, vi, beforeEach } from 'vitest';
import { setService } from './setService';
import { api } from './api';

vi.mock('./api', () => ({
  api: {
    get: vi.fn(),
  },
}));

describe('setService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getAllSets', () => {
    const mockSets = [
      {
        id: '1',
        number: 1,
        setCode: '1',
        type: 'expansion',
        name: 'The First Chapter',
        releaseDate: '2023-09-01',
        prereleaseDate: '2023-08-18',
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
        releaseDate: '2023-12-01',
        prereleaseDate: '2023-11-17',
        hasAllCards: true,
        coreAllowed: false,
        infinityAllowed: true,
      },
    ];

    it('should fetch all sets with default language (en)', async () => {
      vi.mocked(api.get).mockResolvedValue({ data: mockSets });

      const result = await setService.getAllSets();

      expect(api.get).toHaveBeenCalledWith('/sets', {
        params: { language: 'en' },
      });
      expect(result).toEqual(mockSets);
    });

    it('should fetch all sets with specified language', async () => {
      vi.mocked(api.get).mockResolvedValue({ data: mockSets });

      const result = await setService.getAllSets('fr');

      expect(api.get).toHaveBeenCalledWith('/sets', {
        params: { language: 'fr' },
      });
      expect(result).toEqual(mockSets);
    });

    it('should return empty array on error', async () => {
      vi.mocked(api.get).mockRejectedValue(new Error('Network error'));

      await expect(setService.getAllSets()).rejects.toThrow('Network error');
    });
  });

  describe('getSetByCode', () => {
    const mockSet = {
      id: '1',
      number: 1,
      setCode: '1',
      type: 'expansion',
      name: 'The First Chapter',
      releaseDate: '2023-09-01',
      prereleaseDate: '2023-08-18',
      hasAllCards: true,
      coreAllowed: false,
      infinityAllowed: true,
    };

    it('should fetch a set by setCode with default language (en)', async () => {
      vi.mocked(api.get).mockResolvedValue({ data: mockSet });

      const result = await setService.getSetByCode('1');

      expect(api.get).toHaveBeenCalledWith('/sets/1', {
        params: { language: 'en' },
      });
      expect(result).toEqual(mockSet);
    });

    it('should fetch a set by setCode with specified language', async () => {
      vi.mocked(api.get).mockResolvedValue({ data: mockSet });

      const result = await setService.getSetByCode('1', 'fr');

      expect(api.get).toHaveBeenCalledWith('/sets/1', {
        params: { language: 'fr' },
      });
      expect(result).toEqual(mockSet);
    });

    it('should handle errors', async () => {
      vi.mocked(api.get).mockRejectedValue(new Error('Not found'));

      await expect(setService.getSetByCode('999')).rejects.toThrow('Not found');
    });
  });
});
