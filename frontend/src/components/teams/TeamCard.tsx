import * as Flags from 'country-flag-icons/react/3x2';
import { useLanguage } from '../../i18n/LanguageContext';
import { useImageColors } from '../../hooks/useImageColors';
import type { Team } from '../../types/team.types';

interface TeamCardProps {
  team: Team;
  isUserTeam: boolean;
  onClick: () => void;
}

export function TeamCard({ team, isUserTeam, onClick }: TeamCardProps) {
  const { t } = useLanguage();
  const logoUrl = team.logoUrl
    ? `${import.meta.env.VITE_API_URL || 'http://localhost:3000'}${team.logoUrl}`
    : null;

  const colors = useImageColors(logoUrl);

  const getTeamTag = () => {
    if (team.tagNumber === 1) {
      return `[${team.tag}]`;
    }
    return (
      <>
        [{team.tag}
        <span className="opacity-40">#{team.tagNumber}</span>]
      </>
    );
  };

  const getCountryFlag = (countryCode: string) => {
    const code = countryCode.toUpperCase() as keyof typeof Flags;
    const FlagComponent = Flags[code];
    if (FlagComponent) {
      return <FlagComponent className="w-5 h-3.5 rounded-sm" />;
    }
    return null;
  };

  // Use gradient wrapper when there's a logo and it's not a user team
  const useGradientWrapper = !!logoUrl && !isUserTeam;

  const cardInner = (
    <div
      className={`relative overflow-hidden flex flex-col h-full transition-all cursor-pointer ${
        useGradientWrapper
          ? 'rounded-[10px]'
          : `rounded-xl border ${
              isUserTeam
                ? 'border-purple-500 hover:border-purple-400 hover:shadow-xl hover:shadow-purple-500/30'
                : team.isRecruiting
                  ? 'border-gray-600 hover:border-emerald-500/50 hover:shadow-xl hover:shadow-emerald-500/10'
                  : 'border-gray-700 hover:border-purple-500 hover:shadow-xl hover:shadow-purple-500/20'
            }`
      }`}
      onClick={onClick}
    >
      {/* Background with logo */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Base gradient */}
        <div className={`absolute inset-0 ${
          isUserTeam
            ? 'bg-gradient-to-br from-purple-900/60 via-purple-800/30 to-gray-900'
            : 'bg-gradient-to-br from-gray-800 via-gray-800/95 to-gray-900'
        }`} />
        {/* Logo as background */}
        {logoUrl && (
          <>
            <img
              src={logoUrl}
              alt=""
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[250%] h-[250%] object-cover opacity-[0.08]"
            />
            {/* Gradient overlay for readability */}
            <div className={`absolute inset-0 ${
              isUserTeam
                ? 'bg-gradient-to-br from-purple-900/70 via-gray-900/50 to-gray-900/80'
                : 'bg-gradient-to-br from-gray-900/60 via-gray-900/40 to-gray-900/70'
            }`} />
          </>
        )}
      </div>

      {/* Content */}
      <div className="relative p-6 flex flex-col h-full">
        {/* Team Header */}
        <div className="flex items-start gap-4 mb-4">
          {/* Team Logo */}
          <div className={`w-16 h-16 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden border-2 ${
            isUserTeam
              ? 'bg-purple-900/50 border-purple-500/50'
              : team.isRecruiting
                ? 'bg-gray-700 border-emerald-500'
                : 'bg-gray-700 border-gray-600'
          }`}>
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={`${team.name} logo`}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-2xl font-bold text-gray-400">
                {team.tag}
              </span>
            )}
          </div>

          {/* Team Info */}
          <div className="flex-1 min-w-0">
            <h3 className="text-xl font-bold text-white">
              {getTeamTag()} {team.name}
            </h3>
          </div>

          {/* Badges */}
          <div className="flex flex-col gap-2 flex-shrink-0">
            {/* My Team Badge */}
            {isUserTeam && (
              <span className="px-3 py-1 bg-gradient-to-r from-purple-600 to-pink-600 text-white text-xs font-semibold rounded-full shadow-lg h-fit">
                {t.teams.myTeam || 'Mon équipe'}
              </span>
            )}
          </div>
        </div>

        {/* Short Description */}
        {team.shortDescription && (
          <p className="text-gray-300 text-sm mb-4 line-clamp-2">
            {team.shortDescription}
          </p>
        )}

        {/* Spacer to push info to bottom */}
        <div className="flex-1"></div>

        {/* Bottom Info - Location and Members */}
        <div className="flex items-center justify-between gap-4 text-sm text-gray-400 mt-auto">
          {/* Location with flag */}
          {team.location && (
            <div className="flex items-center gap-2">
              {team.countryCode ? (
                getCountryFlag(team.countryCode)
              ) : (
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
              )}
              {team.location}
            </div>
          )}

          {/* Members Count */}
          <div className="flex items-center gap-2">
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
              />
            </svg>
            {team._count?.members || 0} {team._count?.members === 1 ? t.teams.member : t.teams.members}
          </div>
        </div>
      </div>
    </div>
  );

  if (useGradientWrapper) {
    return (
      <div
        className="rounded-xl p-[2px] transition-all duration-300"
        style={{ background: '#374151' }}
        onMouseEnter={(e) => {
          if (colors) {
            e.currentTarget.style.background = `linear-gradient(135deg, ${colors[0]}, ${colors[1]})`;
          }
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = '#374151';
        }}
      >
        {cardInner}
      </div>
    );
  }

  return cardInner;
}
