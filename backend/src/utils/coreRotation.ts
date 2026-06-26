/**
 * Date-gated CORE rotation guard.
 *
 * Lorcana's CORE format keeps the most recent expansion blocks legal and rotates the
 * oldest ones out when a new block starts. The card data sources (Ravensburger official
 * API, LorcanaJSON) sometimes flag a block as rotated BEFORE the triggering set actually
 * releases, which would prematurely invalidate CORE decks and block tournament sign-ups.
 *
 * Instead of trusting the source flag blindly, we derive the CORE-legal window from the
 * sets' release dates and only defer the rotation until it actually takes effect. The
 * guard is unidirectional: it only RE-ENABLES legality the source removed too early — it
 * never removes legality the source still grants, and it always honors individual bans.
 */

export interface SetForRotation {
  setCode: string;
  type: string; // "expansion", "promo", "expansion-quest", ...
  releaseDate: Date | null;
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
 * A block is considered "released" once its first set has a releaseDate <= now. CORE keeps
 * the {@link CORE_BLOCKS} most-recent released blocks.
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

  // A block is released once its first set has been released.
  const releasedBlocks = blocks.filter((block) => {
    const first = block[0];
    return first?.releaseDate != null && first.releaseDate.getTime() <= now.getTime();
  });

  const legalSets = releasedBlocks.slice(-CORE_BLOCKS).flat();
  return new Set(legalSets.map((s) => s.setCode));
}

/**
 * Computes the effective `coreAllowed` flag for a card/set, deferring premature rotations.
 *
 * - source already legal → stays legal (no change);
 * - source rotated but the set is still in the date-based CORE window → re-enabled (the fix);
 * - individually banned (`coreBannedSince`) → stays out of CORE;
 * - non-expansion set (never in `coreLegalSetCodes`) → unchanged from source;
 * - already-rotated block (outside the window) → stays rotated.
 */
export function deriveCoreAllowedGuarded(params: {
  sourceCoreAllowed: boolean;
  setCode: string;
  coreBannedSince: Date | null;
  coreLegalSetCodes: Set<string>;
}): boolean {
  const { sourceCoreAllowed, setCode, coreBannedSince, coreLegalSetCodes } = params;

  if (sourceCoreAllowed) {
    return true;
  }
  if (coreBannedSince != null) {
    return false;
  }
  return coreLegalSetCodes.has(setCode);
}
