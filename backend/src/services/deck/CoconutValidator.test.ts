import { describe, it, expect } from 'vitest';
import { getCoconutViolations, isValidCoconutDeck } from './CoconutValidator';

const card = (fullName: string, colors: string[], quantity = 1, isSideboard = false) => {
  const [name, version] = fullName.split(' - ');
  return {
    quantity,
    isSideboard,
    card: { colors, translations: [{ language: 'en', name, version: version ?? null, fullName }] },
  };
};

/** `count` distinct singleton fillers of the given ink */
const fillers = (count: number, ink: string, prefix = ink) =>
  Array.from({ length: count }, (_, i) => card(`${prefix} Filler ${i}`, [ink]));

const MOANA = 'moana-curious-explorer';

describe('getCoconutViolations', () => {
  it('accepts a valid 3-ink singleton deck with 4 copies of the associated character', () => {
    const deck = [
      card('Moana - Curious Explorer', ['Sapphire'], 4),
      ...fillers(20, 'Sapphire'),
      ...fillers(18, 'Amber'),
      ...fillers(18, 'Steel'),
    ];
    expect(getCoconutViolations(deck, MOANA)).toEqual([]);
    expect(isValidCoconutDeck(deck, MOANA)).toBe(true);
  });

  it('rejects an unknown or missing coconut', () => {
    expect(getCoconutViolations([], 'nope')).toEqual([{ rule: 'unknownCoconut' }]);
    expect(getCoconutViolations([], null)).toEqual([{ rule: 'unknownCoconut' }]);
  });

  it('requires at least 60 main-deck cards and ignores the sideboard', () => {
    const deck = [...fillers(59, 'Sapphire'), card('Side Card', ['Sapphire'], 4, true)];
    expect(getCoconutViolations(deck, MOANA)).toEqual([{ rule: 'minCards', current: 59, required: 60 }]);
  });

  it('rejects 2 copies of a non-associated card', () => {
    const deck = [...fillers(58, 'Sapphire'), card('Other - Card', ['Sapphire'], 2)];
    expect(getCoconutViolations(deck, MOANA)).toEqual([
      { rule: 'copies', fullName: 'Other - Card', quantity: 2, limit: 1 },
    ]);
  });

  it('counts printings of the same card together', () => {
    const deck = [
      ...fillers(57, 'Sapphire'),
      card('Moana - Curious Explorer', ['Sapphire'], 3),
      card('Moana - Curious Explorer', ['Sapphire'], 2), // enchanted printing
    ];
    expect(getCoconutViolations(deck, MOANA)).toEqual([
      { rule: 'copies', fullName: 'Moana - Curious Explorer', quantity: 5, limit: 4 },
    ]);
  });

  it('allows 4 Pawpsicle only with Nick Wilde', () => {
    const deck = [...fillers(56, 'Sapphire'), card('Pawpsicle', ['Sapphire'], 4)];
    expect(getCoconutViolations(deck, 'nick-wilde-wily-fox')).toEqual([]);
    expect(getCoconutViolations(deck, MOANA)).toEqual([
      { rule: 'copies', fullName: 'Pawpsicle', quantity: 4, limit: 1 },
    ]);
  });

  it('keeps cards that set their own copy limit', () => {
    const deck = [...fillers(50, 'Amber'), card('Dalmatian Puppy - Tail Wagger', ['Amber'], 10)];
    expect(getCoconutViolations(deck, 'stitch-rock-star')).toEqual([]);
  });

  it('rejects more than 3 inks', () => {
    const deck = [...fillers(15, 'Sapphire'), ...fillers(15, 'Amber'), ...fillers(15, 'Steel'), ...fillers(15, 'Ruby')];
    const violations = getCoconutViolations(deck, MOANA);
    expect(violations).toHaveLength(1);
    expect(violations[0].rule).toBe('maxInks');
  });

  it('requires the coconut ink', () => {
    const deck = [...fillers(30, 'Amber'), ...fillers(30, 'Steel')];
    expect(getCoconutViolations(deck, MOANA)).toEqual([{ rule: 'missingCoconutInk', ink: 'Sapphire' }]);
  });

  it('rejects banned cards', () => {
    const deck = [...fillers(59, 'Emerald'), card('Bend to My Will', ['Emerald'])];
    expect(getCoconutViolations(deck, 'robin-hood-sneaky-sleuth')).toEqual([
      { rule: 'banned', fullName: 'Bend to My Will' },
    ]);
  });
});
