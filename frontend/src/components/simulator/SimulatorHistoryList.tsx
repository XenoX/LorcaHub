import { useEffect, useMemo, useRef } from 'react';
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
  SkipForward,
  Play,
  Zap,
  Droplet,
  Eye,
  RotateCw,
  Layers,
  MapPin,
  Search,
  Circle,
} from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';
import type { GameAction } from '@/types/simulator.types';

// Map action types to icons
const ACTION_ICONS: Record<string, React.ElementType> = {
  draw: Hand,
  discard: Trash2,
  shuffle: Shuffle,
  mulligan_keep: Check,
  mulligan_all: RotateCcw,
  mulligan_partial: ArrowLeftRight,
  mulligan_iterative: RotateCcw,
  return_to_hand: Undo2,
  return_to_deck_top: ArrowUp,
  return_to_deck_bottom: ArrowDown,
  return_to_deck_random: Dices,
  next_turn: SkipForward,
  play_card: Play,
  play_action_card: Zap,
  ink_card: Droplet,
  ink_from_deck: Droplet,
  scry_start: Eye,
  scry_complete: Eye,
  dig_deeper_scry: Eye,
  return_from_board: Undo2,
  return_from_ink: Undo2,
  tap_card: RotateCw,
  untap_card: RotateCw,
  boost_card: Layers,
  unstack_card: Layers,
  move_to_location: MapPin,
  leave_location: MapPin,
  search_deck_start: Search,
  search_deck_action: Search,
  alter: Zap,
  reveal_top_card: Eye,
  move_discard_to_board: Play,
  move_discard_to_ink: Droplet,
  move_discard_to_deck: Undo2,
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
    case 'mulligan_iterative':
      return 'text-yellow-400';
    case 'return_to_hand':
    case 'return_to_deck_top':
    case 'return_to_deck_bottom':
    case 'return_to_deck_random':
    case 'return_from_board':
    case 'return_from_ink':
      return 'text-teal-400';
    case 'next_turn':
      return 'text-pink-400';
    case 'play_card':
    case 'play_action_card':
      return 'text-green-400';
    case 'ink_card':
    case 'ink_from_deck':
      return 'text-cyan-400';
    case 'scry_start':
    case 'scry_complete':
    case 'dig_deeper_scry':
      return 'text-orange-400';
    case 'boost_card':
    case 'unstack_card':
      return 'text-amber-400';
    case 'move_to_location':
    case 'leave_location':
      return 'text-emerald-400';
    case 'search_deck_start':
    case 'search_deck_action':
      return 'text-amber-400';
    case 'alter':
      return 'text-violet-400';
    case 'reveal_top_card':
      return 'text-orange-400';
    case 'move_discard_to_board':
    case 'move_discard_to_ink':
    case 'move_discard_to_deck':
      return 'text-teal-400';
    default:
      return 'text-gray-400';
  }
};

/**
 * Game history grouped by turn, latest turn first.
 */
export function SimulatorHistoryList({ history }: { history: GameAction[] }) {
  const { t } = useLanguage();
  const historyEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll history when new actions arrive
  useEffect(() => {
    historyEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [history.length]);

  const getActionText = (action: GameAction): string => {
    const sim: Record<string, string> = (t.simulator || {}) as Record<string, string>;
    let text = sim[action.translationKey] || action.translationKey;

    if (action.params?.count !== undefined) {
      text = text.replace('{count}', String(action.params.count));
    }

    if (action.params?.cardName) {
      return action.params.cardName;
    }

    return text;
  };

  // Group actions by turn
  const groupedByTurn = useMemo(() => {
    const groups: Map<number, GameAction[]> = new Map();
    for (const action of history) {
      const existing = groups.get(action.turn) || [];
      existing.push(action);
      groups.set(action.turn, existing);
    }
    return Array.from(groups.entries()).reverse();
  }, [history]);

  if (history.length === 0) {
    return (
      <div className="text-center text-gray-600 text-xs py-4">
        {t.simulator?.noHistory || 'No actions yet'}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {groupedByTurn.map(([turn, actions]) => (
        <div key={turn}>
          <div className="sticky top-0 bg-gray-800 py-0.5 z-[1]">
            <span className="text-[10px] text-gray-500 uppercase tracking-wider font-semibold">
              {t.simulator?.turn || 'Turn'} {turn}
            </span>
          </div>
          <div className="space-y-0">
            {[...actions].reverse().map((action, index) => {
              const Icon = ACTION_ICONS[action.type] || Circle;
              const colorClass = getActionColor(action.type);
              return (
                <div
                  key={`${turn}-${index}`}
                  className="flex items-start gap-1.5 py-0.5 px-1 rounded hover:bg-gray-700/50 transition-colors"
                >
                  <Icon className={`w-3 h-3 mt-0.5 flex-shrink-0 ${colorClass}`} />
                  <span className={`text-[11px] ${colorClass} leading-tight`}>
                    {getActionText(action)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      ))}
      <div ref={historyEndRef} />
    </div>
  );
}
