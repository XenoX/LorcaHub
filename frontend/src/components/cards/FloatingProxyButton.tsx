import { useProxy } from '../../contexts/ProxyContext';
import { useLanguage } from '../../i18n/LanguageContext';

interface FloatingProxyButtonProps {
  onOpenModal: () => void;
}

export function FloatingProxyButton({ onOpenModal }: FloatingProxyButtonProps) {
  const { selectedCards, clearAll, getTotalCards } = useProxy();
  const { t } = useLanguage();

  if (selectedCards.length === 0) {
    return null; // Only show when at least 1 card is selected
  }

  const totalCards = getTotalCards();

  return (
    <div className="fixed bottom-8 right-8 z-50 animate-scale-in">
      <div className="flex flex-col gap-2 items-end">
        {/* Selected badge */}
        <div className="bg-gray-800 rounded-lg px-4 py-2 shadow-xl border border-purple-500/50 flex items-center gap-2">
          <svg className="w-5 h-5 text-purple-400" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
          </svg>
          <span className="text-white font-medium text-sm">
            {totalCards} {t.proxy?.cardsSelected || `carte${totalCards > 1 ? 's' : ''} sélectionnée${totalCards > 1 ? 's' : ''}`}
          </span>
        </div>

        {/* Buttons row */}
        <div className="flex gap-2">
          {/* Clear selection button */}
          <button
            onClick={clearAll}
            className="px-4 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition-all shadow-xl flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
            {t.proxy?.clear || 'Effacer'}
          </button>

          {/* Print Proxies button */}
          <button
            onClick={onOpenModal}
            className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg font-semibold transition-all transform hover:scale-105 shadow-2xl flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
            </svg>
            {t.proxy?.printProxies || 'Imprimer Proxy'}
          </button>
        </div>
      </div>
    </div>
  );
}
