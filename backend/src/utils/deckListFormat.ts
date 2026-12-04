/** Format filter for deck lists. COCONUT = decks with a Coconut card chosen (Format Coconut). */
export type DeckListFormat = 'INFINITY' | 'CORE' | 'COCONUT';

/** Parse a `format` query param for deck lists; unknown values mean "no filter". */
export function parseDeckListFormat(format: unknown): DeckListFormat | undefined {
  return format === 'INFINITY' || format === 'CORE' || format === 'COCONUT' ? format : undefined;
}
