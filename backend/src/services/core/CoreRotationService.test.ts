import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createPrismaMock } from '../../test-utils/prisma-mock';

// Stable mock fns so we can assert on them.
const setFindMany = vi.fn();
const setUpdate = vi.fn();
const cardFindMany = vi.fn();
const cardUpdateMany = vi.fn();
const deckFindMany = vi.fn();
const deckUpdate = vi.fn();

vi.mock('../../config/database', () => ({
  prisma: createPrismaMock({
    set: { findMany: (...a: any[]) => setFindMany(...a), update: (...a: any[]) => setUpdate(...a) },
    card: {
      findMany: (...a: any[]) => cardFindMany(...a),
      updateMany: (...a: any[]) => cardUpdateMany(...a),
    },
    deck: {
      findMany: (...a: any[]) => deckFindMany(...a),
      update: (...a: any[]) => deckUpdate(...a),
    },
  }),
}));

vi.mock('../../config/redis', () => ({
  connectRedis: vi.fn().mockResolvedValue(undefined),
}));

import { recomputeCoreLegality } from './CoreRotationService';

// Full set rows (Prisma mock ignores `select`, so one shape serves every findMany).
const SETS = [
  { id: 'set-1', setCode: '1', type: 'expansion', releaseDate: new Date('2023-09-01'), coreAllowed: true },
  { id: 'set-2', setCode: '2', type: 'expansion', releaseDate: new Date('2023-12-01'), coreAllowed: true },
  { id: 'set-3', setCode: '3', type: 'expansion', releaseDate: new Date('2024-03-08'), coreAllowed: true },
  { id: 'set-4', setCode: '4', type: 'expansion', releaseDate: new Date('2024-05-31'), coreAllowed: true },
  { id: 'set-5', setCode: '5', type: 'expansion', releaseDate: new Date('2024-08-23'), coreAllowed: true },
  { id: 'set-6', setCode: '6', type: 'expansion', releaseDate: new Date('2024-11-25'), coreAllowed: true },
  { id: 'set-7', setCode: '7', type: 'expansion', releaseDate: new Date('2025-03-21'), coreAllowed: true },
  { id: 'set-8', setCode: '8', type: 'expansion', releaseDate: new Date('2025-06-06'), coreAllowed: true },
  { id: 'set-9', setCode: '9', type: 'expansion', releaseDate: new Date('2025-09-05'), coreAllowed: true },
  { id: 'set-10', setCode: '10', type: 'expansion', releaseDate: new Date('2025-11-14'), coreAllowed: true },
  { id: 'set-11', setCode: '11', type: 'expansion', releaseDate: new Date('2026-02-20'), coreAllowed: true },
  { id: 'set-12', setCode: '12', type: 'expansion', releaseDate: new Date('2026-05-15'), coreAllowed: true },
  { id: 'set-13', setCode: '13', type: 'expansion', releaseDate: new Date('2026-07-18'), coreAllowed: true },
  { id: 'set-P1', setCode: 'P1', type: 'promo', releaseDate: new Date('2023-09-01'), coreAllowed: true },
];

const CARDS = [
  { id: 'c5', setCode: '5', coreAllowed: true, coreBannedSince: null }, // rotates out
  { id: 'c9', setCode: '9', coreAllowed: true, coreBannedSince: null }, // stays legal
  { id: 'cP', setCode: 'P1', coreAllowed: true, coreBannedSince: null }, // promo follows source
];

// A CORE deck containing the now-rotated set-5 card (card data reflects post-recompute state).
const ROTATED_DECK = {
  id: 'deck-1',
  name: 'Old Bloc 2 deck',
  format: 'CORE',
  isValid: true,
  deckCards: [
    {
      isSideboard: false,
      quantity: 60,
      card: {
        coreAllowed: false,
        infinityAllowed: true,
        colors: ['Amber'],
        translations: [{ name: 'Some Card', language: 'en' }],
      },
    },
  ],
};

// After set 13 released, CORE = blocks 3+4 → sets 9-13.
const NOW = new Date('2026-08-01');

beforeEach(() => {
  vi.clearAllMocks();
  setFindMany.mockResolvedValue(SETS);
  setUpdate.mockResolvedValue({});
  cardFindMany.mockResolvedValue(CARDS);
  cardUpdateMany.mockResolvedValue({ count: 1 });
  deckFindMany.mockResolvedValueOnce([ROTATED_DECK]).mockResolvedValue([]);
  deckUpdate.mockResolvedValue({});
});

describe('recomputeCoreLegality (date-authoritative)', () => {
  it('reports the date-based CORE window (blocks 3+4 = sets 9-13)', async () => {
    const stats = await recomputeCoreLegality({ now: NOW, reloadCaches: false });
    expect(stats.coreLegalSetCodes).toEqual(['10', '11', '12', '13', '9']);
  });

  it('rotates expansion set 5 out and leaves set 9 untouched', async () => {
    await recomputeCoreLegality({ now: NOW, reloadCaches: false });

    const updatedSetCalls = setUpdate.mock.calls.map((c) => c[0]);
    // set 5 rotated to false
    expect(updatedSetCalls).toContainEqual(
      expect.objectContaining({ where: { id: 'set-5' }, data: { coreAllowed: false } })
    );
    // set 9 already legal and in-window → never updated
    expect(updatedSetCalls.some((c) => c.where.id === 'set-9')).toBe(false);
    // promo P1 follows its source flag (true) → unchanged
    expect(updatedSetCalls.some((c) => c.where.id === 'set-P1')).toBe(false);
  });

  it('disables the rotated set-5 card while keeping the set-9 card and the promo', async () => {
    await recomputeCoreLegality({ now: NOW, reloadCaches: false });

    // Exactly one bulk write, disabling only c5.
    expect(cardUpdateMany).toHaveBeenCalledTimes(1);
    expect(cardUpdateMany).toHaveBeenCalledWith({
      where: { id: { in: ['c5'] } },
      data: { coreAllowed: false },
    });
  });

  it('downgrades a CORE deck holding a rotated card to INFINITY', async () => {
    await recomputeCoreLegality({ now: NOW, reloadCaches: false });

    expect(deckUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'deck-1' },
        data: expect.objectContaining({ format: 'INFINITY' }),
      })
    );
  });

  it('writes nothing in dry-run mode', async () => {
    const stats = await recomputeCoreLegality({ now: NOW, dryRun: true, reloadCaches: false });

    expect(setUpdate).not.toHaveBeenCalled();
    expect(cardUpdateMany).not.toHaveBeenCalled();
    expect(deckUpdate).not.toHaveBeenCalled();
    // Diff is still computed and reported.
    expect(stats.cardsChanged).toBe(1);
  });
});
