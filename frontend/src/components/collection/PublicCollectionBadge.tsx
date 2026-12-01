import { Link } from 'react-router-dom';
import { Eye } from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';
import type { PublicUserProfile } from '@/services/userService';

interface PublicCollectionBadgeProps {
  userId: string;
  profile?: PublicUserProfile;
}

/** "Public collection of <user> (read-only)" badge shown on public collection pages. */
export function PublicCollectionBadge({ userId, profile }: PublicCollectionBadgeProps) {
  const { t } = useLanguage();

  return (
    <div className="mb-4 flex items-center gap-2">
      <span className="inline-flex flex-wrap items-center gap-2 rounded-lg border border-purple-500/60 bg-purple-600/20 px-3 py-1 text-sm font-semibold text-purple-200">
        <Eye className="h-4 w-4" />
        {profile?.displayName ? (
          <>
            {t.collection?.publicViewOf || 'Public Collection of'}
            <Link to={`/profile/${userId}`} className="inline-flex items-center gap-1.5 hover:underline">
              {profile.avatar ? (
                <img src={profile.avatar} alt="" className="h-5 w-5 rounded-full" />
              ) : (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-purple-600 text-xs text-white">
                  {profile.displayName.charAt(0).toUpperCase()}
                </span>
              )}
              {profile.displayName}
            </Link>
            ({t.collection?.readOnly || 'Read-Only'})
          </>
        ) : (
          t.collection?.publicView || 'Public Collection (Read-Only)'
        )}
      </span>
    </div>
  );
}
