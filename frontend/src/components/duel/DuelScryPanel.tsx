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
  Shuffle,
  Plus,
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
  onMoveCard: (card: CardInGame, destination: 'viewed' | 'hand' | 'top' | 'bottom' | 'ink' | 'discard', revealed?: boolean) => void;
  onReorderZone: (zone: 'top' | 'bottom', cards: CardInGame[]) => void;
  onComplete: (remainingCardsAction?: 'top' | 'bottom' | 'shuffle') => void;
  onCancel: () => void;
  onRevealCard?: (instanceId: string) => void;
  onToggleRevealScry?: () => void;
  isScryRevealed?: boolean;
  readOnly?: boolean;
  playerName?: string;
  shortcuts?: ShortcutConfig[];
  onMinimize?: () => void;
  onDigDeeper?: () => Promise<{ card: CardInGame | null; newCount: number } | null>;
  canDigDeeper?: boolean;
}

interface ZoneProps {
  title: string;
  icon: React.ElementType;
  cards: CardInGame[];
  color: string;
  zoneType: ZoneType;
  subZone?: string; // To distinguish sub-zones (e.g., 'revealed' vs 'hidden')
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
  onDragStateChange?: (isDragging: boolean) => void;
}

function Zone({ title, icon: Icon, cards, color, zoneType, subZone, onCardClick, allowReorder, onReorder, onDropCard, dropHereText, hint, shortcut, selectedCardId, enableDragDrop, isTouchDevice, onLongPress, onDragStateChange }: ZoneProps) {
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
      sourceSubZone: subZone,
      isReorder: false,
    }));
    onDragStateChange?.(true);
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
      const { card, sourceZone, sourceSubZone, isReorder } = data as { card: CardInGame; sourceZone: ZoneType; sourceSubZone?: string; isReorder: boolean };

      // Don't process if it's a reorder within the same zone
      if (isReorder && sourceZone === zoneType) return;

      // Don't process if dropping in the exact same zone AND subZone
      // (Allow drop if same zone but different subZone, e.g., hand -> hand-revealed)
      if (sourceZone === zoneType && sourceSubZone === subZone) return;

      onDropCard(card, sourceZone);
    } catch {
      // Invalid drag data
    }
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setIsDragOver(false);
    onDragStateChange?.(false);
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
      <div className="flex flex-wrap gap-2 min-h-[90px] items-start">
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
            className={`relative cursor-pointer rounded-lg ${
              isDraggable ? 'cursor-grab active:cursor-grabbing' : ''
            } ${selectedCardId === card.instanceId ? 'outline outline-2 outline-offset-2 outline-white' : ''}`}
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
            <DuelCard card={card} size="medium" hideLore hideZoomButton={isTouchDevice} />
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

// Wrapper component to make action buttons droppable
interface DroppableButtonWrapperProps {
  children: React.ReactNode;
  onDrop: (card: CardInGame) => void;
  enabled: boolean;
}

