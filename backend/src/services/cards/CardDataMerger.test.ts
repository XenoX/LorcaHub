import { describe, it, expect } from 'vitest';
import {
  findLorcanaCardById,
  extractAbilityTexts,
  normalizeLorcanaColors,
  mergeSetData,
} from './CardDataMerger';

describe('CardDataMerger', () => {
  describe('findLorcanaCardById', () => {
    it('should find card by culture_invariant_id', () => {
      const cards = [
        { id: 1, name: 'Mickey Mouse' } as any,
        { id: 2, name: 'Elsa' } as any,
        { id: 3, name: 'Maleficent' } as any,
      ];

      const result = findLorcanaCardById(cards, 2);
      expect(result).toEqual({ id: 2, name: 'Elsa' });
    });

    it('should return null when card not found', () => {
      const cards = [
        { id: 1, name: 'Mickey Mouse' } as any,
        { id: 2, name: 'Elsa' } as any,
      ];

      const result = findLorcanaCardById(cards, 999);
      expect(result).toBe(null);
    });

    it('should handle empty array', () => {
      const result = findLorcanaCardById([], 1);
      expect(result).toBe(null);
    });
  });

  describe('extractAbilityTexts', () => {
    it('should extract fullText from abilities', () => {
      const abilities = [
        { fullText: 'Rush', effect: '' },
        { fullText: 'Evasive', effect: '' },
      ];

      const result = extractAbilityTexts(abilities);
      expect(result).toEqual(['Rush', 'Evasive']);
    });

    it('should fallback to effect if fullText is missing', () => {
      const abilities = [
        { effect: 'Draw a card' },
        { fullText: 'Rush' },
      ];

      const result = extractAbilityTexts(abilities);
      expect(result).toEqual(['Draw a card', 'Rush']);
    });

    it('should filter out empty strings', () => {
      const abilities = [
        { fullText: 'Rush' },
        { fullText: '', effect: '' },
        { fullText: 'Evasive' },
      ];

      const result = extractAbilityTexts(abilities);
      expect(result).toEqual(['Rush', 'Evasive']);
    });

    it('should handle undefined abilities', () => {
      const result = extractAbilityTexts(undefined);
      expect(result).toEqual([]);
    });

    it('should handle null abilities', () => {
      const result = extractAbilityTexts(null as any);
      expect(result).toEqual([]);
    });

    it('should handle non-array abilities', () => {
      const result = extractAbilityTexts('not an array' as any);
      expect(result).toEqual([]);
    });
  });

  describe('normalizeLorcanaColors', () => {
    it('should handle single color string', () => {
      expect(normalizeLorcanaColors('Amber')).toEqual(['Amber']);
      expect(normalizeLorcanaColors('Steel')).toEqual(['Steel']);
    });

    it('should handle bi-color string with hyphen', () => {
      expect(normalizeLorcanaColors('Amber-Steel')).toEqual(['Amber', 'Steel']);
      expect(normalizeLorcanaColors('Ruby-Sapphire')).toEqual(['Ruby', 'Sapphire']);
    });

    it('should handle array of colors', () => {
      expect(normalizeLorcanaColors(['Amber', 'Steel'])).toEqual(['Amber', 'Steel']);
      expect(normalizeLorcanaColors(['Ruby'])).toEqual(['Ruby']);
    });

    it('should handle undefined color', () => {
      expect(normalizeLorcanaColors(undefined)).toEqual([]);
    });

    it('should handle empty string', () => {
      expect(normalizeLorcanaColors('')).toEqual([]);
    });

    it('should handle empty array', () => {
      expect(normalizeLorcanaColors([])).toEqual([]);
    });
  });

  describe('mergeSetData', () => {
    it('should merge Official API and LorcanaJSON set data', () => {
      const officialSet = {
        id: 'set1',
        sort_number: 1,
        name: 'The First Chapter',
        type: 'EXPANSION',
      };

      const lorcanaSet = {
        number: 1,
        name: 'The First Chapter',
        type: 'expansion',
        releaseDate: '2023-08-18',
        prereleaseDate: '2023-08-11',
        hasAllCards: true,
        allowedInFormats: {
          Core: { allowed: true },
          Infinity: { allowed: true },
        },
      };

      const result = mergeSetData(officialSet, lorcanaSet);

      expect(result.setCode).toBe('1');
      expect(result.number).toBe(1);
      expect(result.type).toBe('expansion');
      expect(result.releaseDate).toEqual(new Date('2023-08-18'));
      expect(result.prereleaseDate).toEqual(new Date('2023-08-11'));
      expect(result.hasAllCards).toBe(true);
      expect(result.coreAllowed).toBe(true);
      expect(result.infinityAllowed).toBe(true);
    });

    it('should use LorcanaJSON format legality when available', () => {
      const officialSet = {
        id: 'set2',
        sort_number: 2,
        name: 'Rise of the Floodborn',
        type: 'EXPANSION',
      };

      const lorcanaSet = {
        number: 2,
        name: 'Rise of the Floodborn',
        type: 'expansion',
        releaseDate: null,
        prereleaseDate: null,
        hasAllCards: true,
        allowedInFormats: {
          Core: { allowed: false },
          Infinity: { allowed: true },
        },
      };

      const result = mergeSetData(officialSet, lorcanaSet);

      expect(result.coreAllowed).toBe(false);
      expect(result.infinityAllowed).toBe(true);
    });

    it('should use LorcanaJSON dates when available', () => {
      const officialSet = {
        id: 'set3',
        sort_number: 3,
        name: 'Into the Inklands',
        type: 'EXPANSION',
      };

      const lorcanaSet = {
        number: 3,
        name: 'Into the Inklands',
        type: 'expansion',
        releaseDate: '2024-02-23',
        prereleaseDate: '2024-02-16',
        hasAllCards: true,
        allowedInFormats: {
          Core: { allowed: true },
          Infinity: { allowed: true },
        },
      };

      const result = mergeSetData(officialSet, lorcanaSet);

      expect(result.releaseDate).toEqual(new Date('2024-02-23'));
      expect(result.prereleaseDate).toEqual(new Date('2024-02-16'));
    });

    it('should normalize setCode by stripping "set" prefix', () => {
      const officialSet = {
        id: 'set10',
        sort_number: 10,
        name: 'Test Set',
        type: 'EXPANSION',
      };

      const result = mergeSetData(officialSet, null);

      expect(result.setCode).toBe('10');
    });

    it('should handle null LorcanaJSON set gracefully', () => {
      const officialSet = {
        id: 'set1',
        sort_number: 1,
        name: 'Test',
        type: 'EXPANSION',
      };

      const result = mergeSetData(officialSet, null);

      expect(result.releaseDate).toBe(null);
      expect(result.prereleaseDate).toBe(null);
      expect(result.coreAllowed).toBe(true); // Default
      expect(result.infinityAllowed).toBe(true); // Default
      expect(result.hasAllCards).toBe(true); // Default
    });

    it('should normalize type to lowercase', () => {
      const officialSet = {
        id: 'set1',
        sort_number: 1,
        name: 'Test',
        type: 'EXPANSION',
      };

      const result = mergeSetData(officialSet, null);

      expect(result.type).toBe('expansion');
    });
  });
});
