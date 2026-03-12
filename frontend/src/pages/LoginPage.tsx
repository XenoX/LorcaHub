import { useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { useLanguage } from '../i18n/LanguageContext';
import { Layers, Trophy, ThumbsUp, Users, BarChart3 } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const error = searchParams.get('error');
  const { t } = useLanguage();

  useEffect(() => {
    // Si l'utilisateur est déjà connecté (vérifier le token dans localStorage)
    const token = localStorage.getItem('auth_token');
    if (token) {
      navigate('/');
    }
  }, [navigate]);

  const handleDiscordLogin = () => {
    // Stocker la destination de redirection si elle existe
    const from = (location.state as any)?.from;
    if (from) {
      localStorage.setItem('redirect_after_login', from);
    }

    // Rediriger vers le backend qui initie le flow OAuth2
    window.location.href = `${API_URL}/api/auth/discord`;
  };

  const getErrorMessage = (errorCode: string | null): string => {
    switch (errorCode) {
      case 'missing_parameters':
        return t.auth.errors.missingParameters;
      case 'invalid_state':
        return t.auth.errors.invalidState;
      case 'authentication_failed':
        return t.auth.errors.authenticationFailed;
      case 'missing_token':
        return t.auth.errors.missingToken;
      default:
        return t.auth.errors.generic;
    }
  };

  const features = [
    { icon: Layers, text: t.auth.features?.decks || 'Créez et sauvegardez vos decks' },
    { icon: BarChart3, text: t.auth.features?.collection || 'Suivez votre collection' },
    { icon: Trophy, text: t.auth.features?.tournaments || 'Participez aux tournois' },
    { icon: ThumbsUp, text: t.auth.features?.like || 'Likez et partagez des decks' },
    { icon: Users, text: t.auth.features?.team || 'Rejoignez une équipe' },
  ];

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <Header />

      {/* Background with card-back image */}
      <div className="flex-1 relative overflow-hidden">
        {/* Background image with overlay */}
        <div
          className="absolute inset-0 opacity-5"
          style={{
            backgroundImage: 'url(/card-back.png)',
            backgroundSize: '200px',
            backgroundRepeat: 'repeat',
          }}
        />

        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-gray-900 via-transparent to-gray-900" />

        <div className="relative flex items-center justify-center min-h-full py-8">
          <div className="md:bg-gray-800/90 md:backdrop-blur-sm rounded-xl md:p-8 md:shadow-2xl max-w-md w-full mx-4 md:border md:border-gray-700">

            {/* Logo and slogan */}
            <div className="text-center mb-8">
              <div className="flex justify-center mb-4">
                <div className="relative">
                  <img
                    src="/lorcahub_gold_logo.png"
                    alt="LorcaHub Logo"
                    className="w-20 h-20"
                  />
                  {/* Glow effect */}
                  <div className="absolute inset-0 bg-amber-400/20 rounded-full blur-xl" />
                </div>
              </div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 bg-clip-text text-transparent mb-2">
                LorcaHub
              </h1>
              <p className="text-gray-400 text-sm">
                {t.auth.slogan || 'Votre compagnon Lorcana'}
              </p>
            </div>

            {/* Features list */}
            <div className="mb-8 space-y-3">
              {features.map((feature, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 text-gray-300"
                >
                  <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center flex-shrink-0">
                    <feature.icon size={16} className="text-purple-400" />
                  </div>
                  <span className="text-sm">{feature.text}</span>
                </div>
              ))}
            </div>

            {/* Afficher l'erreur s'il y en a une */}
            {error && (
              <div className="mb-6 p-4 bg-red-900/50 border border-red-500 rounded-lg text-red-200">
                {getErrorMessage(error)}
              </div>
            )}

            {/* Bouton Discord */}
            <button
              onClick={handleDiscordLogin}
              className="w-full flex items-center justify-center gap-3 bg-[#5865F2] hover:bg-[#4752C4] text-white font-semibold py-3 px-4 rounded-lg transition-all transform hover:scale-105 shadow-lg mb-4"
            >
              <svg
                className="w-6 h-6"
                viewBox="0 0 71 55"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <g clipPath="url(#clip0)">
                  <path
                    d="M60.1045 4.8978C55.5792 2.8214 50.7265 1.2916 45.6527 0.41542C45.5603 0.39851 45.468 0.440769 45.4204 0.525289C44.7963 1.6353 44.105 3.0834 43.6209 4.2216C38.1637 3.4046 32.7345 3.4046 27.3892 4.2216C26.905 3.0581 26.1886 1.6353 25.5617 0.525289C25.5141 0.443589 25.4218 0.40133 25.3294 0.41542C20.2584 1.2888 15.4057 2.8186 10.8776 4.8978C10.8384 4.9147 10.8048 4.9429 10.7825 4.9795C1.57795 18.7309 -0.943561 32.1443 0.293408 45.3914C0.299005 45.4562 0.335386 45.5182 0.385761 45.5576C6.45866 50.0174 12.3413 52.7249 18.1147 54.5195C18.2071 54.5477 18.305 54.5139 18.3638 54.4378C19.7295 52.5728 20.9469 50.6063 21.9907 48.5383C22.0523 48.4172 21.9935 48.2735 21.8676 48.2256C19.9366 47.4931 18.0979 46.6 16.3292 45.5858C16.1893 45.5041 16.1781 45.304 16.3068 45.2082C16.679 44.9293 17.0513 44.6391 17.4067 44.3461C17.471 44.2926 17.5606 44.2813 17.6362 44.3151C29.2558 49.6202 41.8354 49.6202 53.3179 44.3151C53.3935 44.2785 53.4831 44.2898 53.5502 44.3433C53.9057 44.6363 54.2779 44.9293 54.6529 45.2082C54.7816 45.304 54.7732 45.5041 54.6333 45.5858C52.8646 46.6197 51.0259 47.4931 49.0921 48.2228C48.9662 48.2707 48.9102 48.4172 48.9718 48.5383C50.038 50.6034 51.2554 52.5699 52.5959 54.435C52.6519 54.5139 52.7526 54.5477 52.845 54.5195C58.6464 52.7249 64.529 50.0174 70.6019 45.5576C70.6551 45.5182 70.6887 45.459 70.6943 45.3942C72.1747 30.0791 68.2147 16.7757 60.1968 4.9823C60.1772 4.9429 60.1437 4.9147 60.1045 4.8978ZM23.7259 37.3253C20.2276 37.3253 17.3451 34.1136 17.3451 30.1693C17.3451 26.225 20.1717 23.0133 23.7259 23.0133C27.308 23.0133 30.1626 26.2532 30.1066 30.1693C30.1066 34.1136 27.28 37.3253 23.7259 37.3253ZM47.3178 37.3253C43.8196 37.3253 40.9371 34.1136 40.9371 30.1693C40.9371 26.225 43.7636 23.0133 47.3178 23.0133C50.9 23.0133 53.7545 26.2532 53.6986 30.1693C53.6986 34.1136 50.9 37.3253 47.3178 37.3253Z"
                    fill="currentColor"
                  />
                </g>
                <defs>
                  <clipPath id="clip0">
                    <rect width="71" height="55" fill="white" />
                  </clipPath>
                </defs>
              </svg>
              {t.auth.loginWithDiscord}
            </button>

            {/* Information sécurité */}
            <div className="mt-6 p-4 bg-gray-750 rounded-lg border border-gray-700">
              <p className="text-xs text-gray-400 text-center">
                {t.auth.securityNotice}
              </p>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