function DroppableButtonWrapper({ children, onDrop, enabled }: DroppableButtonWrapperProps) {
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    if (!enabled) return;
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (!enabled) return;

    try {
      const data = JSON.parse(e.dataTransfer.getData('text/plain'));
      const { card } = data as { card: CardInGame };
      onDrop(card);
    } catch {
      // Invalid drag data
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`transition-transform ${isDragOver ? 'scale-110' : ''}`}
    >
      {children}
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
  onDigDeeper,
  canDigDeeper = false,
}: DuelScryPanelProps) {
  const { t, language } = useLanguage();
  const [selectedCard, setSelectedCard] = useState<CardInGame | null>(null);
  const [zoomCard, setZoomCard] = useState<CardInGame | null>(null);
  const [showRemainingModal, setShowRemainingModal] = useState(false);
  const [remainingAction, setRemainingAction] = useState<'top' | 'bottom' | 'shuffle'>('top');
  const [isDragging, setIsDragging] = useState(false);
  const isTouchDevice = useIsTouchDevice();

  // Enable drag and drop only on non-touch devices and when not in read-only mode
  const enableDragDrop = !isTouchDevice && !readOnly;

  // Buttons are active when a card is selected OR when dragging
  const buttonsActive = !!selectedCard || isDragging;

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

  const handleMoveToZone = useCallback((destination: 'viewed' | 'hand' | 'top' | 'bottom' | 'ink' | 'discard', revealed?: boolean) => {
    if (selectedCard) {
      onMoveCard(selectedCard, destination, revealed);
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

  // Check if scry is revealed (for player or spectators)
  const isRevealed = isScryRevealed || scryState.revealed;

  // Handle confirm button click
  const handleConfirmClick = useCallback(() => {
    if (scryState.viewedCards.length > 0) {
      setShowRemainingModal(true);
    } else {
      onComplete();
    }
  }, [scryState.viewedCards.length, onComplete]);

  // Handle confirm with remaining cards action
  const handleConfirmWithRemaining = useCallback(() => {
    onComplete(remainingAction);
    setShowRemainingModal(false);
  }, [onComplete, remainingAction]);

  return (
    <>
    {/* Overlay for bottom area (hand visible but dimmed and non-interactive) */}
    <div className="fixed inset-x-0 top-auto bottom-0 h-44 bg-black/50 z-[51]" />
    <div className="fixed inset-x-0 top-0 bottom-44 bg-black/50 flex items-start justify-center z-50 p-0 md:p-4">
      <div className={`bg-gray-900 p-4 md:p-6 md:rounded-xl w-full h-full overflow-y-auto border-0 md:border-2 ${
        isRevealed ? 'md:border-amber-500' : 'md:border-gray-700'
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
            {/* Button to dig deeper (add one more card) */}
            {!readOnly && onDigDeeper && canDigDeeper && (
              <DuelActionButton
                onClick={() => onDigDeeper()}
                icon={<Plus className="w-4 h-4" />}
                label={t.duel.scry.digDeeper || '+1 Card'}
                color="purple"
                size="md"
              />
            )}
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

        {/* Action bar - always visible with grouped actions */}
        {!readOnly && (
          <div className="mb-4">
            {/* Card name or fallback */}
            <div className="text-center mb-3">
              {selectedCard ? (
                <span className="text-amber-400 font-medium">{getCardName(selectedCard, language)}</span>
              ) : (
                <span className="text-gray-500">{t.duel.scry.selectCardHint || 'Click a card to select it'}</span>
              )}
            </div>

            {/* Grouped action buttons - 2x2 grid */}
            <div className="flex justify-center">
            <div className="inline-grid grid-cols-2 md:grid-cols-4 gap-2">
              {/* HAND group */}
              <div className="bg-gray-900/50 rounded-lg p-2">
                <div className="text-xs text-gray-500 uppercase tracking-wide mb-2 px-1">{t.duel.scry.groupHand || 'Hand'}</div>
                <div className="flex flex-col gap-1">
                  <DroppableButtonWrapper
                    enabled={enableDragDrop}
                    onDrop={(card) => onMoveCard(card, 'hand', false)}
                  >
                    <DuelActionButton
                      onClick={() => handleMoveToZone('hand')}
                      icon={<Hand className="w-4 h-4" />}
                      label={t.duel.scry.hand}
                      color="blue"
                      size="md"
                      shortcut={getShortcutDisplay('scryModalToHand')}
                      disabled={!buttonsActive}
                    />
                  </DroppableButtonWrapper>
                  <DroppableButtonWrapper
                    enabled={enableDragDrop}
                    onDrop={(card) => onMoveCard(card, 'hand', true)}
                  >
                    <DuelActionButton
                      onClick={() => handleMoveToZone('hand', true)}
                      icon={
                        <span className="relative">
                          <Hand className="w-4 h-4" />
                          <Eye className="w-2.5 h-2.5 absolute -right-1 -bottom-1" />
                        </span>
                      }
                      label={t.duel.scry.toHandRevealed || 'Revealed'}
                      color="amber"
                      size="md"
                      disabled={!buttonsActive}
                    />
                  </DroppableButtonWrapper>
                </div>
              </div>

              {/* DECK group */}
              <div className="bg-gray-900/50 rounded-lg p-2">
                <div className="text-xs text-gray-500 uppercase tracking-wide mb-2 px-1">{t.duel.scry.groupDeck || 'Deck'}</div>
                <div className="flex flex-col gap-1">
                  <DroppableButtonWrapper
                    enabled={enableDragDrop}
                    onDrop={(card) => onMoveCard(card, 'top')}
                  >
                    <DuelActionButton
                      onClick={() => handleMoveToZone('top')}
                      icon={<ArrowUp className="w-4 h-4" />}
                      label={t.duel.scry.top}
                      color="purple"
                      size="md"
                      shortcut={getShortcutDisplay('scryModalToTop')}
                      disabled={!buttonsActive}
                    />
                  </DroppableButtonWrapper>
                  <DroppableButtonWrapper
                    enabled={enableDragDrop}
                    onDrop={(card) => onMoveCard(card, 'bottom')}
                  >
                    <DuelActionButton
                      onClick={() => handleMoveToZone('bottom')}
                      icon={<ArrowDown className="w-4 h-4" />}
                      label={t.duel.scry.bottom}
                      color="purple"
                      size="md"
                      shortcut={getShortcutDisplay('scryModalToBottom')}
                      disabled={!buttonsActive}
                    />
                  </DroppableButtonWrapper>
                </div>
              </div>

              {/* INK group */}
              <div className="bg-gray-900/50 rounded-lg p-2">
                <div className="text-xs text-gray-500 uppercase tracking-wide mb-2 px-1">{t.duel.scry.groupInk || 'Ink'}</div>
                <div className="flex flex-col gap-1">
                  <DroppableButtonWrapper
                    enabled={enableDragDrop}
                    onDrop={(card) => onMoveCard(card, 'ink', true)}
                  >
                    <DuelActionButton
                      onClick={() => handleMoveToZone('ink', true)}
                      icon={<Droplet className="w-4 h-4" />}
                      label={t.duel.scry.ink}
                      color="cyan"
                      size="md"
                      shortcut={getShortcutDisplay('scryModalToInk')}
                      disabled={!buttonsActive}
                    />
                  </DroppableButtonWrapper>
                  <DroppableButtonWrapper
                    enabled={enableDragDrop}
                    onDrop={(card) => onMoveCard(card, 'ink', false)}
                  >
                    <DuelActionButton
                      onClick={() => handleMoveToZone('ink')}
                      icon={
                        <span className="relative">
                          <Droplet className="w-4 h-4" />
                          <EyeOff className="w-2.5 h-2.5 absolute -right-1 -bottom-1 text-orange-400" />
                        </span>
                      }
                      label={t.duel.scry.toInkHidden || 'Hidden'}
                      color="orange"
                      size="md"
                      disabled={!buttonsActive}
                    />
                  </DroppableButtonWrapper>
                </div>
              </div>

              {/* OTHER group */}
              <div className="bg-gray-900/50 rounded-lg p-2">
                <div className="text-xs text-gray-500 uppercase tracking-wide mb-2 px-1">{t.duel.scry.groupOther || 'Other'}</div>
                <div className="flex flex-col gap-1">
                  <DroppableButtonWrapper
                    enabled={enableDragDrop}
                    onDrop={(card) => onMoveCard(card, 'discard')}
                  >
                    <DuelActionButton
                      onClick={() => handleMoveToZone('discard')}
                      icon={<Trash className="w-4 h-4" />}
                      label={t.duel.scry.discard}
                      color="red"
                      size="md"
                      shortcut={getShortcutDisplay('scryModalToDiscard')}
                      disabled={!buttonsActive}
                    />
                  </DroppableButtonWrapper>
                  {onRevealCard && !isScryRevealed && (
                    <DuelActionButton
                      onClick={handleRevealCard}
                      icon={<Eye className="w-4 h-4" />}
                      label={t.duel.scry.revealCard || 'Reveal'}
                      color="amber"
                      size="md"
                      shortcut={getShortcutDisplay('scryModalReveal')}
                      disabled={!buttonsActive}
                    />
                  )}
                </div>
              </div>
            </div>
            </div>
          </div>
        )}

        {/* Zones grid - reorganized */}
        <div className="space-y-3 mb-6">
          {/* Viewing zone (source) */}
          <div className="bg-gray-900/50 rounded-lg p-2">
            <Zone
              title={t.duel.scry.viewing}
              icon={Eye}
              cards={scryState.viewedCards}
              color="border-purple-700"
              zoneType="viewed"
              onCardClick={(card) => handleCardClick(card, 'viewed')}
              onDropCard={(card) => {
                const cardReset = { ...card, isRevealed: false };
                onMoveCard(cardReset, 'viewed', false);
                setSelectedCard(null);
              }}
              dropHereText={t.duel.scry.dropHere}
              selectedCardId={selectedCard?.instanceId}
              enableDragDrop={enableDragDrop}
              isTouchDevice={isTouchDevice}
              onLongPress={handleLongPressZoom}
              onDragStateChange={setIsDragging}
            />
          </div>

          {/* Destination zones - 2x2 grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Hand group */}
            <div className="bg-gray-900/50 rounded-lg p-2">
              <div className="text-xs text-gray-500 uppercase tracking-wide mb-2 px-1">{t.duel.scry.groupHand || 'Hand'}</div>
              <div className="grid grid-cols-2 gap-2">
                <Zone
                  title={t.duel.scry.hand}
                  icon={Hand}
                  cards={scryState.toHand.filter(c => !c.isRevealed)}
                  color="border-blue-700"
                  zoneType="hand"
                  subZone="default"
                  onCardClick={(card) => handleCardClick(card, 'hand')}
                  onDropCard={(card) => {
                    const cardWithRevealed = { ...card, isRevealed: false };
                    onMoveCard(cardWithRevealed, 'hand', false);
                    setSelectedCard(null);
                  }}
                  dropHereText={t.duel.scry.dropHere}
                  shortcut={!readOnly ? getShortcutDisplay('scryModalToHand') : undefined}
                  selectedCardId={selectedCard?.instanceId}
                  enableDragDrop={enableDragDrop}
                  isTouchDevice={isTouchDevice}
                  onLongPress={handleLongPressZoom}
                  onDragStateChange={setIsDragging}
                />
                <Zone
                  title={t.duel.scry.toHandRevealed || 'Revealed'}
                  icon={Eye}
                  cards={scryState.toHand.filter(c => c.isRevealed)}
                  color="border-amber-700"
                  zoneType="hand"
                  subZone="revealed"
                  onCardClick={(card) => handleCardClick(card, 'hand')}
                  onDropCard={(card) => {
                    const cardWithRevealed = { ...card, isRevealed: true };
                    onMoveCard(cardWithRevealed, 'hand', true);
                    setSelectedCard(null);
                  }}
                  dropHereText={t.duel.scry.dropHere}
                  selectedCardId={selectedCard?.instanceId}
                  enableDragDrop={enableDragDrop}
                  isTouchDevice={isTouchDevice}
                  onLongPress={handleLongPressZoom}
                  onDragStateChange={setIsDragging}
                />
              </div>
            </div>

            {/* Deck group */}
            <div className="bg-gray-900/50 rounded-lg p-2">
              <div className="text-xs text-gray-500 uppercase tracking-wide mb-2 px-1">{t.duel.scry.groupDeck || 'Deck'}</div>
              <div className="grid grid-cols-2 gap-2">
                <Zone
                  title={t.duel.scry.top}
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
                  onDragStateChange={setIsDragging}
                />
                <Zone
                  title={t.duel.scry.bottom}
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
                  onDragStateChange={setIsDragging}
                />
              </div>
            </div>

            {/* Ink group */}
            <div className="bg-gray-900/50 rounded-lg p-2">
              <div className="text-xs text-gray-500 uppercase tracking-wide mb-2 px-1">{t.duel.scry.groupInk || 'Ink'}</div>
              <div className="grid grid-cols-2 gap-2">
                <Zone
                  title={t.duel.scry.ink}
                  icon={Droplet}
                  cards={scryState.toInk.filter(c => c.isRevealed !== false)}
                  color="border-cyan-700"
                  zoneType="ink"
                  subZone="revealed"
                  onCardClick={(card) => handleCardClick(card, 'ink')}
                  onDropCard={(card) => {
                    const cardWithRevealed = { ...card, isRevealed: true };
                    onMoveCard(cardWithRevealed, 'ink', true);
                    setSelectedCard(null);
                  }}
                  dropHereText={t.duel.scry.dropHere}
                  shortcut={!readOnly ? getShortcutDisplay('scryModalToInk') : undefined}
                  selectedCardId={selectedCard?.instanceId}
                  enableDragDrop={enableDragDrop}
                  isTouchDevice={isTouchDevice}
                  onLongPress={handleLongPressZoom}
                  onDragStateChange={setIsDragging}
                />
                <Zone
                  title={t.duel.scry.toInkHidden || 'Hidden'}
                  icon={EyeOff}
                  cards={scryState.toInk.filter(c => c.isRevealed === false)}
                  color="border-orange-700"
                  zoneType="ink"
                  subZone="hidden"
                  onCardClick={(card) => handleCardClick(card, 'ink')}
                  onDropCard={(card) => {
                    const cardWithRevealed = { ...card, isRevealed: false };
                    onMoveCard(cardWithRevealed, 'ink', false);
                    setSelectedCard(null);
                  }}
                  dropHereText={t.duel.scry.dropHere}
                  selectedCardId={selectedCard?.instanceId}
                  enableDragDrop={enableDragDrop}
                  isTouchDevice={isTouchDevice}
                  onLongPress={handleLongPressZoom}
                  onDragStateChange={setIsDragging}
                />
              </div>
            </div>

            {/* Other group (Discard) */}
            <div className="bg-gray-900/50 rounded-lg p-2">
              <div className="text-xs text-gray-500 uppercase tracking-wide mb-2 px-1">{t.duel.scry.groupOther || 'Other'}</div>
              <Zone
                title={t.duel.scry.discard}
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
                onDragStateChange={setIsDragging}
              />
            </div>
          </div>
        </div>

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
                onClick={handleConfirmClick}
                className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center gap-2"
              >
                <Check className="w-4 h-4" />
                {t.duel.scry.confirm}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Remaining cards modal */}
      {showRemainingModal && createPortal(
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[10001]">
          <div className="bg-gray-800 rounded-xl p-6 max-w-md w-full mx-4 border border-gray-600">
            <h3 className="text-lg font-bold text-white mb-2">
              {(t.duel.scry.remainingCardsTitle || '{{count}} card(s) remaining').replace('{{count}}', String(scryState.viewedCards.length))}
            </h3>
            <p className="text-gray-400 mb-4">
              {t.duel.scry.remainingCardsQuestion || 'What to do with remaining cards?'}
            </p>

            <div className="space-y-2 mb-6">
              <label className="flex items-center gap-3 p-3 bg-gray-700/50 rounded-lg cursor-pointer hover:bg-gray-700 transition-colors">
                <input
                  type="radio"
                  name="remainingAction"
                  value="top"
                  checked={remainingAction === 'top'}
                  onChange={() => setRemainingAction('top')}
                  className="w-4 h-4 text-purple-600"
                />
                <ArrowUp className="w-4 h-4 text-purple-400" />
                <span className="text-white">{t.duel.scry.remainingToTop || 'Put on top of deck'}</span>
              </label>
              <label className="flex items-center gap-3 p-3 bg-gray-700/50 rounded-lg cursor-pointer hover:bg-gray-700 transition-colors">
                <input
                  type="radio"
                  name="remainingAction"
                  value="shuffle"
                  checked={remainingAction === 'shuffle'}
                  onChange={() => setRemainingAction('shuffle')}
                  className="w-4 h-4 text-purple-600"
                />
                <Shuffle className="w-4 h-4 text-purple-400" />
                <span className="text-white">{t.duel.scry.remainingShuffle || 'Shuffle into deck'}</span>
              </label>
              <label className="flex items-center gap-3 p-3 bg-gray-700/50 rounded-lg cursor-pointer hover:bg-gray-700 transition-colors">
                <input
                  type="radio"
                  name="remainingAction"
                  value="bottom"
                  checked={remainingAction === 'bottom'}
                  onChange={() => setRemainingAction('bottom')}
                  className="w-4 h-4 text-purple-600"
                />
                <ArrowDown className="w-4 h-4 text-purple-400" />
                <span className="text-white">{t.duel.scry.remainingToBottom || 'Put on bottom of deck'}</span>
              </label>
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowRemainingModal(false)}
                className="px-4 py-2 border border-gray-600 text-gray-300 rounded-lg hover:bg-gray-700"
              >
                {t.duel.scry.cancel}
              </button>
              <button
                onClick={handleConfirmWithRemaining}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center gap-2"
              >
                <Check className="w-4 h-4" />
                {t.duel.scry.confirm}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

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
    </>
  );
}
