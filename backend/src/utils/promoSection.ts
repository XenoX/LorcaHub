/**
 * Detects and extracts the promo/special-print section code from a card's cardIdentifier,
 * e.g. "24A/P2 FR 7" -> "P2", "17/PD1 EN 13" -> "PD1", "2/35 DE Q2" -> "Q2".
 *
 * Sections are 1-3 uppercase letters followed by digits (P1, P2, C1, D23, PD1, CC1, ...),
 * plus the special-cased "DIS" (Disney) section which has no trailing digits. This is
 * deliberately generic rather than a hardcoded list of known codes: a new promo variant
 * (like "PD1") should show up on /collection/special automatically, without a manual fix
 * each time Ravensburger introduces one.
 *
 * Returns null for regular numbered cards (e.g. "17/204 EN 13").
 */
export function extractPromoSection(cardIdentifier: string): string | null {
  const isPromo =
    /\/[A-Z]{1,3}\d+(\s|$)/.test(cardIdentifier) || // .../P1, .../PD1, .../D23, etc.
    /\/DIS(\s|$)/.test(cardIdentifier) || // .../DIS (Disney special)
    /\s[QD]\d+$/.test(cardIdentifier); // ... Q1, ... D23, etc. at the very end

  if (!isPromo) return null;

  // Section at the end of the string (e.g. "1/31 FR Q1" -> "Q1")
  const endMatch = cardIdentifier.match(/\s([A-Z][A-Z0-9]*)$/);
  if (endMatch) return endMatch[1];

  // Section after a slash (e.g. "24A/P2 FR 7" -> "P2", "1TFC EN 1/P1" -> "P1")
  const slashMatch = cardIdentifier.match(/\/([A-Z][A-Z0-9]*)(\s|$)/);
  if (slashMatch) return slashMatch[1];

  return null;
}
