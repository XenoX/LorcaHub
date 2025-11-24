import { useState } from 'react';
import type { CardInGame, GameAction, CardProbability } from '@/types/simulator.types';
import { useLanguage } from '@/i18n/LanguageContext';
import { useDeckProbabilities } from '@/hooks/useDeckProbabilities';

interface SimulatorSidebarProps {
  deck: CardInGame[];
  discard: CardInGame[];
  history: GameAction[];
  onDiscardCardClick: (card: CardInGame) => void;
}

type TabType = 'deck' | 'discard' | 'history';

export function SimulatorSidebar({ deck, discard, history, onDiscardCardClick }: SimulatorSidebarProps) {
  const { t, language } = useLanguage();
  const [activeTab, setActiveTab] = useState<TabType>('deck');
  const probabilities = useDeckProbabilities(deck);

  const tabs = [
    {
      id: 'deck' as TabType,
      label: t.simulator?.deck || 'Deck',
      count: deck.length,
    },
    {
      id: 'discard' as TabType,
      label: t.simulator?.discard || 'Discard',
      count: discard.length,
    },
    {
      id: 'history' as TabType,
      label: t.simulator?.history || 'History',
      count: history.length,
    },
  ];

  const getActionIcon = (type: GameAction['type']): string => {
    switch (type) {
      case 'draw':
        return '📥';
      case 'discard':
        return '🗑️';
      case 'shuffle':
        return '🔀';
      case 'mulligan_keep':
        return '✅';
      case 'mulligan_all':
        return '🔄';
      case 'mulligan_partial':
        return '↔️';
      case 'return_to_hand':
        return '↩️';
      case 'return_to_deck_top':
        return '⬆️';
      case 'return_to_deck_bottom':
        return '⬇️';
      case 'return_to_deck_random':
        return '🎲';
      case 'next_turn':
        return '⏭️';
      case 'play_card':
      case 'play_action_card':
        return '▶️';
      case 'ink_card':
        return '💧';
      case 'scry_start':
        return '👀';
      case 'scry_complete':
        return '✔️';
      case 'return_from_board':
      case 'return_from_ink':
        return '↩️';
      default:
        return '•';
    }
  };

  const getActionColor = (type: GameAction['type']): string => {
    switch (type) {
      case 'draw':
        return 'text-blue-400';
      case 'discard':
        return 'text-red-400';
      case 'shuffle':
        return 'text-purple-400';
      case 'mulligan_keep':
      case 'mulligan_all':
      case 'mulligan_partial':
        return 'text-yellow-400';
      case 'return_to_hand':
      case 'return_to_deck_top':
      case 'return_to_deck_bottom':
      case 'return_to_deck_random':
      case 'return_from_board':
      case 'return_from_ink':
        return 'text-green-400';
      case 'next_turn':
        return 'text-pink-400';
      case 'play_card':
      case 'play_action_card':
        return 'text-cyan-400';
      case 'ink_card':
        return 'text-indigo-400';
      case 'scry_start':
      case 'scry_complete':
        return 'text-orange-400';
      default:
        return 'text-gray-400';
    }
  };

  const getActionText = (action: GameAction): string => {
    const sim: any = t.simulator || {};

    // Get translation from key
    let text = sim[action.translationKey] || action.translationKey;

    // Replace {count} parameter
    if (action.params?.count !== undefined) {
      text = text.replace('{count}', String(action.params.count));
    }

    // If action has a card, show card name instead
    if (action.params?.cardName) {
      return action.params.cardName;
    }

    return text;
  };

  return (
    <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
      {/* Tabs Header */}
      <div className="flex border-b border-gray-700">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 px-4 py-3 text-sm font-semibold transition-colors ${
              activeTab === tab.id
                ? 'bg-gray-700 text-white border-b-2 border-purple-500'
                : 'text-gray-400 hover:text-white hover:bg-gray-750'
            }`}
          >
            {tab.label} ({tab.count})
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="p-6 min-h-[400px] max-h-[calc(100vh-300px)] overflow-y-auto">
        {/* Deck Tab */}
        {activeTab === 'deck' && (
          <>
            {deck.length === 0 ? (
              <p className="text-center text-gray-400 py-8">
                {t.simulator?.emptyDeck || 'Deck is empty'}
              </p>
            ) : (
              <div className="space-y-2">
                <p className="text-sm text-gray-400 mb-3">
                  {t.simulator?.drawProbabilities || 'Draw probabilities:'}
                </p>
                {probabilities.map((prob: CardProbability) => {
                  const translation = prob.card.translations.find((t) => t.language === language);
                  const cardName = translation?.fullName || prob.card.translations[0]?.fullName;
                  const imageUrl = translation?.imageUrl || prob.card.imageUrl;

                  return (
                    <div
                      key={prob.card.globalId}
                      className="flex items-center justify-between p-2 bg-gray-700/50 rounded hover:bg-gray-700 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={imageUrl}
                          alt={cardName}
                          className="w-12 h-auto rounded"
                        />
                        <span className="text-sm text-white">{cardName}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="flex flex-col items-end">
                          <span className="text-sm text-gray-400">
                            {prob.count} {prob.count > 1 ? (t.simulator?.copies || 'copies') : (t.simulator?.copy || 'copy')}
                          </span>
                          {prob.bottomCount !== undefined && prob.bottomCount > 0 && (
                            <span className="text-xs text-orange-400">
                              {prob.bottomCount} {t.simulator?.atBottom || 'en bas'}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-col items-end min-w-[4rem]">
                          <span className="text-sm font-semibold text-purple-400">
                            {prob.probability.toFixed(1)}%
                          </span>
                          {prob.nextDrawPosition !== undefined && (
                            <span className="text-xs text-green-400 font-medium">
                              {prob.nextDrawPosition === 1
                                ? (t.simulator?.nextDraw || 'Next')
                                : `${t.simulator?.draw || 'Draw'} ${prob.nextDrawPosition}`}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* Discard Tab */}
        {activeTab === 'discard' && (
          <>
            {discard.length === 0 ? (
              <p className="text-center text-gray-400 py-8">
                {t.simulator?.emptyDiscard || 'No cards in discard'}
              </p>
            ) : (
              <>
                <p className="text-sm text-gray-400 mb-4">
                  {t.simulator?.clickToReturn || 'Click to return'}
                </p>
                <div className="flex flex-wrap gap-3">
                  {discard.map((cardInstance) => {
                    const translation = cardInstance.card.translations.find((t) => t.language === language);
                    const cardName = translation?.fullName || cardInstance.card.translations[0]?.fullName;
                    const imageUrl = translation?.imageUrl || cardInstance.card.imageUrl;

                    return (
                      <button
                        key={cardInstance.instanceId}
                        onClick={() => onDiscardCardClick(cardInstance)}
                        className="transition-transform hover:scale-105 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500 rounded-lg"
                        title={`Return ${cardName}`}
                      >
                        <img
                          src={imageUrl}
                          alt={cardName}
                          className="w-24 h-auto rounded-lg shadow-lg opacity-80 hover:opacity-100"
                        />
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </>
        )}

        {/* History Tab */}
        {activeTab === 'history' && (
          <>
            {history.length === 0 ? (
              <p className="text-center text-gray-400 py-8">
                {t.simulator?.noHistory || 'No actions yet'}
              </p>
            ) : (
              <div className="space-y-1">
                {[...history].reverse().map((action, index) => (
                  <div
                    key={history.length - index}
                    className="flex items-start gap-2 p-2 bg-gray-700/50 rounded hover:bg-gray-700 transition-colors"
                  >
                    <span className="text-lg flex-shrink-0 leading-none">{getActionIcon(action.type)}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline gap-2">
                        <span className={`text-sm ${getActionColor(action.type)}`}>
                          {getActionText(action)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-500">
                          {t.simulator?.turn || 'Turn'} {action.turn}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
