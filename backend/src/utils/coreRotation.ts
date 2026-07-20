/**
 * Date-authoritative CORE rotation.
 *
 * Lorcana's CORE format keeps the most recent expansion blocks legal and rotates the
 * oldest ones out when a new block starts. The card data sources (Ravensburger official
 * API, LorcanaJSON) flag a block's legality out of sync with the real rotation date —
 * sometimes early (before the triggering set releases), sometimes late (they keep a
 * rotated set flagged legal). Trusting that flag makes the site wrong until the source
 * catches up.
 *
 * Instead, for EXPANSION sets we derive CORE legality purely from the sets' release dates:
 *
 *   - expansions are ordered by numeric setCode and grouped into blocks of {@link BLOCK_SIZE};
 *   - a block counts as "started" once its first set's rotation date (prereleaseDate, falling
 *     back to releaseDate) <= now — the rotation kicks in at prerelease, when the new set
 *     becomes tournament-legal, NOT at general release (same trigger as the tournament banner);
 *   - the {@link CORE_BLOCKS} most-recent started blocks stay legal.
 *
 * This is bidirectional and self-maintaining: it keeps a set legal until its rotation date
 * actually passes (deferring premature source flags) AND rotates it out on time (without
 * waiting for the source to flip). Non-expansion sets (promos, quests, ...) are not part of
 * the block model, so they keep following the source flag. Individual bans always win.
 */

export interface SetForRotation {
  setCode: string;
  type: string; // "expansion", "promo", "expansion-quest", ...
  releaseDate: Date | null;
  prereleaseDate: Date | null;
}

/**
 * The date a set triggers rotation: its prerelease (when it becomes tournament-legal), or its
 * general release if no prerelease is known.
 */
function rotationDate(set: SetForRotation): Date | null {
  return set.prereleaseDate ?? set.releaseDate;
}

/** Number of expansion sets per rotation block. */
const BLOCK_SIZE = 4;
/** Number of most-recent released blocks that stay legal in CORE. */
const CORE_BLOCKS = 2;

/**
 * Parses the numeric portion of a setCode for ordering ("1" → 1, "13" → 13).
 * Non-numeric codes (quests/promos) sort last but are filtered out beforehand anyway.
 */
function setCodeOrder(setCode: string): number {
  const n = parseInt(setCode, 10);
  return Number.isNaN(n) ? Number.MAX_SAFE_INTEGER : n;
}

/**
 * Returns the set codes that are CORE-legal as of `now`, derived purely from release dates.
 *
 * Expansion sets are ordered by numeric setCode and grouped into blocks of {@link BLOCK_SIZE}.
 * A block is considered "started" once its first set's rotation date (prerelease, falling back
 * to release) is <= now. CORE keeps the {@link CORE_BLOCKS} most-recent started blocks.
 */
export function computeCoreLegalSetCodes(sets: SetForRotation[], now: Date): Set<string> {
  const expansions = sets
    .filter((s) => s.type === 'expansion')
    .sort((a, b) => setCodeOrder(a.setCode) - setCodeOrder(b.setCode));

  // Group into blocks of BLOCK_SIZE, preserving order.
  const blocks: SetForRotation[][] = [];
  for (let i = 0; i < expansions.length; i += BLOCK_SIZE) {
    blocks.push(expansions.slice(i, i + BLOCK_SIZE));
  }

  // A block starts (making the previous block rotate out) once its first set hits its
  // rotation date — the prerelease, when the set becomes tournament-legal.
  const startedBlocks = blocks.filter((block) => {
    const first = block[0];
    const date = first ? rotationDate(first) : null;
    return date != null && date.getTime() <= now.getTime();
  });

  const legalSets = startedBlocks.slice(-CORE_BLOCKS).flat();
  return new Set(legalSets.map((s) => s.setCode));
}

/**
 * All expansion setCodes. Used to tell a "rotated-out expansion" (force non-CORE) apart
 * from a "non-expansion set" (keep following the source flag).
 */
export function getExpansionSetCodes(sets: SetForRotation[]): Set<string> {
  return new Set(sets.filter((s) => s.type === 'expansion').map((s) => s.setCode));
}

/**
 * Everything {@link deriveCoreAllowedByDate} needs to decide legality, derived once per run
 * from the full set list.
 */
export interface CoreLegalityContext {
  /** Expansion setCodes currently inside the date-based CORE window. */
  coreLegalSetCodes: Set<string>;
  /** All expansion setCodes (distinguishes rotated expansions from promos/quests). */
  expansionSetCodes: Set<string>;
}

/** Builds the {@link CoreLegalityContext} from the sets known to the DB/import. */
export function buildCoreLegalityContext(sets: SetForRotation[], now: Date): CoreLegalityContext {
  return {
    coreLegalSetCodes: computeCoreLegalSetCodes(sets, now),
    expansionSetCodes: getExpansionSetCodes(sets),
  };
}

/**
 * Computes the effective `coreAllowed` flag for a card/set, authoritatively by release date.
 *
 * - individually banned (`coreBannedSince`) → out of CORE (highest priority);
 * - expansion set → legal iff it is inside the date-based CORE window (both enables and
 *   rotates out, ignoring the source flag's timing);
 * - non-expansion set (promo, quest, ...) → follows the source flag.
 */
export function deriveCoreAllowedByDate(params: {
  sourceCoreAllowed: boolean;
  setCode: string;
  coreBannedSince: Date | null;
  context: CoreLegalityContext;
}): boolean {
  const { sourceCoreAllowed, setCode, coreBannedSince, context } = params;

  if (coreBannedSince != null) {
    return false;
  }
  if (context.expansionSetCodes.has(setCode)) {
    return context.coreLegalSetCodes.has(setCode);
  }
  return sourceCoreAllowed;
}
