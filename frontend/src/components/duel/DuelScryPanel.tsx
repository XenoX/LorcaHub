import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { CardInGame, ScryState } from '../../types/duel.types';
import { DuelCard } from './DuelCard';
import { DuelActionButton } from './DuelActionButton';
import { useLanguage } from '../../i18n/LanguageContext';
import { getCardName, getLocalizedImageUrl } from '../../utils/cardImageUtils';
import {
  ShortcutConfig,
  DuelShortcutAction,
  matchesShortcut,
  formatShortcut,
} from '../../config/duelKeyboardShortcuts';
import {
  ArrowUp,
  ArrowDown,
  Hand,
  Droplet,
  Trash,
  Eye,
  EyeOff,
  Check,
  X,
  GripVertical,
  Monitor,
} from 'lucide-react';

// Hook to detect touch device
function useIsTouchDevice() {
  return useMemo(() => {
    if (typeof window === 'undefined') return false;
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  }, []);
}

type ZoneType = 'viewed' | 'hand' | 'top' | 'bottom' | 'ink' | 'discard';

interface LocalScryState extends ScryState {
  viewedCards: CardInGame[];
  toHand: CardInGame[];
  toTop: CardInGame[];
  toBottom: CardInGame[];
  toInk: CardInGame[];
  toDiscard: CardInGame[];
}

interface DuelScryPanelProps {
  scryState: LocalScryState;
  onMoveCard: (card: CardInGame, destination: 'viewed' | 'hand' | 'top' | 'bottom' | 'ink' | 'discard') => void;
  onReorderZone: (zone: 'top' | 'bottom', cards: CardInGame[]) => void;
  onComplete: () => void;
  onCancel: () => void;
  onRevealCard?: (instanceId: string) => void;
  onToggleRevealScry?: () => void;
  isScryRevealed?: boolean;
  readOnly?: boolean;
  playerName?: string;
  shortcuts?: ShortcutConfig[];
  onMinimize?: () => void;
}

interface ZoneProps {
  title: string;
  icon: React.ElementType;
  cards: CardInGame[];
  color: string;
  zoneType: ZoneType;
  onCardClick: (card: CardInGame) => void;
  allowReorder?: boolean;
  onReorder?: (cards: CardInGame[]) => void;
  onDropCard?: (card: CardInGame, sourceZone: ZoneType) => void;
  dropHereText: string;
  hint?: string;
  shortcut?: string;
  selectedCardId?: string;
  enableDragDrop?: boolean;
  isTouchDevice?: boolean;
  onLongPress?: (card: CardInGame) => void;
}

