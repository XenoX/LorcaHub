import { useState, useEffect } from 'react';
import { X, Download, Share } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const STORAGE_KEY = 'lorcahub-install-prompt-dismissed';

export function InstallAppPrompt() {
  const { t } = useLanguage();
  const [isVisible, setIsVisible] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [isFirefoxAndroid, setIsFirefoxAndroid] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    // Check if already installed (standalone mode)
    const standalone = window.matchMedia('(display-mode: standalone)').matches
      || (window.navigator as any).standalone === true;
    setIsStandalone(standalone);

    if (standalone) {
      return; // Already installed, don't show prompt
    }

    // Check if already dismissed
    const dismissed = localStorage.getItem(STORAGE_KEY);
    if (dismissed) {
      return;
    }

    // Detect iOS
    const isIOSDevice = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
    setIsIOS(isIOSDevice);

    // Detect Firefox on Android (doesn't support beforeinstallprompt)
    const isFirefoxOnAndroid = /Android/.test(navigator.userAgent) && /Firefox/.test(navigator.userAgent);
    setIsFirefoxAndroid(isFirefoxOnAndroid);

    // Detect mobile/tablet
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
      || (navigator.maxTouchPoints > 0 && window.innerWidth < 1024);

    if (!isMobile) {
      return; // Desktop, don't show prompt
    }

    // For iOS or Firefox Android, show custom instructions after a delay
    if (isIOSDevice || isFirefoxOnAndroid) {
      const timer = setTimeout(() => {
        setIsVisible(true);
      }, 3000); // Show after 3 seconds
      return () => clearTimeout(timer);
    }

    // For Android Chrome/Edge/Samsung, listen for beforeinstallprompt
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      // Show prompt after a delay
      setTimeout(() => {
        setIsVisible(true);
      }, 3000);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstall = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsVisible(false);
      }
      setDeferredPrompt(null);
    }
  };

  const handleDismiss = () => {
    setIsVisible(false);
    localStorage.setItem(STORAGE_KEY, 'true');
  };

  if (!isVisible || isStandalone) {
    return null;
  }

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 animate-slide-up">
      <div className="bg-gray-800 border border-purple-500 rounded-xl p-4 shadow-2xl max-w-md mx-auto">
        {/* Close button */}
        <button
          onClick={handleDismiss}
          className="absolute top-2 right-2 text-gray-400 hover:text-white transition"
          aria-label={t.common?.close || 'Close'}
        >
          <X size={20} />
        </button>

        <div className="flex items-start gap-4">
          {/* App icon */}
          <div className="flex-shrink-0">
            <img
              src="/lorcahub_gold_logo.png"
              alt="LorcaHub"
              className="w-14 h-14 rounded-xl"
            />
          </div>

          <div className="flex-1 min-w-0">
            <h3 className="text-white font-bold text-lg mb-1">
              {t.installPrompt?.title || 'Install LorcaHub'}
            </h3>
            <p className="text-gray-300 text-sm mb-3">
              {t.installPrompt?.description || 'Add LorcaHub to your home screen for quick access.'}
            </p>

            {isIOS ? (
              /* iOS Instructions */
              <div className="bg-gray-700/50 rounded-lg p-3">
                <p className="text-gray-300 text-sm flex items-center gap-2 mb-2">
                  <span className="text-white">1.</span>
                  {t.installPrompt?.iosStep1 || 'Tap the share button'}
                  <Share size={16} className="text-blue-400" />
                </p>
                <p className="text-gray-300 text-sm flex items-center gap-2">
                  <span className="text-white">2.</span>
                  {t.installPrompt?.iosStep2 || 'Select "Add to Home Screen"'}
                </p>
              </div>
            ) : isFirefoxAndroid ? (
              /* Firefox Android Instructions */
              <div className="bg-gray-700/50 rounded-lg p-3">
                <p className="text-gray-300 text-sm flex items-center gap-2 mb-2">
                  <span className="text-white">1.</span>
                  {t.installPrompt?.firefoxStep1 || 'Tap the menu button (⋮)'}
                </p>
                <p className="text-gray-300 text-sm flex items-center gap-2">
                  <span className="text-white">2.</span>
                  {t.installPrompt?.firefoxStep2 || 'Select "Install"'}
                </p>
              </div>
            ) : (
              /* Android Chrome/Edge Install button */
              <button
                onClick={handleInstall}
                className="w-full bg-purple-600 hover:bg-purple-700 text-white font-semibold py-2 px-4 rounded-lg transition flex items-center justify-center gap-2"
              >
                <Download size={18} />
                {t.installPrompt?.installButton || 'Install'}
              </button>
            )}
          </div>
        </div>

        {/* Not now button for iOS/Firefox */}
        {(isIOS || isFirefoxAndroid) && (
          <button
            onClick={handleDismiss}
            className="w-full mt-3 text-gray-400 hover:text-white text-sm transition"
          >
            {t.installPrompt?.notNow || 'Not now'}
          </button>
        )}
      </div>

      <style>{`
        @keyframes slide-up {
          from {
            opacity: 0;
            transform: translateY(100%);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-slide-up {
          animation: slide-up 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}
