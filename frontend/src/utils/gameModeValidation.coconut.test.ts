import { describe, it, expect } from 'vitest';
import type { DeckWithCards } from '../types/deck.types';
import { coconutConfig, suggestCoconutKey, validateDeckForGameMode } from './gameModeValidation';

let nextId = 0;
const card = (fullName: string, colors: string[], quantity = 1, isSideboard = false) => {
  const [name, version] = fullName.split(' - ');
  const cardId = `card-${nextId++}`;
  return {
    cardId,
    quantity,
    isSideboard,
    card: { id: cardId, colors, translations: [{ language: 'en', name, version: version ?? null, fullName }] },
  };
};

const fillers = (count: number, ink: string) =>
  Array.from({ length: count }, (_, i) => card(`${ink} Filler ${i}`, [ink]));

const deckOf = (deckCards: ReturnType<typeof card>[]) => ({ deckCards } as unknown as DeckWithCards);

const failedRules = (deck: DeckWithCards, key: string) =>
  validateDeckForGameMode(deck, coconutConfig(key)!, 'en').rules.filter(r => !r.passed);

describe('Format Coconut validation', () => {
  it('returns no config for an unknown Coconut', () => {
    expect(coconutConfig('nope')).toBeUndefined();
    expect(coconutConfig(null)).toBeUndefined();
  });

  it('accepts a valid 3-ink singleton deck with 4 copies of the associated character', () => {
    const deck = deckOf([
      card('Moana - Curious Explorer', ['Sapphire'], 4),
      ...fillers(20, 'Sapphire'),
      ...fillers(18, 'Amber'),
      ...fillers(18, 'Steel'),
    ]);
    expect(failedRules(deck, 'moana-curious-explorer')).toEqual([]);
  });

  it('counts printings together and limits other cards to 1', () => {
    const deck = deckOf([
      ...fillers(55, 'Sapphire'),
      card('Moana - Curious Explorer', ['Sapphire'], 3),
      card('Moana - Curious Explorer', ['Sapphire'], 2),
      card('Other - Card', ['Sapphire'], 2),
    ]);
    const failed = failedRules(deck, 'moana-curious-explorer');
    expect(failed.map(r => r.ruleId)).toEqual(['coconutCopies']);
    expect(failed[0].detail).toBe('Moana - Curious Explorer (5/4), Other - Card (2/1)');
  });

  it('allows 4 Pawpsicle only with Nick Wilde', () => {
    const deck = deckOf([...fillers(56, 'Sapphire'), card('Pawpsicle', ['Sapphire'], 4)]);
    expect(failedRules(deck, 'nick-wilde-wily-fox')).toEqual([]);
    expect(failedRules(deck, 'moana-curious-explorer').map(r => r.ruleId)).toEqual(['coconutCopies']);
  });

  it('requires the Coconut ink and at most 3 inks', () => {
    const missingInk = deckOf([...fillers(30, 'Amber'), ...fillers(30, 'Steel')]);
    expect(failedRules(missingInk, 'moana-curious-explorer')).toEqual([
      { ruleId: 'coconutInks', passed: false, detail: 'Sapphire' },
    ]);

    const fourInks = deckOf([...fillers(15, 'Sapphire'), ...fillers(15, 'Amber'), ...fillers(15, 'Steel'), ...fillers(15, 'Ruby')]);
    expect(failedRules(fourInks, 'moana-curious-explorer')).toEqual([
      { ruleId: 'coconutInks', passed: false, detail: '4/3' },
    ]);
  });

  it('rejects banned cards and ignores the sideboard', () => {
    const deck = deckOf([...fillers(59, 'Emerald'), card('Bend to My Will', ['Emerald']), card('Side - Card', ['Ruby'], 4, true)]);
    expect(failedRules(deck, 'robin-hood-sneaky-sleuth').map(r => r.ruleId)).toEqual(['bannedCards']);
  });

  it('suggests the Coconut whose character has the most copies', () => {
    const deck = deckOf([
      card('Moana - Curious Explorer', ['Sapphire'], 1),
      card('Mufasa - Ruler of Pride Rock', ['Sapphire'], 3),
      card('Side - Card', ['Sapphire'], 4, true),
    ]);
    expect(suggestCoconutKey(deck)).toBe('mufasa-ruler-of-pride-rock');
    expect(suggestCoconutKey(deckOf(fillers(3, 'Amber')))).toBeUndefined();
  });
});
