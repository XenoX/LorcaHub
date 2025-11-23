import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { deckPlayService } from '../../services/deckPlayService';
import { useLanguage } from '../../i18n/LanguageContext';
import { useToast } from '../../contexts/ToastContext';

interface ShareSessionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  deckId: string;
  existingToken?: string | null;
  onTokenChanged?: (token: string | null) => void;
}

export function ShareSessionsModal({
  isOpen,
  onClose,
  deckId,
  existingToken = null,
  onTokenChanged
}: ShareSessionsModalProps) {
  const { t } = useLanguage();
  const { showToast } = useToast();
  const [shareToken, setShareToken] = useState<string | null>(existingToken);
  const [copied, setCopied] = useState(false);
  const [showRevokeConfirm, setShowRevokeConfirm] = useState(false);

  // Generate share token mutation
  const generateMutation = useMutation({
    mutationFn: () => deckPlayService.generateShareToken(deckId),
    onSuccess: (token) => {
      setShareToken(token);
      if (onTokenChanged) {
        onTokenChanged(token);
      }
      showToast(t.deckPlay?.generateShareLink || 'Share link generated', 'success');
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || t.common.error, 'error');
    },
  });

  // Revoke share token mutation
  const revokeMutation = useMutation({
    mutationFn: () => deckPlayService.revokeShareToken(deckId),
    onSuccess: () => {
      setShareToken(null);
      setShowRevokeConfirm(false);
      if (onTokenChanged) {
        onTokenChanged(null);
      }
      showToast(t.deckPlay?.revokeShareLink || 'Share link revoked', 'success');
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || t.common.error, 'error');
    },
  });

  const shareUrl = shareToken
    ? `${window.location.origin}/decks/shared/${shareToken}`
    : '';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast(t.common.error, 'error');
    }
  };

  const handleClose = () => {
    setShowRevokeConfirm(false);
    onClose();
  };

  if (!isOpen) return null;

  const isLoading = generateMutation.isPending || revokeMutation.isPending;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
      <div className="bg-gray-800 rounded-lg shadow-xl max-w-md w-full">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <h2 className="text-xl font-bold text-white">
            {t.deckPlay?.shareSessions || 'Share Sessions'}
          </h2>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-white transition"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <p className="text-gray-300 text-sm">
            {t.deckPlay?.shareSessionsDescription || 'Share your sessions publicly. Anyone with the link can view your sessions, matches and statistics.'}
          </p>

          {shareToken ? (
            <>
              {/* Share link input */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  {t.deckPlay?.shareLink || 'Share Link'}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={shareUrl}
                    readOnly
                    className="flex-1 px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 text-sm"
                  />
                  <button
                    onClick={handleCopy}
                    className={`px-4 py-2 rounded-lg transition text-sm font-medium ${
                      copied
                        ? 'bg-green-600 text-white'
                        : 'bg-purple-600 hover:bg-purple-700 text-white'
                    }`}
                  >
                    {copied
                      ? (t.deckPlay?.linkCopied || 'Copied!')
                      : (t.deckPlay?.copyLink || 'Copy')}
                  </button>
                </div>
              </div>

              {/* Revoke button */}
              {!showRevokeConfirm ? (
                <button
                  onClick={() => setShowRevokeConfirm(true)}
                  className="w-full px-4 py-2 bg-red-600/20 hover:bg-red-600/30 text-red-400 rounded-lg transition text-sm"
                  disabled={isLoading}
                >
                  {t.deckPlay?.revokeShareLink || 'Revoke Share Link'}
                </button>
              ) : (
                <div className="bg-red-900/20 border border-red-500/30 rounded-lg p-4 space-y-3">
                  <p className="text-red-300 text-sm">
                    {t.deckPlay?.confirmRevokeShareLink || 'Are you sure you want to revoke this share link?'}
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setShowRevokeConfirm(false)}
                      className="flex-1 px-3 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition text-sm"
                      disabled={isLoading}
                    >
                      {t.common.cancel}
                    </button>
                    <button
                      onClick={() => revokeMutation.mutate()}
                      className="flex-1 px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition text-sm"
                      disabled={isLoading}
                    >
                      {isLoading ? '...' : t.common.confirm}
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            /* Generate button */
            <button
              onClick={() => generateMutation.mutate()}
              className="w-full px-4 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={isLoading}
            >
              {isLoading ? '...' : (t.deckPlay?.generateShareLink || 'Generate Share Link')}
            </button>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end p-6 border-t border-gray-700">
          <button
            onClick={handleClose}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition"
          >
            {t.common.close}
          </button>
        </div>
      </div>
    </div>
  );
}
