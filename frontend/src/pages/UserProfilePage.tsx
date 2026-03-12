import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { userService } from '@/services/userService';
import { deckService } from '@/services/deckService';
import { teamService } from '@/services/teamService';
import { useLanguage } from '@/i18n/LanguageContext';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { DeckCard } from '@/components/decks/DeckCard';
import { getTeamUrl, getCreatorUrl } from '@/utils/slugUtils';
import { Sparkles } from 'lucide-react';
import type { Team, PublicUserTeamEntry } from '@/types/team.types';

export function UserProfilePage() {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const { t, language } = useLanguage();

  // Fetch user profile
  const { data: userProfile, isLoading: isLoadingProfile, error: profileError } = useQuery({
    queryKey: ['userProfile', userId],
    queryFn: () => userService.getPublicProfile(userId!),
    enabled: !!userId,
    retry: 1,
  });

  // Fetch user's public decks
  const { data: publicDecksData, isLoading: isLoadingPublicDecks } = useQuery({
    queryKey: ['userPublicDecks', userId],
    queryFn: () => deckService.getUserPublicDecks(userId!, { limit: 20 }),
    enabled: !!userId,
  });

  // Fetch user's liked decks
  const { data: likedDecksData, isLoading: isLoadingLikedDecks } = useQuery({
    queryKey: ['userLikedDecks', userId],
    queryFn: () => deckService.getUserLikedDecks(userId!, { limit: 20 }),
    enabled: !!userId,
  });

  // Fetch user's teams
  const { data: userTeams, isLoading: isLoadingTeams } = useQuery({
    queryKey: ['userTeams', userId],
    queryFn: () => teamService.getUserTeamsByUserId(userId!),
    enabled: !!userId,
  });

  // Handle user not found
  if (profileError) {
    return (
      <div className="min-h-screen bg-gray-900 flex flex-col">
        <Header />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-4">
            <h1 className="text-3xl font-bold text-white">{t.userProfile?.userNotFound || 'User not found'}</h1>
            <p className="text-gray-400">{t.userProfile?.userNotFoundDesc || 'The user you are looking for does not exist.'}</p>
            <button
              onClick={() => navigate('/decks')}
              className="px-6 py-3 bg-purple-600 hover:bg-purple-700 rounded-lg font-semibold transition"
            >
              {t.userProfile?.backToDecks || 'Back to decks'}
            </button>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (isLoadingProfile) {
    return (
      <div className="min-h-screen bg-gray-900 flex flex-col">
        <Header />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-white text-xl">{t.auth.loading}</div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!userProfile) {
    return null;
  }

  const publicDecks = publicDecksData?.decks || [];
  const likedDecks = likedDecksData?.decks || [];

  // Format member since date with correct locale
  const localeMap: Record<string, string> = { fr: 'fr-FR', en: 'en-US', de: 'de-DE', it: 'it-IT' };
  const memberSince = new Date(userProfile.createdAt).toLocaleDateString(localeMap[language] || 'fr-FR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const getTeamTag = (team: Team) => {
    return team.tagNumber === 1 ? `[${team.tag}]` : `[${team.tag}#${team.tagNumber}]`;
  };

  const isPrivateTeam = (entry: PublicUserTeamEntry): entry is { isPrivate: true } => {
    return 'isPrivate' in entry && entry.isPrivate === true && !('id' in entry);
  };

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <Header />
      <div className="flex-1 container mx-auto py-8">
        {/* Profile Header */}
        <div className="bg-gradient-to-br from-gray-800 via-gray-800 to-gray-700 rounded-2xl p-8 mb-8 border border-purple-500/30">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
            {/* Avatar */}
            <div className="flex-shrink-0">
              {userProfile.avatar ? (
                <img
                  src={userProfile.avatar}
                  alt={userProfile.displayName}
                  className="w-32 h-32 rounded-full border-4 border-purple-500"
                />
              ) : (
                <div className="w-32 h-32 rounded-full border-4 border-purple-500 bg-gray-700 flex items-center justify-center">
                  <span className="text-5xl font-bold text-purple-400">
                    {userProfile.displayName.charAt(0).toUpperCase()}
                  </span>
                </div>
              )}
            </div>

            {/* User Info */}
            <div className="flex-1 text-center md:text-left">
              <h1 className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-purple-600 mb-4">
                {userProfile.displayName}
              </h1>

              <div className="space-y-2 text-gray-300">
                <div>
                  <span className="font-semibold text-gray-400">{t.userProfile?.memberSince || 'Member since'}:</span>{' '}
                  {memberSince}
                </div>
                <div>
                  <span className="font-semibold text-gray-400">{t.userProfile?.authenticatedWith || 'Authenticated with'}:</span>{' '}
                  {userProfile.authProvider === 'discord'
                    ? (t.userProfile?.discord || 'Discord')
                    : (t.userProfile?.emailPassword || 'Email/Password')
                  }
                </div>
              </div>

              {/* Creator Profile Link */}
              {userProfile.creatorProfile && (
                <div className="mt-4">
                  <Link
                    to={getCreatorUrl(userProfile.creatorProfile.id, userProfile.creatorProfile.creatorName)}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-gray-900 rounded-lg font-semibold transition"
                  >
                    <Sparkles className="w-5 h-5" />
                    {t.creators?.viewProfile || 'Creator Profile'}
                  </Link>
                </div>
              )}

              {/* Public Collection Links */}
              {(userProfile.isPublicCollection || userProfile.isPublicWishlist || userProfile.isPublicForTrade) && (
                <div className="mt-4 flex flex-wrap gap-3">
                  {userProfile.isPublicCollection && (
                    <Link
                      to={`/collection/public/${userProfile.id}`}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg font-semibold transition"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                      </svg>
                      {t.userProfile?.viewPublicCollection || 'Collection'}
                    </Link>
                  )}
                  {userProfile.isPublicWishlist && (
                    <Link
                      to={`/collection/public/${userProfile.id}/wishlist`}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-pink-600 hover:bg-pink-700 rounded-lg font-semibold transition"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                      </svg>
                      {t.userProfile?.viewPublicWishlist || 'Wishlist'}
                    </Link>
                  )}
                  {userProfile.isPublicForTrade && (
                    <Link
                      to={`/collection/public/${userProfile.id}/trade`}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 rounded-lg font-semibold transition"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                      </svg>
                      {t.userProfile?.viewPublicForTrade || 'Trade'}
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Teams Section */}
        {userTeams && (userTeams.createdTeam || (userTeams.memberTeams && userTeams.memberTeams.length > 0)) && (
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-white mb-6 flex items-center gap-3">
              <svg className="w-8 h-8 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
              {t.teams?.myTeam || 'Team'}
            </h2>

            {isLoadingTeams ? (
              <div className="text-white text-center py-8">{t.auth.loading}</div>
            ) : (
              <div className="space-y-4">
                {/* User's Team */}
                {(() => {
                  const teamEntry = userTeams.createdTeam || userTeams.memberTeams?.[0];
                  if (!teamEntry) return null;

                  // Private team placeholder
                  if (isPrivateTeam(teamEntry)) {
                    return (
                      <div className="w-full bg-gradient-to-br from-gray-800 via-gray-800 to-gray-700 rounded-xl p-6 border border-gray-600/30">
                        <div className="flex items-center gap-4">
                          <div className="w-16 h-16 rounded-full bg-gray-700 flex items-center justify-center flex-shrink-0 border-2 border-gray-600">
                            <svg className="w-8 h-8 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                            </svg>
                          </div>
                          <div>
                            <span className="text-gray-400 text-lg font-semibold">
                              {t.teams?.privateTeamLabel || 'Private Team'}
                            </span>
                            <p className="text-gray-500 text-sm mt-1">
                              {t.teams?.privateTeamDescription || 'This user is a member of a private team'}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  }

                  const team = teamEntry as Team;
                  return (
                    <button
                      onClick={() => navigate(getTeamUrl(team.id, team.name))}
                      className="w-full bg-gradient-to-br from-gray-800 via-gray-800 to-gray-700 hover:from-gray-700 hover:via-gray-700 hover:to-gray-600 rounded-xl p-6 border border-purple-500/30 hover:border-purple-500/50 transition-all text-left"
                    >
                      <div className="flex items-start gap-4 mb-3">
                        {/* Team Logo */}
                        <div className="w-16 h-16 rounded-full bg-gray-700 flex items-center justify-center flex-shrink-0 overflow-hidden border-2 border-gray-600">
                          {team.logoUrl ? (
                            <img
                              src={`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}${team.logoUrl}`}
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
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-white text-xl font-bold">
                              {getTeamTag(team)} {team.name}
                            </span>
                            {team.isRecruiting && (
                              <span className="px-3 py-1 bg-gradient-to-r from-green-600 to-emerald-600 text-white text-sm font-semibold rounded-full shadow-lg flex-shrink-0">
                                {t.teams?.recruiting || 'Recruiting'}
                              </span>
                            )}
                          </div>
                          {team.shortDescription && (
                            <p className="text-gray-300 mb-3 line-clamp-2">
                              {team.shortDescription}
                            </p>
                          )}
                          <div className="flex items-center gap-4 text-sm text-gray-400">
                            <span className="flex items-center gap-1">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                              </svg>
                              {team._count?.members || 0} {team._count?.members === 1 ? t.teams?.member : t.teams?.members}
                            </span>
                            {team.location && (
                              <span className="flex items-center gap-1">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                                {team.location}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })()}
              </div>
            )}
          </div>
        )}

        {/* Public Decks Section */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-white mb-6 flex items-center gap-3">
            <svg className="w-8 h-8 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
            {t.userProfile?.publicDecks || 'Public Decks'}
            <span className="text-gray-400 text-xl">({publicDecks.length})</span>
          </h2>

          {isLoadingPublicDecks ? (
            <div className="text-white text-center py-8">{t.auth.loading}</div>
          ) : publicDecks.length === 0 ? (
            <div className="bg-gray-800 rounded-xl p-8 text-center">
              <p className="text-gray-400 text-lg">{t.userProfile?.noPublicDecks || 'No public decks yet.'}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {publicDecks.map((deck) => (
                <DeckCard key={deck.id} deck={deck} showCreator={false} />
              ))}
            </div>
          )}
        </div>

        {/* Liked Decks Section */}
        <div>
          <h2 className="text-3xl font-bold text-white mb-6 flex items-center gap-3">
            <svg className="w-8 h-8 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 9V5a3 3 0 00-3-3l-4 9v11h11.28a2 2 0 002-1.7l1.38-9a2 2 0 00-2-2.3H14zM7 22H4a2 2 0 01-2-2v-7a2 2 0 012-2h3" />
            </svg>
            {t.userProfile?.likedDecks || 'Liked Decks'}
            <span className="text-gray-400 text-xl">({likedDecks.length})</span>
          </h2>

          {isLoadingLikedDecks ? (
            <div className="text-white text-center py-8">{t.auth.loading}</div>
          ) : likedDecks.length === 0 ? (
            <div className="bg-gray-800 rounded-xl p-8 text-center">
              <p className="text-gray-400 text-lg">{t.userProfile?.noLikedDecks || 'No liked decks yet.'}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {likedDecks.map((deck) => (
                <DeckCard key={deck.id} deck={deck} showCreator={true} />
              ))}
            </div>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
}
