/**
 * Set names mapping
 * Maps set codes to their full CardMarket names
 */
export const SET_NAMES: Record<string, string> = {
  '1': 'The First Chapter',
  '2': 'Rise of the Floodborn',
  '3': 'Into the Inklands',
  '4': 'Ursula\'s Return',
  '5': 'Shimmering Skies',
  '6': 'Azurite Sea',
  '7': 'Archazia\'s Island',
  '8': 'Reign of Jafar',
  '9': 'Fabled',
  '10': 'Whispers In The Well',
  '11': 'Winterspell',
  '12': 'Wilds Unknown',
  '13': 'Attack of the Vine!',
  '14': 'Hyperia City',
  'Q1': 'Illumineer\'s Quest: Deep Trouble',
  'Q2': 'Illumineer\'s Quest: Palace Heist',
  'D23': 'D23 Expo 2024 Collector\'s Set',
  'C1': 'Lorcana Challenge Promos Year 1',
  'C2': 'Lorcana Challenge Promos Year 3',
};

/**
 * Get the CardMarket set suffix for a given set code and variant
 * When a variant exists (e.g. "P2", "C1", "D23"), use the variant as the key.
 * When no variant, use the setCode for the regular chapter name.
 * Returns "(Set Name)" for regular sets and "(Promos Year X)" for promo sets
 */
export function getSetSuffix(setCode: string, variant?: string | null, rarity?: string | null): string {
  const code = (variant || setCode).toUpperCase();
  const v2Rarities = ['ENCHANTED', 'ICONIC', 'EPIC'];
  const v2Prefix = rarity && v2Rarities.includes(rarity) ? '(V.2) ' : '';

  // Promo sets: P1, P2, P3...
  const promoMatch = code.match(/^P(\d+)$/);
  if (promoMatch) {
    return `${v2Prefix}(Promos Year ${promoMatch[1]})`;
  }

  // Named sets (regular chapters, Q1, Q2, C1, C2, D23...)
  const name = SET_NAMES[code];
  if (name) {
    return `${v2Prefix}(${name})`;
  }

  return v2Prefix.trim();
}

/**
 * Set acronyms mapping
 * Maps set codes to their 3-letter acronyms
 */
export const SET_ACRONYMS: Record<string, string> = {
  '1': 'TFC',  // The First Chapter
  '2': 'ROF',  // Rise of the Floodborn
  '3': 'INK',  // Into the Inklands
  '4': 'URS',  // Ursula's Return
  '5': 'SSK',  // Shimmering Skies
  '6': 'AZS',  // Azurite Sea
  '7': 'ARI',  // Archazia's Island
  '8': 'JAF',  // Reign of Jafar
  '9': 'FAB',  // Fabled
  '10': 'WHI', // Whispers In The Well
  '11': 'WSP', // ??? (Set 11)
  '12': 'WIL', // Wilds Unknown
  '13': 'ATV', // Attack of the Vine!
  '14': 'HPC', // Hyperia City
};

/**
 * Get the acronym for a given set code
 * @param setCode - The set code (e.g., '1', '2', '3')
 * @returns The set acronym (e.g., 'TFC', 'ROF', 'INK') or empty string if not found
 */
export function getSetAcronym(setCode: string): string {
  return SET_ACRONYMS[setCode] || '';
}

/**
 * Format a set reference with set number and acronym
 * @param setCode - The set code (e.g., '1', '2', '9')
 * @returns Formatted string like "1TFC", "9FAB"
 */
export function formatSetReference(setCode: string): string {
  const acronym = getSetAcronym(setCode);
  return `${setCode}${acronym}`;
}

/**
 * Format a card reference with set number and acronym
 * @param number - Card number in the set
 * @param setCode - The set code
 * @returns Formatted string like "123TFC" (card #123 from set 1)
 */
export function formatCardReference(number: number, setCode: string): string {
  const acronym = getSetAcronym(setCode);
  return `${number}${acronym}`;
}
