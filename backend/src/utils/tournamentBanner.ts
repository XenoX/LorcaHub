import { prisma } from '../config/database';

/**
 * Configuration for default tournament banners by set
 * Key is the setCode, value is the image path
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
 * Get the default tournament banner based on tournament start date
 * Finds the most recent set (by prereleaseDate) before the tournament date
 * and returns the corresponding banner
 */
export async function getDefaultTournamentBanner(tournamentStartDate: Date): Promise<string> {
  // Get expansion sets with prereleaseDate
  const sets = await prisma.set.findMany({
    where: {
      type: 'expansion',
      prereleaseDate: {
        not: null,
      },
    },
    orderBy: {
      prereleaseDate: 'desc',
    },
    select: {
      setCode: true,
      prereleaseDate: true,
    },
  });

  // Find the first set whose prereleaseDate is before or equal to the tournament date
  for (const set of sets) {
    if (set.prereleaseDate && set.prereleaseDate <= tournamentStartDate) {
      if (SET_BANNERS[set.setCode]) {
        return SET_BANNERS[set.setCode];
      }
    }
  }

  return DEFAULT_BANNER;
}
