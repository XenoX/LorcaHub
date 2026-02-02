import { Scale, X, Check, Loader2 } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

interface DuelDrawModalProps {
  claimedBy: 1 | 2;
  claimerName?: string;
  isSpectator?: boolean;
  isPending?: boolean;
  onConfirm: () => void;
  onReject: () => void;
}

export function DuelDrawModal({ claimerName, isSpectator, isPending, onConfirm, onReject }: DuelDrawModalProps) {
  const { t } = useLanguage();
  const displayName = claimerName || '?';

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-xl p-8 max-w-md w-full border border-gray-700 text-center">
        <Scale className="w-16 h-16 text-yellow-500 mx-auto mb-4" />

        <h2 className="text-2xl font-bold text-white mb-2">
          {t.duel.draw?.title || 'Draw Request'}
        </h2>

        {isPending ? (
          <>
            <p className="text-gray-400 mb-6">
              {t.duel.draw?.pendingDescription || 'Your draw request has been sent to your opponent.'}
            </p>
            <div className="flex items-center justify-center gap-2 text-yellow-400">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>{t.duel.draw?.waitingForOpponent || 'Waiting for opponent to accept...'}</span>
            </div>
          </>
        ) : (
          <>
            <p className="text-gray-400 mb-6">
              {isSpectator
                ? (t.duel.draw?.spectatorDescription || '{{player}} proposes a draw.').replace('{{player}}', displayName)
                : (t.duel.draw?.description || 'Player {{player}} proposes a draw').replace('{{player}}', displayName)
              }
            </p>

            {isSpectator ? (
              <p className="text-gray-500 text-sm">
                {t.duel.draw?.waitingForResponse}
              </p>
            ) : (
              <>
                <div className="flex gap-4">
                  <button
                    onClick={onReject}
                    className="flex-1 py-3 border-2 border-red-500 text-red-400 rounded-lg hover:bg-red-500/10 transition-colors flex items-center justify-center gap-2 font-medium"
                  >
                    <X className="w-5 h-5" />
                    {t.duel.draw?.reject || 'Reject'}
                  </button>
                  <button
                    onClick={onConfirm}
                    className="flex-1 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center gap-2 font-medium"
                  >
                    <Check className="w-5 h-5" />
                    {t.duel.draw?.confirm || 'Accept'}
                  </button>
                </div>

                <p className="text-gray-500 text-sm mt-4">
                  {t.duel.draw?.rejectInfo || 'If you reject, the game will continue.'}
                </p>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
