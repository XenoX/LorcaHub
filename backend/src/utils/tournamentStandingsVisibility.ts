/**
 * What a user may see of a tournament's standings while it is not completed.
 *
 * - HIDDEN: publicStandings is off, nothing must be sent to the client. The creator,
 *   the staff and LorcaHub admins still see the standings.
 * - LAST_COMPLETED_ROUND: liveStandings is off, results of the round in progress are
 *   left out, for organizers too so that everybody looks at the same standings.
 * - LIVE: standings updated after every match, and always once the tournament is completed.
 */
export type StandingsVisibility = 'HIDDEN' | 'LAST_COMPLETED_ROUND' | 'LIVE';

export function getStandingsVisibility(
  tournament: { status: string; publicStandings: boolean; liveStandings: boolean },
  isOrganizer: boolean
): StandingsVisibility {
  if (tournament.status === 'COMPLETED') return 'LIVE';
  if (!tournament.publicStandings && !isOrganizer) return 'HIDDEN';
  return tournament.liveStandings ? 'LIVE' : 'LAST_COMPLETED_ROUND';
}