function Zone({ title, icon: Icon, cards, color, zoneType, onCardClick, allowReorder, onReorder, onDropCard, dropHereText, hint, shortcut, selectedCardId, enableDragDrop, isTouchDevice, onLongPress }: ZoneProps) {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleTouchStart = (card: CardInGame) => {
    if (!isTouchDevice || !onLongPress) return;
    longPressTimerRef.current = setTimeout(() => {
      onLongPress(card);
    }, 400);
  };

  const handleTouchEnd = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  // Handle reorder drag start (within zone)
  const handleReorderDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', JSON.stringify({
      card: cards[index],
      sourceZone: zoneType,
      isReorder: true,
    }));
  };

  // Handle cross-zone drag start
  const handleCrossZoneDragStart = (e: React.DragEvent, card: CardInGame) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', JSON.stringify({
      card,
      sourceZone: zoneType,
      isReorder: false,
    }));
  };

  const handleDragOver = (e: React.DragEvent, index?: number) => {
    e.preventDefault();

    // Handle reorder within zone
    if (allowReorder && draggedIndex !== null && index !== undefined && draggedIndex !== index) {
      const newCards = [...cards];
      const [draggedCard] = newCards.splice(draggedIndex, 1);
      newCards.splice(index, 0, draggedCard);
      setDraggedIndex(index);
      onReorder?.(newCards);
    }
  };

  const handleZoneDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (enableDragDrop) {
      setIsDragOver(true);
    }
  };

  const handleZoneDragLeave = (e: React.DragEvent) => {
    // Only set isDragOver to false if we're leaving the zone entirely
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX;
    const y = e.clientY;
    if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) {
      setIsDragOver(false);
    }
  };

  const handleZoneDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);

    if (!enableDragDrop || !onDropCard) return;

    try {
      const data = JSON.parse(e.dataTransfer.getData('text/plain'));
      const { card, sourceZone, isReorder } = data as { card: CardInGame; sourceZone: ZoneType; isReorder: boolean };

      // Don't process if it's a reorder within the same zone
      if (isReorder && sourceZone === zoneType) return;

      // Don't process if dropping in the same zone
      if (sourceZone === zoneType) return;

      onDropCard(card, sourceZone);
    } catch {
      // Invalid drag data
    }
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setIsDragOver(false);
  };

  const isDraggable = enableDragDrop || allowReorder;

  return (
    <div
      className={`bg-gray-800 rounded-lg p-3 border transition-colors ${color} ${
        isDragOver ? 'ring-2 ring-white/50 bg-gray-700' : ''
      }`}
      onDragOver={handleZoneDragOver}
      onDragLeave={handleZoneDragLeave}
      onDrop={handleZoneDrop}
    >
      <div className="flex items-center gap-2 mb-1">
        <Icon className="w-4 h-4" />
        <span className="text-sm font-medium">{title}</span>
        {shortcut && (
          <kbd className="px-1.5 py-0.5 bg-gray-700 rounded text-xs text-gray-400">{shortcut}</kbd>
        )}
        <span className="text-xs text-gray-500">({cards.length})</span>
      </div>
      {hint && (
        <div className="text-xs text-gray-500 mb-2">{hint}</div>
      )}
      <div className="flex flex-wrap gap-2 min-h-[80px]">
        {cards.map((card, index) => (
          <div
            key={card.instanceId}
            draggable={isDraggable}
            onDragStart={(e) => {
              if (allowReorder) {
                handleReorderDragStart(e, index);
              } else if (enableDragDrop) {
                handleCrossZoneDragStart(e, card);
              }
            }}
            onDragOver={(e) => handleDragOver(e, index)}
            onDragEnd={handleDragEnd}
            className={`relative cursor-pointer ${
              isDraggable ? 'cursor-grab active:cursor-grabbing' : ''
            } ${selectedCardId === card.instanceId ? 'ring-2 ring-yellow-400 ring-offset-2 ring-offset-gray-800 rounded-lg' : ''}`}
            onClick={() => onCardClick(card)}
            onTouchStart={isTouchDevice ? () => handleTouchStart(card) : undefined}
            onTouchEnd={isTouchDevice ? handleTouchEnd : undefined}
            onTouchMove={isTouchDevice ? handleTouchEnd : undefined}
          >
            {allowReorder && (
              <div className="absolute -left-1 top-1/2 -translate-y-1/2 z-10 text-gray-500">
                <GripVertical className="w-3 h-3" />
              </div>
            )}
            <DuelCard card={card} size="small" cropped hideLore hideZoomButton={isTouchDevice} />
          </div>
        ))}
        {cards.length === 0 && (
          <div className={`flex-1 flex items-center justify-center text-xs ${isDragOver ? 'text-white' : 'text-gray-600'}`}>
            {dropHereText}
          </div>
        )}
      </div>
    </div>
  );
}

