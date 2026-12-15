/**
 * Card resolution for CSV collection imports (LorcaHub legacy, Dreamborn, Lorcanion).
 * Pure functions: the caller loads the lookup caches once per import.
 */

export interface CsvImportItem {
  name?: string;
  setCode?: string;
  number?: number | string | null;
  variant?: string | null;
}

export interface SetLookup {
  byCode: Map<string, string>;
  byNumber: Map<number, string>;
}

export interface CsvImportCaches {
  sets: SetLookup;
  /** "setCode:number:variant" (variant '' when none) → cardId */
  cardsByKey: Map<string, string>;
  /** "setCode:number" → cards sharing it, sorted by variant */
  cardsBySetNumber: Map<string, Array<{ id: string; variant: string }>>;
  /** cardId → normalized names in every language */
  namesByCardId: Map<string, string[]>;
  /** normalized name → cardId (first card found with that name) */
  cardIdByName: Map<string, string>;
}

/** Lowercase and replace typographic apostrophes/quotes with their ASCII form. */
export function normalizeCardName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"');
}

/**
 * Map a CSV set identifier (setCode or set number, possibly zero-padded) to a setCode.
 * Example: "7" is first tried as setCode "7", then as set number 7.
 */
export function mapSetIdentifier(setIdentifier: string, sets: SetLookup): string {
  let normalized = setIdentifier.toString();
  if (/^\d+$/.test(normalized)) {
    normalized = parseInt(normalized, 10).toString();
  }

  if (sets.byCode.has(normalized)) {
    return sets.byCode.get(normalized)!;
  }

  const setNumber = parseInt(normalized, 10);
  if (!isNaN(setNumber) && sets.byNumber.has(setNumber)) {
    return sets.byNumber.get(setNumber)!;
  }

  return normalized;
}

/** Group a "setCode:number:variant" → cardId map by "setCode:number". */
export function buildCardsBySetNumber(
  cardsByKey: Map<string, string>
): Map<string, Array<{ id: string; variant: string }>> {
  const bySetNumber = new Map<string, Array<{ id: string; variant: string }>>();
  for (const [key, id] of cardsByKey) {
    const lastColon = key.lastIndexOf(':');
    const setNumberKey = key.slice(0, lastColon);
    const variant = key.slice(lastColon + 1);
    const list = bySetNumber.get(setNumberKey);
    if (list) {
      list.push({ id, variant });
    } else {
      bySetNumber.set(setNumberKey, [{ id, variant }]);
    }
  }
  for (const list of bySetNumber.values()) {
    list.sort((a, b) => a.variant.localeCompare(b.variant));
  }
  return bySetNumber;
}

export interface CsvImportResolution {
  cardId: string | undefined;
  /** Identifier reported to the user when the card is not found */
  failedId: string;
}

/**
 * Find the card matching a parsed CSV row.
 *
 * 1. Exact "setCode:number:variant" match.
 * 2. When the row carries no variant and its name does not match that card, prefer another
 *    variant at the same set and number whose name matches. Lorcanion exports promos this way:
 *    "1,1,foil,1,Dragon Fire" is the C1 promo 1:1:c1, not the base card 1:1 (Ariel).
 * 3. Fallback: any card with that name.
 */
export function resolveCsvImportCardId(item: CsvImportItem, caches: CsvImportCaches): CsvImportResolution {
  const { name, setCode, number, variant } = item;
  const variantStr = variant ? `${variant}` : '';

  if (!setCode || number === undefined || number === null) {
    return {
      cardId: undefined,
      failedId: `${setCode || 'unknown'}-${number !== undefined && number !== null ? number : 'unknown'}${variantStr}`,
    };
  }

  const normalizedSetCode = mapSetIdentifier(setCode, caches.sets);
  const cardNumber = parseInt(number.toString(), 10);
  const failedId = `${normalizedSetCode}-${number}${variantStr}`;
  const normalizedName = name ? normalizeCardName(name) : '';

  let cardId = caches.cardsByKey.get(`${normalizedSetCode}:${cardNumber}:${variantStr}`);

  if (!variantStr && normalizedName) {
    const hasName = (id: string) => caches.namesByCardId.get(id)?.includes(normalizedName) ?? false;
    if (!cardId || !hasName(cardId)) {
      const sibling = caches.cardsBySetNumber
        .get(`${normalizedSetCode}:${cardNumber}`)
        ?.find((card) => card.id !== cardId && hasName(card.id));
      if (sibling) {
        cardId = sibling.id;
      }
    }
  }

  if (!cardId && normalizedName) {
    cardId = caches.cardIdByName.get(normalizedName);
  }

  return { cardId, failedId };
}
