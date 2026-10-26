import { useState, useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useLanguage } from '../../i18n/LanguageContext';
import { updatesSocketService } from '../../services/updatesSocketService';
import { useVersionCheck } from '../../hooks/useVersionCheck';

export function UpdatePrompt() {
  const { t } = useLanguage();
  const [dismissed, setDismissed] = useState(false);
  const [socketUpdateAvailable, setSocketUpdateAvailable] = useState(false);
  const newBuildAvailable = useVersionCheck();

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegistered(r) {
      // Check for updates every 5 minutes
      if (r) {
        setInterval(() => {
          r.update();
        }, 5 * 60 * 1000);
      }
    },
  });

  // Connect to /updates namespace and listen for update notifications
  useEffect(() => {
    const socket = updatesSocketService.connect();

    const handleUpdate = () => {
      console.log('[UpdatePrompt] Received app:update-available event');
      setSocketUpdateAvailable(true);
    };

    socket.on('app:update-available', handleUpdate);

    return () => {
      socket.off('app:update-available', handleUpdate);
    };
  }, []);

  const showPrompt = (needRefresh || socketUpdateAvailable || newBuildAvailable) && !dismissed;

  const handleUpdate = () => {
    if (needRefresh) {
      updateServiceWorker(true);
    } else {
      // For socket-triggered or build-check updates, just reload the page
      window.location.reload();
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    setNeedRefresh(false);
    setSocketUpdateAvailable(false);
  };

  if (!showPrompt) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[9999] animate-slide-in-right">
      <div className="bg-blue-600 text-white px-4 py-3 rounded-lg shadow-2xl border-2 border-blue-500 min-w-[300px] max-w-md">
        <div className="flex items-center gap-3">
          <div className="flex-shrink-0">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium">{t.updatePrompt.newVersionAvailable}</p>
          </div>
        </div>
        <div className="flex gap-2 mt-3">
          <button
            onClick={handleUpdate}
            className="flex-1 bg-white text-blue-600 px-3 py-1.5 rounded text-sm font-medium hover:bg-blue-50 transition-colors"
          >
            {t.updatePrompt.update}
          </button>
          <button
            onClick={handleDismiss}
            className="px-3 py-1.5 rounded text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            {t.updatePrompt.later}
          </button>
        </div>
      </div>
    </div>
  );
}
