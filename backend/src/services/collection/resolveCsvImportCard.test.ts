import { describe, it, expect } from 'vitest';
import {
  buildCardsBySetNumber,
  mapSetIdentifier,
  normalizeCardName,
  resolveCsvImportCardId,
  type CsvImportCaches,
} from './resolveCsvImportCard';

function buildCaches(
  cards: Array<{ id: string; setCode: string; number: number; variant?: string; names: string[] }>
): CsvImportCaches {
  const cardsByKey = new Map<string, string>();
  const namesByCardId = new Map<string, string[]>();
  const cardIdByName = new Map<string, string>();
  for (const card of cards) {
    cardsByKey.set(`${card.setCode}:${card.number}:${card.variant ?? ''}`, card.id);
    const names = card.names.map(normalizeCardName);
    namesByCardId.set(card.id, names);
    for (const name of names) {
      if (!cardIdByName.has(name)) cardIdByName.set(name, card.id);
    }
  }
  return {
    sets: {
      byCode: new Map([['1', '1'], ['7', '7'], ['9', '9'], ['Q1', 'Q1']]),
      byNumber: new Map([[1, '1'], [9, '7'], [12, '9'], [5, 'Q1']]),
    },
    cardsByKey,
    cardsBySetNumber: buildCardsBySetNumber(cardsByKey),
    namesByCardId,
    cardIdByName,
  };
}

const caches = buildCaches([
  { id: 'ariel', setCode: '1', number: 1, names: ['Ariel - On Human Legs', 'Ariel - Sur des jambes humaines'] },
  { id: 'ariel-cc1', setCode: '1', number: 1, variant: 'cc1', names: ['Ariel - Spectacular Singer'] },
  { id: 'dragon-fire-c1', setCode: '1', number: 1, variant: 'c1', names: ['Dragon Fire', 'Feu du dragon'] },
  { id: 'mickey-d23', setCode: '1', number: 1, variant: 'd23', names: ['Mickey Mouse - Brave Little Tailor'] },
  { id: 'mickey-p1', setCode: '1', number: 1, variant: 'p1', names: ['Mickey Mouse - Brave Little Tailor'] },
  { id: 'dragon-fire', setCode: '1', number: 130, names: ['Dragon Fire', 'Feu du dragon'] },
  { id: 'hiro-a', setCode: '7', number: 24, variant: 'a', names: ['Hiro Hamada - Concepteur d’armures'] },
  { id: 'anna-q1', setCode: 'Q1', number: 1, names: ['Anna - Soeur prise au piège'] },
]);

describe('normalizeCardName', () => {
  it('lowercases and normalizes typographic quotes', () => {
    expect(normalizeCardName('  Hiro Hamada - Concepteur d’armures ')).toBe("hiro hamada - concepteur d'armures");
    expect(normalizeCardName('Flotsam - “Bébé” d’Ursula')).toBe('flotsam - "bébé" d\'ursula');
  });
});

describe('mapSetIdentifier', () => {
  it('prefers set codes, strips zero padding and falls back to set numbers', () => {
    expect(mapSetIdentifier('009', caches.sets)).toBe('9');
    expect(mapSetIdentifier('12', caches.sets)).toBe('9');
    expect(mapSetIdentifier('Q1', caches.sets)).toBe('Q1');
    expect(mapSetIdentifier('42', caches.sets)).toBe('42');
  });
});

describe('resolveCsvImportCardId', () => {
  it('matches a regular card by set, number and variant', () => {
    expect(resolveCsvImportCardId({ name: 'ARIEL - Sur des jambes humaines', setCode: '1', number: 1, variant: null }, caches))
      .toEqual({ cardId: 'ariel', failedId: '1-1' });
    expect(resolveCsvImportCardId({ name: "Hiro Hamada - Concepteur d'armures", setCode: '7', number: 24, variant: 'a' }, caches).cardId)
      .toBe('hiro-a');
    expect(resolveCsvImportCardId({ name: 'Anna - Soeur prise au piège', setCode: 'Q1', number: 1, variant: null }, caches).cardId)
      .toBe('anna-q1');
  });

  it('resolves Lorcanion promos exported without variant through their name', () => {
    expect(resolveCsvImportCardId({ name: 'Dragon Fire', setCode: '1', number: 1, variant: null }, caches).cardId)
      .toBe('dragon-fire-c1');
    expect(resolveCsvImportCardId({ name: 'Ariel - Spectacular Singer', setCode: '1', number: 1, variant: null }, caches).cardId)
      .toBe('ariel-cc1');
  });

  it('picks the first variant (alphabetically) when several promos share the name', () => {
    expect(resolveCsvImportCardId({ name: 'Mickey Mouse - Brave Little Tailor', setCode: '1', number: 1 }, caches).cardId)
      .toBe('mickey-d23');
  });

  it('keeps the exact match when the row carries a variant, whatever its name', () => {
    expect(resolveCsvImportCardId({ name: 'Dragon Fire', setCode: '1', number: 1, variant: 'p1' }, caches).cardId)
      .toBe('mickey-p1');
  });

  it('keeps the exact match when no other card at that number has the name', () => {
    expect(resolveCsvImportCardId({ name: 'Some Unknown Name', setCode: '1', number: 1 }, caches).cardId).toBe('ariel');
  });

  it('falls back to the name when set and number match nothing', () => {
    expect(resolveCsvImportCardId({ name: 'Feu du dragon', setCode: '1', number: 999 }, caches))
      .toEqual({ cardId: 'dragon-fire-c1', failedId: '1-999' });
  });

  it('reports unresolved rows', () => {
    expect(resolveCsvImportCardId({ name: 'Nope', setCode: '1', number: 999, variant: 'p3' }, caches))
      .toEqual({ cardId: undefined, failedId: '1-999p3' });
    expect(resolveCsvImportCardId({ name: 'Dragon Fire' }, caches))
      .toEqual({ cardId: undefined, failedId: 'unknown-unknown' });
  });
});
