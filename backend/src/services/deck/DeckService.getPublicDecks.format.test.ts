import { describe, it, expect, vi, beforeEach } from 'vitest';

// Regression test for prod error 42883:
//   operator does not exist: "DeckFormat" = text
// The hot-ranking raw query in getPublicDecks must cast the bound text param
// to the DeckFormat enum, otherwise Postgres refuses the comparison.

const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    deck: {
      count: vi.fn(),
      findMany: vi.fn(),
    },
    $queryRaw: vi.fn(),
  },
}));

vi.mock('../../config/database', () => ({ prisma: mockPrisma }));

vi.mock('../cards/CardPriceCacheService', () => ({
  CardPriceCacheService: {
    getPricesByCardIds: vi.fn(async () => new Map()),
  },
}));

import { DeckService } from './DeckService';

// Recursively flatten a Prisma.Sql fragment (or nested fragments) back into
// its raw SQL text so we can assert on the generated statement.
function sqlToText(node: any): string {
  if (node == null) return '';
  if (typeof node === 'string') return node;
  if (Array.isArray(node.strings) && Array.isArray(node.values)) {
    return node.strings.reduce((acc: string, s: string, i: number) => {
      return acc + s + (i < node.values.length ? sqlToText(node.values[i]) : '');
    }, '');
  }
  return ''; // scalar bind value: not part of the literal SQL we assert on
}

describe('DeckService.getPublicDecks - format enum cast (regression 42883)', () => {
  let capturedSql = '';

  beforeEach(() => {
    vi.clearAllMocks();
    capturedSql = '';
    mockPrisma.deck.count.mockResolvedValue(0);
    mockPrisma.deck.findMany.mockResolvedValue([]);
    // $queryRaw is invoked as a tagged template: (strings, ...values)
    mockPrisma.$queryRaw.mockImplementation((strings: TemplateStringsArray, ...values: any[]) => {
      capturedSql = strings.reduce((acc, s, i) => {
        return acc + s + (i < values.length ? sqlToText(values[i]) : '');
      }, '');
      return Promise.resolve([]); // empty hot ranking → short-circuits the rest
    });
  });

  it('casts the format param to the DeckFormat enum in the hot-ranking query', async () => {
    // No sortBy + no userId → default "hot" ranking branch that uses $queryRaw
    await DeckService.getPublicDecks('INFINITY');

    expect(mockPrisma.$queryRaw).toHaveBeenCalled();
    expect(capturedSql).toContain('"format" =');
    // The bug was a bare `"format" = $param`; the fix adds the enum cast.
    expect(capturedSql).toContain('::"DeckFormat"');
  });

  it('does not add a format filter when no format is requested', async () => {
    await DeckService.getPublicDecks(undefined);

    expect(mockPrisma.$queryRaw).toHaveBeenCalled();
    expect(capturedSql).not.toContain('"format" =');
  });
});
