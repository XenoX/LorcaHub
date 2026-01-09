import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Copy, Check, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { DeleteAccountModal } from '../components/profile/DeleteAccountModal';
import { useLanguage } from '../i18n/LanguageContext';
import { userService } from '../services/userService';
import { teamService } from '../services/teamService';
import { getTeamUrl } from '../utils/slugUtils';
import type { Team } from '../types/team.types';

export function ProfileSettings() {
  const { user, updateUsername, updateCurrency, logout, deleteAccount } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [username, setUsername] = useState(user?.username || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Check if username has changed
  const hasUsernameChanged = username !== (user?.username || '');
  const [exportLoading, setExportLoading] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportSuccess, setExportSuccess] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  // Fetch user's teams
  const { data: userTeams } = useQuery({
    queryKey: ['userTeams'],
    queryFn: () => teamService.getUserTeams(),
    enabled: !!user,
  });

  if (!user) {
    return null;
  }

  const getTeamTag = (team: Team) => {
    return team.tagNumber === 1 ? `[${team.tag}]` : `[${team.tag}#${team.tagNumber}]`;
  };

  const handleSave = async () => {
    try {
      setLoading(true);
      setError(null);
      setSuccess(false);

      // Si le username est vide, envoyer null pour utiliser le discordUsername
      const newUsername = username.trim() === '' ? null : username.trim();

      await updateUsername(newUsername);

      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      setError(err.response?.data?.error || t.profile.errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setUsername(user.username || '');
    setError(null);
  };

  const handleExportJSON = async () => {
    try {
      setExportLoading(true);
      setExportError(null);
      setExportSuccess(false);
      await userService.downloadPersonalDataJSON();
      setExportSuccess(true);
      setTimeout(() => setExportSuccess(false), 3000);
    } catch (err: any) {
      setExportError(err.response?.data?.error || t.profile.exportError || 'Export failed');
    } finally {
      setExportLoading(false);
    }
  };

  const handleExportCSV = async () => {
    try {
      setExportLoading(true);
      setExportError(null);
      setExportSuccess(false);
      await userService.downloadPersonalDataCSV();
      setExportSuccess(true);
      setTimeout(() => setExportSuccess(false), 3000);
    } catch (err: any) {
      setExportError(err.response?.data?.error || t.profile.exportError || 'Export failed');
    } finally {
      setExportLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    try {
      setIsDeleting(true);
      await deleteAccount();
      // Show toast notification for 10 seconds
      showToast(t.profile.deleteAccount.accountDeleted, 'success', 10000);
      // Close modal and redirect to home
      setIsDeleteModalOpen(false);
      navigate('/');
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to delete account', 'error', 5000);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCopyProfileLink = async () => {
    try {
      const profileUrl = `${window.location.origin}/profile/${user.id}`;
      await navigator.clipboard.writeText(profileUrl);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 3000);
      showToast(t.profile.linkCopied || 'Lien copié dans le presse-papiers !', 'success', 3000);
    } catch (err) {
      showToast(t.profile.linkCopyError || 'Erreur lors de la copie du lien', 'error', 3000);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <Header />
      <div className="container mx-auto px-4 py-4 md:py-8">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-2xl md:text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400 mb-4 md:mb-8">
            {t.profile.title}
          </h1>

          {/* Carte de profil */}
          <div className="md:bg-gray-800 md:rounded-xl p-0 md:p-6 md:shadow-xl md:border md:border-gray-700 space-y-6">
            {/* Avatar */}
            <div className="flex items-center gap-4">
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.displayName}
                  className="w-20 h-20 rounded-full border-2 border-purple-500"
                />
              ) : (
                <div className="w-20 h-20 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center text-2xl font-bold text-white">
                  {user.displayName.charAt(0).toUpperCase()}
                </div>
              )}
              <div>
                <h2 className="text-2xl font-bold text-white">{user.displayName}</h2>
                {user.discordId && (
                  <p className="text-gray-400 text-sm">
                    {t.profile.connectedVia}
                  </p>
                )}
              </div>
            </div>

            {/* Public Profile Link */}
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">
                {t.profile.publicProfileLink || 'Lien du profil public'}
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={`${window.location.origin}/profile/${user.id}`}
                  className="flex-1 bg-gray-700 text-gray-300 px-4 py-3 rounded-lg border border-gray-600 text-sm"
                />
                <button
                  onClick={handleCopyProfileLink}
                  className={`px-4 py-3 rounded-lg transition-all flex items-center justify-center ${
                    linkCopied
                      ? 'bg-green-600 text-white'
                      : 'bg-gray-700 hover:bg-gray-600 text-gray-300 border border-gray-600'
                  }`}
                  title={t.profile.copyLink || 'Copier le lien'}
                >
                  {linkCopied ? <Check size={20} /> : <Copy size={20} />}
                </button>
              </div>
            </div>

            {/* Pseudo Discord (lecture seule) */}
            {user.discordUsername && (
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">
                  {t.profile.discordUsername}
                </label>
                <div className="bg-gray-700 text-gray-300 px-4 py-3 rounded-lg border border-gray-600">
                  {user.discordUsername}
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  {t.profile.discordUsernameNotice}
                </p>
              </div>
            )}

            {/* Username personnalisé */}
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">
                {t.profile.customUsername}
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="flex-1 bg-gray-700 text-white px-4 py-3 rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
                  maxLength={20}
                  disabled={loading}
                />
                {hasUsernameChanged && (
                  <>
                    <button
                      onClick={handleSave}
                      disabled={loading}
                      className="px-4 py-3 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                      title={t.profile.save}
                    >
                      {loading ? (
                        <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <Check size={20} />
                      )}
                    </button>
                    <button
                      onClick={handleCancel}
                      disabled={loading}
                      className="px-4 py-3 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                      title={t.profile.cancel}
                    >
                      <X size={20} />
                    </button>
                  </>
                )}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {t.profile.customUsernameNotice}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {t.profile.customUsernameTip}
              </p>
              {/* Messages d'erreur/succès */}
              {error && (
                <div className="mt-2 p-3 bg-red-900/50 border border-red-500 rounded-lg text-red-200 text-sm">
                  {error}
                </div>
              )}
              {success && (
                <div className="mt-2 p-3 bg-green-900/50 border border-green-500 rounded-lg text-green-200 text-sm">
                  {t.profile.successMessage}
                </div>
              )}
            </div>
          </div>

          {/* Informations du compte */}
          <div className="md:bg-gray-800 md:rounded-xl p-0 md:p-6 md:shadow-xl md:border md:border-gray-700 mt-6">
            <h3 className="text-xl font-bold text-white mb-4">{t.profile.accountInfo}</h3>
            <div className="space-y-3 text-sm">
              {user.email && (
                <div className="flex justify-between">
                  <span className="text-gray-400">{t.profile.email}:</span>
                  <span className="text-white">{user.email}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-gray-400">{t.profile.memberSince}:</span>
                <span className="text-white">
                  {new Date(user.createdAt).toLocaleDateString('fr-FR')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">{t.profile.preferredLanguage}:</span>
                <span className="text-white uppercase">{user.preferredLanguage}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-400">{t.profile.preferredCurrency}:</span>
                <select
                  value={user.preferredCurrency || 'EUR'}
                  onChange={(e) => updateCurrency(e.target.value)}
                  className="bg-gray-700 text-white px-3 py-1 rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all text-sm"
                >
                  <option value="EUR">{t.profile.currencyEUR}</option>
                  <option value="USD">{t.profile.currencyUSD}</option>
                  <option value="GBP">{t.profile.currencyGBP}</option>
                </select>
              </div>
            </div>
          </div>

          {/* Teams Section */}
          <div className="md:bg-gray-800 md:rounded-xl p-0 md:p-6 md:shadow-xl md:border md:border-gray-700 mt-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-white">{t.teams.myTeam}</h3>
              <button
                onClick={() => navigate('/teams')}
                className="text-purple-400 hover:text-purple-300 text-sm font-semibold transition-colors"
              >
                {t.teams.viewAll} →
              </button>
            </div>

            {userTeams ? (
              <div className="space-y-4">
                {/* User's Team */}
                {(() => {
                  const team = userTeams.createdTeam || userTeams.memberTeams?.[0];
                  if (!team) return null;
                  return (
                    <button
                      onClick={() => navigate(getTeamUrl(team.id, team.name))}
                      className="w-full bg-gray-700 hover:bg-gray-600 rounded-lg p-4 border border-gray-600 hover:border-purple-500 transition-all text-left"
                    >
                      <div className="flex items-start gap-3">
                        {/* Team Logo */}
                        <div className="w-12 h-12 rounded-full bg-gray-600 flex items-center justify-center flex-shrink-0 overflow-hidden border-2 border-gray-500">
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
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-white font-semibold">
                              {getTeamTag(team)} {team.name}
                            </span>
                            {team.isRecruiting && (
                              <span className="px-2 py-1 bg-gradient-to-r from-green-600 to-emerald-600 text-white text-xs font-semibold rounded-full flex-shrink-0">
                                {t.teams.recruiting}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-4 text-sm text-gray-400">
                            <span className="flex items-center gap-1">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                              </svg>
                              {team._count?.members || 0} {team._count?.members === 1 ? t.teams.member : t.teams.members}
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

                {/* No teams */}
                {!userTeams.createdTeam && (!userTeams.memberTeams || userTeams.memberTeams.length === 0) && (
                  <div className="text-center py-8">
                    <svg className="w-12 h-12 mx-auto mb-3 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                    </svg>
                    <p className="text-gray-400 mb-3">{t.teams.noTeams}</p>
                    <button
                      onClick={() => navigate('/teams')}
                      className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg font-semibold transition-all transform hover:scale-105 shadow-lg"
                    >
                      {t.teams.viewAll}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-4">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500 mx-auto"></div>
              </div>
            )}
          </div>

          {/* GDPR - Personal Data Export */}
          <div className="md:bg-gray-800 md:rounded-xl p-0 md:p-6 md:shadow-xl md:border md:border-gray-700 mt-6">
            <h3 className="text-xl font-bold text-white mb-2">{t.profile.personalData || 'Mes Données Personnelles'}</h3>
            <p className="text-sm text-gray-400 mb-4">
              {t.profile.personalDataDescription || 'Conformément au RGPD, vous pouvez télécharger toutes vos données personnelles au format JSON ou CSV.'}
            </p>

            {/* Export messages */}
            {exportError && (
              <div className="mb-4 p-3 bg-red-900/50 border border-red-500 rounded-lg text-red-200 text-sm">
                {exportError}
              </div>
            )}

            {exportSuccess && (
              <div className="mb-4 p-3 bg-green-900/50 border border-green-500 rounded-lg text-green-200 text-sm">
                {t.profile.exportSuccess || 'Téléchargement réussi !'}
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={handleExportJSON}
                disabled={exportLoading}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                {exportLoading ? (t.profile.exporting || 'Export...') : (t.profile.exportJSON || 'Télécharger JSON')}
              </button>
              <button
                onClick={handleExportCSV}
                disabled={exportLoading}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-lg transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                {exportLoading ? (t.profile.exporting || 'Export...') : (t.profile.exportCSV || 'Télécharger CSV')}
              </button>
            </div>

            <p className="text-xs text-gray-500 mt-3">
              {t.profile.personalDataInfo || 'Le fichier contiendra : informations de compte, decks, collection, likes'}
            </p>
          </div>

          {/* Danger Zone - Delete Account */}
          <div className="md:bg-red-900/10 md:rounded-xl p-0 md:p-6 md:shadow-xl md:border-2 md:border-red-500/30 mt-6">
            <h3 className="text-xl font-bold text-red-400 mb-2">⚠️ {t.profile.deleteAccount.dangerZone}</h3>
            <p className="text-sm text-gray-400 mb-4">
              {t.profile.deleteAccount.dangerZoneDescription}
            </p>
            <button
              onClick={() => setIsDeleteModalOpen(true)}
              className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-3 rounded-lg transition-all flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              {t.profile.deleteAccount.deleteButton}
            </button>
          </div>

          {/* Déconnexion */}
          <div className="mt-6">
            <button
              onClick={logout}
              className="w-full bg-gray-700 hover:bg-gray-600 text-white font-semibold py-3 rounded-lg transition-all"
            >
              {t.profile.logout}
            </button>
          </div>
        </div>
      </div>

      <Footer />

      {/* Delete Account Modal */}
      <DeleteAccountModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteAccount}
        isDeleting={isDeleting}
        createdTeam={userTeams?.createdTeam}
      />
    </div>
  );
}
