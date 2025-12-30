import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { userService } from '@/services/userService';
import { deckService } from '@/services/deckService';
import { teamService } from '@/services/teamService';
import { useLanguage } from '@/i18n/LanguageContext';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { DeckCard } from '@/components/decks/DeckCard';
import { getTeamUrl } from '@/utils/slugUtils';
import type { Team } from '@/types/team.types';

export function UserProfilePage() {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const { t } = useLanguage();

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

  // Format member since date
  const memberSince = new Date(userProfile.createdAt).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const getTeamTag = (team: Team) => {
    return team.tagNumber === 1 ? `[${team.tag}]` : `[${team.tag}#${team.tagNumber}]`;
  };

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <Header />
      <div className="flex-1 container mx-auto px-4 py-8 max-w-7xl">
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
              {t.teams?.myTeams || 'Teams'}
            </h2>

            {isLoadingTeams ? (
              <div className="text-white text-center py-8">{t.auth.loading}</div>
            ) : (
              <div className="space-y-4">
                {/* Created Team */}
                {userTeams.createdTeam && (() => {
                  const team = userTeams.createdTeam;
                  return (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-400 mb-3">{t.teams?.createdTeam || 'Created Team'}</h3>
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
                  </div>
                  );
                })()}

                {/* Member Teams */}
                {userTeams.memberTeams && userTeams.memberTeams.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-400 mb-3">{t.teams?.memberOfTeams || 'Member Of'}</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {userTeams.memberTeams.map((team) => (
                        <button
                          key={team.id}
                          onClick={() => navigate(getTeamUrl(team.id, team.name))}
                          className="bg-gradient-to-br from-gray-800 via-gray-800 to-gray-700 hover:from-gray-700 hover:via-gray-700 hover:to-gray-600 rounded-xl p-5 border border-purple-500/30 hover:border-purple-500/50 transition-all text-left"
                        >
                          <div className="flex items-start gap-3 mb-2">
                            {/* Team Logo */}
                            <div className="w-12 h-12 rounded-full bg-gray-700 flex items-center justify-center flex-shrink-0 overflow-hidden border-2 border-gray-600">
                              {team.logoUrl ? (
                                <img
                                  src={`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}${team.logoUrl}`}
                                  alt={`${team.name} logo`}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <span className="text-lg font-bold text-gray-400">
                                  {team.tag}
                                </span>
                              )}
                            </div>

                            {/* Team Info */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-white font-bold">
                                  {getTeamTag(team)} {team.name}
                                </span>
                                {team.isRecruiting && (
                                  <span className="px-2 py-1 bg-gradient-to-r from-green-600 to-emerald-600 text-white text-xs font-semibold rounded-full flex-shrink-0">
                                    {t.teams?.recruiting || 'Recruiting'}
                                  </span>
                                )}
                              </div>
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
                      ))}
                    </div>
                  </div>
                )}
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
            <svg className="w-8 h-8 text-red-400" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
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
