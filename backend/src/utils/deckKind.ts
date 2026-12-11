/** DECK = playable deck (format rules, reserve, tournaments). LIST = free card list. */
export type DeckKind = 'DECK' | 'LIST';

export function parseDeckKind(value: unknown): DeckKind | undefined {
  return value === 'DECK' || value === 'LIST' ? value : undefined;
}

/** Keep only decks or only lists (undefined = both). */
export function applyDeckKindFilter(where: Record<string, any>, kind?: DeckKind) {
  if (kind) where.kind = kind;
}
