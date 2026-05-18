import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import type { CardInGame } from '../../types/duel.types';
import { DuelActionButton } from './DuelActionButton';
import {
  Droplet,
  RotateCw,
  RotateCcw,
  Eye,
  Hand,
  Trash,
  Play,
  Layers,
  ArrowUp,
  ArrowDown,
  Shuffle,
  X,
  ChevronDown,
  Search,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useIsTouchDevice } from '../../hooks/useInputMethod';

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
  onRevealInk,
  onMoveToHand,
  onMoveToDiscard,
  onMoveToBoard,
  onMoveToDeck,
  isOpponent = false,
  inkedThisTurn = 0,
}: DuelInkSidebarProps) {
  const { t } = useLanguage();
  const isTouchDevice = useIsTouchDevice();
  const tappedCount = inkCards.filter(c => c.isTapped).length;
  const untappedCount = inkCards.length - tappedCount;

  // Track last touch to prevent double-fire from touch + synthetic click
  const lastTouchTimeRef = useRef(0);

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

  // State for hover zones
  const [hoverZone, setHoverZone] = useState<'left' | 'right' | null>(null);

  return (
    <>
      {/* Compact sidebar component */}
      <div className="w-full flex flex-col items-center gap-1">
        {/* Counter row: [Details] [Counter] [+X] [Reveal] */}
        <div className="flex items-center gap-1.5">
          {/* Details button (magnifying glass) */}
          {!isOpponent && (
            <button
              onClick={() => setShowInkModal(true)}
              className="p-1 hover:bg-cyan-700/30 rounded transition-colors"
              title={t.duel.inkZone.viewDetails || 'Details'}
            >
              <Search className="w-4 h-4 text-cyan-400" />
            </button>
          )}

          {/* Counter */}
          <div className="text-lg font-bold">
            <span className="text-cyan-300">{untappedCount}</span>
            <span className="text-gray-500">/</span>
            <span className="text-gray-400">{inkCards.length}</span>
          </div>

          {/* Inked this turn badge */}
          {inkedThisTurn > 0 && (
            <span className="text-xs font-medium text-green-400">
              (+{inkedThisTurn})
            </span>
          )}

          {/* Reveal ink button */}
          {!isOpponent && onRevealInk && (
            <button
              onClick={(e) => { e.stopPropagation(); setShowRevealInkConfirm(true); }}
              className="p-1 hover:bg-yellow-600/30 rounded transition-colors"
              title={t.duel.inkZone.revealInk}
            >
              <Eye className="w-4 h-4 text-yellow-400" />
            </button>
          )}
        </div>

        {/* Visual Stack of Card Backs - Deck effect */}
        {inkCards.length > 0 && (() => {
          const stackOffset = 7; // px between cards
          const cardWidth = 88; // px
          const cardHeight = cardWidth * (3.5 / 2.5); // aspect ratio 2.5:3.5
          const untappedCards = inkCards.filter(c => !c.isTapped);
          const tappedCards = inkCards.filter(c => c.isTapped);
          // Height = card height + stack offsets + padding
          const containerHeight = Math.max(120, cardHeight + (inkCards.length - 1) * stackOffset + 16);

          return (
            <div
              className="relative w-full mt-1 overflow-hidden"
              style={{ height: `${containerHeight}px` }}
              onMouseLeave={() => setHoverZone(null)}
            >
              {/* Card stack - inverted deck effect (top to bottom) */}
              <div className="absolute inset-0 pointer-events-none flex items-start justify-center">
                {/* Untapped cards - vertical stack */}
                {untappedCards.map((card, idx) => (
                  <div
                    key={card.instanceId}
                    className="absolute transition-all duration-200 rounded overflow-hidden border border-cyan-500/50"
                    style={{
                      width: `${cardWidth}px`,
                      aspectRatio: '2.5 / 3.5',
                      top: '4px',
                      transform: `translateY(${idx * stackOffset}px)`,
                      zIndex: idx,
                    }}
                  >
                    <img
                      src="/card-back.png"
                      alt="Ink"
                      className="w-full h-full object-cover rounded"
                      style={{ filter: 'brightness(0.35) sepia(1) hue-rotate(180deg) saturate(3)' }}
                    />
                  </div>
                ))}
                {/* Tapped cards - rotated 90° on top */}
                {tappedCards.map((card, idx) => {
                  const baseOffset = untappedCards.length;
                  return (
                    <div
                      key={card.instanceId}
                      className="absolute transition-all duration-200 rounded overflow-hidden border border-cyan-500/50"
                      style={{
                        width: `${cardWidth}px`,
                        aspectRatio: '2.5 / 3.5',
                        top: '4px',
                        transform: `translateY(${(baseOffset + idx) * stackOffset}px) rotate(90deg)`,
                        zIndex: baseOffset + idx,
                      }}
                    >
                      <img
                        src="/card-back.png"
                        alt="Tapped Ink"
                        className="w-full h-full object-cover rounded"
                      style={{ filter: 'brightness(0.35) sepia(1) hue-rotate(180deg) saturate(3)' }}
                      />
                    </div>
                  );
                })}
              </div>

              {/* Click zones for tap/untap - only for player */}
              {!isOpponent && (
                <>
                  {/* Left zone - Untap (40%) */}
                  <div
                    className={`absolute left-0 bottom-0 w-[40%] h-full cursor-pointer rounded-l transition-colors z-50 flex items-center justify-center ${
                      hoverZone === 'left' && tappedCount > 0 ? 'bg-cyan-400/20' : ''
                    } ${tappedCount === 0 ? 'cursor-not-allowed opacity-30' : ''}`}
                    onMouseEnter={() => setHoverZone('left')}
                    onClick={() => {
                      // Ignore click if it's a synthetic click from touch
                      if (Date.now() - lastTouchTimeRef.current < 500) return;
                      if (tappedCount > 0) onQuickUntap?.();
                    }}
                    onTouchEnd={(e) => {
                      e.preventDefault();
                      lastTouchTimeRef.current = Date.now();
                      if (tappedCount > 0) onQuickUntap?.();
                    }}
                    title={t.duel.inkZone.clickToUntap || t.duel.inkZone.untapOne}
                  >
                    <div className="relative">
                      <RotateCcw className="w-8 h-8 text-cyan-300" />
                      {!isTouchDevice && <span className="absolute -top-2 -right-2 w-6 h-6 bg-gray-800 border border-cyan-600 rounded text-xs text-cyan-300 flex items-center justify-center font-mono font-bold">U</span>}
                    </div>
                  </div>
                  {/* Right zone - Tap (60%) */}
                  <div
                    className={`absolute right-0 bottom-0 w-[60%] h-full cursor-pointer rounded-r transition-colors z-50 flex items-center justify-center ${
                      hoverZone === 'right' && untappedCount > 0 ? 'bg-cyan-400/20' : ''
                    } ${untappedCount === 0 ? 'cursor-not-allowed opacity-30' : ''}`}
                    onMouseEnter={() => setHoverZone('right')}
                    onClick={() => {
                      // Ignore click if it's a synthetic click from touch
                      if (Date.now() - lastTouchTimeRef.current < 500) return;
                      if (untappedCount > 0) onQuickTap?.();
                    }}
                    onTouchEnd={(e) => {
                      e.preventDefault();
                      lastTouchTimeRef.current = Date.now();
                      if (untappedCount > 0) onQuickTap?.();
                    }}
                    title={t.duel.inkZone.clickToTap || t.duel.inkZone.tapOne}
                  >
                    <div className="relative">
                      <RotateCw className="w-8 h-8 text-cyan-300" />
                      {!isTouchDevice && <span className="absolute -top-2 -left-2 w-6 h-6 bg-gray-800 border border-cyan-600 rounded text-xs text-cyan-300 flex items-center justify-center font-mono font-bold">I</span>}
                    </div>
                  </div>
                </>
              )}
            </div>
          );
        })()}
      </div>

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
                  {t.duel.inkZone.modalTitle?.replace('{{available}}', String(untappedCount)).replace('{{total}}', String(inkCards.length)) || `Ink Zone (${untappedCount}/${inkCards.length})`}
                </h3>
                {inkedThisTurn > 0 && (
                  <span className="text-sm font-medium text-green-400 bg-green-900/30 px-2 py-0.5 rounded">
                    {t.duel.inkZone.inkedThisTurn?.replace('{{count}}', String(inkedThisTurn)) || `+${inkedThisTurn} this turn`}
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

            {/* Action buttons - always visible but disabled when no card selected */}
            <div className="mb-4">
              <div className="flex flex-wrap gap-2 justify-center">
                {/* To Hand */}
                <DuelActionButton
                  onClick={() => {
                    const currentCard = inkCards.find(c => c.instanceId === selectedCard?.instanceId);
                    if (currentCard) {
                      onMoveToHand?.(currentCard);
                    }
                    setSelectedCard(null);
                  }}
                  icon={<Hand className="w-4 h-4" />}
                  label={t.duel.inkZone.hand}
                  color="blue"
                  disabled={!selectedCard}
                />

                {/* To Board */}
                <DuelActionButton
                  onClick={() => {
                    const currentCard = inkCards.find(c => c.instanceId === selectedCard?.instanceId);
                    if (currentCard) {
                      onMoveToBoard?.(currentCard);
                    }
                    setSelectedCard(null);
                  }}
                  icon={<Play className="w-4 h-4" />}
                  label={t.duel.inkZone.board}
                  color="green"
                  disabled={!selectedCard}
                />

                {/* To Discard */}
                <DuelActionButton
                  onClick={() => {
                    const currentCard = inkCards.find(c => c.instanceId === selectedCard?.instanceId);
                    if (currentCard) {
                      onMoveToDiscard?.(currentCard);
                    }
                    setSelectedCard(null);
                  }}
                  icon={<Trash className="w-4 h-4" />}
                  label={t.duel.inkZone.discard}
                  color="red"
                  disabled={!selectedCard}
                />

                {/* To Deck submenu */}
                <div className="relative">
                  <DuelActionButton
                    onClick={() => selectedCard && setShowDeckSubmenu(!showDeckSubmenu)}
                    icon={<Layers className="w-4 h-4" />}
                    label={t.duel.inkZone.deck}
                    color="purple"
                    disabled={!selectedCard}
                    suffix={<ChevronDown className={`w-4 h-4 transition-transform ${showDeckSubmenu ? 'rotate-180' : ''}`} />}
                  />
                  {showDeckSubmenu && selectedCard && (
                    <div className="absolute top-full left-0 mt-2 bg-gray-700 border border-gray-600 rounded-lg shadow-xl overflow-hidden min-w-[140px] z-10">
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
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Cards grid - show card backs (ink is face-down) */}
            <div className="flex flex-wrap gap-3 justify-center">
              {inkCards.map((card) => (
                <div
                  key={card.instanceId}
                  className={`relative cursor-pointer transition-all hover:scale-105 ${card.isTapped ? 'opacity-60' : ''} ${
                    selectedCard?.instanceId === card.instanceId ? 'ring-2 ring-white ring-offset-2 ring-offset-gray-800 rounded-lg' : ''
                  }`}
                  onClick={() => setSelectedCard(
                    selectedCard?.instanceId === card.instanceId ? null : card
                  )}
                  onContextMenu={(e) => handleContextMenu(e, card)}
                >
                  <div className="w-[100px] aspect-[2.5/3.5] rounded-lg overflow-hidden">
                    <img
                      src={card.isRevealed && card.card?.imageUrl ? card.card.imageUrl : '/card-back.png'}
                      alt={card.isRevealed ? (card.card?.fullName ?? 'Revealed ink') : 'Ink card'}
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
                  <Trash className="w-4 h-4 text-red-400" />
                  {t.duel.inkZone.moveToDiscard}
                </button>
              )}
              {onMoveToDeck && (
                <div
                  className="relative"
                  onMouseEnter={() => setShowContextDeckSubmenu(true)}
                  onMouseLeave={() => setShowContextDeckSubmenu(false)}
                >
                  <div
                    className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 flex items-center gap-2 justify-between cursor-default"
                  >
                    <span className="flex items-center gap-2">
                      <Layers className="w-4 h-4 text-purple-400" />
                      {t.duel.inkZone.moveToDeck}
                    </span>
                    <span className="text-gray-400">▶</span>
                  </div>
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
