import { describe, it, expect } from 'vitest';
import { extractPromoSection } from './promoSection';

describe('extractPromoSection', () => {
  it.each([
    ['3/CC1 EN 6', 'CC1'],
    ['17/PD1 EN 13', 'PD1'],
    ['8/PD1 FR 13', 'PD1'],
    ['16/D23 EN 7', 'D23'],
    ['2/DIS EN 5', 'DIS'],
    ['5/C1 EN 1', 'C1'],
    ['41/P1 JA 2', 'P1'],
    ['15/P2 EN 1', 'P2'],
    ['31/P3 DE 11', 'P3'],
    ['9/P4 DE 13', 'P4'],
    ['24A/P2 FR 7', 'P2'],
    ['1TFC EN 1/P1', 'P1'], // early format, section at the very end with no trailing space
    ['2/35 DE Q2', 'Q2'], // quest section at the end
    ['1/31 FR Q1', 'Q1'],
  ])('extracts %s from "%s"', (cardIdentifier, expected) => {
    expect(extractPromoSection(cardIdentifier)).toBe(expected);
  });

  it.each([
    ['17/204 EN 13'], // regular numbered card
    ['1/1 EN 1'],
    [''],
  ])('returns null for a regular card identifier "%s"', (cardIdentifier) => {
    expect(extractPromoSection(cardIdentifier)).toBeNull();
  });
});
