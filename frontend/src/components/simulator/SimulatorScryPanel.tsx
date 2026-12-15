import { useState, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUp,
  ArrowDown,
  Hand,
  Droplet,
  Trash,
  Eye,
  Check,
  X,
  GripVertical,
  Monitor,
  Shuffle,
  Plus,
} from 'lucide-react';
import type { CardInGame, ScryState, ScryDestination } from '@/types/simulator.types';
import { useLanguage } from '@/i18n/LanguageContext';

type ZoneType = ScryDestination;

interface SimulatorScryPanelProps {
  scryState: ScryState;
  onComplete: () => void;
  onCancel: () => void;
  onMoveCard?: (card: CardInGame, destination: ScryDestination) => void;
  onReorderZone?: (zone: 'top' | 'bottom', cards: CardInGame[]) => void;
  onDigDeeper?: (count: number) => void;
  deckCount?: number;
  onMinimize?: () => void;
}

// ─── Zone Component ────────────────────────────────────────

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
  selectedCardId?: string;
  enableDragDrop?: boolean;
  isTouchDevice?: boolean;
  onLongPress?: (card: CardInGame) => void;
  onDragStateChange?: (isDragging: boolean) => void;
}

function Zone({
  title,
  icon: Icon,
  cards,
  color,
  zoneType,
  onCardClick,
  allowReorder,
  onReorder,
  onDropCard,
  dropHereText,
  hint,
  selectedCardId,
  enableDragDrop,
  isTouchDevice,
  onLongPress,
  onDragStateChange,
}: ZoneProps) {
  const { language } = useLanguage();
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

  const handleReorderDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData(
      'text/plain',
      JSON.stringify({ card: cards[index], sourceZone: zoneType, isReorder: true })
    );
  };

  const handleCrossZoneDragStart = (e: React.DragEvent, card: CardInGame) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData(
      'text/plain',
      JSON.stringify({ card, sourceZone: zoneType, isReorder: false })
    );
    onDragStateChange?.(true);
  };

  const handleDragOver = (e: React.DragEvent, index?: number) => {
    e.preventDefault();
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
    if (enableDragDrop) setIsDragOver(true);
  };

  const handleZoneDragLeave = (e: React.DragEvent) => {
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
      const { card, sourceZone, isReorder } = data as {
        card: CardInGame;
        sourceZone: ZoneType;
        isReorder: boolean;
      };
      if (isReorder && sourceZone === zoneType) return;
      if (sourceZone === zoneType) return;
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
        <span className="text-xs text-gray-500">({cards.length})</span>
      </div>
      {hint && <div className="text-xs text-gray-500 mb-2">{hint}</div>}
      <div className="flex flex-wrap gap-2 min-h-[90px] items-start">
        {cards.map((card, index) => {
          const translation = card.card.translations.find((tr) => tr.language === language);
          const imageUrl = translation?.imageUrl || card.card.imageUrl;
          const cardName = translation?.fullName || card.card.translations[0]?.fullName;

          return (
            <div
              key={card.instanceId}
              draggable={isDraggable}
              onDragStart={(e) => {
                if (allowReorder) handleReorderDragStart(e, index);
                else if (enableDragDrop) handleCrossZoneDragStart(e, card);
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
              <img
                src={imageUrl}
                alt={cardName}
                className="w-16 sm:w-20 md:w-24 h-auto rounded-lg shadow-lg"
                draggable={false}
              />
            </div>
          );
        })}
        {cards.length === 0 && (
          <div
            className={`flex-1 flex items-center justify-center text-xs ${
              isDragOver ? 'text-white' : 'text-gray-600'
            }`}
          >
            {dropHereText}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Droppable Button Wrapper ──────────────────────────────

function DroppableButtonWrapper({
  children,
  onDrop,
  enabled,
}: {
  children: React.ReactNode;
  onDrop: (card: CardInGame) => void;
  enabled: boolean;
}) {
  const [isDragOver, setIsDragOver] = useState(false);

  return (
    <div
      onDragOver={(e) => {
        if (!enabled) return;
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        if (!enabled) return;
        try {
          const data = JSON.parse(e.dataTransfer.getData('text/plain'));
          onDrop(data.card);
        } catch {
          // Invalid drag data
        }
      }}
      className={`transition-transform ${isDragOver ? 'scale-110' : ''}`}
    >
      {children}
    </div>
  );
}

// ─── Action Button ─────────────────────────────────────────

function ScryActionButton({
  onClick,
  icon,
  label,
  color,
  disabled,
  compact,
}: {
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  color: string;
  disabled?: boolean;
  /** Icon only on phones */
  compact?: boolean;
}) {
  const colorMap: Record<string, string> = {
    blue: 'border-blue-500/50 text-blue-400 hover:bg-blue-500/20',
    purple: 'border-purple-500/50 text-purple-400 hover:bg-purple-500/20',
    cyan: 'border-cyan-500/50 text-cyan-400 hover:bg-cyan-500/20',
    red: 'border-red-500/50 text-red-400 hover:bg-red-500/20',
    amber: 'border-amber-500/50 text-amber-400 hover:bg-amber-500/20',
    gray: 'border-gray-500/50 text-gray-400 hover:bg-gray-500/20',
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={label}
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-sm font-medium transition-all ${
        disabled
          ? 'opacity-40 cursor-not-allowed border-gray-700 text-gray-600'
          : `${colorMap[color] || colorMap.gray} hover:scale-105`
      }`}
    >
      {icon}
      <span className={compact ? 'hidden sm:inline text-xs' : 'text-xs'}>{label}</span>
    </button>
  );
}

// ─── Main Panel ────────────────────────────────────────────

export function SimulatorScryPanel({
  scryState,
  onComplete,
  onCancel,
  onMoveCard,
  onReorderZone,
  onDigDeeper,
  deckCount = 0,
  onMinimize,
}: SimulatorScryPanelProps) {
  const { t, language } = useLanguage();
  const [selectedCard, setSelectedCard] = useState<CardInGame | null>(null);
  const [zoomCard, setZoomCard] = useState<CardInGame | null>(null);
  const [showRemainingModal, setShowRemainingModal] = useState(false);
  const [remainingAction, setRemainingAction] = useState<'top' | 'bottom' | 'shuffle'>('top');
  const [isDragging, setIsDragging] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);

  const isTouchDevice =
    typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
  const enableDragDrop = !isTouchDevice;
  const buttonsActive = !!selectedCard || isDragging;

  const { viewedCards, toHand, toTop, toBottom, toInk, toDiscard } = scryState;
  const totalCards =
    viewedCards.length + toHand.length + toTop.length + toBottom.length + toInk.length + toDiscard.length;

  const handleLongPressZoom = useCallback((card: CardInGame) => {
    setZoomCard(card);
  }, []);

  const handleDropCard = useCallback(
    (card: CardInGame, destination: ZoneType) => {
      onMoveCard?.(card, destination);
      setSelectedCard(null);
    },
    [onMoveCard]
  );

  const handleCardClick = (card: CardInGame) => {
    if (selectedCard?.instanceId === card.instanceId) {
      setSelectedCard(null);
    } else {
      setSelectedCard(card);
    }
  };

  const handleMoveToZone = useCallback(
    (destination: ScryDestination) => {
      if (selectedCard) {
        onMoveCard?.(selectedCard, destination);
        setSelectedCard(null);
      }
    },
    [selectedCard, onMoveCard]
  );

  const handleConfirmClick = useCallback(() => {
    if (viewedCards.length > 0) {
      setShowRemainingModal(true);
    } else {
      onComplete();
    }
  }, [viewedCards.length, onComplete]);

  const handleConfirmWithRemaining = useCallback(() => {
    // Move remaining viewed cards based on chosen action
    if (viewedCards.length > 0 && onMoveCard) {
      for (const card of viewedCards) {
        if (remainingAction === 'top') onMoveCard(card, 'top');
        else if (remainingAction === 'bottom') onMoveCard(card, 'bottom');
        else onMoveCard(card, 'top'); // shuffle handled by complete
      }
    }
    setShowRemainingModal(false);
    // Small delay to let moves process
    setTimeout(() => onComplete(), 50);
  }, [viewedCards, remainingAction, onMoveCard, onComplete]);

  const getCardName = (card: CardInGame) => {
    const translation = card.card.translations.find((tr) => tr.language === language);
    return translation?.fullName || card.card.translations[0]?.fullName || '';
  };

  const dropHereText = isTouchDevice
    ? t.simulator?.scryClickHere || 'Tap to sort'
    : t.simulator?.scryDropHere || 'Drop cards here';

  // Minimized badge
  if (isMinimized) {
    return (
      <div className="fixed top-14 md:top-4 right-4 z-50">
        <button
          onClick={() => setIsMinimized(false)}
          className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg shadow-lg flex items-center gap-2 transition-colors"
        >
          <Eye className="w-4 h-4" />
          <span className="text-sm font-medium">{t.simulator?.scry || 'Scry'}</span>
          <span className="bg-white/20 text-xs px-1.5 py-0.5 rounded">{totalCards}</span>
        </button>
      </div>
    );
  }

  return (
    <>
      {/* Bottom overlay (hand dimmed) */}
      <div className="hidden md:block fixed inset-x-0 top-auto bottom-0 h-44 bg-black/50 z-[51]" />

      {/* Main overlay */}
      <div className="fixed inset-x-0 top-0 bottom-0 md:bottom-44 bg-black/50 flex items-start justify-center z-50 p-0 md:p-4">
        <div className="bg-gray-900 p-3 md:p-6 md:rounded-xl w-full h-full overflow-y-auto border-0 md:border-2 md:border-gray-700">
          {/* Header */}
          <div className="flex items-center justify-between gap-2 mb-3 md:mb-4">
            <div className="flex items-center gap-2 md:gap-3 min-w-0">
              <Eye className="w-5 h-5 md:w-6 md:h-6 text-purple-400 flex-shrink-0" />
              <h2 className="text-base md:text-xl font-bold text-white truncate">
                {(t.simulator?.scryTitle || 'Look at cards from deck')}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              {/* Dig deeper */}
              {onDigDeeper && deckCount > 0 && (
                <ScryActionButton
                  onClick={() => onDigDeeper(1)}
                  icon={<Plus className="w-4 h-4" />}
                  label={`${t.simulator?.digDeeper || 'Dig deeper'} (+1)`}
                  color="purple"
                  compact
                />
              )}
              {/* Minimize */}
              {(onMinimize || true) && (
                <ScryActionButton
                  onClick={() => setIsMinimized(true)}
                  icon={<Monitor className="w-4 h-4" />}
                  label={t.simulator?.minimize || 'Minimize'}
                  color="gray"
                  compact
                />
              )}
              <button onClick={onCancel} className="p-2 text-gray-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Action bar */}
          <div className="mb-4">
            <div className="text-center mb-3">
              {selectedCard ? (
                <span className="text-amber-400 font-medium">{getCardName(selectedCard)}</span>
              ) : (
                <span className="text-gray-500">
                  {isTouchDevice
                    ? t.simulator?.scryInstructionMobile || 'Tap a card to choose its destination'
                    : t.simulator?.scryInstruction || 'Drag cards to their destination'}
                </span>
              )}
            </div>

            {/* 2x2 grid of action groups */}
            <div className="flex justify-center">
              <div className="inline-grid grid-cols-2 md:grid-cols-4 gap-2">
                {/* HAND group */}
                <div className="bg-gray-900/50 rounded-lg p-2">
                  <div className="text-xs text-gray-500 uppercase tracking-wide mb-2 px-1">
                    {t.simulator?.scryToHand || 'Hand'}
                  </div>
                  <DroppableButtonWrapper
                    enabled={enableDragDrop}
                    onDrop={(card) => onMoveCard?.(card, 'hand')}
                  >
                    <ScryActionButton
                      onClick={() => handleMoveToZone('hand')}
                      icon={<Hand className="w-4 h-4" />}
                      label={t.simulator?.scryToHand || 'Hand'}
                      color="blue"
                      disabled={!buttonsActive}
                    />
                  </DroppableButtonWrapper>
                </div>

                {/* DECK group */}
                <div className="bg-gray-900/50 rounded-lg p-2">
                  <div className="text-xs text-gray-500 uppercase tracking-wide mb-2 px-1">
                    {t.simulator?.deck || 'Deck'}
                  </div>
                  <div className="flex flex-col gap-1">
                    <DroppableButtonWrapper
                      enabled={enableDragDrop}
                      onDrop={(card) => onMoveCard?.(card, 'top')}
                    >
                      <ScryActionButton
                        onClick={() => handleMoveToZone('top')}
                        icon={<ArrowUp className="w-4 h-4" />}
                        label={t.simulator?.scryToTop || 'Top'}
                        color="purple"
                        disabled={!buttonsActive}
                      />
                    </DroppableButtonWrapper>
                    <DroppableButtonWrapper
                      enabled={enableDragDrop}
                      onDrop={(card) => onMoveCard?.(card, 'bottom')}
                    >
                      <ScryActionButton
                        onClick={() => handleMoveToZone('bottom')}
                        icon={<ArrowDown className="w-4 h-4" />}
                        label={t.simulator?.scryToBottom || 'Bottom'}
                        color="purple"
                        disabled={!buttonsActive}
                      />
                    </DroppableButtonWrapper>
                  </div>
                </div>

                {/* INK group */}
                <div className="bg-gray-900/50 rounded-lg p-2">
                  <div className="text-xs text-gray-500 uppercase tracking-wide mb-2 px-1">
                    {t.simulator?.scryToInk || 'Ink'}
                  </div>
                  <DroppableButtonWrapper
                    enabled={enableDragDrop}
                    onDrop={(card) => onMoveCard?.(card, 'ink')}
                  >
                    <ScryActionButton
                      onClick={() => handleMoveToZone('ink')}
                      icon={<Droplet className="w-4 h-4" />}
                      label={t.simulator?.scryToInk || 'Ink'}
                      color="cyan"
                      disabled={!buttonsActive}
                    />
                  </DroppableButtonWrapper>
                </div>

                {/* OTHER group */}
                <div className="bg-gray-900/50 rounded-lg p-2">
                  <div className="text-xs text-gray-500 uppercase tracking-wide mb-2 px-1">
                    {t.simulator?.scryToDiscard || 'Discard'}
                  </div>
                  <DroppableButtonWrapper
                    enabled={enableDragDrop}
                    onDrop={(card) => onMoveCard?.(card, 'discard')}
                  >
                    <ScryActionButton
                      onClick={() => handleMoveToZone('discard')}
                      icon={<Trash className="w-4 h-4" />}
                      label={t.simulator?.scryToDiscard || 'Discard'}
                      color="red"
                      disabled={!buttonsActive}
                    />
                  </DroppableButtonWrapper>
                </div>
              </div>
            </div>
          </div>

          {/* Zones grid */}
          <div className="space-y-3 mb-6">
            {/* Viewing zone (source) */}
            <div className="bg-gray-900/50 rounded-lg p-2">
              <Zone
                title={t.simulator?.scryViewedCards || 'Cards to sort'}
                icon={Eye}
                cards={viewedCards}
                color="border-purple-700"
                zoneType="viewed"
                onCardClick={handleCardClick}
                onDropCard={(card) => {
                  onMoveCard?.(card, 'viewed');
                  setSelectedCard(null);
                }}
                dropHereText={dropHereText}
                selectedCardId={selectedCard?.instanceId}
                enableDragDrop={enableDragDrop}
                isTouchDevice={isTouchDevice}
                onLongPress={handleLongPressZoom}
                onDragStateChange={setIsDragging}
              />
            </div>

            {/* Destination zones - 2x2 grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Hand */}
              <div className="bg-gray-900/50 rounded-lg p-2">
                <Zone
                  title={t.simulator?.scryToHand || 'Hand'}
                  icon={Hand}
                  cards={toHand}
                  color="border-blue-700"
                  zoneType="hand"
                  onCardClick={handleCardClick}
                  onDropCard={(card) => handleDropCard(card, 'hand')}
                  dropHereText={dropHereText}
                  selectedCardId={selectedCard?.instanceId}
                  enableDragDrop={enableDragDrop}
                  isTouchDevice={isTouchDevice}
                  onLongPress={handleLongPressZoom}
                  onDragStateChange={setIsDragging}
                />
              </div>

              {/* Deck group (Top + Bottom) */}
              <div className="bg-gray-900/50 rounded-lg p-2">
                <div className="text-xs text-gray-500 uppercase tracking-wide mb-2 px-1">
                  {t.simulator?.deck || 'Deck'}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Zone
                    title={t.simulator?.scryToTop || 'Top'}
                    icon={ArrowUp}
                    cards={toTop}
                    color="border-purple-700"
                    zoneType="top"
                    onCardClick={handleCardClick}
                    onDropCard={(card) => handleDropCard(card, 'top')}
                    allowReorder
                    onReorder={(cards) => onReorderZone?.('top', cards)}
                    dropHereText={dropHereText}
                    hint={t.simulator?.scryTopHint || 'Return to top (1st = top)'}
                    selectedCardId={selectedCard?.instanceId}
                    enableDragDrop={enableDragDrop}
                    isTouchDevice={isTouchDevice}
                    onLongPress={handleLongPressZoom}
                    onDragStateChange={setIsDragging}
                  />
                  <Zone
                    title={t.simulator?.scryToBottom || 'Bottom'}
                    icon={ArrowDown}
                    cards={toBottom}
                    color="border-purple-700"
                    zoneType="bottom"
                    onCardClick={handleCardClick}
                    onDropCard={(card) => handleDropCard(card, 'bottom')}
                    allowReorder
                    onReorder={(cards) => onReorderZone?.('bottom', cards)}
                    dropHereText={dropHereText}
                    hint={t.simulator?.scryBottomHint || 'Return to bottom (1st = bottom)'}
                    selectedCardId={selectedCard?.instanceId}
                    enableDragDrop={enableDragDrop}
                    isTouchDevice={isTouchDevice}
                    onLongPress={handleLongPressZoom}
                    onDragStateChange={setIsDragging}
                  />
                </div>
              </div>

              {/* Ink */}
              <div className="bg-gray-900/50 rounded-lg p-2">
                <Zone
                  title={t.simulator?.scryToInk || 'Ink'}
                  icon={Droplet}
                  cards={toInk}
                  color="border-cyan-700"
                  zoneType="ink"
                  onCardClick={handleCardClick}
                  onDropCard={(card) => handleDropCard(card, 'ink')}
                  dropHereText={dropHereText}
                  selectedCardId={selectedCard?.instanceId}
                  enableDragDrop={enableDragDrop}
                  isTouchDevice={isTouchDevice}
                  onLongPress={handleLongPressZoom}
                  onDragStateChange={setIsDragging}
                />
              </div>

              {/* Discard */}
              <div className="bg-gray-900/50 rounded-lg p-2">
                <Zone
                  title={t.simulator?.scryToDiscard || 'Discard'}
                  icon={Trash}
                  cards={toDiscard}
                  color="border-red-700"
                  zoneType="discard"
                  onCardClick={handleCardClick}
                  onDropCard={(card) => handleDropCard(card, 'discard')}
                  dropHereText={dropHereText}
                  selectedCardId={selectedCard?.instanceId}
                  enableDragDrop={enableDragDrop}
                  isTouchDevice={isTouchDevice}
                  onLongPress={handleLongPressZoom}
                  onDragStateChange={setIsDragging}
                />
              </div>
            </div>
          </div>

          {/* Actions footer */}
          <div className="flex justify-end gap-3 sticky bottom-0 bg-gray-900 py-2">
            <button
              onClick={onCancel}
              className="px-6 py-2 border border-gray-600 text-gray-300 rounded-lg hover:bg-gray-700"
            >
              {t.simulator?.scryCancel || 'Cancel'}
            </button>
            <button
              onClick={handleConfirmClick}
              className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center gap-2"
            >
              <Check className="w-4 h-4" />
              {t.simulator?.scryValidate || 'Confirm'}
            </button>
          </div>
        </div>

        {/* Remaining cards modal */}
        {showRemainingModal &&
          createPortal(
            <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[10001]">
              <div className="bg-gray-800 rounded-xl p-6 max-w-md w-full mx-4 border border-gray-600">
                <h3 className="text-lg font-bold text-white mb-2">
                  {viewedCards.length} {t.simulator?.card || 'card'}(s) remaining
                </h3>
                <p className="text-gray-400 mb-4">
                  What to do with remaining cards?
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
                    <span className="text-white">{t.simulator?.scryToTop || 'Put on top of deck'}</span>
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
                    <span className="text-white">{t.simulator?.deckRandom || 'Shuffle into deck'}</span>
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
                    <span className="text-white">{t.simulator?.scryToBottom || 'Put on bottom of deck'}</span>
                  </label>
                </div>

                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => setShowRemainingModal(false)}
                    className="px-4 py-2 border border-gray-600 text-gray-300 rounded-lg hover:bg-gray-700"
                  >
                    {t.simulator?.scryCancel || 'Cancel'}
                  </button>
                  <button
                    onClick={handleConfirmWithRemaining}
                    className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center gap-2"
                  >
                    <Check className="w-4 h-4" />
                    {t.simulator?.scryValidate || 'Confirm'}
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )}

        {/* Zoom modal for touch devices */}
        {zoomCard &&
          createPortal(
            <div
              className="fixed inset-0 bg-black/80 flex items-center justify-center z-[10000]"
              onClick={() => setZoomCard(null)}
            >
              <img
                src={
                  zoomCard.card.translations.find((tr) => tr.language === language)?.imageUrl ||
                  zoomCard.card.imageUrl
                }
                alt={getCardName(zoomCard)}
                className="max-h-[80vh] max-w-[90vw] object-contain rounded-xl shadow-2xl"
              />
            </div>,
            document.body
          )}
      </div>
    </>
  );
}
