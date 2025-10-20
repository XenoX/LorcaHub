import type { GameAction } from '@/types/simulator.types';
import { useLanguage } from '@/i18n/LanguageContext';

interface HistoryPanelProps {
  history: GameAction[];
}

export function HistoryPanel({ history }: HistoryPanelProps) {
  const { t } = useLanguage();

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
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 h-full flex flex-col">
      <h3 className="text-lg font-bold text-white mb-4">
        {t.simulator?.history || 'History'} ({history.length})
      </h3>

      <div className="flex-1 overflow-y-auto space-y-1 max-h-96">
        {history.length === 0 ? (
          <p className="text-center text-gray-400 py-8">
            {t.simulator?.noHistory || 'No actions yet'}
          </p>
        ) : (
          [...history].reverse().map((action, index) => (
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
          ))
        )}
      </div>
    </div>
  );
}
