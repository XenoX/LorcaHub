import { useState, Fragment } from 'react';
import { ChevronDown, ChevronRight, Users, Trophy, Info } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Avatar } from '../common/Avatar';
import type { TeamStanding } from '../../types/tournament.types';
import { useTranslation } from '../../i18n/LanguageContext';

interface TeamStandingsTableProps {
  teamStandings: TeamStanding[];
}

export function TeamStandingsTable({ teamStandings }: TeamStandingsTableProps) {
  const t = useTranslation();
  const navigate = useNavigate();
  const [expandedTeams, setExpandedTeams] = useState<Set<string>>(new Set());

  // Helper function to get player display name (handles deleted users)
  const getPlayerDisplayName = (member: { username?: string | null; discordUsername?: string | null }): string => {
    if (member.username) return member.username;
    if (member.discordUsername) return member.discordUsername;
    return t.tournaments.matches.deletedUser || '[Deleted user]';
  };

  // Check if a member is a deleted user
  const isDeletedUser = (member: { username?: string | null; discordUsername?: string | null }): boolean => {
    return !member.username && !member.discordUsername;
  };

  const formatPercentage = (value: number): string => {
    return `${(value * 100).toFixed(2)}%`;
  };

  const toggleTeam = (teamId: string) => {
    setExpandedTeams(prev => {
      const next = new Set(prev);
      if (next.has(teamId)) {
        next.delete(teamId);
      } else {
        next.add(teamId);
      }
      return next;
    });
  };

  const getRankBadge = (rank: number) => {
    if (rank === 1) {
      return (
        <div className="flex items-center justify-center w-8 h-8 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-full shadow-lg shadow-yellow-500/20">
          <Trophy size={16} className="text-yellow-900" />
        </div>
      );
    }
    if (rank === 2) {
      return (
        <div className="flex items-center justify-center w-8 h-8 bg-gradient-to-br from-gray-300 to-gray-500 rounded-full shadow-lg shadow-gray-400/20">
          <span className="text-gray-900 font-bold text-sm">2</span>
        </div>
      );
    }
    if (rank === 3) {
      return (
        <div className="flex items-center justify-center w-8 h-8 bg-gradient-to-br from-amber-600 to-amber-800 rounded-full shadow-lg shadow-amber-600/20">
          <span className="text-amber-100 font-bold text-sm">3</span>
        </div>
      );
    }
    return (
      <div className="flex items-center justify-center min-w-[2rem] h-8 text-gray-400 font-medium">
        {rank}
      </div>
    );
  };

  if (teamStandings.length === 0) {
    return (
      <div className="text-center py-8 text-gray-400">
        <Users size={48} className="mx-auto mb-4 opacity-50" />
        <p>{t.tournaments.teamStandings?.noTeams || 'No teams with 2+ members participating'}</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead>
          <tr className="border-b border-gray-700">
            <th className="px-4 py-3 text-gray-400 font-medium text-sm">#</th>
            <th className="px-4 py-3 text-gray-400 font-medium text-sm">{t.tournaments.teamStandings?.team || 'Team'}</th>
            <th className="px-4 py-3 text-gray-400 font-medium text-sm text-center">{t.tournaments.teamStandings?.members || 'Members'}</th>
            <th className="px-4 py-3 text-gray-400 font-medium text-sm text-center">{t.tournaments.teamStandings?.avgPlacement || 'Avg. Placement'}</th>
            <th className="px-4 py-3 text-gray-400 font-medium text-sm text-center">{t.tournaments.teamStandings?.avgPoints || 'Avg. Points'}</th>
            <th className="px-4 py-3 text-gray-400 font-medium text-sm text-center hidden md:table-cell">OMW%</th>
          </tr>
        </thead>
        <tbody>
          {teamStandings.map((team, index) => {
            const isExpanded = expandedTeams.has(team.teamId);
            const rank = index + 1;

            return (
              <Fragment key={team.teamId}>
                <tr
                  onClick={() => toggleTeam(team.teamId)}
                  className="border-b border-gray-700/50 hover:bg-gray-800/50 cursor-pointer transition-colors"
                >
                  <td className="px-4 py-3">
                    {getRankBadge(rank)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <button className="text-gray-400 hover:text-white transition-colors">
                        {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                      </button>
                      {team.teamLogoUrl ? (
                        <img
                          src={`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}${team.teamLogoUrl}`}
                          alt={team.teamName}
                          className="w-8 h-8 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-purple-600/30 flex items-center justify-center">
                          <Users size={16} className="text-purple-400" />
                        </div>
                      )}
                      <div>
                        <span className="text-white font-medium">{team.teamName}</span>
                        <span className="text-gray-500 text-sm ml-2">
                          [{team.teamTag}{team.teamTagNumber > 1 ? `#${team.teamTagNumber}` : ''}]
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center text-gray-300">{team.memberCount}</td>
                  <td className="px-4 py-3 text-center text-gray-300">{team.averagePlacement.toFixed(2)}</td>
                  <td className="px-4 py-3 text-center text-gray-300">{team.averageMatchPoints.toFixed(1)}</td>
                  <td className="px-4 py-3 text-center text-gray-300 hidden md:table-cell">{formatPercentage(team.averageOmwPercent)}</td>
                </tr>
                {isExpanded && team.members.map((member) => (
                  <tr
                    key={`${team.teamId}-${member.userId}`}
                    className="bg-gray-800/30 border-b border-gray-700/30"
                  >
                    <td className="px-4 py-2 text-right pr-8 text-gray-500 text-sm">
                      #{member.rank}
                    </td>
                    <td className="px-4 py-2 pl-16">
                      <div
                        className={`flex items-center gap-2 ${
                          isDeletedUser(member)
                            ? 'cursor-default'
                            : 'cursor-pointer hover:text-purple-400'
                        } transition-colors`}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!isDeletedUser(member)) {
                            navigate(`/profile/${member.userId}`);
                          }
                        }}
                      >
                        <Avatar
                          src={member.avatar}
                          alt={getPlayerDisplayName(member)}
                          size="sm"
                        />
                        <span className={`text-sm ${isDeletedUser(member) ? 'text-gray-500 italic' : 'text-gray-300'}`}>
                          {getPlayerDisplayName(member)}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-2"></td>
                    <td className="px-4 py-2 text-center text-gray-400 text-sm">
                      {member.finalPlacement || member.rank}
                    </td>
                    <td className="px-4 py-2 text-center text-gray-400 text-sm">
                      {member.matchPoints}
                    </td>
                    <td className="px-4 py-2 hidden md:table-cell"></td>
                  </tr>
                ))}
              </Fragment>
            );
          })}
        </tbody>
      </table>

      {/* Info note */}
      <div className="flex items-center gap-2 mt-4 text-gray-500 text-sm">
        <Info size={14} />
        <span>{t.tournaments.teamStandings?.minParticipantsNote || 'Seules les équipes avec au moins 2 participants au tournoi sont affichées.'}</span>
      </div>
    </div>
  );
}
