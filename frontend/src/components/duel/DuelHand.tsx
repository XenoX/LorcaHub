import { useState, useEffect, useRef } from 'react';
import type { CardInGame } from '../../types/duel.types';
import { useLanguage } from '../../i18n/LanguageContext';
import { getLocalizedImageUrl, getLocalizedCardName } from '../../utils/cardImageUtils';
import { DuelCard } from './DuelCard';
import {
  Play,
  Droplet,
  Trash2,
  Eye,
  EyeOff,
  ChevronUp,
  ChevronDown,
  Hand,
  ZoomIn,
  Layers,
  ArrowUp,
  ArrowDown,
  Shuffle,
} from 'lucide-react';
import type { ShortcutConfig, DuelShortcutAction } from '../../config/duelKeyboardShortcuts';
import { matchesShortcut, formatShortcut } from '../../config/duelKeyboardShortcuts';

interface DuelHandProps {
  hand: CardInGame[];
  onPlayCard: (card: CardInGame) => void;
  onInkCard: (card: CardInGame, reveal?: boolean) => void;
  onDiscardCard: (card: CardInGame) => void;
  onRevealCard: (card: CardInGame) => void;
  onRevealFullHand: () => void;
  onMoveToDeck?: (card: CardInGame, position: 'top' | 'bottom' | 'shuffle') => void;
  chosenByOpponentIndices?: number[];
  newlyDrawnCardId?: string | null;
  sidePanelOpen?: boolean;
  sidePanelWidth?: number;
  sidebarExpanded?: boolean;
  shortcuts?: ShortcutConfig[];
  onCardSelectionChange?: (hasSelection: boolean) => void;
}

