import { useNavigate } from 'react-router-dom';
import { Youtube, Twitch, Instagram, Users } from 'lucide-react';
import { CreatorProfile } from '../../types/creator.types';
import { FollowButton } from './FollowButton';
import { useLanguage } from '../../i18n/LanguageContext';
import { getCreatorUrl } from '../../utils/slugUtils';
import { useImageColors } from '../../hooks/useImageColors';

interface CreatorCardProps {
  creator: CreatorProfile;
}

// Language to flag emoji mapping
const LANGUAGE_FLAGS: Record<string, string> = {
  fr: '🇫🇷', en: '🇬🇧', de: '🇩🇪', it: '🇮🇹', es: '🇪🇸', pt: '🇵🇹',
  ja: '🇯🇵', ko: '🇰🇷', zh: '🇨🇳', ru: '🇷🇺', pl: '🇵🇱', nl: '🇳🇱',
  sv: '🇸🇪', ar: '🇸🇦',
};

export function CreatorCard({ creator }: CreatorCardProps) {
  const { t } = useLanguage();
  const navigate = useNavigate();

  const logoUrl = creator.logoUrl
    ? `${import.meta.env.VITE_API_URL || 'http://localhost:3000'}${creator.logoUrl}`
    : null;

  const avatarUrl = creator.user.avatar;

  const displayImage = logoUrl || avatarUrl;
  const colors = useImageColors(displayImage);
  const useGradientWrapper = !!displayImage;

  const handleClick = () => {
    navigate(getCreatorUrl(creator.id, creator.creatorName));
  };

  const followerCount = creator._count?.followers || 0;

  const cardInner = (
    <div
      onClick={handleClick}
      className={`relative overflow-hidden transition-all cursor-pointer flex flex-col ${
        useGradientWrapper ? 'rounded-[10px]' : 'rounded-xl border border-gray-700 hover:border-purple-500 hover:shadow-xl hover:shadow-purple-500/20'
      }`}
    >
      {/* Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute inset-0 bg-gradient-to-br from-gray-800 via-gray-800/95 to-gray-900" />
        {displayImage && (
          <>
            <img
              src={displayImage}
              alt=""
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[250%] h-[250%] object-cover opacity-[0.08]"
            />
            <div className="absolute inset-0 bg-gradient-to-br from-gray-900/60 via-gray-900/40 to-gray-900/70" />
          </>
        )}
      </div>

      {/* Content */}
      <div className="relative p-6 flex flex-col h-full">
        {/* Header */}
        <div className="flex items-start gap-4 mb-3">
          {/* Avatar/Logo */}
          <div className="w-14 h-14 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden border-2 border-gray-600 bg-gray-700">
            {displayImage ? (
              <img
                src={displayImage}
                alt={creator.creatorName}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-xl font-bold text-gray-400">
                {creator.creatorName.charAt(0).toUpperCase()}
              </span>
            )}
          </div>

          {/* Name + followers */}
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-bold text-white truncate">
              {creator.creatorName}
            </h3>
            <div className="flex items-center gap-1.5 text-sm text-gray-400">
              <Users className="w-3.5 h-3.5" />
              <span>{followerCount} {followerCount === 1 ? t.creators.follower : t.creators.followers}</span>
            </div>
          </div>

          {/* Follow button */}
          <div className="flex-shrink-0">
            <FollowButton creatorId={creator.id} isFollowing={creator.isFollowing || false} compact />
          </div>
        </div>

        {/* Description */}
        {creator.description && (
          <p className="text-gray-300 text-sm mb-3 line-clamp-2">
            {creator.description}
          </p>
        )}

        {/* Spacer */}
        <div className="flex-1" />

        {/* Bottom: Languages + Links */}
        <div className="flex items-center justify-between gap-3 mt-auto">
          {/* Languages */}
          <div className="flex items-center gap-1 flex-wrap">
            {creator.languages.map(lang => (
              <span key={lang} className="text-base" title={t.creators.languageLabels[lang as keyof typeof t.creators.languageLabels] || lang}>
                {LANGUAGE_FLAGS[lang] || lang}
              </span>
            ))}
          </div>

          {/* Social links */}
          <div className="flex items-center gap-2">
            {creator.youtubeUrl && (
              <a
                href={creator.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="text-gray-400 hover:text-red-500 transition"
                title="YouTube"
              >
                <Youtube className="w-4 h-4" />
              </a>
            )}
            {creator.twitchUrl && (
              <a
                href={creator.twitchUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="text-gray-400 hover:text-purple-400 transition"
                title="Twitch"
              >
                <Twitch className="w-4 h-4" />
              </a>
            )}
            {creator.instagramUrl && (
              <a
                href={creator.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="text-gray-400 hover:text-pink-400 transition"
                title="Instagram"
              >
                <Instagram className="w-4 h-4" />
              </a>
            )}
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
