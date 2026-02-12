import { useState, useMemo } from 'react';
import { Hand, ArrowUp, ArrowDown, Droplet, Trash2 } from 'lucide-react';
import type { CardInGame, SearchDeckState } from '@/types/simulator.types';
import { useLanguage } from '@/i18n/LanguageContext';

interface SimulatorSearchDeckPanelProps {
  searchDeckState: SearchDeckState;
  onAction: (card: CardInGame, action: 'hand' | 'top' | 'bottom' | 'ink' | 'discard') => void;
  onClose: () => void;
}

export function SimulatorSearchDeckPanel({
  searchDeckState,
  onAction,
  onClose,
}: SimulatorSearchDeckPanelProps) {
  const { t, language } = useLanguage();
  const [search, setSearch] = useState('');
  const [selectedCard, setSelectedCard] = useState<CardInGame | null>(null);

  const filteredCards = useMemo(() => {
    if (!search.trim()) return searchDeckState.cards;
    const q = search.toLowerCase();
    return searchDeckState.cards.filter((card) => {
      const translation = card.card.translations.find((t) => t.language === language);
      const name = translation?.fullName || card.card.translations[0]?.fullName || '';
      return name.toLowerCase().includes(q);
    });
  }, [searchDeckState.cards, search, language]);

  const handleAction = (action: 'hand' | 'top' | 'bottom' | 'ink' | 'discard') => {
    if (selectedCard) {
      onAction(selectedCard, action);
      setSelectedCard(null);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
      <div className="bg-gray-800 rounded-xl max-w-3xl w-full max-h-[90vh] flex flex-col border border-gray-700 shadow-2xl">
        {/* Header */}
        <div className="p-4 border-b border-gray-700 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-white">
              {t.simulator?.searchDeckTitle || 'Search Deck'}
            </h3>
            <p className="text-xs text-gray-400 mt-1">
              {searchDeckState.cards.length} {t.simulator?.cards || 'cards'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white transition-colors"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Search */}
        <div className="p-3 border-b border-gray-700">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.simulator?.searchDeck || 'Search...'}
            className="w-full bg-gray-900 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm placeholder-gray-500 focus:outline-none focus:border-purple-500"
          />
        </div>

        {/* Card grid */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-2">
            {filteredCards.map((card) => {
              const translation = card.card.translations.find((t) => t.language === language);
              const cardName = translation?.fullName || card.card.translations[0]?.fullName;
              const imageUrl = translation?.imageUrl || card.card.imageUrl;
              const isSelected = selectedCard?.instanceId === card.instanceId;

              return (
                <button
                  key={card.instanceId}
                  onClick={() => setSelectedCard(isSelected ? null : card)}
                  className={`relative rounded-lg transition-all ${
                    isSelected
                      ? 'ring-2 ring-purple-500 scale-105 z-10'
                      : 'hover:scale-105 hover:z-10'
                  }`}
                >
                  <img
                    src={imageUrl}
                    alt={cardName}
                    className="w-full h-auto rounded-lg shadow-lg"
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Action buttons */}
        {selectedCard && (
          <div className="p-3 border-t border-gray-700 bg-gray-900/50">
            <div className="flex items-center gap-2 mb-2">
              <img
                src={
                  selectedCard.card.translations.find((t) => t.language === language)?.imageUrl ||
                  selectedCard.card.imageUrl
                }
                alt=""
                className="w-10 h-auto rounded"
              />
              <span className="text-sm text-white font-medium truncate">
                {selectedCard.card.translations.find((t) => t.language === language)?.fullName ||
                  selectedCard.card.translations[0]?.fullName}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => handleAction('hand')}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg border-2 border-blue-500/60 bg-gray-900/80 hover:bg-blue-500/20 hover:scale-105 text-blue-400 text-sm font-medium transition-all duration-150"
              >
                <Hand size={14} />
                {t.simulator?.searchDeckToHand || 'To Hand'}
              </button>
              <button
                onClick={() => handleAction('top')}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg border-2 border-purple-500/60 bg-gray-900/80 hover:bg-purple-500/20 hover:scale-105 text-purple-400 text-sm font-medium transition-all duration-150"
              >
                <ArrowUp size={14} />
                {t.simulator?.searchDeckToTop || 'To Top'}
              </button>
              <button
                onClick={() => handleAction('bottom')}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg border-2 border-orange-500/60 bg-gray-900/80 hover:bg-orange-500/20 hover:scale-105 text-orange-400 text-sm font-medium transition-all duration-150"
              >
                <ArrowDown size={14} />
                {t.simulator?.searchDeckToBottom || 'To Bottom'}
              </button>
              <button
                onClick={() => handleAction('ink')}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg border-2 border-cyan-500/60 bg-gray-900/80 hover:bg-cyan-500/20 hover:scale-105 text-cyan-400 text-sm font-medium transition-all duration-150"
              >
                <Droplet size={14} />
                {t.simulator?.searchDeckToInk || 'To Ink'}
              </button>
              <button
                onClick={() => handleAction('discard')}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg border-2 border-red-500/60 bg-gray-900/80 hover:bg-red-500/20 hover:scale-105 text-red-400 text-sm font-medium transition-all duration-150"
              >
                <Trash2 size={14} />
                {t.simulator?.searchDeckToDiscard || 'To Discard'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
