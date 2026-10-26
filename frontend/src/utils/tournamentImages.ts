import type { Set } from '@/services/setService';

/**
 * Configuration for default tournament banners by set
 * Key is the setCode, value is the image path relative to /tournament-assets/
 * Add new entries here when new set banners are available
 */
const SET_BANNERS: Record<string, string> = {
  '10': '/uploads/tournament-assets/set10.jpeg',
  '11': '/uploads/tournament-assets/set11.jpeg',
  '12': '/uploads/tournament-assets/set12.webp',
  '13': '/uploads/tournament-assets/set13.jpeg',
  '14': '/uploads/tournament-assets/set14.jpeg',
};

/**
 * Default fallback banner when no set-specific banner is available
 */
const DEFAULT_BANNER = '/uploads/tournament-assets/set10.jpeg';

/**
 * Get the current set based on a date and the list of sets
 * Returns the set whose prereleaseDate is the most recent one before or equal to the given date
 */
function getCurrentSetForDate(date: Date, sets: Set[]): Set | null {
  // Filter sets that have a prereleaseDate and are expansion type (not promo/quest)
  const expansionSets = sets.filter(
    (set) => set.prereleaseDate && set.type === 'expansion'
  );

  // Sort by prereleaseDate descending
  const sortedSets = expansionSets.sort((a, b) => {
    const dateA = new Date(a.prereleaseDate!);
    const dateB = new Date(b.prereleaseDate!);
    return dateB.getTime() - dateA.getTime();
  });

  // Find the first set whose prereleaseDate is before or equal to the tournament date
  for (const set of sortedSets) {
    const prereleaseDate = new Date(set.prereleaseDate!);
    if (prereleaseDate <= date) {
      return set;
    }
  }

  // If no set found (tournament is before all sets), return the oldest set
  return sortedSets[sortedSets.length - 1] || null;
}

/**
 * Get the default tournament banner image based on tournament start date and available sets
 * @param tournamentStartDate - The tournament's start date
 * @param sets - Array of available sets with their prereleaseDate
 * @returns The URL path to the appropriate banner image
 */
export function getDefaultTournamentBanner(
  tournamentStartDate: Date | string,
  sets: Set[]
): string {
  const startDate = typeof tournamentStartDate === 'string'
    ? new Date(tournamentStartDate)
    : tournamentStartDate;

  const currentSet = getCurrentSetForDate(startDate, sets);

  if (currentSet && SET_BANNERS[currentSet.setCode]) {
    return SET_BANNERS[currentSet.setCode];
  }

  return DEFAULT_BANNER;
}

/**
 * Get tournament image URL, using the tournament's imageUrl if available,
 * otherwise falling back to the default banner based on start date
 * @param tournament - Tournament object with optional imageUrl and startDate
 * @param sets - Array of available sets (required for default banner calculation)
 * @returns The URL to use for the tournament image
 */
export function getTournamentImageUrl(
  tournament: { imageUrl?: string | null; startDate: Date | string; name?: string },
  sets: Set[]
): string {
  if (tournament.imageUrl) {
    return tournament.imageUrl;
  }

  // If we have sets data, use the set-based default banner
  if (sets.length > 0) {
    return getDefaultTournamentBanner(tournament.startDate, sets);
  }

  // Ultimate fallback to default banner
  return DEFAULT_BANNER;
}