export function DuelScryPanel({
  scryState,
  onMoveCard,
  onReorderZone,
  onComplete,
  onCancel,
  onRevealCard,
  onToggleRevealScry,
  isScryRevealed = false,
  readOnly = false,
  playerName,
  shortcuts = [],
  onMinimize,
}: DuelScryPanelProps) {
  const { t, language } = useLanguage();
  const [selectedCard, setSelectedCard] = useState<CardInGame | null>(null);
  const [zoomCard, setZoomCard] = useState<CardInGame | null>(null);
  const isTouchDevice = useIsTouchDevice();

  // Enable drag and drop only on non-touch devices and when not in read-only mode
  const enableDragDrop = !isTouchDevice && !readOnly;

  // Long press handler for zoom
  const handleLongPressZoom = useCallback((card: CardInGame) => {
    setZoomCard(card);
  }, []);

  // Handler for dropping a card into a zone
  const handleDropCard = useCallback((card: CardInGame, destination: ZoneType) => {
    onMoveCard(card, destination);
    setSelectedCard(null);
  }, [onMoveCard]);

  // Helper to get shortcut for an action
  const getShortcut = useCallback((action: DuelShortcutAction): ShortcutConfig | undefined => {
    return shortcuts.find(s => s.action === action);
  }, [shortcuts]);

  // Helper to get formatted shortcut key display
  const getShortcutDisplay = useCallback((action: DuelShortcutAction): string => {
    const shortcut = getShortcut(action);
    return shortcut ? formatShortcut(shortcut.shortcut) : '';
  }, [getShortcut]);

  const handleCardClick = (card: CardInGame, _currentZone: 'viewed' | 'hand' | 'top' | 'bottom' | 'ink' | 'discard') => {
    if (readOnly) return; // No interaction in read-only mode
    if (selectedCard?.instanceId === card.instanceId) {
      setSelectedCard(null);
    } else {
      setSelectedCard(card);
    }
  };

  const handleRevealCard = useCallback(() => {
    if (selectedCard && onRevealCard) {
      onRevealCard(selectedCard.instanceId);
    }
  }, [selectedCard, onRevealCard]);

  const handleMoveToZone = useCallback((destination: 'viewed' | 'hand' | 'top' | 'bottom' | 'ink' | 'discard') => {
    if (selectedCard) {
      onMoveCard(selectedCard, destination);
      setSelectedCard(null);
    }
  }, [selectedCard, onMoveCard]);

  // Keyboard shortcuts when a card is selected
  useEffect(() => {
    if (readOnly || !selectedCard) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      // Check each scry modal shortcut
      const toHandShortcut = getShortcut('scryModalToHand');
      const toTopShortcut = getShortcut('scryModalToTop');
      const toBottomShortcut = getShortcut('scryModalToBottom');
      const toInkShortcut = getShortcut('scryModalToInk');
      const toDiscardShortcut = getShortcut('scryModalToDiscard');
      const revealShortcut = getShortcut('scryModalReveal');
      const cancelShortcut = getShortcut('scryModalCancel');

      if (toHandShortcut && matchesShortcut(e, toHandShortcut.shortcut)) {
        e.preventDefault();
        handleMoveToZone('hand');
      } else if (toTopShortcut && matchesShortcut(e, toTopShortcut.shortcut)) {
        e.preventDefault();
        handleMoveToZone('top');
      } else if (toBottomShortcut && matchesShortcut(e, toBottomShortcut.shortcut)) {
        e.preventDefault();
        handleMoveToZone('bottom');
      } else if (toInkShortcut && matchesShortcut(e, toInkShortcut.shortcut)) {
        e.preventDefault();
        handleMoveToZone('ink');
      } else if (toDiscardShortcut && matchesShortcut(e, toDiscardShortcut.shortcut)) {
        e.preventDefault();
        handleMoveToZone('discard');
      } else if (revealShortcut && matchesShortcut(e, revealShortcut.shortcut) && onRevealCard && !isScryRevealed) {
        e.preventDefault();
        handleRevealCard();
      } else if (cancelShortcut && matchesShortcut(e, cancelShortcut.shortcut)) {
        e.preventDefault();
        setSelectedCard(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedCard, readOnly, handleMoveToZone, handleRevealCard, onRevealCard, isScryRevealed, getShortcut]);

  const allCardsPlaced = scryState.viewedCards.length === 0;

  // Check if scry is revealed (for player or spectators)
  const isRevealed = isScryRevealed || scryState.revealed;

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className={`bg-gray-900 rounded-xl p-6 max-w-7xl w-full max-h-[90vh] overflow-y-auto border-2 ${
        isRevealed ? 'border-amber-500' : 'border-gray-700'
      }`}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Eye className="w-6 h-6 text-purple-400" />
            <h2 className="text-xl font-bold text-white">
              {readOnly && playerName
                ? (t.duel.scry.viewingScry || "{{player}}'s Scry").replace('{{player}}', playerName)
                : t.duel.scry.lookingAt.replace('{{count}}', String(scryState.count))}
            </h2>
            {readOnly && (
              <span className="px-2 py-1 bg-purple-600/30 border border-purple-500 rounded text-xs text-purple-300">
                {t.duel.scry.spectating || 'Spectating'}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {/* Button to minimize scry and view board */}
            {!readOnly && onMinimize && (
              <DuelActionButton
                onClick={onMinimize}
                icon={<Monitor className="w-4 h-4" />}
                label={t.duel.scry.viewBoard || 'View board'}
                color="gray"
                size="md"
              />
            )}
            {/* Toggle to reveal/hide scry to opponents */}
            {!readOnly && onToggleRevealScry && (
              <DuelActionButton
                onClick={onToggleRevealScry}
                icon={isScryRevealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                label={isScryRevealed ? (t.duel.scry.hideScry || 'Hide') : (t.duel.scry.revealAll || 'Reveal')}
                color={isScryRevealed ? 'purple' : 'amber'}
                size="md"
              />
            )}
            <button
              onClick={onCancel}
              className="p-2 text-gray-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Action bar - always visible for stable layout */}
        {!readOnly && (
          <div className="mb-4 p-3 bg-purple-900/30 border border-purple-700 rounded-lg flex items-center gap-3 flex-wrap min-h-[42px]">
            {selectedCard ? (
              <>
                <span className="text-white font-medium">
                  {getCardName(selectedCard, language)}
                </span>
                <span className="text-gray-400">→</span>
                <DuelActionButton
                  onClick={() => handleMoveToZone('hand')}
                  icon={<Hand className="w-3 h-3" />}
                  label={t.duel.scry.hand}
                  color="green"
                  size="sm"
                  shortcut={getShortcutDisplay('scryModalToHand')}
                />
                <DuelActionButton
                  onClick={() => handleMoveToZone('top')}
                  icon={<ArrowUp className="w-3 h-3" />}
                  label={t.duel.scry.top}
                  color="purple"
                  size="sm"
                  shortcut={getShortcutDisplay('scryModalToTop')}
                />
                <DuelActionButton
                  onClick={() => handleMoveToZone('bottom')}
                  icon={<ArrowDown className="w-3 h-3" />}
                  label={t.duel.scry.bottom}
                  color="purple"
                  size="sm"
                  shortcut={getShortcutDisplay('scryModalToBottom')}
                />
                <DuelActionButton
                  onClick={() => handleMoveToZone('ink')}
                  icon={<Droplet className="w-3 h-3" />}
                  label={t.duel.scry.ink}
                  color="cyan"
                  size="sm"
                  shortcut={getShortcutDisplay('scryModalToInk')}
                />
                <DuelActionButton
                  onClick={() => handleMoveToZone('discard')}
                  icon={<Trash className="w-3 h-3" />}
                  label={t.duel.scry.discard}
                  color="red"
                  size="sm"
                  shortcut={getShortcutDisplay('scryModalToDiscard')}
                />
                {/* Reveal this card button */}
                {onRevealCard && !isScryRevealed && (
                  <DuelActionButton
                    onClick={handleRevealCard}
                    icon={<Eye className="w-3 h-3" />}
                    label={t.duel.scry.revealCard || 'Reveal'}
                    color="amber"
                    size="sm"
                    shortcut={getShortcutDisplay('scryModalReveal')}
                  />
                )}
                <DuelActionButton
                  onClick={() => setSelectedCard(null)}
                  icon={<X className="w-3 h-3" />}
                  label={t.duel.scry.cancel}
                  color="gray"
                  size="sm"
                  shortcut={getShortcutDisplay('scryModalCancel')}
                />
              </>
            ) : (
              <span className="text-gray-400 text-sm py-1">{t.duel.scry.selectCardHint || 'Click a card to select it'}</span>
            )}
          </div>
        )}

        {/* Zones grid */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
          {/* Viewed cards (unassigned) */}
          <Zone
            title={t.duel.scry.viewing}
            icon={Eye}
            cards={scryState.viewedCards}
            color="border-purple-700"
            zoneType="viewed"
            onCardClick={(card) => handleCardClick(card, 'viewed')}
            onDropCard={(card) => handleDropCard(card, 'viewed')}
            dropHereText={t.duel.scry.dropHere}
            selectedCardId={selectedCard?.instanceId}
            enableDragDrop={enableDragDrop}
            isTouchDevice={isTouchDevice}
            onLongPress={handleLongPressZoom}
          />

          {/* To Hand */}
          <Zone
            title={t.duel.scry.toHand}
            icon={Hand}
            cards={scryState.toHand}
            color="border-green-700"
            zoneType="hand"
            onCardClick={(card) => handleCardClick(card, 'hand')}
            onDropCard={(card) => handleDropCard(card, 'hand')}
            dropHereText={t.duel.scry.dropHere}
            shortcut={!readOnly ? getShortcutDisplay('scryModalToHand') : undefined}
            selectedCardId={selectedCard?.instanceId}
            enableDragDrop={enableDragDrop}
            isTouchDevice={isTouchDevice}
            onLongPress={handleLongPressZoom}
          />

          {/* To Top (reorderable) */}
          <Zone
            title={t.duel.scry.toTopDeck}
            icon={ArrowUp}
            cards={scryState.toTop}
            color="border-purple-700"
            zoneType="top"
            onCardClick={(card) => handleCardClick(card, 'top')}
            onDropCard={(card) => handleDropCard(card, 'top')}
            allowReorder={!readOnly}
            onReorder={(cards) => onReorderZone('top', cards)}
            dropHereText={t.duel.scry.dropHere}
            hint={t.duel.scry.topHint}
            shortcut={!readOnly ? getShortcutDisplay('scryModalToTop') : undefined}
            selectedCardId={selectedCard?.instanceId}
            enableDragDrop={enableDragDrop}
            isTouchDevice={isTouchDevice}
            onLongPress={handleLongPressZoom}
          />

          {/* To Bottom (reorderable) */}
          <Zone
            title={t.duel.scry.toBottomDeck}
            icon={ArrowDown}
            cards={scryState.toBottom}
            color="border-purple-700"
            zoneType="bottom"
            onCardClick={(card) => handleCardClick(card, 'bottom')}
            onDropCard={(card) => handleDropCard(card, 'bottom')}
            allowReorder={!readOnly}
            onReorder={(cards) => onReorderZone('bottom', cards)}
            dropHereText={t.duel.scry.dropHere}
            hint={t.duel.scry.bottomHint}
            shortcut={!readOnly ? getShortcutDisplay('scryModalToBottom') : undefined}
            selectedCardId={selectedCard?.instanceId}
            enableDragDrop={enableDragDrop}
            isTouchDevice={isTouchDevice}
            onLongPress={handleLongPressZoom}
          />

          {/* To Ink */}
          <Zone
            title={t.duel.scry.toInk}
            icon={Droplet}
            cards={scryState.toInk}
            color="border-cyan-700"
            zoneType="ink"
            onCardClick={(card) => handleCardClick(card, 'ink')}
            onDropCard={(card) => handleDropCard(card, 'ink')}
            dropHereText={t.duel.scry.dropHere}
            shortcut={!readOnly ? getShortcutDisplay('scryModalToInk') : undefined}
            selectedCardId={selectedCard?.instanceId}
            enableDragDrop={enableDragDrop}
            isTouchDevice={isTouchDevice}
            onLongPress={handleLongPressZoom}
          />

          {/* To Discard */}
          <Zone
            title={t.duel.scry.toDiscard}
            icon={Trash}
            cards={scryState.toDiscard}
            color="border-red-700"
            zoneType="discard"
            onCardClick={(card) => handleCardClick(card, 'discard')}
            onDropCard={(card) => handleDropCard(card, 'discard')}
            dropHereText={t.duel.scry.dropHere}
            shortcut={!readOnly ? getShortcutDisplay('scryModalToDiscard') : undefined}
            selectedCardId={selectedCard?.instanceId}
            enableDragDrop={enableDragDrop}
            isTouchDevice={isTouchDevice}
            onLongPress={handleLongPressZoom}
          />
        </div>

        {/* Instructions */}
        {!readOnly && (
          <div className="text-center text-gray-500 text-sm mb-4">
            {t.duel.scry.instructions}
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-3">
          {readOnly ? (
            <button
              onClick={onCancel}
              className="px-6 py-2 border border-gray-600 text-gray-300 rounded-lg hover:bg-gray-700"
            >
              {t.duel.scry.close || 'Close'}
            </button>
          ) : (
            <>
              <button
                onClick={onCancel}
                className="px-6 py-2 border border-gray-600 text-gray-300 rounded-lg hover:bg-gray-700"
              >
                {t.duel.scry.cancelReturn}
              </button>
              <button
                onClick={onComplete}
                disabled={!allCardsPlaced}
                className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                <Check className="w-4 h-4" />
                {t.duel.scry.confirm}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Zoom modal for touch devices */}
      {zoomCard && createPortal(
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-[10000]"
          onClick={() => setZoomCard(null)}
        >
          <img
            src={getLocalizedImageUrl(zoomCard.card, language)}
            alt={getCardName(zoomCard, language)}
            className="max-h-[80vh] max-w-[90vw] object-contain rounded-xl shadow-2xl"
          />
        </div>,
        document.body
      )}
    </div>
  );
}
