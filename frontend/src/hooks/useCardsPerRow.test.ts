import { describe, it, expect } from 'vitest';
import { computeCardsPerRow, CARD_LIST_BREAKPOINTS, IMAGE_GRID_BREAKPOINTS, MAX_COLUMNS } from './useCardsPerRow';

describe('computeCardsPerRow', () => {
  it('returns the current responsive default when there is no offset', () => {
    expect(computeCardsPerRow(390, 360, CARD_LIST_BREAKPOINTS, 0).columns).toBe(2);
    expect(computeCardsPerRow(1024, 990, CARD_LIST_BREAKPOINTS, 0).columns).toBe(4);
    expect(computeCardsPerRow(1440, 1400, CARD_LIST_BREAKPOINTS, 0).columns).toBe(5);
    expect(computeCardsPerRow(1600, 1560, CARD_LIST_BREAKPOINTS, 0).columns).toBe(8);
    expect(computeCardsPerRow(2560, 2500, CARD_LIST_BREAKPOINTS, 0).columns).toBe(9);
    expect(computeCardsPerRow(700, 670, IMAGE_GRID_BREAKPOINTS, 0).columns).toBe(3);
  });

  it('shifts the default by the offset at every width', () => {
    expect(computeCardsPerRow(1440, 1400, CARD_LIST_BREAKPOINTS, 2).columns).toBe(7);
    expect(computeCardsPerRow(1024, 990, CARD_LIST_BREAKPOINTS, -2).columns).toBe(2);
  });

  it('never goes below one column', () => {
    expect(computeCardsPerRow(390, 360, CARD_LIST_BREAKPOINTS, -5).columns).toBe(1);
  });

  it('caps the columns to what fits on screen', () => {
    // 360px / 85px = 4 columns max on a phone
    const phone = computeCardsPerRow(390, 360, CARD_LIST_BREAKPOINTS, 5);
    expect(phone.max).toBe(4);
    expect(phone.columns).toBe(4);
    // Very wide screens are capped at MAX_COLUMNS
    expect(computeCardsPerRow(3840, 3800, CARD_LIST_BREAKPOINTS, 20).columns).toBe(MAX_COLUMNS);
  });

  it('keeps the default even if the grid is narrower than the breakpoint suggests', () => {
    const result = computeCardsPerRow(1600, 600, CARD_LIST_BREAKPOINTS, 0);
    expect(result.columns).toBe(8);
    expect(result.max).toBe(8);
  });
});
