import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import type { CardInGame } from '../../types/duel.types';
import {
  Droplet,
  RotateCw,
  RotateCcw,
  RefreshCcw,
  Eye,
  Hand,
  Trash2,
  Play,
  Layers,
  ArrowUp,
  ArrowDown,
  Shuffle,
  X,
  ChevronRight,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

interface DuelInkSidebarProps {
  inkCards: CardInGame[];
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
  showLoreOnCards?: boolean;
}

export function DuelInkSidebar({
  inkCards,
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
}: DuelInkSidebarProps) {
  const { t } = useLanguage();
  const tappedCount = inkCards.filter(c => c.isTapped).length;
  const untappedCount = inkCards.length - tappedCount;

  // Modal state
  const [showInkModal, setShowInkModal] = useState(false);
  const [selectedCard, setSelectedCard] = useState<CardInGame | null>(null);
  const [showDeckSubmenu, setShowDeckSubmenu] = useState(false);
  const [showRevealInkConfirm, setShowRevealInkConfirm] = useState(false);

  // Context menu state for individual cards in modal
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; card: CardInGame } | null>(null);
  const [showContextDeckSubmenu, setShowContextDeckSubmenu] = useState(false);
  const contextMenuRef = useRef<HTMLDivElement>(null);

  // Close context menu on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (contextMenuRef.current && !contextMenuRef.current.contains(e.target as Node)) {
        setContextMenu(null);
        setShowContextDeckSubmenu(false);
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
    setShowContextDeckSubmenu(false);
  };

  const handleContextAction = (action: () => void) => {
    action();
    setContextMenu(null);
    setShowContextDeckSubmenu(false);
  };

  // Progress bar percentage
  const progressPercentage = inkCards.length > 0 ? (untappedCount / inkCards.length) * 100 : 0;

  return (
    <>
      {/* Compact sidebar component */}
      <button
        onClick={() => !isOpponent && setShowInkModal(true)}
        className={`w-full bg-cyan-900/30 rounded border-2 border-cyan-800/50 hover:border-cyan-600 transition-colors flex flex-col items-center p-2 gap-1 ${
          isOpponent ? 'cursor-default' : 'cursor-pointer'
        }`}
      >
        {/* Header with icon */}
        <div className="flex items-center gap-1">
          <Droplet className="w-4 h-4 text-cyan-400" />
          <span className="text-xs text-cyan-300 font-medium">{t.duel.inkZone.ink || 'Ink'}</span>
          {!isOpponent && onRevealInk && (
            <button
              onClick={(e) => { e.stopPropagation(); setShowRevealInkConfirm(true); }}
              className="ml-auto p-0.5 hover:bg-yellow-600/30 rounded transition-colors"
              title={t.duel.inkZone.revealInk}
            >
              <Eye className="w-3.5 h-3.5 text-yellow-400" />
            </button>
          )}
        </div>

        {/* Counter */}
        <div className="text-lg font-bold">
          <span className="text-cyan-300">{untappedCount}</span>
          <span className="text-gray-500">/</span>
          <span className="text-gray-400">{inkCards.length}</span>
        </div>

        {/* Progress bar */}
        {inkCards.length > 0 && (
          <div className="w-full h-1.5 bg-gray-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-cyan-400 transition-all duration-300"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
        )}

        {/* Inked this turn badge */}
        {inkedThisTurn > 0 && (
          <span className="text-xs font-medium text-green-400">
            (+{inkedThisTurn})
          </span>
        )}
      </button>

      {/* Quick action buttons - Only shown for player */}
      {!isOpponent && inkCards.length > 0 && (
        <div className="flex flex-wrap gap-1 justify-center">
          <button
            onClick={(e) => { e.stopPropagation(); onUntapAll?.(); }}
            disabled={tappedCount === 0}
            className="w-8 h-8 rounded bg-cyan-700/50 border border-cyan-600 hover:bg-cyan-600/50 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-colors"
            title={t.duel.inkZone.untapAll}
          >
            <RefreshCcw className="w-3.5 h-3.5 text-cyan-300" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onQuickUntap?.(); }}
            disabled={tappedCount === 0}
            className="w-8 h-8 rounded bg-cyan-700/50 border border-cyan-600 hover:bg-cyan-600/50 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-colors relative"
            title={t.duel.inkZone.untapOne}
          >
            <RotateCcw className="w-3.5 h-3.5 text-cyan-300" />
            <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-gray-700 border border-gray-600 rounded text-[8px] text-gray-300 flex items-center justify-center font-mono">U</span>
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onQuickTap?.(); }}
            disabled={untappedCount === 0}
            className="w-8 h-8 rounded bg-cyan-700/50 border border-cyan-600 hover:bg-cyan-600/50 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-colors relative"
            title={t.duel.inkZone.tapOne}
          >
            <RotateCw className="w-3.5 h-3.5 text-cyan-300" />
            <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-gray-700 border border-gray-600 rounded text-[8px] text-gray-300 flex items-center justify-center font-mono">I</span>
          </button>
        </div>
      )}

      {/* Ink Modal */}
      {showInkModal && createPortal(
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999] p-4"
          onClick={() => {
            setShowInkModal(false);
            setSelectedCard(null);
            setShowDeckSubmenu(false);
          }}
        >
          <div
            className="bg-gray-800 rounded-xl p-6 max-w-4xl w-full max-h-[80vh] overflow-y-auto border border-gray-700"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <Droplet className="w-6 h-6 text-cyan-400" />
                <h3 className="text-xl font-bold text-white">
                  Ink Zone ({untappedCount}/{inkCards.length})
                </h3>
                {inkedThisTurn > 0 && (
                  <span className="text-sm font-medium text-green-400 bg-green-900/30 px-2 py-0.5 rounded">
                    +{inkedThisTurn} this turn
                  </span>
                )}
              </div>
              <button
                onClick={() => {
                  setShowInkModal(false);
                  setSelectedCard(null);
                  setShowDeckSubmenu(false);
                }}
                className="p-1 text-gray-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Selected card info - don't reveal card identity */}
            {selectedCard && (
              <div className="mb-4 text-sm text-purple-400">
                {t.duel.inkZone.cardSelected || 'Card selected'}
              </div>
            )}

            {/* Cards grid - show card backs (ink is face-down) */}
            <div className="flex flex-wrap gap-3 mb-4">
              {inkCards.map((card) => (
                <div
                  key={card.instanceId}
                  className={`relative cursor-pointer transition-all ${
                    selectedCard?.instanceId === card.instanceId
                      ? 'ring-2 ring-purple-500 ring-offset-2 ring-offset-gray-800 rounded-lg scale-105'
                      : 'hover:scale-105'
                  } ${card.isTapped ? 'opacity-60' : ''}`}
                  onClick={() => setSelectedCard(
                    selectedCard?.instanceId === card.instanceId ? null : card
                  )}
                  onContextMenu={(e) => handleContextMenu(e, card)}
                >
                  <div className="w-[144px] aspect-[2.5/3.5] rounded-lg overflow-hidden">
                    <img
                      src="/card-back.png"
                      alt="Ink card"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  {/* Tapped indicator */}
                  {card.isTapped && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-lg">
                      <span className="text-xs font-bold text-cyan-300 bg-cyan-900/80 px-2 py-1 rounded">
                        TAPPED
                      </span>
                    </div>
                  )}
                  {/* Tap/Untap on click button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onTapCard?.(card);
                    }}
                    className="absolute bottom-1 right-1 bg-cyan-700/80 hover:bg-cyan-600 rounded-full p-1.5 transition-colors"
                    title={card.isTapped ? 'Untap' : 'Tap'}
                  >
                    <RotateCcw className="w-3 h-3 text-white" />
                  </button>
                </div>
              ))}
              {inkCards.length === 0 && (
                <p className="text-gray-500">{t.duel.inkZone.noInk}</p>
              )}
            </div>

            {/* Action buttons when card is selected */}
            {selectedCard && (
              <div className="border-t border-gray-700 pt-4">
                <p className="text-sm text-gray-400 mb-3">
                  {t.duel.inkZone.moveSelectedCardTo || 'Move selected card to:'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {/* Tap/Untap */}
                  <button
                    onClick={() => {
                      const currentCard = inkCards.find(c => c.instanceId === selectedCard.instanceId);
                      if (currentCard) {
                        onTapCard?.(currentCard);
                      }
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" />
                    {selectedCard.isTapped ? 'Untap' : 'Tap'}
                  </button>

                  {/* To Hand */}
                  <button
                    onClick={() => {
                      const currentCard = inkCards.find(c => c.instanceId === selectedCard.instanceId);
                      if (currentCard) {
                        onMoveToHand?.(currentCard);
                      }
                      setSelectedCard(null);
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                  >
                    <Hand className="w-4 h-4" />
                    {t.duel.inkZone.hand}
                  </button>

                  {/* To Board */}
                  <button
                    onClick={() => {
                      const currentCard = inkCards.find(c => c.instanceId === selectedCard.instanceId);
                      if (currentCard) {
                        onMoveToBoard?.(currentCard);
                      }
                      setSelectedCard(null);
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors"
                  >
                    <Play className="w-4 h-4" />
                    {t.duel.inkZone.board}
                  </button>

                  {/* To Discard */}
                  <button
                    onClick={() => {
                      const currentCard = inkCards.find(c => c.instanceId === selectedCard.instanceId);
                      if (currentCard) {
                        onMoveToDiscard?.(currentCard);
                      }
                      setSelectedCard(null);
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    {t.duel.inkZone.discard}
                  </button>

                  {/* To Deck submenu */}
                  <div className="relative">
                    <button
                      onClick={() => setShowDeckSubmenu(!showDeckSubmenu)}
                      className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
                    >
                      <Layers className="w-4 h-4" />
                      {t.duel.inkZone.deck}
                      <ChevronRight className={`w-4 h-4 transition-transform ${showDeckSubmenu ? 'rotate-90' : ''}`} />
                    </button>
                    {showDeckSubmenu && (
                      <div className="absolute bottom-full left-0 mb-2 bg-gray-700 border border-gray-600 rounded-lg shadow-xl overflow-hidden min-w-[140px]">
                        <button
                          onClick={() => {
                            const currentCard = inkCards.find(c => c.instanceId === selectedCard.instanceId);
                            if (currentCard) {
                              onMoveToDeck?.(currentCard, 'top');
                            }
                            setSelectedCard(null);
                            setShowDeckSubmenu(false);
                          }}
                          className="w-full flex items-center gap-2 px-4 py-2 text-left text-white hover:bg-gray-600"
                        >
                          <ArrowUp className="w-4 h-4" />
                          {t.duel.inkZone.top}
                        </button>
                        <button
                          onClick={() => {
                            const currentCard = inkCards.find(c => c.instanceId === selectedCard.instanceId);
                            if (currentCard) {
                              onMoveToDeck?.(currentCard, 'bottom');
                            }
                            setSelectedCard(null);
                            setShowDeckSubmenu(false);
                          }}
                          className="w-full flex items-center gap-2 px-4 py-2 text-left text-white hover:bg-gray-600"
                        >
                          <ArrowDown className="w-4 h-4" />
                          {t.duel.inkZone.bottom}
                        </button>
                        <button
                          onClick={() => {
                            const currentCard = inkCards.find(c => c.instanceId === selectedCard.instanceId);
                            if (currentCard) {
                              onMoveToDeck?.(currentCard, 'shuffle');
                            }
                            setSelectedCard(null);
                            setShowDeckSubmenu(false);
                          }}
                          className="w-full flex items-center gap-2 px-4 py-2 text-left text-white hover:bg-gray-600"
                        >
                          <Shuffle className="w-4 h-4" />
                          {t.duel.inkZone.shuffleIn}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Context Menu */}
          {contextMenu && (
            <div
              ref={contextMenuRef}
              className="fixed bg-gray-800 border border-gray-600 rounded-lg shadow-xl z-[10000] min-w-[160px] py-1"
              style={{
                left: Math.min(contextMenu.x, window.innerWidth - 200),
                top: Math.min(contextMenu.y, window.innerHeight - 300),
              }}
            >
              <button
                onClick={() => handleContextAction(() => onTapCard?.(contextMenu.card))}
                className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4 text-cyan-400" />
                {contextMenu.card.isTapped ? 'Untap' : 'Tap'}
              </button>
              {onMoveToHand && (
                <button
                  onClick={() => handleContextAction(() => onMoveToHand(contextMenu.card))}
                  className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 flex items-center gap-2"
                >
                  <Hand className="w-4 h-4 text-blue-400" />
                  {t.duel.inkZone.returnToHand}
                </button>
              )}
              {onMoveToBoard && (
                <button
                  onClick={() => handleContextAction(() => onMoveToBoard(contextMenu.card))}
                  className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 flex items-center gap-2"
                >
                  <Play className="w-4 h-4 text-green-400" />
                  {t.duel.inkZone.playToBoard}
                </button>
              )}
              {onMoveToDiscard && (
                <button
                  onClick={() => handleContextAction(() => onMoveToDiscard(contextMenu.card))}
                  className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 flex items-center gap-2"
                >
                  <Trash2 className="w-4 h-4 text-red-400" />
                  {t.duel.inkZone.moveToDiscard}
                </button>
              )}
              {onMoveToDeck && (
                <div className="relative">
                  <button
                    onClick={() => setShowContextDeckSubmenu(!showContextDeckSubmenu)}
                    className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 flex items-center gap-2 justify-between"
                  >
                    <span className="flex items-center gap-2">
                      <Layers className="w-4 h-4 text-purple-400" />
                      {t.duel.inkZone.moveToDeck}
                    </span>
                    <span className="text-gray-400">▶</span>
                  </button>
                  {showContextDeckSubmenu && (
                    <div className="absolute left-full top-0 ml-1 bg-gray-800 border border-gray-600 rounded-lg shadow-xl min-w-[140px] py-1">
                      <button
                        onClick={() => handleContextAction(() => onMoveToDeck(contextMenu.card, 'top'))}
                        className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 flex items-center gap-2"
                      >
                        <ArrowUp className="w-4 h-4 text-purple-400" />
                        {t.duel.inkZone.topOfDeck}
                      </button>
                      <button
                        onClick={() => handleContextAction(() => onMoveToDeck(contextMenu.card, 'bottom'))}
                        className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 flex items-center gap-2"
                      >
                        <ArrowDown className="w-4 h-4 text-purple-400" />
                        {t.duel.inkZone.bottomOfDeck}
                      </button>
                      <button
                        onClick={() => handleContextAction(() => onMoveToDeck(contextMenu.card, 'shuffle'))}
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
        </div>,
        document.body
      )}

      {/* Reveal ink confirmation modal */}
      {showRevealInkConfirm && createPortal(
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-[10000]"
          onClick={() => setShowRevealInkConfirm(false)}
        >
          <div
            className="bg-gray-800 rounded-xl p-6 max-w-sm w-full mx-4 border border-gray-700 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowRevealInkConfirm(false)}
              className="absolute top-4 right-4 p-1 text-gray-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-xl font-bold text-white mb-4 pr-8">{t.duel.inkZone.revealInkConfirm || 'Reveal ink cards?'}</h3>
            <p className="text-gray-400 mb-6">
              {t.duel.inkZone.revealInkDesc || 'This will reveal all your ink cards to your opponent and spectators.'}
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowRevealInkConfirm(false)}
                className="flex-1 py-2 border border-gray-600 text-gray-300 rounded-lg hover:bg-gray-700"
              >
                {t.duel.lobby.cancel}
              </button>
              <button
                onClick={() => {
                  setShowRevealInkConfirm(false);
                  onRevealInk?.();
                }}
                className="flex-1 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700"
              >
                {t.duel.inkZone.revealInkConfirmBtn || 'Reveal'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
