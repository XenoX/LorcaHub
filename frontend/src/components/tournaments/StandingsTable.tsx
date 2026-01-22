import { TrendingUp, Eye } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Avatar } from '../common/Avatar';
import { ColorIcons } from '../cards/ColorIcon';
import type { TournamentStanding, TournamentStatus, TournamentStructure } from '../../types/tournament.types';
import { useTranslation } from '../../i18n/LanguageContext';

interface StandingsTableProps {
  standings: TournamentStanding[];
  tournamentStatus?: TournamentStatus;
  tournamentStructure?: TournamentStructure;
  disableSort?: boolean; // If true, use standings as-is without sorting
  onViewDecklist?: (tournamentDeckId: string, playerName: string, playerAvatar?: string | null) => void;
  showDecklistButton?: boolean;
  hideMatchPoints?: boolean; // If true, hide the match points column
  startRankOffset?: number; // Offset to add to rank display (e.g., for continuing ranks after top cut)
  originalRanks?: Map<string, number>; // Map of standing.id to original rank (for filtered views)
  publicDecklists?: boolean; // If true, show deck colors even if tournament is not completed
  publicColors?: boolean; // If true, show colors (without deck) when available
}

export function StandingsTable({ standings, tournamentStatus, tournamentStructure, disableSort = false, onViewDecklist, showDecklistButton = false, hideMatchPoints = false, startRankOffset = 0, originalRanks, publicDecklists = false, publicColors = false }: StandingsTableProps) {
  const t = useTranslation();
  const navigate = useNavigate();

  // Helper function to get player display name (handles deleted users)
  const getPlayerDisplayName = (user: { username?: string | null; discordUsername?: string | null } | null | undefined): string => {
    if (!user) return '-';
    if (user.username) return user.username;
    if (user.discordUsername) return user.discordUsername;
    return t.tournaments.matches.deletedUser || '[Deleted user]';
  };

  // Check if a user is a deleted user
  const isDeletedUser = (user: { username?: string | null; discordUsername?: string | null } | null | undefined): boolean => {
    if (!user) return false;
    return !user.username && !user.discordUsername;
  };

  const formatPercentage = (value: number): string => {
    return `${(value * 100).toFixed(2)}%`;
  };

  const formatPercentageRaw = (value: number): string => {
    return `${(value * 100).toFixed(6)}%`;
  };

  // Show status column only if tournament is not completed
  const showStatusColumn = tournamentStatus !== 'COMPLETED';

  // For Single Elimination tournaments, hide Swiss-specific columns (points, tiebreakers)
  const isSingleElimination = tournamentStructure === 'SINGLE_ELIMINATION';
  const showSwissColumns = !isSingleElimination;

  const getRankBadge = (rankDisplay: string) => {
    return (
      <div className="flex items-center justify-center min-w-[2rem] h-8 text-gray-400 font-medium">
        {rankDisplay}
      </div>
    );
  };

  // Sort standings
  const sortedStandings = disableSort ? standings : [...standings].sort((a, b) => {
    // For Single Elimination tournaments
    if (isSingleElimination) {
      // Use finalPlacement for top positions (1st, 2nd, and 3rd/4th if third place match exists)
      // finalPlacement 1 = Champion
      // finalPlacement 2 = Runner-up
      // finalPlacement 3 = Third place winner (if third place match exists)
      // finalPlacement 4 = Fourth place (if third place match exists)

      const aHasTopPlacement = a.finalPlacement !== null && a.finalPlacement <= 4;
      const bHasTopPlacement = b.finalPlacement !== null && b.finalPlacement <= 4;

      // If both have top placements, sort by placement
      if (aHasTopPlacement && bHasTopPlacement) {
        return a.finalPlacement! - b.finalPlacement!;
      }
      // If only one has top placement, it comes first
      if (aHasTopPlacement) return -1;
      if (bHasTopPlacement) return 1;

      // For all other players, sort by W-L record only (using elimination stats)
      // First by wins (descending)
      if (b.eliminationWins !== a.eliminationWins) {
        return b.eliminationWins - a.eliminationWins;
      }
      // Then by losses (ascending - fewer losses is better)
      return a.eliminationLosses - b.eliminationLosses;
    }

    // For Swiss/Hybrid tournaments, use finalPlacement and tie-breakers
    // If both have final placements, sort by placement
    if (a.finalPlacement !== null && b.finalPlacement !== null) {
      return a.finalPlacement - b.finalPlacement;
    }
    // If only one has a placement, it comes first
    if (a.finalPlacement !== null) return -1;
    if (b.finalPlacement !== null) return 1;

    // Otherwise, use Swiss sorting
    // First by match points
    if (b.matchPoints !== a.matchPoints) {
      return b.matchPoints - a.matchPoints;
    }
    // Then by OMW%
    if (b.omwPercent !== a.omwPercent) {
      return b.omwPercent - a.omwPercent;
    }
    // Then by GW%
    if (b.gwPercent !== a.gwPercent) {
      return b.gwPercent - a.gwPercent;
    }
    // Finally by OGW%
    return b.ogwPercent - a.ogwPercent;
  });

  // For SE tournaments, calculate grouped ranks based on W-L record
  const getRankDisplay = (standing: TournamentStanding, index: number): string => {
    // If originalRanks is provided, use the original rank
    if (originalRanks && originalRanks.has(standing.id)) {
      return originalRanks.get(standing.id)!.toString();
    }

    if (!isSingleElimination) {
      return (index + 1 + startRankOffset).toString();
    }

    // Check if multiple players share the same finalPlacement
    // This happens when there's no third place match (both semifinal losers get finalPlacement=3)
    if (standing.finalPlacement !== null && standing.finalPlacement <= 4) {
      const sameFinalPlacement = sortedStandings.filter(
        s => s.finalPlacement === standing.finalPlacement
      );

      // If multiple players have the same finalPlacement, they should be grouped
      if (sameFinalPlacement.length > 1) {
        const firstIndex = sortedStandings.findIndex(
          s => s.finalPlacement === standing.finalPlacement
        );
        const lastIndex = firstIndex + sameFinalPlacement.length - 1;
        return `${firstIndex + 1 + startRankOffset}-${lastIndex + 1 + startRankOffset}`;
      }

      // Single player with this finalPlacement, show individual rank
      return (index + 1 + startRankOffset).toString();
    }

    // For players beyond top 4, group by W-L record (using elimination stats)
    const sameRecord = sortedStandings.filter(
      s => {
        // Exclude top 4 from grouping (already handled above)
        if (s.finalPlacement !== null && s.finalPlacement <= 4) return false;
        // Group by same W-L record
        return s.eliminationWins === standing.eliminationWins && s.eliminationLosses === standing.eliminationLosses;
      }
    );

    if (sameRecord.length === 1) {
      return (index + 1 + startRankOffset).toString();
    }

    // Find the range of positions for this W-L record
    const firstIndex = sortedStandings.findIndex(
      s => {
        if (s.finalPlacement !== null && s.finalPlacement <= 4) return false;
        return s.eliminationWins === standing.eliminationWins && s.eliminationLosses === standing.eliminationLosses;
      }
    );
    const lastIndex = firstIndex + sameRecord.length - 1;

    return `${firstIndex + 1 + startRankOffset}-${lastIndex + 1 + startRankOffset}`;
  };

  if (standings.length === 0) {
    return (
      <div className="text-center py-12 text-gray-400">
        <TrendingUp size={48} className="mx-auto mb-4 text-gray-600" />
        <p>{t.tournaments.standings.noStandings}</p>
        <p className="text-sm mt-2">{t.tournaments.standings.afterFirstMatch}</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full w-max">
        <thead>
          <tr className="border-b border-gray-800">
            <th className="text-center py-3 px-4 text-sm font-medium text-gray-400">{t.tournaments.standings.rank}</th>
            <th className="text-left py-3 px-4 text-sm font-medium text-gray-400">{t.tournaments.standings.player}</th>
            {showSwissColumns && !hideMatchPoints && (
              <th className="text-center py-3 px-4 text-sm font-medium text-gray-400">{t.tournaments.standings.points}</th>
            )}
            <th className="text-center py-3 px-4 text-sm font-medium text-gray-400">
              {isSingleElimination ? (t.tournaments.standings.recordSE || 'W-L') : t.tournaments.standings.record}
            </th>
            {showSwissColumns && (
              <>
                <th className="text-center py-3 px-4 text-sm font-medium text-gray-400">{t.tournaments.standings.gamesRecord}</th>
                <th className="text-center py-3 px-4 text-sm font-medium text-gray-400 group cursor-help" title={t.tournaments.standings.omwTooltip}>
                  {t.tournaments.standings.omw}
                  <span className="hidden group-hover:inline text-xs ml-1">{t.tournaments.standings.tiebreaker1}</span>
                </th>
                <th className="text-center py-3 px-4 text-sm font-medium text-gray-400 group cursor-help" title={t.tournaments.standings.gwTooltip}>
                  {t.tournaments.standings.gw}
                  <span className="hidden group-hover:inline text-xs ml-1">{t.tournaments.standings.tiebreaker2}</span>
                </th>
                <th className="text-center py-3 px-4 text-sm font-medium text-gray-400 group cursor-help" title={t.tournaments.standings.ogwTooltip}>
                  {t.tournaments.standings.ogw}
                  <span className="hidden group-hover:inline text-xs ml-1">{t.tournaments.standings.tiebreaker3}</span>
                </th>
              </>
            )}
            {showStatusColumn && (
              <th className="text-center py-3 px-4 text-sm font-medium text-gray-400">{t.tournaments.standings.status}</th>
            )}
          </tr>
        </thead>
        <tbody>
          {sortedStandings.map((standing, index) => (
            <tr
              key={standing.id}
              className={`border-b border-gray-800 transition-colors ${
                standing.isDropped
                  ? 'opacity-50 bg-gray-800/30'
                  : index < 3
                  ? 'bg-gray-800/20 hover:bg-gray-800/40'
                  : 'hover:bg-gray-800/20'
              }`}
            >
              {/* Rank */}
              <td className="py-3 px-4">
                {getRankBadge(getRankDisplay(standing, index))}
              </td>

              {/* Player */}
              <td className="py-3 px-4 whitespace-nowrap">
                <div className="flex items-center gap-2">
                  {standing.participant && (
                    <>
                      <Avatar
                        src={standing.participant.isManual ? null : standing.participant.user?.avatar || null}
                        alt={standing.participant.isManual ? (standing.participant.pseudo || 'Manual') : getPlayerDisplayName(standing.participant.user)}
                        size="sm"
                      />
                      <div className="flex items-center gap-2">
                        {standing.participant.isManual ? (
                          <span className="font-medium text-white whitespace-nowrap">
                            {standing.participant.pseudo || 'Unknown'}
                          </span>
                        ) : (
                          <span
                            onClick={() => !isDeletedUser(standing.participant?.user) && standing.participant?.userId && navigate(`/profile/${standing.participant.userId}`)}
                            className={`font-medium transition-colors whitespace-nowrap ${
                              isDeletedUser(standing.participant?.user)
                                ? 'text-gray-500 italic cursor-default'
                                : 'text-white hover:text-indigo-400 cursor-pointer'
                            }`}
                          >
                            {getPlayerDisplayName(standing.participant.user)}
                          </span>
                        )}
                        {showDecklistButton && standing.participant?.tournamentDeck?.colors && standing.participant?.tournamentDeckId && onViewDecklist && (
                          <button
                            onClick={() => onViewDecklist(
                              standing.participant!.tournamentDeckId!,
                              standing.participant!.isManual ? (standing.participant!.pseudo || 'Unknown') : getPlayerDisplayName(standing.participant!.user),
                              standing.participant!.isManual ? null : standing.participant!.user?.avatar || null
                            )}
                            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-gray-800 hover:bg-gray-700 border border-gray-600 transition-colors group"
                            title={t.tournaments.admin.viewDecklist}
                          >
                            <ColorIcons colors={standing.participant!.tournamentDeck!.colors} size="sm" />
                            <Eye size={12} className="text-gray-400 group-hover:text-blue-400 transition-colors" />
                          </button>
                        )}
                        {/* Show deck colors when public or completed */}
                        {!showDecklistButton && (tournamentStatus === 'COMPLETED' || publicDecklists) && standing.participant.tournamentDeck?.colors && standing.participant.tournamentDeck.colors.length > 0 && (
                          <ColorIcons colors={standing.participant.tournamentDeck.colors} size="sm" />
                        )}
                        {/* Show participant colors (without deck) when visible (publicColors, completed, or has deck colors displayed) */}
                        {(tournamentStatus === 'COMPLETED' || publicColors) &&
                         !standing.participant.tournamentDeck?.colors?.length &&
                         standing.participant.colors &&
                         standing.participant.colors.length > 0 && (
                          <ColorIcons colors={standing.participant.colors} size="sm" />
                        )}
                      </div>
                    </>
                  )}
                </div>
              </td>

              {/* Points */}
              {showSwissColumns && !hideMatchPoints && (
                <td className="py-3 px-4 text-center">
                  <span className="text-white font-bold text-lg">
                    {standing.matchPoints}
                  </span>
                </td>
              )}

              {/* W-L-D */}
              <td className="py-3 px-4 text-center">
                <span className="text-gray-300 font-mono text-sm whitespace-nowrap">
                  {isSingleElimination
                    ? `${standing.eliminationWins}-${standing.eliminationLosses}`
                    : `${standing.matchWins}-${standing.matchLosses}${showSwissColumns ? `-${standing.matchDraws}` : ''}`
                  }
                </span>
              </td>

              {/* Games W-L and Tiebreakers (Swiss only) */}
              {showSwissColumns && (
                <>
                  {/* Games W-L */}
                  <td className="py-3 px-4 text-center">
                    <span className="text-gray-300 font-mono text-sm whitespace-nowrap">
                      {standing.gameWins}-{standing.gameLosses}
                    </span>
                  </td>

                  {/* OMW% */}
                  <td className="py-3 px-4 text-center">
                    <span className="text-indigo-400 font-medium cursor-help" title={formatPercentageRaw(standing.omwPercent)}>
                      {formatPercentage(standing.omwPercent)}
                    </span>
                  </td>

                  {/* GW% */}
                  <td className="py-3 px-4 text-center">
                    <span className="text-purple-400 font-medium cursor-help" title={formatPercentageRaw(standing.gwPercent)}>
                      {formatPercentage(standing.gwPercent)}
                    </span>
                  </td>

                  {/* OGW% */}
                  <td className="py-3 px-4 text-center">
                    <span className="text-pink-400 font-medium cursor-help" title={formatPercentageRaw(standing.ogwPercent)}>
                      {formatPercentage(standing.ogwPercent)}
                    </span>
                  </td>
                </>
              )}

              {/* Status */}
              {showStatusColumn && (
                <td className="py-3 px-4 text-center">
                  {standing.isDropped ? (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-900/30 text-red-400">
                      {t.tournaments.standings.dropped}{standing.droppedAfterRound ? ` (R${standing.droppedAfterRound})` : ''}
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-900/30 text-green-400">
                      {t.tournaments.standings.active}
                    </span>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>

      {/* Legend - Only show for Swiss/Hybrid tournaments */}
      {showSwissColumns && (
        <div className="mt-6 p-4 bg-gray-800/30 rounded-lg">
          <h4 className="text-sm font-medium text-gray-300 mb-2">{t.tournaments.standings.legend}</h4>
          <ul className="space-y-1 text-xs text-gray-400">
            <li>
              <strong className="text-indigo-400">{t.tournaments.standings.omw}</strong> : {t.tournaments.standings.omwDescription}
            </li>
            <li>
              <strong className="text-purple-400">{t.tournaments.standings.gw}</strong> : {t.tournaments.standings.gwDescription}
            </li>
            <li>
              <strong className="text-pink-400">{t.tournaments.standings.ogw}</strong> : {t.tournaments.standings.ogwDescription}
            </li>
          </ul>
          <p className="text-xs text-gray-500 mt-2">
            {t.tournaments.standings.tiebreakOrder}
          </p>
        </div>
      )}
    </div>
  );
}
