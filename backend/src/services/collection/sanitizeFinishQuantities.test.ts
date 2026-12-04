import { describe, it, expect, vi } from 'vitest';

vi.mock('@prisma/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@prisma/client')>();
  return { ...actual, PrismaClient: vi.fn(function () { return { $disconnect: vi.fn() }; }) };
});
vi.mock('../../config/redis', () => ({ redisClient: {} }));

import { sanitizeFinishQuantities } from './CollectionService';

const foilOnly = { hasNonFoil: false, hasFoil: true };
const nonFoilOnly = { hasNonFoil: true, hasFoil: false };
const both = { hasNonFoil: true, hasFoil: true };

describe('sanitizeFinishQuantities', () => {
  it('leaves cards available in both finishes untouched', () => {
    expect(sanitizeFinishQuantities(both, 2, 1, 'drop')).toEqual({ quantity: 2, foilQuantity: 1 });
    expect(sanitizeFinishQuantities(both, 2, 1, 'move-or-drop')).toEqual({ quantity: 2, foilQuantity: 1 });
  });

  it('drops copies in a missing finish', () => {
    expect(sanitizeFinishQuantities(foilOnly, 1, 1, 'drop')).toEqual({ quantity: 0, foilQuantity: 1 });
    expect(sanitizeFinishQuantities(foilOnly, 3, 0, 'drop')).toEqual({ quantity: 0, foilQuantity: 0 });
    expect(sanitizeFinishQuantities(nonFoilOnly, 4, 1, 'drop')).toEqual({ quantity: 4, foilQuantity: 0 });
  });

  it('moves copies to the existing finish when it is empty', () => {
    // Enchanted entered as non-foil
    expect(sanitizeFinishQuantities(foilOnly, 3, 0, 'move-or-drop')).toEqual({ quantity: 0, foilQuantity: 3 });
    // Non-foil-only promo entered as foil
    expect(sanitizeFinishQuantities(nonFoilOnly, 0, 2, 'move-or-drop')).toEqual({ quantity: 2, foilQuantity: 0 });
  });

  it('discards duplicates when the existing finish already has copies', () => {
    // Reported case: 7/DIS stored as 1 non-foil + 1 foil, but only exists in foil
    expect(sanitizeFinishQuantities(foilOnly, 1, 1, 'move-or-drop')).toEqual({ quantity: 0, foilQuantity: 1 });
    // Reported case: 23/P3 stored as 4 non-foil + 1 foil, but only exists in non-foil
    expect(sanitizeFinishQuantities(nonFoilOnly, 4, 1, 'move-or-drop')).toEqual({ quantity: 4, foilQuantity: 0 });
  });

  it('leaves a card with no finish at all untouched', () => {
    expect(sanitizeFinishQuantities({ hasNonFoil: false, hasFoil: false }, 1, 1, 'drop')).toEqual({ quantity: 1, foilQuantity: 1 });
  });
});
