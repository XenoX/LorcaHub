import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useCollectionFilters } from './useCollectionFilters';

const STORAGE_KEY = 'collectionFilters';

describe('useCollectionFilters', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('collection type', () => {
    it('should return default filters when no localStorage data', () => {
      const { result } = renderHook(() => useCollectionFilters('collection'));

      const [filters] = result.current;
      expect(filters.foilMode).toBe('all');
      expect(filters.collectionMode).toBe('master');
      expect(filters.playsetQuantity).toBe(4);
    });

    it('should load filters from localStorage', () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ foilMode: 'foil', collectionMode: 'play', playsetQuantity: 2 })
      );

      const { result } = renderHook(() => useCollectionFilters('collection'));

      const [filters] = result.current;
      expect(filters.foilMode).toBe('foil');
      expect(filters.collectionMode).toBe('play');
      expect(filters.playsetQuantity).toBe(2);
    });

    it('should strip showMode when type is collection', () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ foilMode: 'all', collectionMode: 'master', playsetQuantity: 4, showMode: 'owned' })
      );

      const { result } = renderHook(() => useCollectionFilters('collection'));

      const [filters] = result.current;
      expect((filters as any).showMode).toBeUndefined();
    });

    it('should persist filters to localStorage on change', () => {
      const { result } = renderHook(() => useCollectionFilters('collection'));

      act(() => {
        const [, setFilters] = result.current;
        setFilters({ foilMode: 'foil', collectionMode: 'play', playsetQuantity: 1 });
      });

      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
      expect(stored.foilMode).toBe('foil');
      expect(stored.collectionMode).toBe('play');
      expect(stored.playsetQuantity).toBe(1);
    });

    it('should reset filters to defaults', () => {
      const { result } = renderHook(() => useCollectionFilters('collection'));

      // Set non-default filters
      act(() => {
        const [, setFilters] = result.current;
        setFilters({ foilMode: 'foil', collectionMode: 'play', playsetQuantity: 1 });
      });

      // Reset
      act(() => {
        const [, , resetFilters] = result.current;
        resetFilters();
      });

      const [filters] = result.current;
      expect(filters.foilMode).toBe('all');
      expect(filters.collectionMode).toBe('master');
      expect(filters.playsetQuantity).toBe(4);
    });

    it('should handle corrupt localStorage gracefully', () => {
      localStorage.setItem(STORAGE_KEY, 'not valid json');

      const { result } = renderHook(() => useCollectionFilters('collection'));

      const [filters] = result.current;
      expect(filters.foilMode).toBe('all');
      expect(filters.collectionMode).toBe('master');
    });
  });

  describe('chapter type', () => {
    it('should return default chapter filters with showMode', () => {
      const { result } = renderHook(() => useCollectionFilters('chapter'));

      const [filters] = result.current;
      expect(filters.foilMode).toBe('all');
      expect(filters.collectionMode).toBe('master');
      expect(filters.playsetQuantity).toBe(4);
      expect(filters.showMode).toBe('all');
    });

    it('should add showMode when loading from localStorage without it', () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ foilMode: 'foil', collectionMode: 'master', playsetQuantity: 4 })
      );

      const { result } = renderHook(() => useCollectionFilters('chapter'));

      const [filters] = result.current;
      expect(filters.showMode).toBe('all');
      expect(filters.foilMode).toBe('foil');
    });

    it('should preserve existing showMode from localStorage', () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ foilMode: 'all', collectionMode: 'master', playsetQuantity: 4, showMode: 'owned' })
      );

      const { result } = renderHook(() => useCollectionFilters('chapter'));

      const [filters] = result.current;
      expect(filters.showMode).toBe('owned');
    });

    it('should reset to chapter defaults', () => {
      const { result } = renderHook(() => useCollectionFilters('chapter'));

      act(() => {
        const [, setFilters] = result.current;
        setFilters({ foilMode: 'foil', collectionMode: 'play', playsetQuantity: 1, showMode: 'missing' });
      });

      act(() => {
        const [, , resetFilters] = result.current;
        resetFilters();
      });

      const [filters] = result.current;
      expect(filters.foilMode).toBe('all');
      expect(filters.showMode).toBe('all');
    });
  });
});
