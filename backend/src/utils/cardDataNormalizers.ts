import { CardType, CardRarity } from '@prisma/client';

/**
 * Derives coreAllowed flag from official API's set_rotation_state
 */
export function deriveCoreAllowed(rotationState?: string | null): boolean {
  return rotationState === 'CoreConstructed';
}

/**
 * Derives infinityAllowed flag from official API's set_rotation_state
 * Cards allowed in Core are also allowed in Infinity
 */
export function deriveInfinityAllowed(rotationState?: string | null): boolean {
  return rotationState === 'InfinityConstructed' || rotationState === 'CoreConstructed';
}

/**
 * Normalizes color from official API format (AMBER) to our format (Amber)
 */
export function normalizeColor(apiColor: string): string {
  const colorMap: Record<string, string> = {
    'AMBER': 'Amber',
    'AMETHYST': 'Amethyst',
    'EMERALD': 'Emerald',
    'RUBY': 'Ruby',
    'SAPPHIRE': 'Sapphire',
    'STEEL': 'Steel',
  };
  return colorMap[apiColor] || apiColor;
}

/**
 * Normalizes array of colors from official API format
 */
export function normalizeColors(apiColors: string[]): string[] {
  return apiColors.map(normalizeColor);
}

/**
 * Derives CardType from official API category
 */
export function deriveCardType(category: string): CardType {
  const typeMap: Record<string, CardType> = {
    'characters': CardType.CHARACTER,
    'actions': CardType.ACTION,
    'items': CardType.ITEM,
    'locations': CardType.LOCATION,
    'songs': CardType.ACTION, // Songs are treated as actions
  };
  return typeMap[category.toLowerCase()] || CardType.CHARACTER;
}

/**
 * Derives CardRarity from official API rarity string
 * Handles both formats: "RARE", "Rare", "Super Rare", "SUPER_RARE", "SUPER"
 */
export function deriveCardRarity(apiRarity: string): CardRarity {
  // Normalize to uppercase and replace spaces/underscores
  const normalized = apiRarity.toUpperCase().replace(/[\s_]/g, '_');

  const rarityMap: Record<string, CardRarity> = {
    'COMMON': CardRarity.COMMON,
    'UNCOMMON': CardRarity.UNCOMMON,
    'RARE': CardRarity.RARE,
    'SUPER': CardRarity.SUPER_RARE, // Official API format
    'SUPER_RARE': CardRarity.SUPER_RARE, // LorcanaJSON format
    'LEGENDARY': CardRarity.LEGENDARY,
    'EPIC': CardRarity.EPIC,
    'ENCHANTED': CardRarity.ENCHANTED,
    'ICONIC': CardRarity.ICONIC,
    'SPECIAL': CardRarity.SPECIAL,
  };

  return rarityMap[normalized] || CardRarity.COMMON;
}

/**
 * Normalizes set code from official API format (set1) to our format (1)
 * Keeps quest/gateway prefixes as-is (quest1, gateway1, etc.)
 */
export function normalizeSetCode(apiSetId: string | undefined | null): string {
  if (!apiSetId || typeof apiSetId !== 'string') {
    return '';
  }
  // Strip "set" prefix first
  let normalized = apiSetId.replace(/^set/i, '');

  // Convert quest1 → Q1, quest2 → Q2
  const questMatch = normalized.match(/^quest(\d+)$/i);
  if (questMatch) {
    return `Q${questMatch[1]}`;
  }

  return normalized;
}

/**
 * Selects the primary set code from an array of card_sets
 * Prioritizes original sets (starting with "set") over quest/gateway sets
 * This prevents reprints from being assigned to quest sets instead of their original set
 */
export function selectPrimarySetCode(cardSets: string[] | undefined | null): string {
  if (!cardSets || cardSets.length === 0) {
    return '';
  }

  // Find a set starting with "set" (original sets like set1, set2, etc.)
  const originalSet = cardSets.find(s => s.toLowerCase().startsWith('set'));
  if (originalSet) {
    return normalizeSetCode(originalSet);
  }

  // Fallback to first set in array
  return normalizeSetCode(cardSets[0]);
}

/**
 * Maps Official API set codes to LorcanaJSON set codes
 * Official: quest1, quest2, gateway1 → LorcanaJSON: Q1, Q2, gateway1
 */
export function mapOfficialToLorcanaSetCode(officialSetCode: string): string {
  // quest1 → Q1, quest2 → Q2
  const questMatch = officialSetCode.match(/^quest(\d+)$/i);
  if (questMatch) {
    return `Q${questMatch[1]}`;
  }

  // All other sets remain the same (1, 2, 3, gateway1, etc.)
  return officialSetCode;
}

/**
 * Maps LorcanaJSON set codes to Official API set codes
 * LorcanaJSON: Q1, Q2 → Official: quest1, quest2
 */
export function mapLorcanaToOfficialSetCode(lorcanaSetCode: string): string {
  // Q1 → quest1, Q2 → quest2
  const questMatch = lorcanaSetCode.match(/^Q(\d+)$/i);
  if (questMatch) {
    return `quest${questMatch[1]}`;
  }

  // All other sets remain the same (1, 2, 3, gateway1, etc.)
  return lorcanaSetCode;
}

