import { useState } from 'react';
import { Hand, Sword, Droplet, Trash2, Layers, ArrowUp, Shuffle, ArrowDown } from 'lucide-react';
import type { CardInGame } from '@/types/simulator.types';
import { useLanguage } from '@/i18n/LanguageContext';

interface SimulatorStackedCardsModalProps {
  isOpen: boolean;
  card: CardInGame | null;
  onMoveStackedCard: (
    parentCard: CardInGame,
    stackedCard: CardInGame,
    destination: 'hand' | 'board' | 'ink' | 'discard' | 'deck_top' | 'deck_bottom' | 'deck_random'
  ) => void;
  onClose: () => void;
}

export function SimulatorStackedCardsModal({
  isOpen,
  card,
  onMoveStackedCard,
  onClose,
}: SimulatorStackedCardsModalProps) {
  const { t, language } = useLanguage();
  const [expandedCard, setExpandedCard] = useState<string | null>(null);
  const [zoomedCard, setZoomedCard] = useState<{ imageUrl: string; name: string } | null>(null);
  const [showDeckSubmenu, setShowDeckSubmenu] = useState<string | null>(null);

  if (!isOpen || !card) return null;

  const stackedCards = card.stackedCards || [];
  if (stackedCards.length === 0) return null;

  const parentTranslation = card.card.translations.find((t) => t.language === language);
  const parentName = parentTranslation?.fullName || card.card.translations[0]?.fullName;
  const parentImageUrl = parentTranslation?.imageUrl || card.card.imageUrl;

  const handleAction = (
    stackedCard: CardInGame,
    destination: 'hand' | 'board' | 'ink' | 'discard' | 'deck_top' | 'deck_bottom' | 'deck_random'
  ) => {
    onMoveStackedCard(card, stackedCard, destination);
    setExpandedCard(null);
    setShowDeckSubmenu(null);
  };

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-gray-800 rounded-xl max-w-lg w-full max-h-[85vh] flex flex-col shadow-2xl border border-gray-700"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 border-b border-gray-700 flex items-center gap-3">
          <img src={parentImageUrl} alt={parentName} className="w-12 h-auto rounded-lg shadow" />
          <div className="flex-1 min-w-0">
            <h3 className="text-white font-bold truncate">
              {t.simulator?.stackedCards || 'Stacked Cards'}
            </h3>
            <p className="text-sm text-gray-400 truncate">{parentName}</p>
          </div>
          <span className="text-xs bg-purple-600/30 text-purple-300 px-2 py-1 rounded-full">
            {stackedCards.length} {stackedCards.length > 1 ? t.simulator?.cards || 'cards' : t.simulator?.card || 'card'}
          </span>
          <button onClick={onClose} className="p-1 text-gray-400 hover:text-white transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Card list */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {stackedCards.map((stackedCard, index) => {
            const translation = stackedCard.card.translations.find((t) => t.language === language);
            const name = translation?.fullName || stackedCard.card.translations[0]?.fullName;
            const imageUrl = translation?.imageUrl || stackedCard.card.imageUrl;
            const isExpanded = expandedCard === stackedCard.instanceId;

            return (
              <div key={stackedCard.instanceId} className="bg-gray-700/50 rounded-lg overflow-hidden">
                {/* Card row */}
                <div
                  className={`flex items-center gap-3 p-3 cursor-pointer transition-colors ${
                    isExpanded ? 'bg-gray-700' : 'hover:bg-gray-700/70'
                  }`}
                  onClick={() => setExpandedCard(isExpanded ? null : stackedCard.instanceId)}
                >
                  <span className="text-xs text-gray-500 w-5 text-center font-mono">#{index + 1}</span>
                  <img
                    src={imageUrl}
                    alt={name}
                    className="w-10 h-auto rounded cursor-zoom-in"
                    onClick={(e) => {
                      e.stopPropagation();
                      setZoomedCard({ imageUrl: imageUrl || '', name: name || '' });
                    }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white font-medium truncate">{name}</p>
                    <p className="text-xs text-gray-400">
                      {stackedCard.card.cost !== undefined && `${stackedCard.card.cost} ink`}
                      {stackedCard.card.type && ` · ${stackedCard.card.type}`}
                    </p>
                  </div>
                  <svg
                    className={`w-4 h-4 text-gray-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>

                {/* Actions (expanded) */}
                {isExpanded && (
                  <div className="px-3 pb-3 flex flex-wrap gap-2">
                    <button
                      onClick={() => handleAction(stackedCard, 'hand')}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-lg border-2 border-blue-500/60 bg-gray-900/80 hover:bg-blue-500/20 hover:scale-105 text-blue-400 text-sm font-medium transition-all duration-150"
                    >
                      <Hand size={14} />
                      {t.simulator?.moveToHand || 'To Hand'}
                    </button>
                    <button
                      onClick={() => handleAction(stackedCard, 'board')}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-lg border-2 border-green-500/60 bg-gray-900/80 hover:bg-green-500/20 hover:scale-105 text-green-400 text-sm font-medium transition-all duration-150"
                    >
                      <Sword size={14} />
                      {t.simulator?.moveToBoard || 'To Board'}
                    </button>
                    <button
                      onClick={() => handleAction(stackedCard, 'ink')}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-lg border-2 border-cyan-500/60 bg-gray-900/80 hover:bg-cyan-500/20 hover:scale-105 text-cyan-400 text-sm font-medium transition-all duration-150"
                    >
                      <Droplet size={14} />
                      {t.simulator?.moveToInk || 'To Ink'}
                    </button>
                    <button
                      onClick={() => handleAction(stackedCard, 'discard')}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-lg border-2 border-red-500/60 bg-gray-900/80 hover:bg-red-500/20 hover:scale-105 text-red-400 text-sm font-medium transition-all duration-150"
                    >
                      <Trash2 size={14} />
                      {t.simulator?.discardCard || 'Discard'}
                    </button>

                    {/* Deck submenu */}
                    <div className="relative">
                      <button
                        onClick={() =>
                          setShowDeckSubmenu(
                            showDeckSubmenu === stackedCard.instanceId ? null : stackedCard.instanceId
                          )
                        }
                        className="flex items-center gap-1.5 px-4 py-2 rounded-lg border-2 border-purple-500/60 bg-gray-900/80 hover:bg-purple-500/20 hover:scale-105 text-purple-400 text-sm font-medium transition-all duration-150"
                      >
                        <Layers size={14} />
                        {t.simulator?.returnToDeck || 'To Deck'}
                      </button>
                      {showDeckSubmenu === stackedCard.instanceId && (
                        <div className="absolute bottom-full left-0 mb-1 bg-gray-800 border border-gray-600 rounded-lg shadow-xl z-10 min-w-[140px]">
                          <button
                            onClick={() => handleAction(stackedCard, 'deck_top')}
                            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-blue-300 hover:bg-gray-700 transition-colors rounded-t-lg"
                          >
                            <ArrowUp size={14} />
                            {t.simulator?.deckTop || 'Top'}
                          </button>
                          <button
                            onClick={() => handleAction(stackedCard, 'deck_random')}
                            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-green-300 hover:bg-gray-700 transition-colors"
                          >
                            <Shuffle size={14} />
                            {t.simulator?.deckRandom || 'Random'}
                          </button>
                          <button
                            onClick={() => handleAction(stackedCard, 'deck_bottom')}
                            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-orange-300 hover:bg-gray-700 transition-colors rounded-b-lg"
                          >
                            <ArrowDown size={14} />
                            {t.simulator?.deckBottom || 'Bottom'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-700 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
          >
            {t.simulator?.cancel || 'Close'}
          </button>
        </div>
      </div>

      {/* Zoom overlay */}
      {zoomedCard && (
        <div
          className="fixed inset-0 bg-black/90 flex items-center justify-center z-[100]"
          onClick={(e) => {
            e.stopPropagation();
            setZoomedCard(null);
          }}
        >
          <img
            src={zoomedCard.imageUrl}
            alt={zoomedCard.name}
            className="max-h-[85vh] max-w-[90vw] object-contain rounded-xl shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
