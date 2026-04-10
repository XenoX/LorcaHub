import { Link } from 'react-router-dom';
import { Calendar, MapPin, Globe, Gamepad2, Users, User } from 'lucide-react';
import type { MyTournamentWithRoles, UserTournamentRole, ParticipantRole } from '../../types/tournament.types';
import { TournamentStatus, TournamentPlayType, TournamentFormat, ParticipantStatus } from '../../types/tournament.types';
import { useTranslation, useLanguage } from '../../i18n/LanguageContext';
import { getTournamentUrl } from '../../utils/slugUtils';
import { formatTournamentDateWithTimezone } from '../../utils/dateUtils';

interface TournamentCardProps {
  tournament: MyTournamentWithRoles;
  defaultImageUrl?: string;
}

export const TournamentCard: React.FC<TournamentCardProps> = ({ tournament, defaultImageUrl }) => {
  const t = useTranslation();
  const { language } = useLanguage();

  const getRoleBadgeColor = (role: UserTournamentRole): string => {
    switch (role) {
      case 'creator':
        return 'bg-purple-600';
      case 'admin':
        return 'bg-blue-600';
      case 'headJudge':
        return 'bg-orange-600';
      case 'judge':
        return 'bg-yellow-600';
      case 'participant':
        return 'bg-green-600';
      default:
        return 'bg-gray-600';
    }
  };

  const getRoleName = (role: UserTournamentRole): string => {
    switch (role) {
      case 'creator':
        return t.tournaments.myTournaments.created;
      case 'admin':
        return t.tournaments.roles.admin || 'Admin';
      case 'headJudge':
        return t.tournaments.myTournaments.headJudge;
      case 'judge':
        return t.tournaments.roles.judge;
      case 'participant':
        return getParticipantRoleName(tournament.participantRole);
      default:
        return role;
    }
  };

  const getParticipantRoleName = (role: ParticipantRole | null): string => {
    if (!role) return t.tournaments.myTournaments.participant;
    switch (role) {
      case 'PLAYER':
        return t.tournaments.roles.player;
      case 'STREAMER':
        return t.tournaments.roles.streamer;
      default:
        return role;
    }
  };

  const getStatusBadgeColor = (status: TournamentStatus): string => {
    switch (status) {
      case TournamentStatus.DRAFT:
        return 'bg-gray-600';
      case TournamentStatus.PUBLISHED:
        return 'bg-green-600';
      case TournamentStatus.ONGOING:
        return 'bg-blue-600';
      case TournamentStatus.COMPLETED:
        return 'bg-purple-600';
      case TournamentStatus.CANCELLED:
        return 'bg-red-600';
      default:
        return 'bg-gray-600';
    }
  };

  const getStatusName = (status: TournamentStatus): string => {
    switch (status) {
      case TournamentStatus.DRAFT:
        return t.tournaments.statuses.draft;
      case TournamentStatus.PUBLISHED:
        return t.tournaments.statuses.published;
      case TournamentStatus.ONGOING:
        return t.tournaments.statuses.ongoing;
      case TournamentStatus.COMPLETED:
        return t.tournaments.statuses.completed;
      case TournamentStatus.CANCELLED:
        return t.tournaments.statuses.cancelled;
      default:
        return status;
    }
  };

  const getParticipantStatusBadge = (status: ParticipantStatus | null) => {
    if (!status) return null;

    const colors: Record<ParticipantStatus, string> = {
      [ParticipantStatus.PENDING]: 'bg-yellow-600',
      [ParticipantStatus.APPROVED]: 'bg-green-600',
      [ParticipantStatus.REJECTED]: 'bg-red-600',
      [ParticipantStatus.WITHDRAWN]: 'bg-gray-600',
      [ParticipantStatus.WAITLISTED]: 'bg-orange-600',
    };

    const getStatusLabel = (status: ParticipantStatus): string => {
      switch (status) {
        case ParticipantStatus.PENDING:
          return t.tournaments.myTournaments.participantStatuses.pending;
        case ParticipantStatus.APPROVED:
          return t.tournaments.myTournaments.participantStatuses.approved;
        case ParticipantStatus.REJECTED:
          return t.tournaments.myTournaments.participantStatuses.rejected;
        case ParticipantStatus.WITHDRAWN:
          return t.tournaments.myTournaments.participantStatuses.withdrawn;
        case ParticipantStatus.WAITLISTED:
          return t.tournaments.myTournaments.participantStatuses.waitlisted;
        default:
          return status;
      }
    };

    return (
      <span className={`px-2 py-0.5 text-xs font-semibold text-white rounded ${colors[status]}`}>
        {getStatusLabel(status)}
      </span>
    );
  };

  const getFormattedDate = () => {
    const isRemote = tournament.playType === TournamentPlayType.REMOTE;
    return formatTournamentDateWithTimezone(
      tournament.startDate,
      tournament.timezone,
      isRemote,
      language
    );
  };

  const dateInfo = getFormattedDate();

  const canManage = tournament.userRoles.includes('creator') || tournament.userRoles.includes('admin');

  const getImageUrl = (url: string | undefined | null): string | undefined => {
    if (!url) return undefined;
    if (url.startsWith('/uploads/') || url.startsWith('/tournament-assets/')) {
      return `${import.meta.env.VITE_API_URL || 'http://localhost:3000'}${url}`;
    }
    return url;
  };

  const imageUrl = getImageUrl(tournament.imageUrl) || defaultImageUrl;

  return (
    <div className="relative bg-gray-800 rounded-lg border border-gray-700 hover:border-purple-500 transition-all overflow-hidden">
      {/* Background Image */}
      {imageUrl && (
        <>
          <div
            className={`absolute inset-0 bg-cover bg-center opacity-30 ${
              tournament.status === TournamentStatus.DRAFT || tournament.status === TournamentStatus.COMPLETED
                ? 'grayscale'
                : ''
            }`}
            style={{ backgroundImage: `url(${imageUrl})` }}
          />
          {/* Dark overlay for better text readability */}
          <div className="absolute inset-0 bg-gray-900/60" />
        </>
      )}

      {/* Content */}
      <div className="relative z-10 p-4">
          <div className="flex items-start justify-between mb-2">
            <div className="flex-1">
              <Link
                to={getTournamentUrl(tournament.id, tournament.name)}
                className="text-lg font-bold text-white hover:text-purple-400 transition"
              >
                {tournament.name}
              </Link>

              {/* Organizer */}
              <div className="flex items-center gap-1.5 text-sm text-gray-400 mt-1">
                <User className="w-3.5 h-3.5" />
                <span>{tournament.organizedBy || tournament.creator?.username || tournament.creator?.discordUsername}</span>
              </div>

              {/* Roles badges */}
              <div className="flex flex-wrap gap-1 mt-2">
                {tournament.userRoles.map((role) => (
                  <span
                    key={role}
                    className={`px-2 py-0.5 text-xs font-semibold text-white rounded ${getRoleBadgeColor(role)}`}
                  >
                    {getRoleName(role)}
                  </span>
                ))}
                {tournament.participantStatus && getParticipantStatusBadge(tournament.participantStatus)}
              </div>
            </div>

            {/* Status badge */}
            <span className={`px-2 py-0.5 text-xs font-medium text-white/90 rounded-sm ${getStatusBadgeColor(tournament.status)}`}>
              {getStatusName(tournament.status)}
            </span>
          </div>

          {/* Tournament info */}
          <div className="flex flex-wrap gap-4 text-sm text-gray-200 mb-3">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-purple-400" />
              <div className="flex flex-col">
                <span>{dateInfo.primary}</span>
                {dateInfo.secondary && (
                  <span className="text-xs text-gray-400">{dateInfo.secondary}</span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {tournament.playType === TournamentPlayType.PHYSICAL ? (
                <MapPin className="w-4 h-4 text-purple-400" />
              ) : (
                <Globe className="w-4 h-4 text-purple-400" />
              )}
              {tournament.playType === TournamentPlayType.PHYSICAL && tournament.location ? tournament.location : tournament.playType}
            </div>
            <div className="flex items-center gap-1.5">
              <Gamepad2 className="w-4 h-4 text-purple-400" />
              {tournament.format === TournamentFormat.CORE ? 'Core' : tournament.format === TournamentFormat.UNRESTRICTED ? 'Unrestricted' : 'Infinity'}
            </div>
            <div className="flex items-center gap-1.5">
              <Users className="w-4 h-4 text-purple-400" />
              {tournament.approvedPlayers}/{tournament.maxPlayers}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2">
            <Link
              to={getTournamentUrl(tournament.id, tournament.name)}
              className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold rounded transition"
            >
              {t.tournaments.myTournaments.view}
            </Link>
            {canManage && (
              <Link
                to={getTournamentUrl(tournament.id, tournament.name, 'admin')}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded transition"
              >
                {t.tournaments.myTournaments.manage}
              </Link>
            )}
          </div>
        </div>
    </div>
  );
};
