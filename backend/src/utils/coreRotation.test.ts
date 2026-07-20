import { describe, it, expect } from 'vitest';
import {
  computeCoreLegalSetCodes,
  buildCoreLegalityContext,
  getExpansionSetCodes,
  deriveCoreAllowedByDate,
  type SetForRotation,
} from './coreRotation';

// Real expansion sets (mirrors the production DB at the time of writing).
// CORE keeps the 2 most-recent blocks of 4 expansions whose first set has released.
const set = (
  setCode: string,
  type: string,
  prereleaseDate: string | null,
  releaseDate: string | null
): SetForRotation => ({
  setCode,
  type,
  prereleaseDate: prereleaseDate ? new Date(prereleaseDate) : null,
  releaseDate: releaseDate ? new Date(releaseDate) : null,
});

const SETS: SetForRotation[] = [
  set('1', 'expansion', '2023-08-18', '2023-09-01'),
  set('2', 'expansion', '2023-11-17', '2023-12-01'),
  set('3', 'expansion', '2024-02-23', '2024-03-08'),
  set('4', 'expansion', '2024-05-17', '2024-05-31'),
  set('5', 'expansion', '2024-08-09', '2024-08-23'),
  set('6', 'expansion', '2024-11-15', '2024-11-25'),
  set('7', 'expansion', '2025-03-07', '2025-03-21'),
  set('8', 'expansion', '2025-05-30', '2025-06-06'),
  set('9', 'expansion', '2025-08-29', '2025-09-05'),
  set('10', 'expansion', '2025-11-07', '2025-11-14'),
  set('11', 'expansion', '2026-02-13', '2026-02-20'),
  set('12', 'expansion', '2026-05-08', '2026-05-15'),
  // Invasion Épineuse — prereleased 2026-07-17, general release a week later.
  set('13', 'expansion', '2026-07-17', '2026-07-24'),
  // Non-expansion sets must never appear in the CORE window
  set('Q1', 'expansion-quest', '2024-01-01', '2024-01-01'),
  set('Q2', 'expansion-quest', '2024-06-01', '2024-06-01'),
  set('P1', 'promo', '2023-09-01', '2023-09-01'),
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
      set('9', 'expansion', '2025-08-29', '2025-09-05'),
      set('10', 'expansion', '2025-11-07', '2025-11-14'),
      set('11', 'expansion', '2026-02-13', '2026-02-20'),
      set('12', 'expansion', '2026-05-08', '2026-05-15'),
      set('13', 'expansion', '2026-07-17', '2026-07-24'),
    ];
    const legal = computeCoreLegalSetCodes(partial, new Date('2026-08-01'));
    // Only block 4 (just set 13) is the most recent; block 3 (9-12) is the other → both legal
    for (const code of ['9', '10', '11', '12', '13']) {
      expect(legal.has(code)).toBe(true);
    }
  });

  it('handles unreleased sets with null dates as not started', () => {
    const sets: SetForRotation[] = [
      set('5', 'expansion', '2024-08-09', '2024-08-23'),
      set('6', 'expansion', null, null),
    ];
    const legal = computeCoreLegalSetCodes(sets, new Date('2026-06-26'));
    expect(legal.has('5')).toBe(true);
    expect(legal.has('6')).toBe(true); // same block as 5, block is started via set 5
  });

  it('rotates a block out at the new block PRERELEASE, before its general release', () => {
    // Real 2026 scenario: on 2026-07-20 set 13 is prereleased (2026-07-17) but not yet
    // released (2026-07-24). Rotation must already be in effect → block 2 (5-8) is out.
    const now = new Date('2026-07-20');
    const legal = computeCoreLegalSetCodes(SETS, now);
    for (const code of ['9', '10', '11', '12', '13']) {
      expect(legal.has(code)).toBe(true);
    }
    for (const code of ['5', '6', '7', '8']) {
      expect(legal.has(code)).toBe(false);
    }
  });
});

describe('getExpansionSetCodes', () => {
  it('returns only expansion setCodes, excluding quests and promos', () => {
    const codes = getExpansionSetCodes(SETS);
    for (const code of ['1', '5', '9', '13']) {
      expect(codes.has(code)).toBe(true);
    }
    expect(codes.has('Q1')).toBe(false);
    expect(codes.has('Q2')).toBe(false);
    expect(codes.has('P1')).toBe(false);
  });
});

describe('deriveCoreAllowedByDate', () => {
  // Before set 13 releases: sets 5-12 are in the CORE window.
  const context = buildCoreLegalityContext(SETS, new Date('2026-06-26'));

  it('keeps an expansion legal when it is inside the date-based CORE window', () => {
    expect(
      deriveCoreAllowedByDate({
        sourceCoreAllowed: true,
        setCode: '5',
        coreBannedSince: null,
        context,
      })
    ).toBe(true);
  });

  it('defers a premature rotation: source says rotated but the set is still in the window', () => {
    expect(
      deriveCoreAllowedByDate({
        sourceCoreAllowed: false, // Ravensburger flagged it early
        setCode: '5',
        coreBannedSince: null,
        context,
      })
    ).toBe(true);
  });

  it('rotates an expansion OUT even when the source still says it is legal', () => {
    // Block 1 (set 1) has rotated out; the source lagging behind must not keep it legal.
    expect(
      deriveCoreAllowedByDate({
        sourceCoreAllowed: true,
        setCode: '1',
        coreBannedSince: null,
        context,
      })
    ).toBe(false);
  });

  it('honors an individual ban even inside a CORE-legal set', () => {
    expect(
      deriveCoreAllowedByDate({
        sourceCoreAllowed: true,
        setCode: '5',
        coreBannedSince: new Date('2025-01-01'),
        context,
      })
    ).toBe(false);
  });

  it('lets a non-expansion set follow the source flag (legal)', () => {
    expect(
      deriveCoreAllowedByDate({
        sourceCoreAllowed: true,
        setCode: 'Q1',
        coreBannedSince: null,
        context,
      })
    ).toBe(true);
  });

  it('lets a non-expansion set follow the source flag (rotated)', () => {
    expect(
      deriveCoreAllowedByDate({
        sourceCoreAllowed: false,
        setCode: 'P1',
        coreBannedSince: null,
        context,
      })
    ).toBe(false);
  });

  it('rotates block 2 (sets 5-8) out once Invasion Épineuse has released', () => {
    const after = buildCoreLegalityContext(SETS, new Date('2026-08-01'));
    for (const code of ['5', '6', '7', '8']) {
      expect(
        deriveCoreAllowedByDate({
          sourceCoreAllowed: true, // source still flags them legal
          setCode: code,
          coreBannedSince: null,
          context: after,
        })
      ).toBe(false);
    }
    // Reprints in set 9+ keep their own legal setCode.
    for (const code of ['9', '10', '11', '12', '13']) {
      expect(
        deriveCoreAllowedByDate({
          sourceCoreAllowed: false,
          setCode: code,
          coreBannedSince: null,
          context: after,
        })
      ).toBe(true);
    }
  });
});
