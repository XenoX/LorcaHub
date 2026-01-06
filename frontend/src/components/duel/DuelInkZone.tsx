import { useState, useRef, useEffect } from 'react';
import type { CardInGame } from '../../types/duel.types';
import { Droplet, Plus, Minus, RotateCcw, Eye, Hand, Trash2, Play, Layers, ArrowUp, ArrowDown, Shuffle } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

interface DuelInkZoneProps {
  inkZone: CardInGame[];
  onTapCard?: (card: CardInGame) => void;
  onQuickTap?: () => void;
  onQuickUntap?: () => void;
  onUntapAll?: () => void;
  onRevealInk?: () => void;
  onMoveToHand?: (card: CardInGame) => void;
  onMoveToDiscard?: (card: CardInGame) => void;
  onMoveToBoard?: (card: CardInGame) => void;
  onMoveToDeck?: (card: CardInGame, position: 'top' | 'bottom' | 'shuffle') => void;
  isOpponent?: boolean;
  inkedThisTurn?: number;
}

export function DuelInkZone({
  inkZone,
  onTapCard,
  onQuickTap,
  onQuickUntap,
  onUntapAll,
  onRevealInk,
  onMoveToHand,
  onMoveToDiscard,
  onMoveToBoard,
  onMoveToDeck,
  isOpponent = false,
  inkedThisTurn = 0,
}: DuelInkZoneProps) {
  const { t } = useLanguage();
  const tappedCount = inkZone.filter(c => c.isTapped).length;
  const untappedCount = inkZone.length - tappedCount;

  // Context menu state
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; card: CardInGame } | null>(null);
  const [showDeckSubmenu, setShowDeckSubmenu] = useState(false);
  const contextMenuRef = useRef<HTMLDivElement>(null);

  // Close context menu on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (contextMenuRef.current && !contextMenuRef.current.contains(e.target as Node)) {
        setContextMenu(null);
        setShowDeckSubmenu(false);
      }
    };

    if (contextMenu) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [contextMenu]);

  const handleContextMenu = (e: React.MouseEvent, card: CardInGame) => {
    if (isOpponent) return;
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({ x: e.clientX, y: e.clientY, card });
    setShowDeckSubmenu(false);
  };

  const handleAction = (action: () => void) => {
    action();
    setContextMenu(null);
    setShowDeckSubmenu(false);
  };

  return (
    <div className="h-12 bg-cyan-900/20 rounded border border-cyan-800/50 flex items-center px-3 gap-2">
      <div className="flex items-center gap-1">
        <Droplet className="w-4 h-4 text-cyan-400" />
        <span className="text-cyan-400 text-sm font-medium">
          <span className="text-cyan-300">{untappedCount}</span>
          <span className="text-gray-500">/</span>
          <span className="text-gray-400">{inkZone.length}</span>
        </span>
        {/* Inked this turn counter */}
        <span
          className={`ml-1 text-xs font-medium ${
            inkedThisTurn > 0 ? 'text-green-400' : 'text-gray-600'
          }`}
          title="Cards inked this turn"
        >
          (+{inkedThisTurn})
        </span>
      </div>

      <div className="flex-1 flex items-center gap-1 overflow-x-auto">
        {inkZone.map((card) => (
          <button
            key={card.instanceId}
            onClick={() => onTapCard?.(card)}
            onContextMenu={(e) => handleContextMenu(e, card)}
            disabled={isOpponent}
            className={`w-7 h-10 rounded border transition-all flex-shrink-0 flex items-center justify-center ${
              card.isTapped
                ? 'bg-cyan-900/50 border-cyan-700 rotate-90 origin-center'
                : 'bg-cyan-800/50 border-cyan-600 hover:border-cyan-400'
            } ${isOpponent ? 'cursor-default' : 'cursor-pointer'}`}
            title={isOpponent ? undefined : t.duel.inkZone.title}
          >
            <Droplet className="w-3 h-3 text-cyan-400" />
          </button>
        ))}
        {inkZone.length === 0 && (
          <span className="text-cyan-500/50 text-xs">{t.duel.inkZone.noInk}</span>
        )}
      </div>

      {/* Quick tap/untap buttons */}
      {!isOpponent && inkZone.length > 0 && (
        <div className="flex items-center gap-1">
          <button
            onClick={onRevealInk}
            className="w-7 h-7 rounded bg-yellow-700/50 border border-yellow-600 hover:bg-yellow-600/50 flex items-center justify-center transition-colors"
            title={t.duel.inkZone.revealInk}
          >
            <Eye className="w-3 h-3 text-yellow-300" />
          </button>
          <button
            onClick={onUntapAll}
            disabled={tappedCount === 0}
            className="w-7 h-7 rounded bg-cyan-700/50 border border-cyan-600 hover:bg-cyan-600/50 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-colors"
            title={t.duel.inkZone.untapAll}
          >
            <RotateCcw className="w-3 h-3 text-cyan-300" />
          </button>
          <button
            onClick={onQuickUntap}
            disabled={tappedCount === 0}
            className="w-7 h-7 rounded bg-cyan-700/50 border border-cyan-600 hover:bg-cyan-600/50 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-colors relative group"
            title={t.duel.inkZone.untapOne}
          >
            <Minus className="w-3 h-3 text-cyan-300" />
            <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-gray-700 border border-gray-600 rounded text-[8px] text-gray-300 flex items-center justify-center font-mono">U</span>
          </button>
          <button
            onClick={onQuickTap}
            disabled={untappedCount === 0}
            className="w-7 h-7 rounded bg-cyan-700/50 border border-cyan-600 hover:bg-cyan-600/50 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-colors relative group"
            title={t.duel.inkZone.tapOne}
          >
            <Plus className="w-3 h-3 text-cyan-300" />
            <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-gray-700 border border-gray-600 rounded text-[8px] text-gray-300 flex items-center justify-center font-mono">I</span>
          </button>
        </div>
      )}

      {/* Context Menu */}
      {contextMenu && (
        <div
          ref={contextMenuRef}
          className="fixed bg-gray-800 border border-gray-600 rounded-lg shadow-xl z-50 min-w-[160px] py-1"
          style={{
            left: Math.min(contextMenu.x, window.innerWidth - 200),
            top: Math.min(contextMenu.y, window.innerHeight - 300),
          }}
        >
          {onMoveToHand && (
            <button
              onClick={() => handleAction(() => onMoveToHand(contextMenu.card))}
              className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 flex items-center gap-2"
            >
              <Hand className="w-4 h-4 text-blue-400" />
              {t.duel.inkZone.returnToHand}
            </button>
          )}
          {onMoveToBoard && (
            <button
              onClick={() => handleAction(() => onMoveToBoard(contextMenu.card))}
              className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 flex items-center gap-2"
            >
              <Play className="w-4 h-4 text-green-400" />
              {t.duel.inkZone.playToBoard}
            </button>
          )}
          {onMoveToDiscard && (
            <button
              onClick={() => handleAction(() => onMoveToDiscard(contextMenu.card))}
              className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 flex items-center gap-2"
            >
              <Trash2 className="w-4 h-4 text-red-400" />
              {t.duel.inkZone.moveToDiscard}
            </button>
          )}
          {onMoveToDeck && (
            <div className="relative">
              <button
                onClick={() => setShowDeckSubmenu(!showDeckSubmenu)}
                className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 flex items-center gap-2 justify-between"
              >
                <span className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-purple-400" />
                  {t.duel.inkZone.moveToDeck}
                </span>
                <span className="text-gray-400">▶</span>
              </button>
              {showDeckSubmenu && (
                <div className="absolute left-full top-0 ml-1 bg-gray-800 border border-gray-600 rounded-lg shadow-xl min-w-[140px] py-1">
                  <button
                    onClick={() => handleAction(() => onMoveToDeck(contextMenu.card, 'top'))}
                    className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 flex items-center gap-2"
                  >
                    <ArrowUp className="w-4 h-4 text-purple-400" />
                    {t.duel.inkZone.topOfDeck}
                  </button>
                  <button
                    onClick={() => handleAction(() => onMoveToDeck(contextMenu.card, 'bottom'))}
                    className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 flex items-center gap-2"
                  >
                    <ArrowDown className="w-4 h-4 text-purple-400" />
                    {t.duel.inkZone.bottomOfDeck}
                  </button>
                  <button
                    onClick={() => handleAction(() => onMoveToDeck(contextMenu.card, 'shuffle'))}
                    className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 flex items-center gap-2"
                  >
                    <Shuffle className="w-4 h-4 text-purple-400" />
                    {t.duel.inkZone.shuffleIntoDeck}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
