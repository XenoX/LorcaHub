import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Header } from '../components/layout/Header';
import { useLanguage } from '../i18n/LanguageContext';

export function ProfileSettings() {
  const { user, updateUsername, logout } = useAuth();
  const { t } = useLanguage();
  const [username, setUsername] = useState(user?.username || '');
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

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

  return (
    <div className="min-h-screen bg-gray-900">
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

          {/* Déconnexion */}
          <div className="mt-6">
            <button
              onClick={logout}
              className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-3 rounded-lg transition-all"
            >
              {t.profile.logout}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
