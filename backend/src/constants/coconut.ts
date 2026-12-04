/**
 * Format Coconut (official beta multiplayer format).
 * Sources: https://disneylorcana.com/en/news/2026/08/format-coconut/
 *          https://disneylorcana.com/en/news/2026/11/update-to-core-constructed-format-and-format-coconut/
 *
 * Keep in sync with frontend/src/constants/coconut.ts.
 */

export interface CoconutDefinition {
  /** Stable slug stored on Deck.coconutKey */
  key: string;
  ink: 'Amber' | 'Amethyst' | 'Emerald' | 'Ruby' | 'Sapphire' | 'Steel';
  /** English full name of the associated card ("Name - Version"), allowed up to 4 copies */
  characterFullName: string;
  /** Other English full names this Coconut allows up to 4 copies of */
  extraFourCopyNames?: string[];
}

export const COCONUT_CARDS: CoconutDefinition[] = [
  { key: 'ariel-spectacular-singer', ink: 'Amber', characterFullName: 'Ariel - Spectacular Singer' },
  { key: 'pocahontas-peacekeeper', ink: 'Amber', characterFullName: 'Pocahontas - Peacekeeper' },
  { key: 'stitch-rock-star', ink: 'Amber', characterFullName: 'Stitch - Rock Star' },
  { key: 'dumbo-ninth-wonder-of-the-universe', ink: 'Amethyst', characterFullName: 'Dumbo - Ninth Wonder of the Universe' },
  { key: 'snow-white-merry-as-the-morning', ink: 'Amethyst', characterFullName: 'Snow White - Merry as the Morning' },
  { key: 'winnie-the-pooh-hunny-wizard', ink: 'Amethyst', characterFullName: 'Winnie the Pooh - Hunny Wizard' },
  { key: 'donald-duck-fred-honeywell', ink: 'Emerald', characterFullName: 'Donald Duck - Fred Honeywell' },
  { key: 'robin-hood-sneaky-sleuth', ink: 'Emerald', characterFullName: 'Robin Hood - Sneaky Sleuth' },
  { key: 'ursula-deceiver-of-all', ink: 'Emerald', characterFullName: 'Ursula - Deceiver of All' },
  { key: 'mickey-mouse-brave-little-tailor', ink: 'Ruby', characterFullName: 'Mickey Mouse - Brave Little Tailor' },
  { key: 'mr-incredible-super-strong', ink: 'Ruby', characterFullName: 'Mr. Incredible - Super Strong' },
  { key: 'sisu-emboldened-warrior', ink: 'Ruby', characterFullName: 'Sisu - Emboldened Warrior' },
  { key: 'moana-curious-explorer', ink: 'Sapphire', characterFullName: 'Moana - Curious Explorer' },
  { key: 'mufasa-ruler-of-pride-rock', ink: 'Sapphire', characterFullName: 'Mufasa - Ruler of Pride Rock' },
  { key: 'nick-wilde-wily-fox', ink: 'Sapphire', characterFullName: 'Nick Wilde - Wily Fox', extraFourCopyNames: ['Pawpsicle'] },
  { key: 'john-silver-greedy-treasure-seeker', ink: 'Steel', characterFullName: 'John Silver - Greedy Treasure Seeker' },
  { key: 'scar-finally-king', ink: 'Steel', characterFullName: 'Scar - Finally King' },
  { key: 'tinker-bell-giant-fairy', ink: 'Steel', characterFullName: 'Tinker Bell - Giant Fairy' },
];

/** English full names banned in Format Coconut (since 2026-11-03: Bend to My Will). */
export const COCONUT_BANNED: string[] = ['Bend to My Will'];

export const COCONUT_MIN_CARDS = 60;
export const COCONUT_MAX_INKS = 3;

export function getCoconut(key: string | null | undefined): CoconutDefinition | undefined {
  if (!key) return undefined;
  return COCONUT_CARDS.find((c) => c.key === key);
}

export function isCoconutKey(key: unknown): key is string {
  return typeof key === 'string' && COCONUT_CARDS.some((c) => c.key === key);
}
