import { useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { RefreshCw, X, AlertTriangle } from 'lucide-react';

interface AccountRestorationModalProps {
  isOpen: boolean;
  deletedAt: string | null;
  onRestore: () => Promise<void>;
  onCancel: () => void;
}

export function AccountRestorationModal({
  isOpen,
  deletedAt,
  onRestore,
  onCancel,
}: AccountRestorationModalProps) {
  const { t, language } = useLanguage();
  const [isRestoring, setIsRestoring] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const formatDate = (dateString: string | null): string => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString(language, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch {
      return '';
    }
  };

  const getMessage = (): string => {
    if (deletedAt) {
      const formattedDate = formatDate(deletedAt);
      return t.auth.accountRestoration.message.replace('{date}', formattedDate);
    }
    return t.auth.accountRestoration.messageNoDate;
  };

  const handleRestore = async () => {
    setIsRestoring(true);
    setError(null);
    try {
      await onRestore();
    } catch {
      setError(t.auth.accountRestoration.error);
      setIsRestoring(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4"
      onClick={onCancel}
    >
      <div
        className="bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4 border-2 border-yellow-500"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-yellow-400 flex items-center gap-2">
            <AlertTriangle className="w-6 h-6" />
            {t.auth.accountRestoration.title}
          </h2>
          <button
            onClick={onCancel}
            className="text-gray-400 hover:text-white transition"
            disabled={isRestoring}
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="text-white mb-4">
          <p className="mb-3">{getMessage()}</p>
          <p className="text-gray-400 text-sm">{t.auth.accountRestoration.description}</p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-900/50 border border-red-500 rounded-lg text-red-300 text-sm">
            {error}
          </div>
        )}

        <div className="flex gap-4">
          <button
            onClick={onCancel}
            disabled={isRestoring}
            className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-700 disabled:opacity-50 text-white rounded-lg transition"
          >
            {t.auth.accountRestoration.cancelButton}
          </button>
          <button
            onClick={handleRestore}
            disabled={isRestoring}
            className="flex-1 px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-600 disabled:opacity-50 text-white rounded-lg transition flex items-center justify-center gap-2"
          >
            {isRestoring ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                {t.auth.accountRestoration.restoring}
              </>
            ) : (
              t.auth.accountRestoration.restoreButton
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
