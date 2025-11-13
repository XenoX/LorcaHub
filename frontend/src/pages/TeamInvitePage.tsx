import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { teamService } from '../services/teamService';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { useLanguage } from '../i18n/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { mapTeamError } from '../utils/teamErrorMapper';
import { getTeamUrl } from '../utils/slugUtils';
import type { Team } from '../types/team.types';

export function TeamInvitePage() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const [isRedirecting, setIsRedirecting] = useState(false);

  // Fetch invite information
  const { data: inviteInfo, isLoading: inviteLoading, error: inviteError } = useQuery({
    queryKey: ['invite', code],
    queryFn: () => teamService.getInviteInfo(code!),
    enabled: !!code && !authLoading && !!user,
    retry: false,
  });

  const joinMutation = useMutation({
    mutationFn: () => teamService.joinViaInvite(code!),
    onSuccess: () => {
      showToast(t.teams.joinedTeam, 'success');
      // Redirect to team page using inviteInfo
      if (inviteInfo) {
        navigate(getTeamUrl(inviteInfo.team.id, inviteInfo.team.name));
      }
    },
    onError: (error: any) => {
      const errorCode = error.response?.data?.error;
      const errorMessage = mapTeamError(errorCode, t);
      showToast(errorMessage, 'error');
    },
  });

  useEffect(() => {
    // Wait for auth to load
    if (authLoading) {
      return;
    }

    // If user is not logged in, redirect to login
    if (!user) {
      setIsRedirecting(true);
      navigate('/login', { state: { from: `/teams/invite/${code}` }, replace: true });
      return;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, user, authLoading]);

  const getTeamTag = (team: Team) => {
    return team.tagNumber === 1 ? `[${team.tag}]` : `[${team.tag}#${team.tagNumber}]`;
  };

  const getDisplayUsername = (user: { username: string | null; discordUsername: string | null }) => {
    return user.username || user.discordUsername || 'Unknown';
  };

  const handleJoinTeam = () => {
    joinMutation.mutate();
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      <Header />

      <main className="flex-1 flex items-center justify-center p-4">
        {authLoading || inviteLoading ? (
          <div className="bg-gray-800 rounded-xl p-12 border border-gray-700 text-center max-w-md">
            <LoadingSpinner />
            <p className="text-white mt-4">{t.teams.loadingInvite || 'Loading invitation...'}</p>
          </div>
        ) : isRedirecting || !user ? (
          <div className="bg-gray-800 rounded-xl p-12 border border-gray-700 text-center max-w-md">
            <LoadingSpinner />
            <p className="text-white mt-4">Redirecting to login...</p>
          </div>
        ) : inviteError || !inviteInfo ? (
          <div className="bg-gray-800 rounded-xl p-12 border border-red-500 text-center max-w-md">
            <svg className="w-16 h-16 text-red-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <h2 className="text-2xl font-bold text-red-400 mb-4">{t.teams.inviteError || 'Invite Error'}</h2>
            <p className="text-white mb-6">{mapTeamError((inviteError as any)?.response?.data?.error, t)}</p>
            <button
              onClick={() => navigate('/teams')}
              className="px-6 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg font-semibold transition-all transform hover:scale-105 shadow-lg"
            >
              {t.teams.viewAll}
            </button>
          </div>
        ) : joinMutation.isPending ? (
          <div className="bg-gray-800 rounded-xl p-12 border border-gray-700 text-center max-w-md">
            <LoadingSpinner />
            <p className="text-white mt-4">{t.teams.joiningTeam || 'Joining team...'}</p>
          </div>
        ) : inviteInfo.isAlreadyMember ? (
          <div className="bg-gray-800 rounded-xl p-8 border border-yellow-500 text-center max-w-2xl w-full">
            <svg className="w-16 h-16 text-yellow-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <h2 className="text-2xl font-bold text-yellow-400 mb-4">{t.teams.alreadyMember || 'Already a Member'}</h2>
            <p className="text-white mb-6">{t.teams.alreadyMemberMessage || 'You are already a member of this team'}</p>
            <button
              onClick={() => navigate(getTeamUrl(inviteInfo.team.id, inviteInfo.team.name))}
              className="px-6 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg font-semibold transition-all transform hover:scale-105 shadow-lg"
            >
              {t.teams.viewTeam || 'View Team'}
            </button>
          </div>
        ) : (
          <div className="bg-gray-800 rounded-xl p-8 border border-gray-700 max-w-2xl w-full">
            <h2 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-purple-600 mb-6 text-center">
              {t.teams.inviteConfirmTitle || 'Team Invitation'}
            </h2>

            {/* Team Info */}
            <div className="bg-gray-700 rounded-lg p-6 mb-6">
              <div className="flex items-center gap-4 mb-4">
                <span className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-mono font-bold text-lg rounded">
                  {getTeamTag(inviteInfo.team)}
                </span>
                <h3 className="text-2xl font-bold text-white">{inviteInfo.team.name}</h3>
              </div>

              {inviteInfo.team.description && (
                <p className="text-gray-300 mb-4">{inviteInfo.team.description}</p>
              )}

              <div className="grid grid-cols-2 gap-4 text-sm">
                {inviteInfo.team.location && (
                  <div className="flex items-center gap-2 text-gray-300">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    {inviteInfo.team.location}
                  </div>
                )}
                <div className="flex items-center gap-2 text-gray-300">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  {inviteInfo.team._count?.members || 0} {t.teams.members || 'members'}
                </div>
              </div>
            </div>

            {/* Invite Creator Info */}
            <div className="bg-blue-900/20 border border-blue-700/30 rounded-lg p-4 mb-6">
              <p className="text-blue-300 text-sm flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
                </svg>
                {t.teams.invitedBy || 'Invited by'}: <span className="font-semibold">{getDisplayUsername(inviteInfo.inviteCreator)}</span>
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-4">
              <button
                onClick={() => navigate('/teams')}
                className="flex-1 px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition-colors"
              >
                {t.teams.cancel || 'Cancel'}
              </button>
              <button
                onClick={handleJoinTeam}
                disabled={joinMutation.isPending}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg font-semibold transition-all transform hover:scale-105 shadow-lg disabled:opacity-50"
              >
                {t.teams.joinTeam || 'Join Team'}
              </button>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
