import { useState } from 'react';
import { Hand, Sword, Droplet, Layers, ArrowUp, Shuffle, ArrowDown } from 'lucide-react';
import type { CardInGame } from '@/types/simulator.types';
import { useLanguage } from '@/i18n/LanguageContext';

interface SimulatorDiscardModalProps {
  isOpen: boolean;
  discard: CardInGame[];
  onMoveToHand: (card: CardInGame) => void;
  onMoveToBoard: (card: CardInGame) => void;
  onMoveToInk: (card: CardInGame) => void;
  onMoveToDeck: (card: CardInGame, position: 'top' | 'bottom' | 'random') => void;
  onClose: () => void;
}

export function SimulatorDiscardModal({
  isOpen,
  discard,
  onMoveToHand,
  onMoveToBoard,
  onMoveToInk,
  onMoveToDeck,
  onClose,
}: SimulatorDiscardModalProps) {
  const { t, language } = useLanguage();
  const [selectedCard, setSelectedCard] = useState<CardInGame | null>(null);
  const [search, setSearch] = useState('');
  const [showDeckSubmenu, setShowDeckSubmenu] = useState(false);

  if (!isOpen) return null;

  const filteredDiscard = search.trim()
    ? discard.filter((card) => {
        const translation = card.card.translations.find((t) => t.language === language);
        const name = translation?.fullName || card.card.translations[0]?.fullName || '';
        return name.toLowerCase().includes(search.toLowerCase());
      })
    : discard;

  // Reverse to show most recently discarded first
  const displayCards = [...filteredDiscard].reverse();

  const handleAction = (action: 'hand' | 'board' | 'ink' | 'deck_top' | 'deck_bottom' | 'deck_random') => {
    if (!selectedCard) return;
    switch (action) {
      case 'hand':
        onMoveToHand(selectedCard);
        break;
      case 'board':
        onMoveToBoard(selectedCard);
        break;
      case 'ink':
        onMoveToInk(selectedCard);
        break;
      case 'deck_top':
        onMoveToDeck(selectedCard, 'top');
        break;
      case 'deck_bottom':
        onMoveToDeck(selectedCard, 'bottom');
        break;
      case 'deck_random':
        onMoveToDeck(selectedCard, 'random');
        break;
    }
    setSelectedCard(null);
    setShowDeckSubmenu(false);
  };

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-gray-800 rounded-xl max-w-3xl w-full max-h-[90vh] flex flex-col border border-gray-700 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 border-b border-gray-700 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-white">
              {t.simulator?.discardPile || 'Discard Pile'}
            </h3>
            <p className="text-xs text-gray-400 mt-1">
              {discard.length} {t.simulator?.cards || 'cards'}
            </p>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-white transition-colors">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Search */}
        {discard.length > 5 && (
          <div className="p-3 border-b border-gray-700">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.simulator?.searchDeck || 'Search...'}
              className="w-full bg-gray-900 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm placeholder-gray-500 focus:outline-none focus:border-purple-500"
            />
          </div>
        )}

        {/* Card list */}
        <div className="flex-1 overflow-y-auto p-4">
          {discard.length === 0 ? (
            <div className="flex items-center justify-center h-32 text-gray-500">
              <p>{t.simulator?.emptyDiscard || 'No cards in discard'}</p>
            </div>
          ) : (
            <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-2">
              {displayCards.map((card) => {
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
          )}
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
                {t.simulator?.moveToHand || 'To Hand'}
              </button>
              <button
                onClick={() => handleAction('board')}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg border-2 border-green-500/60 bg-gray-900/80 hover:bg-green-500/20 hover:scale-105 text-green-400 text-sm font-medium transition-all duration-150"
              >
                <Sword size={14} />
                {t.simulator?.moveToDiscardToBoard || 'To Board'}
              </button>
              <button
                onClick={() => handleAction('ink')}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg border-2 border-cyan-500/60 bg-gray-900/80 hover:bg-cyan-500/20 hover:scale-105 text-cyan-400 text-sm font-medium transition-all duration-150"
              >
                <Droplet size={14} />
                {t.simulator?.moveToInk || 'To Ink'}
              </button>

              {/* Deck submenu */}
              <div className="relative">
                <button
                  onClick={() => setShowDeckSubmenu(!showDeckSubmenu)}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg border-2 border-purple-500/60 bg-gray-900/80 hover:bg-purple-500/20 hover:scale-105 text-purple-400 text-sm font-medium transition-all duration-150"
                >
                  <Layers size={14} />
                  {t.simulator?.moveToDeck || 'To Deck'}
                </button>
                {showDeckSubmenu && (
                  <div className="absolute bottom-full left-0 mb-1 bg-gray-800 border border-gray-600 rounded-lg shadow-xl z-10 min-w-[140px]">
                    <button
                      onClick={() => handleAction('deck_top')}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-blue-300 hover:bg-gray-700 transition-colors rounded-t-lg"
                    >
                      <ArrowUp size={14} />
                      {t.simulator?.deckTop || 'Top'}
                    </button>
                    <button
                      onClick={() => handleAction('deck_random')}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-green-300 hover:bg-gray-700 transition-colors"
                    >
                      <Shuffle size={14} />
                      {t.simulator?.deckRandom || 'Random'}
                    </button>
                    <button
                      onClick={() => handleAction('deck_bottom')}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-orange-300 hover:bg-gray-700 transition-colors rounded-b-lg"
                    >
                      <ArrowDown size={14} />
                      {t.simulator?.deckBottom || 'Bottom'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
