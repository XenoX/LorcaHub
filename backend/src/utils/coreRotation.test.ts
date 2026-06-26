import { describe, it, expect } from 'vitest';
import {
  computeCoreLegalSetCodes,
  deriveCoreAllowedGuarded,
  type SetForRotation,
} from './coreRotation';

// Real expansion sets (mirrors the production DB at the time of writing).
// CORE keeps the 2 most-recent blocks of 4 expansions whose first set has released.
const SETS: SetForRotation[] = [
  { setCode: '1', type: 'expansion', releaseDate: new Date('2023-09-01') },
  { setCode: '2', type: 'expansion', releaseDate: new Date('2023-12-01') },
  { setCode: '3', type: 'expansion', releaseDate: new Date('2024-03-08') },
  { setCode: '4', type: 'expansion', releaseDate: new Date('2024-05-31') },
  { setCode: '5', type: 'expansion', releaseDate: new Date('2024-08-23') },
  { setCode: '6', type: 'expansion', releaseDate: new Date('2024-11-25') },
  { setCode: '7', type: 'expansion', releaseDate: new Date('2025-03-21') },
  { setCode: '8', type: 'expansion', releaseDate: new Date('2025-06-06') },
  { setCode: '9', type: 'expansion', releaseDate: new Date('2025-09-05') },
  { setCode: '10', type: 'expansion', releaseDate: new Date('2025-11-14') },
  { setCode: '11', type: 'expansion', releaseDate: new Date('2026-02-20') },
  { setCode: '12', type: 'expansion', releaseDate: new Date('2026-05-15') },
  { setCode: '13', type: 'expansion', releaseDate: new Date('2026-07-24') }, // Invasion Épineuse
  // Non-expansion sets must never appear in the CORE window
  { setCode: 'Q1', type: 'expansion-quest', releaseDate: new Date('2024-01-01') },
  { setCode: 'Q2', type: 'expansion-quest', releaseDate: new Date('2024-06-01') },
  { setCode: 'P1', type: 'promo', releaseDate: new Date('2023-09-01') },
];

describe('computeCoreLegalSetCodes', () => {
  it('keeps blocks 2 and 3 (sets 5-12) legal before Invasion Épineuse releases', () => {
    const now = new Date('2026-06-26'); // before set 13 release
    const legal = computeCoreLegalSetCodes(SETS, now);

    // Block 2 (5-8) + Block 3 (9-12) are legal
    for (const code of ['5', '6', '7', '8', '9', '10', '11', '12']) {
      expect(legal.has(code)).toBe(true);
    }
    // Block 1 (1-4) has rotated out, set 13 not released yet
    for (const code of ['1', '2', '3', '4', '13']) {
      expect(legal.has(code)).toBe(false);
    }
  });

  it('rotates block 2 out once Invasion Épineuse has released', () => {
    const now = new Date('2026-08-01'); // after set 13 release
    const legal = computeCoreLegalSetCodes(SETS, now);

    // Block 3 (9-12) + Block 4 (13) are legal
    for (const code of ['9', '10', '11', '12', '13']) {
      expect(legal.has(code)).toBe(true);
    }
    // Block 2 (5-8) is now rotated
    for (const code of ['5', '6', '7', '8']) {
      expect(legal.has(code)).toBe(false);
    }
  });

  it('never includes non-expansion sets (quests, promos)', () => {
    const legal = computeCoreLegalSetCodes(SETS, new Date('2026-06-26'));
    expect(legal.has('Q1')).toBe(false);
    expect(legal.has('Q2')).toBe(false);
    expect(legal.has('P1')).toBe(false);
  });

  it('ignores not-yet-released blocks when selecting the 2 most recent', () => {
    // At a time when only blocks 1 and 2 have released, CORE = blocks 1 and 2
    const now = new Date('2024-09-01'); // set 5 (block 2 first set) released, set 9 not
    const legal = computeCoreLegalSetCodes(SETS, now);
    for (const code of ['1', '2', '3', '4', '5', '6', '7', '8']) {
      expect(legal.has(code)).toBe(true);
    }
    expect(legal.has('9')).toBe(false);
  });

  it('treats a block as released as soon as its first set is out (partial block)', () => {
    const partial: SetForRotation[] = [
      { setCode: '9', type: 'expansion', releaseDate: new Date('2025-09-05') },
      { setCode: '10', type: 'expansion', releaseDate: new Date('2025-11-14') },
      { setCode: '11', type: 'expansion', releaseDate: new Date('2026-02-20') },
      { setCode: '12', type: 'expansion', releaseDate: new Date('2026-05-15') },
      { setCode: '13', type: 'expansion', releaseDate: new Date('2026-07-24') },
    ];
    const legal = computeCoreLegalSetCodes(partial, new Date('2026-08-01'));
    // Only block 4 (just set 13) is the most recent; block 3 (9-12) is the other → both legal
    for (const code of ['9', '10', '11', '12', '13']) {
      expect(legal.has(code)).toBe(true);
    }
  });

  it('handles unreleased sets with null releaseDate as not released', () => {
    const sets: SetForRotation[] = [
      { setCode: '5', type: 'expansion', releaseDate: new Date('2024-08-23') },
      { setCode: '6', type: 'expansion', releaseDate: null },
    ];
    const legal = computeCoreLegalSetCodes(sets, new Date('2026-06-26'));
    expect(legal.has('5')).toBe(true);
    expect(legal.has('6')).toBe(true); // same block as 5, block is released via set 5
  });
});

describe('deriveCoreAllowedGuarded', () => {
  const legal = computeCoreLegalSetCodes(SETS, new Date('2026-06-26')); // sets 5-12 legal

  it('keeps a card legal when the source already says it is CORE-legal', () => {
    expect(
      deriveCoreAllowedGuarded({
        sourceCoreAllowed: true,
        setCode: '5',
        coreBannedSince: null,
        coreLegalSetCodes: legal,
      })
    ).toBe(true);
  });

  it('defers a premature rotation: source says rotated but set is still in the CORE window', () => {
    expect(
      deriveCoreAllowedGuarded({
        sourceCoreAllowed: false, // Ravensburger flagged it early
        setCode: '5',
        coreBannedSince: null,
        coreLegalSetCodes: legal,
      })
    ).toBe(true);
  });

  it('honors an individual ban even inside a CORE-legal set', () => {
    expect(
      deriveCoreAllowedGuarded({
        sourceCoreAllowed: false,
        setCode: '5',
        coreBannedSince: new Date('2025-01-01'),
        coreLegalSetCodes: legal,
      })
    ).toBe(false);
  });

  it('keeps an already-rotated block (block 1) rotated', () => {
    expect(
      deriveCoreAllowedGuarded({
        sourceCoreAllowed: false,
        setCode: '1',
        coreBannedSince: null,
        coreLegalSetCodes: legal,
      })
    ).toBe(false);
  });

  it('does not re-enable a non-expansion set the source rotated', () => {
    expect(
      deriveCoreAllowedGuarded({
        sourceCoreAllowed: false,
        setCode: 'Q1',
        coreBannedSince: null,
        coreLegalSetCodes: legal,
      })
    ).toBe(false);
  });

  it('rotates block 2 out after the release date (legal set codes no longer include it)', () => {
    const legalAfter = computeCoreLegalSetCodes(SETS, new Date('2026-08-01'));
    expect(
      deriveCoreAllowedGuarded({
        sourceCoreAllowed: false,
        setCode: '5',
        coreBannedSince: null,
        coreLegalSetCodes: legalAfter,
      })
    ).toBe(false);
  });
});
