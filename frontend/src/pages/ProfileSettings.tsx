import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { DeleteAccountModal } from '../components/profile/DeleteAccountModal';
import { useLanguage } from '../i18n/LanguageContext';
import { userService } from '../services/userService';

export function ProfileSettings() {
  const { user, updateUsername, logout, deleteAccount } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [username, setUsername] = useState(user?.username || '');
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportSuccess, setExportSuccess] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  if (!user) {
    return null;
  }

  const handleSave = async () => {
    try {
      setLoading(true);
      setError(null);
      setSuccess(false);

      // Si le username est vide, envoyer null pour utiliser le discordUsername
      const newUsername = username.trim() === '' ? null : username.trim();

      await updateUsername(newUsername);

      setSuccess(true);
      setIsEditing(false);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      setError(err.response?.data?.error || t.profile.errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setUsername('');
    setIsEditing(true);
  };

  const handleCancel = () => {
    setUsername(user.username || '');
    setIsEditing(false);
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

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <Header />
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400 mb-8">
            {t.profile.title}
          </h1>

          {/* Carte de profil */}
          <div className="bg-gray-800 rounded-xl p-6 shadow-xl border border-gray-700 space-y-6">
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
              {isEditing ? (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={user.discordUsername || t.profile.customUsernamePlaceholder}
                    className="w-full bg-gray-700 text-white px-4 py-3 rounded-lg border-2 border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
                    maxLength={20}
                    disabled={loading}
                  />
                  <p className="text-xs text-gray-500">
                    {t.profile.customUsernameNotice}
                  </p>
                </div>
              ) : (
                <div className="bg-gray-700 text-gray-300 px-4 py-3 rounded-lg border border-gray-600">
                  {user.username || <span className="text-gray-500 italic">{t.profile.noCustomUsername}</span>}
                </div>
              )}
            </div>

            {/* Messages d'erreur/succès */}
            {error && (
              <div className="p-4 bg-red-900/50 border border-red-500 rounded-lg text-red-200">
                {error}
              </div>
            )}

            {success && (
              <div className="p-4 bg-green-900/50 border border-green-500 rounded-lg text-green-200">
                {t.profile.successMessage}
              </div>
            )}

            {/* Boutons d'action */}
            <div className="flex gap-3 pt-4">
              {isEditing ? (
                <>
                  <button
                    onClick={handleSave}
                    disabled={loading}
                    className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold py-3 rounded-lg transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                  >
                    {loading ? t.profile.saving : t.profile.save}
                  </button>
                  <button
                    onClick={handleCancel}
                    disabled={loading}
                    className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-semibold py-3 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {t.profile.cancel}
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => setIsEditing(true)}
                    className="flex-1 bg-purple-600 hover:bg-purple-700 text-white font-semibold py-3 rounded-lg transition-all transform hover:scale-105"
                  >
                    {t.profile.editUsername}
                  </button>
                  {user.username && (
                    <button
                      onClick={handleReset}
                      className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-semibold py-3 rounded-lg transition-all"
                    >
                      {t.profile.reset}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Informations du compte */}
          <div className="bg-gray-800 rounded-xl p-6 shadow-xl border border-gray-700 mt-6">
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
            </div>
          </div>

          {/* GDPR - Personal Data Export */}
          <div className="bg-gray-800 rounded-xl p-6 shadow-xl border border-gray-700 mt-6">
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
          <div className="bg-red-900/10 rounded-xl p-6 shadow-xl border-2 border-red-500/30 mt-6">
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
      />
    </div>
  );
}
