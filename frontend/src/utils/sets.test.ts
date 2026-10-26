import { describe, it, expect } from 'vitest';
import { SET_ACRONYMS, getSetAcronym, formatSetReference, formatCardReference } from './sets';

describe('sets utils', () => {
  describe('SET_ACRONYMS', () => {
    it('should contain all set acronyms', () => {
      expect(SET_ACRONYMS).toHaveProperty('1', 'TFC');
      expect(SET_ACRONYMS).toHaveProperty('2', 'ROF');
      expect(SET_ACRONYMS).toHaveProperty('3', 'INK');
      expect(SET_ACRONYMS).toHaveProperty('4', 'URS');
      expect(SET_ACRONYMS).toHaveProperty('5', 'SSK');
      expect(SET_ACRONYMS).toHaveProperty('6', 'AZS');
      expect(SET_ACRONYMS).toHaveProperty('7', 'ARI');
      expect(SET_ACRONYMS).toHaveProperty('8', 'JAF');
      expect(SET_ACRONYMS).toHaveProperty('9', 'FAB');
      expect(SET_ACRONYMS).toHaveProperty('10', 'WHI');
      expect(SET_ACRONYMS).toHaveProperty('11', 'WSP');
      expect(SET_ACRONYMS).toHaveProperty('12', 'WIL');
      expect(SET_ACRONYMS).toHaveProperty('13', 'ATV');
      expect(SET_ACRONYMS).toHaveProperty('14', 'HPC');
    });

    it('should not be empty', () => {
      expect(SET_ACRONYMS).toBeDefined();
      expect(Object.keys(SET_ACRONYMS).length).toBeGreaterThan(0);
    });

    it('should have all acronyms as 3-letter uppercase strings', () => {
      Object.values(SET_ACRONYMS).forEach((acronym) => {
        expect(acronym).toMatch(/^[A-Z]{3}$/);
        expect(acronym).toHaveLength(3);
      });
    });
  });

  describe('getSetAcronym', () => {
    it('should return correct acronym for set 1', () => {
      expect(getSetAcronym('1')).toBe('TFC');
    });

    it('should return correct acronym for set 4', () => {
      expect(getSetAcronym('4')).toBe('URS');
    });

    it('should return correct acronym for set 9', () => {
      expect(getSetAcronym('9')).toBe('FAB');
    });

    it('should return correct acronym for set 10', () => {
      expect(getSetAcronym('10')).toBe('WHI');
    });

    it('should return empty string for unknown set code', () => {
      expect(getSetAcronym('99')).toBe('');
    });

    it('should return empty string for invalid set code', () => {
      expect(getSetAcronym('invalid')).toBe('');
    });

    it('should return empty string for empty string', () => {
      expect(getSetAcronym('')).toBe('');
    });

    it('should work with all defined set codes', () => {
      Object.keys(SET_ACRONYMS).forEach((setCode) => {
        const acronym = getSetAcronym(setCode);
        expect(acronym).toBe(SET_ACRONYMS[setCode]);
      });
    });
  });

  describe('formatSetReference', () => {
    it('should format set 1 as "1TFC"', () => {
      expect(formatSetReference('1')).toBe('1TFC');
    });

    it('should format set 4 as "4URS"', () => {
      expect(formatSetReference('4')).toBe('4URS');
    });

    it('should format set 9 as "9FAB"', () => {
      expect(formatSetReference('9')).toBe('9FAB');
    });

    it('should format set 10 as "10WHI"', () => {
      expect(formatSetReference('10')).toBe('10WHI');
    });

    it('should return just set code for unknown set', () => {
      expect(formatSetReference('99')).toBe('99');
    });

    it('should handle empty string', () => {
      expect(formatSetReference('')).toBe('');
    });

    it('should format set 11 as "11WSP"', () => {
      expect(formatSetReference('11')).toBe('11WSP');
    });

    it('should format set 13 as "13ATV"', () => {
      expect(formatSetReference('13')).toBe('13ATV');
      expect(formatSetReference('14')).toBe('14HPC');
    });

    it('should format all defined sets correctly', () => {
      expect(formatSetReference('1')).toBe('1TFC');
      expect(formatSetReference('2')).toBe('2ROF');
      expect(formatSetReference('3')).toBe('3INK');
      expect(formatSetReference('4')).toBe('4URS');
      expect(formatSetReference('5')).toBe('5SSK');
      expect(formatSetReference('6')).toBe('6AZS');
      expect(formatSetReference('7')).toBe('7ARI');
      expect(formatSetReference('8')).toBe('8JAF');
      expect(formatSetReference('9')).toBe('9FAB');
      expect(formatSetReference('10')).toBe('10WHI');
      expect(formatSetReference('11')).toBe('11WSP');
    });
  });

  describe('formatCardReference', () => {
    it('should format card 12 from set 1 as "12TFC"', () => {
      expect(formatCardReference(12, '1')).toBe('12TFC');
    });

    it('should format card 156 from set 4 as "156URS"', () => {
      expect(formatCardReference(156, '4')).toBe('156URS');
    });

    it('should format card 13 from set 9 as "13FAB"', () => {
      expect(formatCardReference(13, '9')).toBe('13FAB');
    });

    it('should format card 1 from set 1 as "1TFC"', () => {
      expect(formatCardReference(1, '1')).toBe('1TFC');
    });

    it('should format card 204 from set 2 as "204ROF"', () => {
      expect(formatCardReference(204, '2')).toBe('204ROF');
    });

    it('should handle card from unknown set', () => {
      expect(formatCardReference(123, '99')).toBe('123');
    });

    it('should handle card number 0', () => {
      expect(formatCardReference(0, '1')).toBe('0TFC');
    });

    it('should handle large card numbers', () => {
      expect(formatCardReference(9999, '1')).toBe('9999TFC');
    });

    it('should format multiple cards from different sets correctly', () => {
      const testCases = [
        { number: 12, setCode: '1', expected: '12TFC' },
        { number: 89, setCode: '2', expected: '89ROF' },
        { number: 156, setCode: '4', expected: '156URS' },
        { number: 13, setCode: '9', expected: '13FAB' },
        { number: 50, setCode: '10', expected: '50WHI' },
      ];

      testCases.forEach(({ number, setCode, expected }) => {
        expect(formatCardReference(number, setCode)).toBe(expected);
      });
    });
  });

  describe('integration tests', () => {
    it('should correctly format a complete card reference workflow', () => {
      const setCode = '1';
      const cardNumber = 12;

      // Get acronym
      const acronym = getSetAcronym(setCode);
      expect(acronym).toBe('TFC');

      // Format set reference
      const setRef = formatSetReference(setCode);
      expect(setRef).toBe('1TFC');

      // Format card reference
      const cardRef = formatCardReference(cardNumber, setCode);
      expect(cardRef).toBe('12TFC');
    });

    it('should handle reprints across multiple sets', () => {
      const reprints = [
        { setCode: '1', number: 12 },
        { setCode: '4', number: 156 },
        { setCode: '9', number: 13 },
      ];

      const formattedSets = reprints.map(r => formatSetReference(r.setCode));
      expect(formattedSets).toEqual(['1TFC', '4URS', '9FAB']);

      const formattedCards = reprints.map(r => formatCardReference(r.number, r.setCode));
      expect(formattedCards).toEqual(['12TFC', '156URS', '13FAB']);
    });
  });
});
