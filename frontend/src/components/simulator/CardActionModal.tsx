import type { CardInGame } from '@/types/simulator.types';
import { useLanguage } from '@/i18n/LanguageContext';

export type CardActionSource = 'hand' | 'board' | 'ink';

export type CardAction =
  | 'play'
  | 'ink'
  | 'discard'
  | 'hand'
  | 'deck-top'
  | 'deck-bottom'
  | 'deck-random';

interface CardActionModalProps {
  isOpen: boolean;
  card: CardInGame | null;
  source: CardActionSource;
  onAction: (action: CardAction) => void;
  onClose: () => void;
  hideCardInfo?: boolean;
}

export function CardActionModal({ isOpen, card, source, onAction, onClose, hideCardInfo = false }: CardActionModalProps) {
  const { t, language } = useLanguage();

  if (!isOpen || !card) return null;

  const cardTranslation = card.card.translations.find((t) => t.language === language);
  const cardName = cardTranslation?.fullName || card.card.translations[0]?.fullName;
  const imageUrl = cardTranslation?.imageUrl || card.card.imageUrl;

  const handleAction = (action: CardAction) => {
    onAction(action);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-0 sm:p-4" onClick={onClose}>
      <div className="relative bg-gray-900 sm:rounded-2xl p-4 sm:p-6 w-full h-full sm:h-auto sm:max-h-[95dvh] sm:max-w-md border-0 sm:border border-gray-700 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 p-2 text-gray-400 hover:text-white transition-colors"
          aria-label="Close"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Card preview */}
        <div className="mb-3 sm:mb-6 flex flex-col items-center">
          {hideCardInfo ? (
            <>
              <img
                src="/card-back.png"
                alt="Hidden card"
                className="w-36 sm:w-44 md:w-48 short:w-24 h-auto rounded-lg shadow-lg mb-2 sm:mb-3"
              />
              <h3 className="text-base sm:text-lg font-semibold text-white text-center">{t.simulator?.hiddenInkCard || 'Carte d\'encre masquée'}</h3>
            </>
          ) : (
            <>
              <img
                src={imageUrl}
                alt={cardName}
                className="w-36 sm:w-44 md:w-48 short:w-24 h-auto rounded-lg shadow-lg mb-2 sm:mb-3"
              />
              <h3 className="text-base sm:text-lg font-semibold text-white text-center">{cardName}</h3>
            </>
          )}
        </div>

        {/* Actions */}
        <div className="space-y-2 sm:space-y-3">
          {source === 'hand' && (
            <button
              onClick={() => handleAction('play')}
              className="w-full px-4 py-3 sm:px-6 sm:py-4 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-bold rounded-lg transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-3"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {t.simulator?.playCard || 'Play'}
            </button>
          )}

          {source !== 'hand' && source !== 'ink' && (
            <button
              onClick={() => handleAction('hand')}
              className="w-full px-4 py-3 sm:px-6 sm:py-4 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-bold rounded-lg transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-3"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 11l5-5m0 0l5 5m-5-5v12" />
              </svg>
              {t.simulator?.returnToHand || 'Return to hand'}
            </button>
          )}

          {source === 'ink' && (
            <>
              <button
                onClick={() => handleAction('hand')}
                className="w-full px-4 py-3 sm:px-6 sm:py-4 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-bold rounded-lg transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-3"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 11l5-5m0 0l5 5m-5-5v12" />
                </svg>
                {t.simulator?.returnToHand || 'Return to hand'}
              </button>

              <button
                onClick={() => handleAction('play')}
                className="w-full px-4 py-3 sm:px-6 sm:py-4 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-bold rounded-lg transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-3"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {t.simulator?.moveToBoard || 'Move to board'}
              </button>
            </>
          )}

          {source !== 'ink' && (
            <button
              onClick={() => handleAction('ink')}
              className="w-full px-4 py-3 sm:px-6 sm:py-4 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-bold rounded-lg transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-3"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
              </svg>
              {t.simulator?.inkCard || 'Ink'}
            </button>
          )}

          <button
            onClick={() => handleAction('discard')}
            className="w-full px-4 py-3 sm:px-6 sm:py-4 bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-700 hover:to-orange-700 text-white font-bold rounded-lg transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-3"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            {t.simulator?.discardCard || 'Discard'}
          </button>

          <div className="pt-3 border-t border-gray-700">
            <p className="text-sm text-gray-400 mb-2 sm:mb-3 text-center">{t.simulator?.returnToDeck || 'Return to deck'}</p>

            <div className="grid grid-cols-3 gap-2">

            <button
              onClick={() => handleAction('deck-top')}
              className="w-full px-2 py-3 bg-gray-700 hover:bg-gray-600 text-white text-sm font-semibold rounded-lg transition-all flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
              </svg>
              {t.simulator?.deckTop || 'Top of deck'}
            </button>

            <button
              onClick={() => handleAction('deck-random')}
              className="w-full px-2 py-3 bg-gray-700 hover:bg-gray-600 text-white text-sm font-semibold rounded-lg transition-all flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              {t.simulator?.deckRandom || 'Shuffle into deck'}
            </button>

            <button
              onClick={() => handleAction('deck-bottom')}
              className="w-full px-2 py-3 bg-gray-700 hover:bg-gray-600 text-white text-sm font-semibold rounded-lg transition-all flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
              {t.simulator?.deckBottom || 'Bottom of deck'}
            </button>
            </div>
          </div>
        </div>

        {/* Cancel button */}
        <button
          onClick={onClose}
          className="w-full mt-3 sm:mt-4 px-6 py-3 bg-gray-800 hover:bg-gray-700 text-white font-semibold rounded-lg transition-all"
        >
          {t.common?.cancel || 'Cancel'}
        </button>
      </div>
    </div>
  );
}
