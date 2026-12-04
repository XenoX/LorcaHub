import { describe, it, expect, vi } from 'vitest';

vi.mock('@prisma/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@prisma/client')>();
  return { ...actual, PrismaClient: vi.fn(function () { return { $disconnect: vi.fn() }; }) };
});
vi.mock('../../config/redis', () => ({ redisClient: {} }));

import { planWishlistAdditions, isReprintGroupEligible, type WishlistCandidate } from './CollectionService';

function card(id: string, overrides: Partial<WishlistCandidate> = {}): WishlistCandidate {
  return {
    id,
    rarity: 'RARE',
    hasNonFoil: true,
    hasFoil: true,
    fullName: 'Mickey Mouse - Brave Little Tailor',
    setCode: '1',
    number: 1,
    ...overrides,
  };
}

function plan(
  cards: WishlistCandidate[],
  owned: Record<string, number>,
  options: { considerReprints?: boolean; includeAlternateVersions?: boolean; reprintPool?: WishlistCandidate[]; threshold?: number; foilMode?: 'all' | 'foil' | 'non-foil' } = {},
) {
  return planWishlistAdditions({
    cards,
    reprintPool: options.reprintPool ?? cards,
    getOwnedCount: (id) => owned[id] ?? 0,
    threshold: options.threshold ?? 4,
    foilMode: options.foilMode ?? 'all',
    considerReprints: options.considerReprints ?? false,
    includeAlternateVersions: options.includeAlternateVersions ?? false,
  }).map(({ card: c, quantity }) => ({ id: c.id, quantity }));
}

describe('isReprintGroupEligible', () => {
  it('only pools classic rarities by default', () => {
    expect(isReprintGroupEligible('LEGENDARY', false)).toBe(true);
    expect(isReprintGroupEligible('ENCHANTED', false)).toBe(false);
    expect(isReprintGroupEligible('SPECIAL', false)).toBe(false);
  });

  it('pools every rarity with alternate versions', () => {
    expect(isReprintGroupEligible('ENCHANTED', true)).toBe(true);
    expect(isReprintGroupEligible('EPIC', true)).toBe(true);
    expect(isReprintGroupEligible('ICONIC', true)).toBe(true);
    expect(isReprintGroupEligible('SPECIAL', true)).toBe(true);
  });
});

describe('planWishlistAdditions', () => {
  it('tops up each card on its own without reprints', () => {
    const cards = [card('a'), card('b', { setCode: '9' })];
    expect(plan(cards, { a: 1 })).toEqual([
      { id: 'a', quantity: 3 },
      { id: 'b', quantity: 4 },
    ]);
  });

  it('adds only the missing copies once, on the most recent chapter, with reprints', () => {
    const cards = [card('set1'), card('set9', { setCode: '9' })];
    expect(plan(cards, { set1: 2 }, { considerReprints: true })).toEqual([
      { id: 'set9', quantity: 2 },
    ]);
  });

  it('adds nothing when the copies across reprints already reach the target', () => {
    const cards = [card('set1'), card('set9', { setCode: '9' })];
    expect(plan(cards, { set1: 2, set9: 2 }, { considerReprints: true })).toEqual([]);
  });

  it('ignores enchanted copies by default', () => {
    const base = card('base');
    const enchanted = card('ench', { rarity: 'ENCHANTED', number: 210 });
    expect(plan([base], { ench: 4 }, { considerReprints: true, reprintPool: [base, enchanted] })).toEqual([
      { id: 'base', quantity: 4 },
    ]);
  });

  it('counts enchanted and promo copies with alternate versions', () => {
    const base = card('base');
    const enchanted = card('ench', { rarity: 'ENCHANTED', number: 210 });
    const promo = card('promo', { rarity: 'SPECIAL', setCode: 'P1', number: 3 });
    const pool = [base, enchanted, promo];

    expect(plan([base], { ench: 1, promo: 3 }, { considerReprints: true, includeAlternateVersions: true, reprintPool: pool })).toEqual([]);
    expect(plan([base], { ench: 1, promo: 1 }, { considerReprints: true, includeAlternateVersions: true, reprintPool: pool })).toEqual([
      { id: 'base', quantity: 2 },
    ]);
  });

  it('prefers the classic version over an enchanted one when both are filtered in', () => {
    const base = card('base');
    const enchanted = card('ench', { rarity: 'ENCHANTED', number: 210, setCode: '9' });
    expect(plan([enchanted, base], {}, { considerReprints: true, includeAlternateVersions: true })).toEqual([
      { id: 'base', quantity: 4 },
    ]);
  });

  it('prefers a version available in the requested finish', () => {
    const foilOnly = card('foil-only', { setCode: '9', hasNonFoil: false });
    const both = card('both', { setCode: '1' });
    expect(plan([foilOnly, both], {}, { considerReprints: true, foilMode: 'non-foil' })).toEqual([
      { id: 'both', quantity: 4 },
    ]);
  });

  it('treats cards with different names separately', () => {
    const mickey = card('mickey');
    const minnie = card('minnie', { fullName: 'Minnie Mouse - Beloved Princess' });
    expect(plan([mickey, minnie], { mickey: 4 }, { considerReprints: true })).toEqual([
      { id: 'minnie', quantity: 4 },
    ]);
  });
});