export function DuelHand({
  hand,
  onPlayCard,
  onInkCard,
  onDiscardCard,
  onRevealCard,
  onRevealFullHand,
  onMoveToDeck,
  chosenByOpponentIndices,
  newlyDrawnCardId,
  sidePanelOpen = false,
  sidePanelWidth = 320,
  sidebarExpanded = true,
  shortcuts = [],
  onCardSelectionChange,
}: DuelHandProps) {
  const { t, language } = useLanguage();
  const [selectedCard, setSelectedCard] = useState<CardInGame | null>(null);
  const [showInkOptions, setShowInkOptions] = useState(false);
  const [showDeckOptions, setShowDeckOptions] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [highlightedIndices, setHighlightedIndices] = useState<number[]>([]);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);

  // Zoom state (same as DuelCard's internal zoom)
  const [zoomCard, setZoomCard] = useState<{ url: string; isLocation: boolean } | null>(null);
  const [zoomPosition, setZoomPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{ startX: number; startY: number; initialX: number; initialY: number } | null>(null);

  // Reset zoom position when card changes
  useEffect(() => {
    if (zoomCard) {
      setZoomPosition({ x: 0, y: 0 });
    }
  }, [zoomCard]);

  const handleZoomMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      initialX: zoomPosition.x,
      initialY: zoomPosition.y,
    };
  };

  const handleZoomMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !dragRef.current) return;
    const deltaX = e.clientX - dragRef.current.startX;
    const deltaY = e.clientY - dragRef.current.startY;
    setZoomPosition({
      x: dragRef.current.initialX + deltaX,
      y: dragRef.current.initialY + deltaY,
    });
  };

  const handleZoomMouseUp = () => {
    setIsDragging(false);
    dragRef.current = null;
  };

  // When opponent chooses cards, highlight them temporarily
  useEffect(() => {
    if (chosenByOpponentIndices && chosenByOpponentIndices.length > 0) {
      setHighlightedIndices(chosenByOpponentIndices);
      // Auto-expand to show the selection
      setIsExpanded(true);
      // Clear highlight after 5 seconds
      const timer = setTimeout(() => {
        setHighlightedIndices([]);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [chosenByOpponentIndices]);

  const handleCardClick = (card: CardInGame) => {
    if (selectedCard?.instanceId === card.instanceId) {
      // Deselect: clear both selection and focus
      setSelectedCard(null);
      setFocusedIndex(null);
    } else {
      setSelectedCard(card);
    }
  };

  const handlePlay = () => {
    if (selectedCard) {
      onPlayCard(selectedCard);
      setSelectedCard(null);
    }
  };

  const handleInk = (reveal: boolean) => {
    if (selectedCard) {
      onInkCard(selectedCard, reveal);
      setSelectedCard(null);
      setShowInkOptions(false);
      setShowDeckOptions(false);
    }
  };

  const handleMoveToDeck = (position: 'top' | 'bottom' | 'shuffle') => {
    if (selectedCard && onMoveToDeck) {
      onMoveToDeck(selectedCard, position);
      setSelectedCard(null);
      setShowDeckOptions(false);
      setShowInkOptions(false);
    }
  };

  const handleDiscard = () => {
    if (selectedCard) {
      onDiscardCard(selectedCard);
      setSelectedCard(null);
    }
  };

  const handleReveal = () => {
    if (selectedCard) {
      onRevealCard(selectedCard);
      setSelectedCard(null);
    }
  };

  const handleZoom = () => {
    if (zoomCard) {
      setZoomCard(null);
    } else if (selectedCard) {
      const isLocation = selectedCard.card.type === 'LOCATION';
      setZoomCard({
        url: getLocalizedImageUrl(selectedCard.card, language),
        isLocation,
      });
    }
  };

  // Helper to find shortcut for an action
  const getShortcut = (action: DuelShortcutAction): ShortcutConfig | undefined => {
    return shortcuts.find(s => s.action === action);
  };

  // Keyboard navigation and shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing in an input or textarea
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      // Ignore if hand is empty
      if (hand.length === 0) return;

      // Navigation with arrow keys - directly selects the card
      const navLeftShortcut = getShortcut('handNavLeft');
      const navRightShortcut = getShortcut('handNavRight');

      if (navLeftShortcut && matchesShortcut(e, navLeftShortcut.shortcut)) {
        e.preventDefault();
        const newIndex = focusedIndex === null ? hand.length - 1 : (focusedIndex > 0 ? focusedIndex - 1 : hand.length - 1);
        setFocusedIndex(newIndex);
        setSelectedCard(hand[newIndex]);
        return;
      }
      if (navRightShortcut && matchesShortcut(e, navRightShortcut.shortcut)) {
        e.preventDefault();
        const newIndex = focusedIndex === null ? 0 : (focusedIndex < hand.length - 1 ? focusedIndex + 1 : 0);
        setFocusedIndex(newIndex);
        setSelectedCard(hand[newIndex]);
        return;
      }

      // Space to deselect card (hardcoded, not configurable)
      if (e.key === ' ' && selectedCard) {
        e.preventDefault();
        setSelectedCard(null);
        setFocusedIndex(null);
        return;
      }

      // Check zoom shortcut first (can close zoom even without selected card)
      const zoomShortcut = getShortcut('handZoom');
      if (zoomShortcut && matchesShortcut(e, zoomShortcut.shortcut)) {
        e.preventDefault();
        handleZoom();
        return;
      }

      // Actions only when a card is selected
      if (!selectedCard) return;

      // Check configurable shortcuts
      const playShortcut = getShortcut('handPlay');
      const inkRevealedShortcut = getShortcut('handInkRevealed');
      const inkHiddenShortcut = getShortcut('handInkHidden');
      const revealShortcut = getShortcut('handReveal');
      const discardShortcut = getShortcut('handDiscard');
      const cancelShortcut = getShortcut('handCancel');

      if (playShortcut && matchesShortcut(e, playShortcut.shortcut)) {
        e.preventDefault();
        handlePlay();
      } else if (inkHiddenShortcut && matchesShortcut(e, inkHiddenShortcut.shortcut)) {
        // Check hidden first since it's more specific (H vs I)
        e.preventDefault();
        handleInk(false);
      } else if (inkRevealedShortcut && matchesShortcut(e, inkRevealedShortcut.shortcut)) {
        e.preventDefault();
        handleInk(true);
      } else if (revealShortcut && matchesShortcut(e, revealShortcut.shortcut)) {
        e.preventDefault();
        handleReveal();
      } else if (discardShortcut && matchesShortcut(e, discardShortcut.shortcut)) {
        e.preventDefault();
        handleDiscard();
      } else if (cancelShortcut && matchesShortcut(e, cancelShortcut.shortcut)) {
        e.preventDefault();
        setSelectedCard(null);
        setShowInkOptions(false);
        setShowDeckOptions(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedCard, focusedIndex, hand, shortcuts, language, zoomCard]);

  // Reset focused index when hand changes
  useEffect(() => {
    if (focusedIndex !== null && focusedIndex >= hand.length) {
      setFocusedIndex(hand.length > 0 ? hand.length - 1 : null);
    }
  }, [hand.length, focusedIndex]);

  // Sync focused index with selected card
  useEffect(() => {
    if (selectedCard) {
      const index = hand.findIndex(c => c.instanceId === selectedCard.instanceId);
      if (index !== -1) {
        setFocusedIndex(index);
      }
    }
  }, [selectedCard, hand]);

  // Notify parent when selection changes
  useEffect(() => {
    onCardSelectionChange?.(!!selectedCard);
  }, [selectedCard, onCardSelectionChange]);

  return (
    <div
      className={`fixed bottom-0 bg-gray-800 border-t border-gray-700 flex flex-col z-40 transition-all duration-300 ${
        sidebarExpanded ? 'left-44' : 'left-20'
      } ${isExpanded ? 'h-72' : 'h-28'}`}
      style={{ right: sidePanelOpen ? sidePanelWidth : 0 }}
    >
      {/* Expand/Collapse button */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="absolute -top-6 left-1/2 -translate-x-1/2 bg-gray-800 border border-gray-700 border-b-0 rounded-t-lg px-4 py-1 flex items-center gap-1 text-gray-400 hover:text-white transition-colors"
      >
        {isExpanded ? (
          <ChevronDown className="w-4 h-4" />
        ) : (
          <ChevronUp className="w-4 h-4" />
        )}
        <span className="text-xs">{t.duel.hand.title} ({hand.length})</span>
      </button>

      {/* Reveal All button */}
      {hand.length > 0 && (
        <button
          onClick={onRevealFullHand}
          className="absolute -top-6 right-4 bg-yellow-600 hover:bg-yellow-700 border border-yellow-500 rounded-t-lg px-3 py-1 flex items-center gap-1 text-white transition-colors text-xs"
          title={t.duel.hand.revealAllDesc}
        >
          <Eye className="w-3 h-3" />
          {t.duel.hand.revealAll}
        </button>
      )}

      {/* Action bar when card is selected - positioned above the hand */}
      {selectedCard && (
        <div className="absolute -top-16 left-1/2 -translate-x-1/2 bg-gray-700 rounded-lg shadow-xl flex items-center gap-2 px-4 py-2 z-50">
          <span className="text-white text-sm font-medium mr-2 truncate max-w-48">
            {getLocalizedCardName(selectedCard.card, language)}
          </span>

          <button
            onClick={handlePlay}
            className="px-2 py-1 bg-green-600 text-white rounded hover:bg-green-700 flex items-center gap-1 text-xs"
            title={`${t.duel.hand.play} (${getShortcut('handPlay') ? formatShortcut(getShortcut('handPlay')!.shortcut) : 'P'})`}
          >
            <Play className="w-3 h-3" />
            {t.duel.hand.play}
            <kbd className="ml-1 text-[9px] bg-green-700/50 px-1 rounded">
              {getShortcut('handPlay') ? formatShortcut(getShortcut('handPlay')!.shortcut) : 'P'}
            </kbd>
          </button>

          <div className="relative">
            <button
              onClick={() => { setShowInkOptions(!showInkOptions); setShowDeckOptions(false); }}
              className={`px-2 py-1 rounded flex items-center gap-1 text-xs ${
                selectedCard.card.inkwell
                  ? 'bg-cyan-600 text-white hover:bg-cyan-700'
                  : 'bg-orange-600 text-white hover:bg-orange-700'
              }`}
              title={selectedCard.card.inkwell ? `${t.duel.hand.ink} (${getShortcut('handInkRevealed') ? formatShortcut(getShortcut('handInkRevealed')!.shortcut) : 'I'}=${t.duel.hand.revealed}, ${getShortcut('handInkHidden') ? formatShortcut(getShortcut('handInkHidden')!.shortcut) : 'H'}=${t.duel.hand.hidden})` : t.duel.hand.notInkable}
            >
              <Droplet className="w-3 h-3" />
              {selectedCard.card.inkwell ? t.duel.hand.ink : t.duel.hand.inkForce}
              <kbd className={`ml-1 text-[9px] px-1 rounded ${selectedCard.card.inkwell ? 'bg-cyan-700/50' : 'bg-orange-700/50'}`}>
                {getShortcut('handInkRevealed') ? formatShortcut(getShortcut('handInkRevealed')!.shortcut) : 'I'}
              </kbd>
            </button>
            {showInkOptions && (
              <div className="absolute bottom-full mb-1 left-0 bg-gray-800 border border-gray-600 rounded-lg shadow-xl">
                <button
                  onClick={() => handleInk(true)}
                  className="w-full px-3 py-1.5 text-xs text-white hover:bg-gray-700 flex items-center justify-between gap-2 whitespace-nowrap"
                >
                  <span className="flex items-center gap-2">
                    <Eye className="w-3 h-3" />
                    {t.duel.hand.revealed}
                  </span>
                  <kbd className="text-[9px] bg-gray-600 px-1 rounded">
                    {getShortcut('handInkRevealed') ? formatShortcut(getShortcut('handInkRevealed')!.shortcut) : 'I'}
                  </kbd>
                </button>
                <button
                  onClick={() => handleInk(false)}
                  className="w-full px-3 py-1.5 text-xs text-white hover:bg-gray-700 flex items-center justify-between gap-2 whitespace-nowrap border-t border-gray-700"
                >
                  <span className="flex items-center gap-2">
                    <EyeOff className="w-3 h-3" />
                    {t.duel.hand.hidden}
                  </span>
                  <kbd className="text-[9px] bg-gray-600 px-1 rounded">
                    {getShortcut('handInkHidden') ? formatShortcut(getShortcut('handInkHidden')!.shortcut) : 'H'}
                  </kbd>
                </button>
              </div>
            )}
          </div>

          <button
            onClick={handleReveal}
            className="px-2 py-1 bg-yellow-600 text-white rounded hover:bg-yellow-700 flex items-center gap-1 text-xs"
            title={`${t.duel.hand.revealed} (${getShortcut('handReveal') ? formatShortcut(getShortcut('handReveal')!.shortcut) : 'R'})`}
          >
            <Eye className="w-3 h-3" />
            {t.duel.hand.revealed}
            <kbd className="ml-1 text-[9px] bg-yellow-700/50 px-1 rounded">
              {getShortcut('handReveal') ? formatShortcut(getShortcut('handReveal')!.shortcut) : 'R'}
            </kbd>
          </button>

          <button
            onClick={handleDiscard}
            className="px-2 py-1 bg-red-600 text-white rounded hover:bg-red-700 flex items-center gap-1 text-xs"
            title={`${t.duel.hand.discard} (${getShortcut('handDiscard') ? formatShortcut(getShortcut('handDiscard')!.shortcut) : 'X'})`}
          >
            <Trash2 className="w-3 h-3" />
            {t.duel.hand.discard}
            <kbd className="ml-1 text-[9px] bg-red-700/50 px-1 rounded">
              {getShortcut('handDiscard') ? formatShortcut(getShortcut('handDiscard')!.shortcut) : 'X'}
            </kbd>
          </button>

          {onMoveToDeck && (
            <div className="relative">
              <button
                onClick={() => { setShowDeckOptions(!showDeckOptions); setShowInkOptions(false); }}
                className="px-2 py-1 bg-purple-600 text-white rounded hover:bg-purple-700 flex items-center gap-1 text-xs"
                title={t.duel.hand.deck}
              >
                <Layers className="w-3 h-3" />
                {t.duel.hand.deck}
              </button>
              {showDeckOptions && (
                <div className="absolute bottom-full mb-1 left-0 bg-gray-800 border border-gray-600 rounded-lg shadow-xl min-w-[120px]">
                  <button
                    onClick={() => handleMoveToDeck('top')}
                    className="w-full px-3 py-1.5 text-xs text-white hover:bg-gray-700 flex items-center gap-2 whitespace-nowrap"
                  >
                    <ArrowUp className="w-3 h-3 text-purple-400" />
                    {t.duel.hand.top}
                  </button>
                  <button
                    onClick={() => handleMoveToDeck('bottom')}
                    className="w-full px-3 py-1.5 text-xs text-white hover:bg-gray-700 flex items-center gap-2 whitespace-nowrap border-t border-gray-700"
                  >
                    <ArrowDown className="w-3 h-3 text-purple-400" />
                    {t.duel.hand.bottom}
                  </button>
                  <button
                    onClick={() => handleMoveToDeck('shuffle')}
                    className="w-full px-3 py-1.5 text-xs text-white hover:bg-gray-700 flex items-center gap-2 whitespace-nowrap border-t border-gray-700"
                  >
                    <Shuffle className="w-3 h-3 text-purple-400" />
                    {t.duel.hand.shuffleIn}
                  </button>
                </div>
              )}
            </div>
          )}

          <button
            onClick={handleZoom}
            className="px-2 py-1 bg-gray-600 text-white rounded hover:bg-gray-500 flex items-center gap-1 text-xs"
            title={`${t.duel.hand.zoom} (${getShortcut('handZoom') ? formatShortcut(getShortcut('handZoom')!.shortcut) : 'Z'})`}
          >
            <ZoomIn className="w-3 h-3" />
            {t.duel.hand.zoom}
            <kbd className="ml-1 text-[9px] bg-gray-500/50 px-1 rounded">
              {getShortcut('handZoom') ? formatShortcut(getShortcut('handZoom')!.shortcut) : 'Z'}
            </kbd>
          </button>

          <button
            onClick={() => setSelectedCard(null)}
            className="px-2 py-1 border border-gray-500 text-gray-300 rounded hover:bg-gray-600 flex items-center gap-1 text-xs"
            title={`${t.duel.lobby.cancel} (${getShortcut('handCancel') ? formatShortcut(getShortcut('handCancel')!.shortcut) : 'Esc'})`}
          >
            {t.duel.lobby.cancel}
            <kbd className="ml-1 text-[9px] bg-gray-600/50 px-1 rounded">
              {getShortcut('handCancel') ? formatShortcut(getShortcut('handCancel')!.shortcut) : 'Esc'}
            </kbd>
          </button>
        </div>
      )}

      {/* Hand cards */}
      <div className="flex-1 flex items-center justify-center px-4 gap-1 overflow-x-auto">
        {hand.map((card, index) => {
          const isNewlyDrawn = card.instanceId === newlyDrawnCardId;
          const isFocused = focusedIndex === index;
          const isSelected = selectedCard?.instanceId === card.instanceId;
          return (
            <div
              key={card.instanceId}
              className={`transition-transform relative ${
                isSelected
                  ? '-translate-y-6 scale-110'
                  : isFocused
                  ? '-translate-y-4 scale-105'
                  : highlightedIndices.includes(index)
                  ? '-translate-y-4 scale-105'
                  : isNewlyDrawn
                  ? '-translate-y-4 scale-105'
                  : 'hover:-translate-y-3'
              } ${isNewlyDrawn ? 'animate-draw-card' : ''}`}
              style={{
                marginLeft: index > 0 ? (isExpanded ? '-8px' : '-4px') : '0',
                zIndex: isSelected ? 50 : isFocused ? 49 : highlightedIndices.includes(index) ? 40 : isNewlyDrawn ? 45 : index,
              }}
            >
              {highlightedIndices.includes(index) && (
                <div className="absolute -top-2 left-1/2 -translate-x-1/2 bg-red-500 rounded-full p-1 z-50 animate-pulse">
                  <Hand className="w-3 h-3 text-white" />
                </div>
              )}
              {card.isRevealed && (
                <div className="absolute -top-2 right-0 bg-yellow-500 rounded-full p-1 z-50" title={t.duel.hand.revealedToOpponent}>
                  <Eye className="w-3 h-3 text-white" />
                </div>
              )}
              <div className={`${highlightedIndices.includes(index) ? 'ring-2 ring-red-500 ring-offset-2 ring-offset-gray-800 rounded-lg animate-pulse' : ''} ${card.isRevealed ? 'ring-2 ring-yellow-500 rounded-lg' : ''} ${isNewlyDrawn ? 'ring-2 ring-green-500 ring-offset-2 ring-offset-gray-800 rounded-lg' : ''} ${isFocused && !isSelected ? 'ring-2 ring-purple-400 ring-offset-1 ring-offset-gray-800 rounded-lg' : ''}`}>
                <DuelCard
                  card={card}
                  size={isExpanded ? 'large' : 'small'}
                  cropped={!isExpanded}
                  hideLore={!isExpanded}
                  onClick={() => handleCardClick(card)}
                />
              </div>
            </div>
          );
        })}
        {hand.length === 0 && (
          <span className="text-gray-500 text-sm">{t.duel.hand.empty}</span>
        )}
      </div>

      {/* Zoom modal */}
      {zoomCard && (
        <div
          className="fixed inset-0 bg-black/40 z-[60]"
          onClick={() => setZoomCard(null)}
          onMouseMove={handleZoomMouseMove}
          onMouseUp={handleZoomMouseUp}
          onMouseLeave={handleZoomMouseUp}
        >
          <img
            src={zoomCard.url}
            alt="Card zoom"
            className="absolute max-h-[45vh] max-w-[45vw] object-contain rounded-xl shadow-2xl cursor-grab active:cursor-grabbing"
            style={{
              left: `calc(50% + ${zoomPosition.x}px)`,
              top: `calc(50% + ${zoomPosition.y}px)`,
              transform: `translate(-50%, -50%)${zoomCard.isLocation ? ' rotate(90deg)' : ''}`,
            }}
            onClick={(e) => e.stopPropagation()}
            onMouseDown={handleZoomMouseDown}
            draggable={false}
          />
        </div>
      )}
    </div>
  );
}
