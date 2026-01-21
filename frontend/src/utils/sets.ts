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
