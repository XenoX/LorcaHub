import { useState, Fragment } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, ChevronRight, Users, Trophy, Info, Share2, X, Download, Copy, Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Avatar } from '../common/Avatar';
import { LoadingSpinner } from '../common/LoadingSpinner';
import type { TeamStanding, Tournament, TournamentStatus } from '../../types/tournament.types';
import { useTranslation, useLanguage } from '../../i18n/LanguageContext';
import { TeamTournamentImageExporter, downloadTeamTournamentImage, copyTeamTournamentImageToClipboard } from './TeamTournamentImageExporter';

interface TeamStandingsTableProps {
  teamStandings: TeamStanding[];
  tournament?: Tournament;
}

export function TeamStandingsTable({ teamStandings, tournament }: TeamStandingsTableProps) {
  const t = useTranslation();
  const { language } = useLanguage();
  const navigate = useNavigate();
  const [expandedTeams, setExpandedTeams] = useState<Set<string>>(new Set());

  // Share modal state
  const [selectedTeamForShare, setSelectedTeamForShare] = useState<{ team: TeamStanding; rank: number } | null>(null);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [previewBlob, setPreviewBlob] = useState<Blob | null>(null);
  const [imageCopied, setImageCopied] = useState(false);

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

  const handleShareClick = (e: React.MouseEvent, team: TeamStanding, rank: number) => {
    e.stopPropagation();
    setSelectedTeamForShare({ team, rank });
    setPreviewImageUrl(null);
    setPreviewBlob(null);
    setImageCopied(false);
  };

  const handleCloseShareModal = () => {
    setSelectedTeamForShare(null);
    setPreviewImageUrl(null);
    setPreviewBlob(null);
    setImageCopied(false);
  };

  const handlePreviewGenerated = (url: string, blob: Blob) => {
    setPreviewImageUrl(url);
    setPreviewBlob(blob);
  };

  const handleDownloadImage = () => {
    if (previewBlob && selectedTeamForShare && tournament) {
      downloadTeamTournamentImage(previewBlob, selectedTeamForShare.team.teamName, tournament.name);
    }
  };

  const handleCopyImage = async () => {
    if (previewBlob) {
      const success = await copyTeamTournamentImageToClipboard(previewBlob);
      if (success) {
        setImageCopied(true);
        setTimeout(() => setImageCopied(false), 2000);
      }
    }
  };

  // Check if share button should be shown
  const showShareButton = tournament && tournament.status === ('COMPLETED' as TournamentStatus);

  if (teamStandings.length === 0) {
    return (
      <div className="text-center py-8 text-gray-400">
        <Users size={48} className="mx-auto mb-4 opacity-50" />
        <p>{t.tournaments.teamStandings?.noTeams || 'No teams with 2+ members participating'}</p>
      </div>
    );
  }

  return (
    <>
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
              {showShareButton && (
                <th className="px-4 py-3 text-gray-400 font-medium text-sm text-center w-12"></th>
              )}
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
                    {showShareButton && (
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={(e) => handleShareClick(e, team, rank)}
                          className="p-2 bg-purple-600/20 hover:bg-purple-600/40 text-purple-400 hover:text-purple-300 rounded-lg transition-colors"
                          title={t.tournaments.detail?.share || 'Share'}
                        >
                          <Share2 size={16} />
                        </button>
                      </td>
                    )}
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
                      {showShareButton && <td className="px-4 py-2"></td>}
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

      {/* Share Modal - rendered via portal to avoid z-index issues */}
      {selectedTeamForShare && tournament && createPortal(
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4"
          onClick={handleCloseShareModal}
        >
          <div
            className="bg-gray-800 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-700">
              <h2 className="text-xl font-bold text-white">
                {t.tournaments.detail?.share || 'Share'} - {selectedTeamForShare.team.teamName}
              </h2>
              <button
                onClick={handleCloseShareModal}
                className="p-2 hover:bg-gray-700 rounded-lg transition-colors text-gray-400 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            {/* Content */}
            <div className="p-4 space-y-4">
              {/* Image Preview */}
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">
                  {t.tournaments.detail?.imageLabel || 'Image'}
                </label>
                <div className="bg-gray-900 rounded-xl p-4 flex items-center justify-center min-h-[300px]">
                  {previewImageUrl ? (
                    <img
                      src={previewImageUrl}
                      alt="Team preview"
                      className="max-w-full max-h-[500px] rounded-lg shadow-2xl"
                    />
                  ) : (
                    <div className="text-gray-500">
                      <LoadingSpinner text={t.tournaments.detail?.generatingImage || 'Generating image...'} />
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              {previewImageUrl && (
                <div className="flex gap-3">
                  <button
                    onClick={handleDownloadImage}
                    className="flex-1 px-4 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold transition flex items-center justify-center gap-2"
                  >
                    <Download size={18} />
                    {t.tournaments.detail?.downloadImage || 'Download'}
                  </button>
                  <button
                    onClick={handleCopyImage}
                    className="flex-1 px-4 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition flex items-center justify-center gap-2"
                  >
                    {imageCopied ? <Check size={18} /> : <Copy size={18} />}
                    {imageCopied ? (t.tournaments.detail?.copied || 'Copied!') : (t.tournaments.detail?.copyImage || 'Copy')}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Image Exporter (hidden) */}
          <TeamTournamentImageExporter
            tournament={tournament}
            teamStanding={selectedTeamForShare.team}
            teamRank={selectedTeamForShare.rank}
            language={language}
            onPreviewGenerated={handlePreviewGenerated}
          />
        </div>,
        document.body
      )}
    </>
  );
}
