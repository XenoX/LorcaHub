import type { DeckKind } from '../types/deck.types';

/** Deck list filter on the kind: decks only, lists only, or both. */
export type DeckKindFilter = DeckKind | 'ALL';

/** The kind to send to the API (undefined = both). */
export function toApiKind(filter: DeckKindFilter): DeckKind | undefined {
  return filter === 'ALL' ? undefined : filter;
}
