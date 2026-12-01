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

  const isFadedStatus = tournament.status === TournamentStatus.DRAFT || tournament.status === TournamentStatus.COMPLETED;
  const imageUrl =
    getImageUrl(tournament.imageUrl) ||
    defaultImageUrl ||
    `https://placehold.co/600x400/1f2937/818cf8?text=${encodeURIComponent(tournament.name)}`;

  return (
    <div
      className={`flex flex-col h-full bg-gray-800 rounded-xl border overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl ${
        canManage ? 'border-l-4 border-l-purple-500 border-y-gray-700 border-r-gray-700 hover:border-y-purple-500 hover:border-r-purple-500' : 'border-gray-700 hover:border-purple-500'
      }`}
    >
      {/* Banner image */}
      <div className="relative h-40 sm:h-44 w-full overflow-hidden flex-shrink-0">
        <img
          src={imageUrl}
          alt={tournament.name}
          className={`w-full h-full object-cover ${isFadedStatus ? 'grayscale' : ''}`}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            const encodedName = encodeURIComponent(tournament.name);
            target.src = `https://placehold.co/600x400/1f2937/818cf8?text=${encodedName}`;
          }}
        />
        <div className="absolute top-2 right-2">
          <span className={`px-3 py-1 rounded-full text-xs font-semibold text-white ${getStatusBadgeColor(tournament.status)}`}>
            {getStatusName(tournament.status)}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-col flex-1 p-4">
        <Link
          to={getTournamentUrl(tournament.id, tournament.name)}
          className="text-lg font-bold text-white hover:text-purple-400 transition"
        >
          {tournament.name}
        </Link>

        {/* Roles + participant status badges */}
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

        {/* Organizer */}
        <div className="flex items-center gap-1.5 text-sm text-gray-400 mt-2">
          <User className="w-3.5 h-3.5" />
          <span>{tournament.organizedBy || tournament.creator?.username || tournament.creator?.discordUsername}</span>
        </div>

        {/* Tournament info */}
        <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm text-gray-200 mt-3">
          <div className="flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-purple-400 flex-shrink-0" />
            <div className="flex flex-col min-w-0">
              <span className="truncate">{dateInfo.primary}</span>
              {dateInfo.secondary && (
                <span className="text-xs text-gray-400 truncate">{dateInfo.secondary}</span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1.5 min-w-0">
            {tournament.playType === TournamentPlayType.PHYSICAL ? (
              <MapPin className="w-4 h-4 text-purple-400 flex-shrink-0" />
            ) : (
              <Globe className="w-4 h-4 text-purple-400 flex-shrink-0" />
            )}
            <span className="truncate">
              {tournament.playType === TournamentPlayType.PHYSICAL && tournament.location ? tournament.location : tournament.playType}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Gamepad2 className="w-4 h-4 text-purple-400 flex-shrink-0" />
            <span>{tournament.format === TournamentFormat.CORE ? 'Core' : tournament.format === TournamentFormat.UNRESTRICTED ? 'Unrestricted' : 'Infinity'}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Users className="w-4 h-4 text-purple-400 flex-shrink-0" />
            <span>{tournament.approvedPlayers}/{tournament.maxPlayers}</span>
          </div>
        </div>

        {/* Separator */}
        <div className="border-t border-gray-700/50 my-3" />

        {/* Actions */}
        <div className="flex gap-2 mt-auto">
          <Link
            to={getTournamentUrl(tournament.id, tournament.name)}
            className="flex-1 text-center px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold rounded-lg transition"
          >
            {t.tournaments.myTournaments.view}
          </Link>
          {canManage && (
            <Link
              to={getTournamentUrl(tournament.id, tournament.name, 'admin')}
              className="flex-1 text-center px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition"
            >
              {t.tournaments.myTournaments.manage}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};