/**
 * Splits artist string from official API format ("Artist1 / Artist2") to array
 */
export function splitArtists(authorString: string): string[] {
  if (!authorString) return [];
  return authorString.split(' / ').map(a => a.trim()).filter(a => a.length > 0);
}

/**
 * Constructs full card name from name and subtitle
 */
export function constructFullName(name: string, subtitle?: string | null): string {
  if (!subtitle || subtitle.trim() === '') {
    return name;
  }
  return `${name} - ${subtitle}`;
}

/**
 * Extracts story from keywords array (filters out generic keywords like "Lorcana")
 */
export function extractStory(keywords: string[]): string | null {
  if (!keywords || keywords.length === 0) return null;

  // Filter out generic keywords
  const genericKeywords = ['Lorcana', 'Zootropolis'];
  const filteredKeywords = keywords.filter(k =>
    !genericKeywords.some(generic => k.toLowerCase().includes(generic.toLowerCase()))
  );

  return filteredKeywords.length > 0 ? filteredKeywords[0] : null;
}

/**
 * Normalizes subtypes array from official API
 */
export function normalizeSubtypes(apiSubtypes?: string[] | null): string[] {
  if (!apiSubtypes) return [];
  return apiSubtypes.filter(s => s && s.trim().length > 0);
}

/**
 * Sorts colors according to official Lorcana color order
 * Order: Amber, Amethyst, Emerald, Ruby, Sapphire, Steel
 */
export function sortColors(colors: string[]): string[] {
  const colorOrder = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];
  return [...colors].sort((a, b) => {
    const indexA = colorOrder.indexOf(a);
    const indexB = colorOrder.indexOf(b);
    return indexA - indexB;
  });
}

/**
 * Extracts card number and variant from card_identifier
 * Formats:
 * - "2/204 EN 1" → { number: 2, variant: null } (regular card)
 * - "8/C1 EN 1" → { number: 8, variant: "c1" } (promo card)
 * - "2/P3 EN 1" → { number: 2, variant: "p3" } (promo card)
 * - "15/D23 EN 1" → { number: 15, variant: "d23" } (promo card)
 * - "1TFC EN 1/P1" → { number: 1, variant: "p1" } (TFC promo special format)
 * @param cardIdentifier - Card identifier from official API
 * @returns Object with number and variant, or null if invalid format
 */
export function extractCardNumberAndVariant(cardIdentifier?: string | null): { number: number; variant: string | null } | null {
  if (!cardIdentifier || typeof cardIdentifier !== 'string') {
    return null;
  }

  // Special format for TFC promos: "1TFC EN 1/P1" or "1TFC EN 2/P1"
  // Extract the part after "EN " which contains "number/variant"
  const tfcMatch = cardIdentifier.match(/TFC\s+EN\s+(\d+)\/([A-Z0-9]+)/i);
  if (tfcMatch && tfcMatch[1] && tfcMatch[2]) {
    const number = parseInt(tfcMatch[1], 10);
    const variantCode = tfcMatch[2];

    // Variant code should always be present in this format
    const variant = variantCode.toLowerCase();
    return { number, variant };
  }

  // Parse standard format: "2/204 EN 1" or "8/C1 EN 1"
  // Capture: number before slash, then either a number or alphanumeric after slash
  const match = cardIdentifier.match(/^(\d+)\/([A-Z0-9]+)\s/i);
  if (match && match[1] && match[2]) {
    const number = parseInt(match[1], 10);
    const afterSlash = match[2];

    // If afterSlash is purely numeric, it's the total count (regular card, no variant)
    // If it contains letters, it's a variant code (promo card)
    const isNumericOnly = /^\d+$/.test(afterSlash);
    const variant = isNumericOnly ? null : afterSlash.toLowerCase();

    return { number, variant };
  }

  return null;
}

/**
 * Extracts card number from card_identifier (legacy function, kept for compatibility)
 * Format: "2/204 EN 1" → 2
 * @param cardIdentifier - Card identifier from official API (e.g., "2/204 EN 1")
 * @returns Card number in the set
 */
export function extractCardNumber(cardIdentifier?: string | null): number | null {
  const result = extractCardNumberAndVariant(cardIdentifier);
  return result ? result.number : null;
}

/**
 * Normalizes CardMarket URLs to fix known inconsistencies from data sources
 * Fixes issues like "The-Reign-of-Jafar" → "Reign-of-Jafar"
 * @param url - CardMarket URL from LorcanaJSON
 * @returns Normalized URL or null
 */
export function normalizeCardMarketUrl(url: string | null): string | null {
  if (!url) return null;

  // Known expansion slug fixes (incorrect → correct)
  const expansionFixes: Record<string, string> = {
    'The-Reign-of-Jafar': 'Reign-of-Jafar',
  };

  let normalizedUrl = url;
  for (const [incorrect, correct] of Object.entries(expansionFixes)) {
    normalizedUrl = normalizedUrl.replace(incorrect, correct);
  }

  return normalizedUrl;
}
