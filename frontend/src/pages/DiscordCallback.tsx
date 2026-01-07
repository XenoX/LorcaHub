import { useEffect, useState, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../i18n/LanguageContext';
import { AccountRestorationModal } from '../components/auth/AccountRestorationModal';

export function DiscordCallback() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, logout, restoreAccount } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [showRestorationModal, setShowRestorationModal] = useState(false);
  const [deletedAt, setDeletedAt] = useState<string | null>(null);
  const { t } = useLanguage();
  const hasProcessed = useRef(false);

  useEffect(() => {
    // Prevent multiple executions
    if (hasProcessed.current) return;

    const handleCallback = async () => {
      // Récupérer le token depuis les query params
      const token = searchParams.get('token');
      const accountDeleted = searchParams.get('accountDeleted') === 'true';
      const deletedAtParam = searchParams.get('deletedAt');

      if (!token) {
        setError(t.auth.errors.missingToken);
        setTimeout(() => navigate('/login?error=missing_token'), 2000);
        return;
      }

      // Mark as processed to prevent re-execution
      hasProcessed.current = true;

      try {
        // Stocker le token et récupérer les infos utilisateur
        await login(token);

        // Check if account was deleted - show restoration modal
        if (accountDeleted) {
          setDeletedAt(deletedAtParam);
          setShowRestorationModal(true);
          return;
        }

        // Vérifier s'il y a une redirection sauvegardée
        const redirectUrl = localStorage.getItem('redirect_after_login');
        if (redirectUrl) {
          localStorage.removeItem('redirect_after_login');
          navigate(redirectUrl, { replace: true });
        } else {
          // Rediriger vers la page d'accueil après connexion réussie
          navigate('/', { replace: true });
        }
      } catch (err) {
        console.error('Error during callback:', err);
        setError(t.auth.errors.authenticationFailed);
        setTimeout(() => navigate('/login?error=authentication_failed'), 2000);
      }
    };

    handleCallback();
  }, [searchParams, navigate, login, t]);

  const handleRestore = async () => {
    await restoreAccount();
    // After restoration, redirect to home
    const redirectUrl = localStorage.getItem('redirect_after_login');
    if (redirectUrl) {
      localStorage.removeItem('redirect_after_login');
      navigate(redirectUrl, { replace: true });
    } else {
      navigate('/', { replace: true });
    }
  };

  const handleCancelRestore = () => {
    // User doesn't want to restore - logout and go to login page
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <>
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          {error ? (
            <div className="space-y-4">
              <div className="w-16 h-16 mx-auto">
                <svg
                  className="text-red-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-red-400">{error}</h2>
              <p className="text-gray-400">{t.auth.redirecting}</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Spinner de chargement */}
              <div className="w-16 h-16 mx-auto">
                <svg
                  className="animate-spin text-purple-500"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">
                {t.auth.connecting}
              </h2>
              <p className="text-gray-400">{t.auth.finalizing}</p>
            </div>
          )}
        </div>
      </div>

      <AccountRestorationModal
        isOpen={showRestorationModal}
        deletedAt={deletedAt}
        onRestore={handleRestore}
        onCancel={handleCancelRestore}
      />
    </>
  );
}
