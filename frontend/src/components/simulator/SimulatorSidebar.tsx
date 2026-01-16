import { useState, useMemo } from 'react';
import type { CardInGame, GameAction, CardProbability } from '@/types/simulator.types';
import { useLanguage } from '@/i18n/LanguageContext';
import { useDeckProbabilities } from '@/hooks/useDeckProbabilities';
import { calculateDrawProbability } from '@/utils/gameSimulatorUtils';
import inkcostIcon from '@/assets/icons/inkcost.svg';
import {
  Hand,
  Trash2,
  Shuffle,
  Check,
  RotateCcw,
  ArrowLeftRight,
  Undo2,
  ArrowUp,
  ArrowDown,
  Dices,
  ChevronRight,
  Play,
  Droplet,
  Eye,
  RotateCw,
  Circle,
} from 'lucide-react';

// Map action types to lucide icons
const ACTION_ICONS: Record<string, React.ElementType> = {
  draw: Hand,
  discard: Trash2,
  shuffle: Shuffle,
  mulligan_keep: Check,
  mulligan_all: RotateCcw,
  mulligan_partial: ArrowLeftRight,
  return_to_hand: Undo2,
  return_to_deck_top: ArrowUp,
  return_to_deck_bottom: ArrowDown,
  return_to_deck_random: Dices,
  next_turn: ChevronRight,
  play_card: Play,
  play_action_card: Play,
  ink_card: Droplet,
  ink_top_card: Droplet,
  scry_start: Eye,
  scry_complete: Eye,
  return_from_board: Undo2,
  return_from_ink: Undo2,
  tap_card: RotateCw,
  untap_card: RotateCw,
};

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
  const [selectedCardIds, setSelectedCardIds] = useState<Set<number>>(new Set());
  const probabilities = useDeckProbabilities(deck);

  // Calculate probabilities by ink cost
  const inkCostProbabilities = useMemo(() => {
    if (deck.length === 0) return [];

    // Group cards by ink cost
    const cardsByCost = new Map<number, number>();
    for (const cardInstance of deck) {
      const cost = cardInstance.card.cost;
      cardsByCost.set(cost, (cardsByCost.get(cost) || 0) + 1);
    }

    // Calculate probability for each cost
    const results: { cost: number; count: number; probability: number }[] = [];
    for (const [cost, count] of cardsByCost.entries()) {
      const probability = calculateDrawProbability(deck.length, count, 1);
      results.push({ cost, count, probability });
    }

    // Sort by cost
    return results.sort((a, b) => a.cost - b.cost);
  }, [deck]);

  // Calculate probability for non-inkable cards
  const nonInkableProbability = useMemo(() => {
    if (deck.length === 0) return null;

    const nonInkableCount = deck.filter((card) => !card.card.inkwell).length;
    if (nonInkableCount === 0) return null;

    const probability = calculateDrawProbability(deck.length, nonInkableCount, 1);
    return { count: nonInkableCount, probability };
  }, [deck]);

  // Calculate combined probability for selected cards
  const selectedCardsProbability = useMemo(() => {
    if (selectedCardIds.size === 0 || deck.length === 0) return null;

    // Count total copies of selected cards in deck
    let totalSelectedCopies = 0;
    for (const cardInstance of deck) {
      if (selectedCardIds.has(cardInstance.card.globalId)) {
        totalSelectedCopies++;
      }
    }

    if (totalSelectedCopies === 0) return null;

    return calculateDrawProbability(deck.length, totalSelectedCopies, 1);
  }, [deck, selectedCardIds]);

  // Toggle card selection
  const toggleCardSelection = (globalId: number) => {
    setSelectedCardIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(globalId)) {
        newSet.delete(globalId);
      } else {
        newSet.add(globalId);
      }
      return newSet;
    });
  };

  // Clear all selections
  const clearSelection = () => {
    setSelectedCardIds(new Set());
  };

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
              <div className="space-y-4">
                {/* Ink Cost Probabilities */}
                <div className="bg-gray-700/30 rounded-lg p-3">
                  <p className="text-xs text-gray-400 mb-2 font-medium">
                    {t.simulator?.probabilityByCost || 'Probability by ink cost:'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {inkCostProbabilities.map(({ cost, count, probability }) => (
                      <div
                        key={cost}
                        className="flex items-center gap-1.5 px-2 py-1 bg-gray-700 rounded-lg h-[34px]"
                        title={`${count} ${count > 1 ? (t.simulator?.cards || 'cards') : (t.simulator?.card || 'card')}`}
                      >
                        <span className="w-5 h-5 flex items-center justify-center bg-blue-600 rounded-full text-xs font-bold text-white">
                          {cost}
                        </span>
                        <span className="text-sm font-semibold text-purple-400">
                          {probability.toFixed(0)}%
                        </span>
                      </div>
                    ))}
                    {nonInkableProbability && (
                      <div
                        className="flex items-center gap-1.5 px-2 py-1 bg-gray-700 rounded-lg h-[34px]"
                        title={`${nonInkableProbability.count} ${nonInkableProbability.count > 1 ? (t.simulator?.cards || 'cards') : (t.simulator?.card || 'card')} - ${t.simulator?.mulliganNonInkable || 'Non-inkable'}`}
                      >
                        <img src={inkcostIcon} alt="" className="w-5 h-5 opacity-50" />
                        <span className="text-sm font-semibold text-purple-400">
                          {nonInkableProbability.probability.toFixed(0)}%
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Selected Cards Combined Probability */}
                {selectedCardIds.size > 0 && (
                  <div className="bg-purple-900/30 border border-purple-600/50 rounded-lg p-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs text-purple-300 font-medium">
                          {t.simulator?.selectedCards || 'Selected cards'} ({selectedCardIds.size})
                        </p>
                        <p className="text-lg font-bold text-purple-400">
                          {selectedCardsProbability?.toFixed(1)}% {t.simulator?.toDraw || 'to draw'}
                        </p>
                      </div>
                      <button
                        onClick={clearSelection}
                        className="px-2 py-1 text-xs bg-gray-700 hover:bg-gray-600 text-gray-300 rounded transition-colors"
                      >
                        {t.simulator?.clearSelection || 'Clear'}
                      </button>
                    </div>
                  </div>
                )}

                {/* Card List */}
                <div className="space-y-2">
                  <p className="text-sm text-gray-400">
                    {t.simulator?.drawProbabilities || 'Draw probabilities:'}
                  </p>
                  {probabilities.map((prob: CardProbability) => {
                    const translation = prob.card.translations.find((t) => t.language === language);
                    const cardName = translation?.fullName || prob.card.translations[0]?.fullName;
                    const imageUrl = translation?.imageUrl || prob.card.imageUrl;
                    const isSelected = selectedCardIds.has(prob.card.globalId);

                    return (
                      <div
                        key={prob.card.globalId}
                        onClick={() => toggleCardSelection(prob.card.globalId)}
                        className={`flex items-center justify-between p-2 rounded cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-purple-900/40 border border-purple-500/50'
                            : 'bg-gray-700/50 hover:bg-gray-700 border border-transparent'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="relative">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => {}}
                              className="absolute left-0 top-0 w-4 h-4 opacity-0"
                            />
                            <div className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
                              isSelected
                                ? 'bg-purple-600 border-purple-600'
                                : 'border-gray-500'
                            }`}>
                              {isSelected && (
                                <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                </svg>
                              )}
                            </div>
                          </div>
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
                {[...history].reverse().map((action, index) => {
                  const Icon = ACTION_ICONS[action.type] || Circle;
                  const colorClass = getActionColor(action.type);
                  return (
                    <div
                      key={history.length - index}
                      className="flex items-start gap-2 p-2 bg-gray-700/50 rounded hover:bg-gray-700 transition-colors"
                    >
                      <Icon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${colorClass}`} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-baseline gap-2">
                          <span className={`text-sm ${colorClass}`}>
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
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
