import { describe, it, expect } from 'vitest';
import { getEffectiveKeyCardId } from './deckKeyCard';

const dc = (cardId: string, quantity: number, cost: number, isSideboard = false) => ({ cardId, quantity, isSideboard, card: { cost } });

describe('getEffectiveKeyCardId', () => {
  it('keeps the chosen card while it is in the main deck', () => {
    expect(getEffectiveKeyCardId([dc('a', 4, 1), dc('b', 1, 2)], 'b')).toBe('b');
  });

  it('ignores a chosen card that is only in the sideboard or gone', () => {
    expect(getEffectiveKeyCardId([dc('a', 4, 1), dc('b', 1, 2, true)], 'b')).toBe('a');
    expect(getEffectiveKeyCardId([dc('a', 4, 1)], 'gone')).toBe('a');
  });

  it('falls back to the most played card, then highest cost, then id', () => {
    expect(getEffectiveKeyCardId([dc('a', 2, 5), dc('b', 4, 1)], null)).toBe('b');
    expect(getEffectiveKeyCardId([dc('a', 4, 3), dc('b', 4, 6)], null)).toBe('b');
    expect(getEffectiveKeyCardId([dc('b', 4, 3), dc('a', 4, 3)], null)).toBe('a');
  });

  it('returns null for an empty main deck', () => {
    expect(getEffectiveKeyCardId([dc('a', 4, 3, true)], null)).toBeNull();
  });
});
