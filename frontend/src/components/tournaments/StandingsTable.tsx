import { Trophy, Award, TrendingUp, Eye } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Avatar } from '../common/Avatar';
import { ColorIcons } from '../cards/ColorIcon';
import type { TournamentStanding, TournamentStatus } from '../../types/tournament.types';
import { useTranslation } from '../../i18n/LanguageContext';

interface StandingsTableProps {
  standings: TournamentStanding[];
  tournamentStatus?: TournamentStatus;
  disableSort?: boolean; // If true, use standings as-is without sorting
  onViewDecklist?: (tournamentDeckId: string, playerName: string) => void;
  showDecklistButton?: boolean;
}

export function StandingsTable({ standings, tournamentStatus, disableSort = false, onViewDecklist, showDecklistButton = false }: StandingsTableProps) {
  const t = useTranslation();
  const navigate = useNavigate();
  const formatPercentage = (value: number): string => {
    return `${(value * 100).toFixed(1)}%`;
  };

  // Show status column only if tournament is not completed
  const showStatusColumn = tournamentStatus !== 'COMPLETED';

  const getRankBadge = (index: number) => {
    if (index === 0) {
      return (
        <div className="flex items-center justify-center w-8 h-8 bg-yellow-500/20 rounded-full">
          <Trophy size={16} className="text-yellow-400" />
        </div>
      );
    }
    if (index === 1) {
      return (
        <div className="flex items-center justify-center w-8 h-8 bg-gray-400/20 rounded-full">
          <Award size={16} className="text-gray-400" />
        </div>
      );
    }
    if (index === 2) {
      return (
        <div className="flex items-center justify-center w-8 h-8 bg-orange-600/20 rounded-full">
          <Award size={16} className="text-orange-600" />
        </div>
      );
    }
    return (
      <div className="flex items-center justify-center w-8 h-8 text-gray-400 font-medium">
        {index + 1}
      </div>
    );
  };

  // Sort standings - if final placements exist (elimination/hybrid tournaments), use those first
  const sortedStandings = disableSort ? standings : [...standings].sort((a, b) => {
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
      <table className="w-full">
        <thead>
          <tr className="border-b border-gray-800">
            <th className="text-left py-3 px-4 text-sm font-medium text-gray-400">{t.tournaments.standings.rank}</th>
            <th className="text-left py-3 px-4 text-sm font-medium text-gray-400">{t.tournaments.standings.player}</th>
            <th className="text-center py-3 px-4 text-sm font-medium text-gray-400">{t.tournaments.standings.points}</th>
            <th className="text-center py-3 px-4 text-sm font-medium text-gray-400">{t.tournaments.standings.record}</th>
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
                {getRankBadge(index)}
              </td>

              {/* Player */}
              <td className="py-3 px-4">
                <div className="flex items-center gap-2">
                  {standing.participant?.user && (
                    <>
                      <Avatar
                        src={standing.participant.user.avatar}
                        alt={standing.participant.user.username || standing.participant.user.discordUsername || 'Player'}
                        size="sm"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => navigate(`/profile/${standing.participant?.userId}`)}
                          className="text-white font-medium hover:text-indigo-400 transition-colors"
                        >
                          {standing.participant.user.username || standing.participant.user.discordUsername}
                        </button>
                        {showDecklistButton && standing.participant?.tournamentDeck?.colors && standing.participant?.tournamentDeckId && onViewDecklist && (
                          <button
                            onClick={() => onViewDecklist(
                              standing.participant!.tournamentDeckId!,
                              standing.participant!.user.username || standing.participant!.user.discordUsername || 'Unknown'
                            )}
                            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-gray-800 hover:bg-gray-700 border border-gray-600 transition-colors group"
                            title={t.tournaments.admin.viewDecklist}
                          >
                            <ColorIcons colors={standing.participant!.tournamentDeck!.colors} size="sm" />
                            <Eye size={12} className="text-gray-400 group-hover:text-blue-400 transition-colors" />
                          </button>
                        )}
                        {!showDecklistButton && tournamentStatus === 'COMPLETED' && standing.participant.tournamentDeck?.colors && (
                          <ColorIcons colors={standing.participant.tournamentDeck.colors} size="sm" />
                        )}
                      </div>
                    </>
                  )}
                </div>
              </td>

              {/* Points */}
              <td className="py-3 px-4 text-center">
                <span className="text-white font-bold text-lg">
                  {standing.matchPoints}
                </span>
              </td>

              {/* W-L-D */}
              <td className="py-3 px-4 text-center">
                <span className="text-gray-300 font-mono text-sm">
                  {standing.matchWins}-{standing.matchLosses}-{standing.matchDraws}
                </span>
              </td>

              {/* Games W-L */}
              <td className="py-3 px-4 text-center">
                <span className="text-gray-300 font-mono text-sm">
                  {standing.gameWins}-{standing.gameLosses}
                </span>
              </td>

              {/* OMW% */}
              <td className="py-3 px-4 text-center">
                <span className="text-indigo-400 font-medium">
                  {formatPercentage(standing.omwPercent)}
                </span>
              </td>

              {/* GW% */}
              <td className="py-3 px-4 text-center">
                <span className="text-purple-400 font-medium">
                  {formatPercentage(standing.gwPercent)}
                </span>
              </td>

              {/* OGW% */}
              <td className="py-3 px-4 text-center">
                <span className="text-pink-400 font-medium">
                  {formatPercentage(standing.ogwPercent)}
                </span>
              </td>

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

      {/* Legend */}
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
    </div>
  );
}
