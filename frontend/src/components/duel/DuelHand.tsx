import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import type { CardInGame } from '../../types/duel.types';
import { useLanguage } from '../../i18n/LanguageContext';
import { getLocalizedImageUrl, getCardImageUrl } from '../../utils/cardImageUtils';
import { DuelCard } from './DuelCard';
import {
  Play,
  Droplet,
  Trash,
  Eye,
  Hand,
  ArrowUp,
  ArrowDown,
  Shuffle,
  Minus,
  Plus,
  Search,
} from 'lucide-react';
import type { ShortcutConfig, DuelShortcutAction } from '../../config/duelKeyboardShortcuts';
import { matchesShortcut, formatShortcut } from '../../config/duelKeyboardShortcuts';
import { useDraggable } from '@dnd-kit/core';
import { useIsTouchDevice } from '../../hooks/useInputMethod';
import { ActionButton, ACTION_BUTTON_STYLES } from './DuelHandDragOverlay';
import { DuelDropZoneCompact } from './DuelDropZone';

// Draggable card wrapper - extracted to module level for stable identity
const DraggableHandCard = React.memo(function DraggableHandCard({
  card,
  children,
  onRightClick,
  onDragStart,
}: {
  card: CardInGame;
  children: React.ReactNode;
  onRightClick?: () => void;
  onDragStart?: () => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: card.instanceId,
  });

  useEffect(() => {
    if (isDragging) {
      onDragStart?.();
    }
  }, [isDragging, onDragStart]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button === 2 && onRightClick) {
      onRightClick();
      return;
    }
    listeners?.onPointerDown?.(e as unknown as PointerEvent);
  };

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      style={{ opacity: isDragging ? 0.5 : 1 }}
      onPointerDown={handlePointerDown}
    >
      {children}
    </div>
  );
});

// Individual hand card - extracted to module level for stable identity
const HandCard = React.memo(function HandCard({
  card,
  index,
  cardSize,
  isSelected,
  isFocused,
  isHighlighted,
  isNewlyDrawn,
  isTouchDevice,
  isDraggingFromHand,
  fanStyle,
  onCardClick,
  onZoomCard,
  onHoverPreview,
  onClearHoverPreview,
  onDragStart,
  longPressTimerRef,
  longPressTriggeredRef,
}: {
  card: CardInGame;
  index: number;
  cardSize: 'small' | 'medium' | 'large' | 'xlarge';
  isSelected: boolean;
  isFocused: boolean;
  isHighlighted: boolean;
  isNewlyDrawn: boolean;
  isTouchDevice: boolean;
  isDraggingFromHand: boolean;
  fanStyle: React.CSSProperties;
  onCardClick: (card: CardInGame) => void;
  onZoomCard: (card: CardInGame) => void;
  onHoverPreview: (card: CardInGame, x: number, y: number) => void;
  onClearHoverPreview: () => void;
  onDragStart: () => void;
  longPressTimerRef: React.MutableRefObject<ReturnType<typeof setTimeout> | null>;
  longPressTriggeredRef: React.MutableRefObject<boolean>;
}) {
  const handleCardRightClick = () => {
    onZoomCard(card);
  };

  const handleTouchStart = () => {
    longPressTriggeredRef.current = false;
    longPressTimerRef.current = setTimeout(() => {
      longPressTriggeredRef.current = true;
      handleCardRightClick();
    }, 400);
  };

  const handleTouchEnd = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handleCardClickWithLongPressCheck = () => {
    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      return;
    }
    onCardClick(card);
  };

  const handleMouseEnterCard = (e: React.MouseEvent) => {
    if (!isTouchDevice && !isDraggingFromHand) {
      onHoverPreview(card, e.clientX, e.clientY);
    }
  };

  const handleMouseMoveCard = (e: React.MouseEvent) => {
    if (!isTouchDevice && !isDraggingFromHand) {
      onHoverPreview(card, e.clientX, e.clientY);
    }
  };

  const handleMouseLeaveCard = () => {
    onClearHoverPreview();
  };

  const visualCardContent = (
    <>
      {isHighlighted && (
        <div className="absolute -top-2 left-1/2 -translate-x-1/2 bg-red-500 rounded-full p-1 z-50 animate-pulse">
          <Hand className="w-3 h-3 text-white" />
        </div>
      )}
      {card.isRevealed && (
        <div className="absolute -top-2 right-0 bg-yellow-500 rounded-full p-1 z-50" title="Revealed">
          <Eye className="w-3 h-3 text-white" />
        </div>
      )}
      <div className={`rounded-lg ${
        isSelected ? 'ring-2 ring-cyan-400' :
        isHighlighted ? 'ring-2 ring-red-500 animate-pulse' :
        card.isRevealed ? 'ring-2 ring-yellow-500' :
        isNewlyDrawn ? 'ring-2 ring-green-500' :
        ''
      }`}>
        <DuelCard
          card={card}
          size={cardSize}
          cropped={false}
          hideLore
          isLocation={false}
          zoomIconPosition="left"
          onClick={isTouchDevice ? handleCardClickWithLongPressCheck : () => onCardClick(card)}
        />
      </div>
    </>
  );

  const wrapperContent = (
    <div
      className={`absolute bottom-0 left-0 transition-all duration-200 ease-out cursor-pointer pointer-events-auto ${isTouchDevice ? '' : 'hand-card-visual'}`}
      style={{
        ...fanStyle,
        zIndex: isSelected ? 50 : isFocused ? 49 : isHighlighted ? 40 : isNewlyDrawn ? 45 : index,
      }}
      onClick={(e) => e.stopPropagation()}
      onContextMenu={() => handleCardRightClick()}
      onMouseEnter={isTouchDevice ? undefined : handleMouseEnterCard}
      onMouseMove={isTouchDevice ? undefined : handleMouseMoveCard}
      onMouseLeave={isTouchDevice ? undefined : handleMouseLeaveCard}
      onMouseDown={isTouchDevice ? handleTouchStart : undefined}
      onMouseUp={isTouchDevice ? handleTouchEnd : undefined}
      onTouchStart={isTouchDevice ? handleTouchStart : undefined}
      onTouchEnd={isTouchDevice ? handleTouchEnd : undefined}
      onTouchMove={isTouchDevice ? handleTouchEnd : undefined}
    >
      <div className="hand-card-hover-lift">
        {visualCardContent}
      </div>
    </div>
  );

  if (isTouchDevice) {
    return wrapperContent;
  }

  return (
    <DraggableHandCard
      card={card}
      onRightClick={handleCardRightClick}
      onDragStart={onDragStart}
    >
      {wrapperContent}
    </DraggableHandCard>
  );
});

interface DuelHandProps {
  hand: CardInGame[];
  onPlayCard: (card: CardInGame) => void;
  onInkCard: (card: CardInGame, reveal?: boolean) => void;
  onDiscardCard: (card: CardInGame) => void;
  onRevealCard: (card: CardInGame) => void;
  onRevealFullHand?: () => void;
  onMoveToDeck?: (card: CardInGame, position: 'top' | 'bottom' | 'shuffle') => void;
  chosenByOpponentIndices?: number[];
  newlyDrawnCardId?: string | null;
  sidePanelOpen?: boolean;
  sidePanelWidth?: number;
  sidebarExpanded?: boolean;
  shortcuts?: ShortcutConfig[];
  onCardSelectionChange?: (hasSelection: boolean) => void;
  // Deck & Discard props
  deckCount?: number;
  discardPile?: CardInGame[];
  discardTopCard?: CardInGame;
  onOpenDiscardModal?: () => void;
  showDeckDiscard?: boolean;
  // Deck menu actions
  onDraw?: () => void;
  onInkFromDeck?: () => void;
  onRevealTop?: () => void;
  onStartScry?: (count: number) => void;
  onShuffle?: () => void;
  onSearchDeck?: () => void;
  // Drag state from parent - shows drop zones when true
  isDraggingFromHand?: boolean;
  // Drag state from board - shows drop zones when true
  isDraggingFromBoard?: boolean;
  // Team logo background color (for non-transparent logos)
  teamLogoBackgroundColor?: string | null;
  // Custom playmat URL
  playmatUrl?: string | null;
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
  deckCount,
  discardPile,
  discardTopCard,
  onOpenDiscardModal,
  showDeckDiscard = false,
  onDraw,
  onInkFromDeck,
  onRevealTop,
  onStartScry,
  onShuffle,
  onSearchDeck,
  isDraggingFromHand = false,
  isDraggingFromBoard = false,
  teamLogoBackgroundColor,
  playmatUrl,
}: DuelHandProps) {
  const { t, language } = useLanguage();
  const [selectedCard, setSelectedCard] = useState<CardInGame | null>(null);
  const [highlightedIndices, setHighlightedIndices] = useState<number[]>([]);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);

  // Detect touch device for different interaction modes
  const isTouchDevice = useIsTouchDevice();

  // Set grabbing cursor on body when dragging a card
  useEffect(() => {
    if (isDraggingFromHand) {
      document.body.style.cursor = 'grabbing';
      return () => {
        document.body.style.cursor = '';
      };
    }
  }, [isDraggingFromHand]);

  // Deck menu state
  const [showDeckMenu, setShowDeckMenu] = useState(false);
  const [scryCount, setScryCount] = useState(2);
  const deckMenuRef = useRef<HTMLDivElement>(null);

  // Track last touch to prevent double-fire from touch + synthetic click
  const lastTouchTimeRef = useRef(0);

  // Zoom state (same as DuelCard's internal zoom)
  const [zoomCard, setZoomCard] = useState<{ url: string; isLocation: boolean } | null>(null);
  const [zoomPosition, setZoomPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{ startX: number; startY: number; initialX: number; initialY: number } | null>(null);

  // Hover preview state - shows card preview above cursor
  // Split into URL (causes re-render) and position (ref, no re-render)
  const [showRevealHandConfirm, setShowRevealHandConfirm] = useState(false);
  const [hoverPreviewUrl, setHoverPreviewUrl] = useState<string | null>(null);
  const hoverPositionRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const hoverPreviewRef = useRef<HTMLDivElement>(null);

  // Update hover preview - only re-render when card changes, position updates via ref
  const handleHoverPreview = useCallback((card: CardInGame, x: number, y: number) => {
    if (selectedCard) return;

    // Update position via ref (no re-render)
    hoverPositionRef.current = { x, y };
    if (hoverPreviewRef.current) {
      hoverPreviewRef.current.style.left = `${x}px`;
      hoverPreviewRef.current.style.top = `${y - 20}px`;
    }

    // Only update state if card URL changes (causes re-render only when hovering new card)
    const newUrl = getLocalizedImageUrl(card.card, language);
    setHoverPreviewUrl(prev => prev === newUrl ? prev : newUrl);
  }, [selectedCard, language]);

  const clearHoverPreview = useCallback(() => {
    setHoverPreviewUrl(null);
  }, []);

  const handleZoomCard = useCallback((card: CardInGame) => {
    setZoomCard({
      url: getLocalizedImageUrl(card.card, language),
      isLocation: false,
    });
  }, [language]);

  // Stable drag start handler - clears selection and hover preview
  const handleDragStart = useCallback(() => {
    if (selectedCard) setSelectedCard(null);
    setHoverPreviewUrl(null);
  }, [selectedCard]);

  // Track container width for responsive card sizing (not window width)
  const handContainerRef = useRef<HTMLDivElement>(null);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressTriggeredRef = useRef(false);
  const [containerWidth, setContainerWidth] = useState(1200);

  useEffect(() => {
    const container = handContainerRef.current;
    if (!container) return;

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerWidth(entry.contentRect.width);
      }
    });

    resizeObserver.observe(container);
    // Initial measurement
    setContainerWidth(container.offsetWidth);

    return () => resizeObserver.disconnect();
  }, []);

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
      // Clear highlight after 5 seconds
      const timer = setTimeout(() => {
        setHighlightedIndices([]);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [chosenByOpponentIndices]);

  // Calculate fan transform for each card (responsive to container width)
  const getFanTransform = (index: number, total: number, isActive: boolean, isLocation: boolean = false) => {
    // Position normalized from -1 to 1 (0 at center)
    const normalizedPos = total > 1 ? (index - (total - 1) / 2) / ((total - 1) / 2) : 0;

    // Adjust fan parameters based on container size
    let maxAngle: number;
    let spreadX: number;

    if (containerWidth < 800) {
      // Small container: more rotation to compensate for tight overlap
      maxAngle = Math.min(18, total * 2);
      spreadX = normalizedPos * 6;
    } else if (containerWidth < 1100) {
      // Medium container
      maxAngle = Math.min(15, total * 1.8);
      spreadX = normalizedPos * 12;
    } else {
      // Large container
      maxAngle = Math.min(12, total * 1.5);
      spreadX = normalizedPos * 20;
    }

    // Rotation angle (no rotation for location cards - they are already rotated 90°)
    const rotation = isLocation ? 0 : normalizedPos * maxAngle;

    // Vertical offset (35% hidden by default, lift on selection/focus)
    // Hover lift is handled by CSS :hover on .hand-card-visual
    const translateY = isActive ? 25 : 35; // percentage hidden

    return {
      transform: `translateY(${translateY}%) translateX(${spreadX}px) rotate(${rotation}deg)`,
      transformOrigin: 'center bottom',
    };
  };

  const handleCardClick = (card: CardInGame) => {
    // Close hover preview when clicking
    setHoverPreviewUrl(null);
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
      setFocusedIndex(null);
    }
  };

  const handleInk = (reveal: boolean) => {
    if (selectedCard) {
      onInkCard(selectedCard, reveal);
      setSelectedCard(null);
      setFocusedIndex(null);
    }
  };

  const handleMoveToDeck = (position: 'top' | 'bottom' | 'shuffle') => {
    if (selectedCard && onMoveToDeck) {
      onMoveToDeck(selectedCard, position);
      setSelectedCard(null);
      setFocusedIndex(null);
    }
  };

  const handleDiscard = () => {
    if (selectedCard) {
      onDiscardCard(selectedCard);
      setSelectedCard(null);
      setFocusedIndex(null);
    }
  };

  const handleReveal = () => {
    if (selectedCard) {
      onRevealCard(selectedCard);
      // Keep the action bar open after revealing
    }
  };

  const handleZoom = () => {
    if (zoomCard) {
      setZoomCard(null);
    } else if (selectedCard) {
      // In hand, always display cards vertically (no rotation for Location cards)
      setZoomCard({
        url: getLocalizedImageUrl(selectedCard.card, language),
        isLocation: false,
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
        setFocusedIndex(null);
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

  // Handle click outside to deselect card
  const handleBackdropClick = () => {
    setSelectedCard(null);
    setFocusedIndex(null);
  };

  // Determine card size based on hand count and container width
  const getCardSize = (): 'small' | 'medium' | 'large' | 'xlarge' => {
    const cardCount = hand.length;

    // Small container (< 800px) - sidebar expanded + chat open on small screen
    if (containerWidth < 800) {
      if (cardCount > 12) return 'small';
      if (cardCount > 8) return 'medium';
      return 'large';
    }

    // Medium container (800px - 1100px)
    if (containerWidth < 1100) {
      if (cardCount > 14) return 'small';
      if (cardCount > 10) return 'medium';
      if (cardCount > 7) return 'large';
      return 'xlarge';
    }

    // Large container (>= 1100px)
    if (cardCount > 16) return 'medium';
    if (cardCount > 12) return 'large';
    return 'xlarge';
  };

  // Determine card overlap based on hand count, window width AND card size
  // Card widths: small=80px, medium=112px, large=144px, xlarge=192px
  // Overlap should be less than card width to keep cards visible
  const getCardOverlap = (): string => {
    const cardCount = hand.length;
    const size = getCardSize();

    // Get card width based on size
    const cardWidth = size === 'small' ? 80 : size === 'medium' ? 112 : size === 'large' ? 144 : 192;

    // Calculate overlap as percentage of card width (show 20-40% of each card)
    // More cards = more overlap (less visible per card)
    let overlapPercent: number;

    if (cardCount > 14) {
      overlapPercent = 0.80; // Show 20% of each card
    } else if (cardCount > 11) {
      overlapPercent = 0.75; // Show 25% of each card
    } else if (cardCount > 8) {
      overlapPercent = 0.70; // Show 30% of each card
    } else if (cardCount > 5) {
      overlapPercent = 0.65; // Show 35% of each card
    } else {
      overlapPercent = 0.60; // Show 40% of each card
    }

    const overlap = Math.round(cardWidth * overlapPercent);
    return `-${overlap}px`;
  };

  const cardSize = getCardSize();
  const cardOverlap = getCardOverlap();

  // Main hand content (shared between touch and non-touch)
  const handContent = (
    <>
      {/* Backdrop to capture clicks outside when card is selected */}
      {selectedCard && (
        <div
          className="fixed inset-0 z-30"
          onClick={handleBackdropClick}
        />
      )}

      <div
        className={`fixed bottom-0 flex items-end justify-center z-40 pointer-events-none h-24 ${
          sidebarExpanded ? 'left-44' : 'left-20'
        }`}
        style={{ right: sidePanelOpen ? sidePanelWidth : 0 }}
      >
        {/* Team logo background color behind hand (only when no playmat) */}
        {!playmatUrl && teamLogoBackgroundColor && (
          <div
            className="absolute bottom-0 left-0 right-0 h-40 z-0"
            style={{ backgroundColor: teamLogoBackgroundColor }}
          />
        )}
        {/* Action bar when card is selected - same style as drag & drop */}
        {selectedCard && (
          <div
            className="fixed z-[60] pointer-events-auto flex flex-col items-center gap-3"
            style={{
              left: '50%',
              bottom: '16%',
              transform: 'translateX(-50%)',
            }}
          >
            {/* Action buttons */}
            <div className="flex items-end gap-3">
            {/* Play */}
            <ActionButton
              id="click-play"
              label={t.duel.hand.play}
              icon={<Play className="w-4 h-4" />}
              {...ACTION_BUTTON_STYLES.play}
              shortcut={isTouchDevice ? undefined : (getShortcut('handPlay') ? formatShortcut(getShortcut('handPlay')!.shortcut) : 'P')}
              onClick={handlePlay}
            />

            {/* Ink group - stacked */}
            <div className="flex flex-col gap-1">
              <ActionButton
                id="click-ink-hidden"
                label={t.duel.hand.hidden}
                icon={<Droplet className="w-4 h-4" />}
                {...ACTION_BUTTON_STYLES.inkHidden}
                shortcut={isTouchDevice ? undefined : (getShortcut('handInkHidden') ? formatShortcut(getShortcut('handInkHidden')!.shortcut) : 'H')}
                onClick={() => handleInk(false)}
              />
              <ActionButton
                id="click-ink-revealed"
                label={t.duel.hand.ink}
                icon={<Droplet className="w-4 h-4" />}
                {...ACTION_BUTTON_STYLES.ink}
                shortcut={isTouchDevice ? undefined : (getShortcut('handInkRevealed') ? formatShortcut(getShortcut('handInkRevealed')!.shortcut) : 'I')}
                onClick={() => handleInk(true)}
              />
            </div>

            {/* Reveal */}
            <div className="flex flex-col gap-1">
              {onRevealFullHand && (
                <ActionButton
                  id="click-reveal-all"
                  label={t.duel.hand.revealAll}
                  icon={<Eye className="w-4 h-4" />}
                  {...ACTION_BUTTON_STYLES.reveal}
                  onClick={() => setShowRevealHandConfirm(true)}
                />
              )}
              <ActionButton
                id="click-reveal"
                label={t.duel.hand.revealed}
                icon={<Eye className="w-4 h-4" />}
                {...ACTION_BUTTON_STYLES.reveal}
                shortcut={isTouchDevice ? undefined : (getShortcut('handReveal') ? formatShortcut(getShortcut('handReveal')!.shortcut) : 'R')}
                onClick={handleReveal}
              />
            </div>

            {/* Discard */}
            <ActionButton
              id="click-discard"
              label={t.duel.hand.discard}
              icon={<Trash className="w-4 h-4" />}
              {...ACTION_BUTTON_STYLES.discard}
              shortcut={isTouchDevice ? undefined : (getShortcut('handDiscard') ? formatShortcut(getShortcut('handDiscard')!.shortcut) : 'X')}
              onClick={handleDiscard}
            />

            {/* Deck group - stacked */}
            {onMoveToDeck && (
              <div className="flex flex-col gap-1">
                <ActionButton
                  id="click-deck-top"
                  label={t.duel.hand.top}
                  icon={<ArrowUp className="w-4 h-4" />}
                  {...ACTION_BUTTON_STYLES.deck}
                  onClick={() => handleMoveToDeck('top')}
                />
                <ActionButton
                  id="click-deck-shuffle"
                  label={t.duel.hand.shuffleIn}
                  icon={<Shuffle className="w-4 h-4" />}
                  {...ACTION_BUTTON_STYLES.deck}
                  onClick={() => handleMoveToDeck('shuffle')}
                />
                <ActionButton
                  id="click-deck-bottom"
                  label={t.duel.hand.bottom}
                  icon={<ArrowDown className="w-4 h-4" />}
                  {...ACTION_BUTTON_STYLES.deck}
                  onClick={() => handleMoveToDeck('bottom')}
                />
              </div>
            )}
            </div>
          </div>
        )}

      {/* Container for hand cards and deck/discard */}
      <div className="flex items-end w-full relative h-24">
        {/* Hand cards with fan effect - centered but shifted left when deck/discard shown */}
        <div
          ref={handContainerRef}
          className="flex-1 flex items-end justify-center pointer-events-auto pb-0 relative h-24"
          style={{ paddingRight: showDeckDiscard ? '180px' : '0' }}
          onClick={handleBackdropClick}
        >
          {/* Hand drop zone for board cards */}
          {isDraggingFromBoard && (
            <DuelDropZoneCompact
              id="board-to-hand"
              label={t.duel.playerArea.toHand}
              icon={<Hand className="w-5 h-5" />}
              color="cyan"
              isVisible={true}
              className={`absolute top-0 bottom-0 left-0 !rounded-lg z-50 ${showDeckDiscard ? 'right-[280px]' : 'right-0'}`}
            />
          )}
          {hand.map((card, index) => {
            const isNewlyDrawn = card.instanceId === newlyDrawnCardId;
            const isFocused = focusedIndex === index;
            const isSelected = selectedCard?.instanceId === card.instanceId;
            const isHighlighted = highlightedIndices.includes(index);
            const isActive = isSelected || isFocused || isHighlighted;

            // Fan styles: base for layout placeholder, active for visual card
            const baseFanStyle = getFanTransform(index, hand.length, false, false);
            const activeFanStyle = getFanTransform(index, hand.length, isActive, false);

            return (
              <div
                key={card.instanceId}
                className="relative pointer-events-none"
                style={{
                  marginLeft: index > 0 ? cardOverlap : '0',
                  zIndex: index,
                }}
              >
                {/* Invisible placeholder to maintain layout size */}
                <div
                  className="pointer-events-none opacity-0"
                  style={baseFanStyle}
                >
                  <DuelCard
                    card={card}
                    size={cardSize}
                    cropped={false}
                    hideLore
                    isLocation={false}
                  />
                </div>

                {/* Visual card */}
                <HandCard
                  card={card}
                  index={index}
                  cardSize={cardSize}
                  isSelected={isSelected}
                  isFocused={isFocused}
                  isHighlighted={isHighlighted}
                  isNewlyDrawn={isNewlyDrawn}
                  isTouchDevice={isTouchDevice}
                  isDraggingFromHand={isDraggingFromHand}
                  fanStyle={activeFanStyle}
                  onCardClick={handleCardClick}
                  onZoomCard={handleZoomCard}
                  onHoverPreview={handleHoverPreview}
                  onClearHoverPreview={clearHoverPreview}
                  onDragStart={handleDragStart}
                  longPressTimerRef={longPressTimerRef}
                  longPressTriggeredRef={longPressTriggeredRef}
                />
              </div>
            );
          })}
        </div>

        {/* Deck & Discard - absolute right */}
        {showDeckDiscard && (
          <div
            className="absolute right-4 bottom-4 flex items-end gap-2 pointer-events-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Discard pile with drop zone */}
            <div className="relative">
              <button
                onClick={!isDraggingFromHand ? onOpenDiscardModal : undefined}
                className={`w-28 aspect-[2.5/3.5] bg-gray-800 rounded-lg border-2 border-gray-700 transition-colors relative overflow-hidden flex-shrink-0 ${
                  !isDraggingFromHand ? 'hover:border-purple-500' : ''
                }`}
              >
                {discardTopCard && (
                  <img
                    src={getCardImageUrl(discardTopCard, language)}
                    alt="Top of discard"
                    className="absolute inset-0 w-full h-full object-cover object-top opacity-70 rounded-lg"
                  />
                )}
                <div className="absolute inset-0 flex items-end pb-1 justify-center z-10">
                  <span className="text-lg font-bold text-white bg-black/50 px-1.5 rounded">{discardPile?.length || 0}</span>
                </div>
              </button>
              {/* Discard drop zone overlay - covers entire discard pile */}
              {isDraggingFromHand && (
                <DuelDropZoneCompact
                  id="discard"
                  label={t.duel.hand.discard}
                  icon={<Trash className="w-5 h-5" />}
                  color="red"
                  isVisible={true}
                  className="absolute inset-0 !rounded-lg"
                />
              )}
              {/* Discard drop zone for board cards */}
              {isDraggingFromBoard && (
                <DuelDropZoneCompact
                  id="board-to-discard"
                  label={t.duel.hand.discard}
                  icon={<Trash className="w-5 h-5" />}
                  color="red"
                  isVisible={true}
                  className="absolute inset-0 !rounded-lg"
                />
              )}
            </div>

            {/* Deck with dropdown menu or drop zones */}
            <div className="relative" ref={deckMenuRef}>
              <button
                onClick={!isDraggingFromHand ? () => setShowDeckMenu(!showDeckMenu) : undefined}
                className={`w-28 aspect-[2.5/3.5] bg-gray-800 rounded-lg border-2 border-gray-700 transition-colors relative overflow-hidden flex-shrink-0 ${
                  !isDraggingFromHand ? 'hover:border-purple-500' : ''
                }`}
              >
                <img
                  src="/card-back.png"
                  alt="Deck"
                  className="absolute inset-0 w-full h-full object-cover opacity-80"
                />
                <div className="absolute inset-0 flex items-end pb-1 justify-center z-10">
                  <span className="text-lg font-bold text-white bg-black/50 px-1.5 rounded">{deckCount}</span>
                </div>
              </button>
              {/* Deck drop zones overlay - 3 stacked zones covering the deck */}
              {isDraggingFromHand && onMoveToDeck && (
                <div className="absolute inset-0 flex flex-col rounded-lg overflow-hidden">
                  <DuelDropZoneCompact
                    id="deck-top"
                    label={t.duel.hand.top}
                    icon={<ArrowUp className="w-4 h-4" />}
                    color="purple"
                    isVisible={true}
                    horizontal={true}
                    className="flex-1 !rounded-none !rounded-t-lg"
                  />
                  <DuelDropZoneCompact
                    id="deck-shuffle"
                    label={t.duel.hand.shuffleIn}
                    icon={<Shuffle className="w-4 h-4" />}
                    color="purple"
                    isVisible={true}
                    horizontal={true}
                    className="flex-1 !rounded-none"
                  />
                  <DuelDropZoneCompact
                    id="deck-bottom"
                    label={t.duel.hand.bottom}
                    icon={<ArrowDown className="w-4 h-4" />}
                    color="purple"
                    isVisible={true}
                    horizontal={true}
                    className="flex-1 !rounded-none !rounded-b-lg"
                  />
                </div>
              )}
              {/* Deck drop zones for board cards */}
              {isDraggingFromBoard && (
                <div className="absolute inset-0 flex flex-col rounded-lg overflow-hidden">
                  <DuelDropZoneCompact
                    id="board-to-deck-top"
                    label={t.duel.hand.top}
                    icon={<ArrowUp className="w-4 h-4" />}
                    color="purple"
                    isVisible={true}
                    horizontal={true}
                    className="flex-1 !rounded-none !rounded-t-lg"
                  />
                  <DuelDropZoneCompact
                    id="board-to-deck-shuffle"
                    label={t.duel.hand.shuffleIn}
                    icon={<Shuffle className="w-4 h-4" />}
                    color="purple"
                    isVisible={true}
                    horizontal={true}
                    className="flex-1 !rounded-none"
                  />
                  <DuelDropZoneCompact
                    id="board-to-deck-bottom"
                    label={t.duel.hand.bottom}
                    icon={<ArrowDown className="w-4 h-4" />}
                    color="purple"
                    isVisible={true}
                    horizontal={true}
                    className="flex-1 !rounded-none !rounded-b-lg"
                  />
                </div>
              )}

              {/* Deck dropdown menu - rendered via portal to escape stacking context */}
              {showDeckMenu && deckMenuRef.current && createPortal(
                <>
                  {/* Click outside overlay */}
                  <div
                    className="fixed inset-0 z-[9998]"
                    onClick={() => setShowDeckMenu(false)}
                  />
                  <div
                    className="fixed bg-gray-800 border border-gray-700 rounded-lg shadow-xl w-64 z-[9999]"
                    style={{
                      bottom: window.innerHeight - deckMenuRef.current.getBoundingClientRect().top + 8,
                      right: window.innerWidth - deckMenuRef.current.getBoundingClientRect().right,
                    }}
                  >
                    <button
                      onClick={() => { onSearchDeck?.(); setShowDeckMenu(false); }}
                      disabled={!deckCount || deckCount === 0}
                      className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent flex justify-between items-center rounded-t-lg"
                    >
                      <span className="flex items-center gap-2">
                        <Search className="w-4 h-4 text-amber-400" />
                        {t.duel.searchDeck?.button || 'Search'}
                      </span>
                    </button>
                    <button
                      onClick={() => { onShuffle?.(); setShowDeckMenu(false); }}
                      disabled={!deckCount || deckCount === 0}
                      className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent flex justify-between items-center border-t border-gray-700"
                    >
                      <span className="flex items-center gap-2">
                        <Shuffle className="w-4 h-4 text-gray-400" />
                        {t.duel.playerArea.shuffleDeck}
                      </span>
                      {!isTouchDevice && <kbd className="text-[10px] bg-gray-600 px-1.5 py-0.5 rounded">S</kbd>}
                    </button>
                    <button
                      onClick={() => { onInkFromDeck?.(); setShowDeckMenu(false); }}
                      disabled={!deckCount || deckCount === 0}
                      className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 disabled:opacity-50 flex justify-between items-center border-t border-gray-700"
                    >
                      <span className="flex items-center gap-2">
                        <Droplet className="w-4 h-4 text-cyan-400" />
                        {t.duel.playerArea.inkFromDeck}
                      </span>
                      {!isTouchDevice && <kbd className="text-[10px] bg-gray-600 px-1.5 py-0.5 rounded">B</kbd>}
                    </button>
                    <button
                      onClick={() => { onRevealTop?.(); setShowDeckMenu(false); }}
                      disabled={!deckCount || deckCount === 0}
                      className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 disabled:opacity-50 flex justify-between items-center border-t border-gray-700"
                    >
                      <span className="flex items-center gap-2">
                        <Eye className="w-4 h-4 text-yellow-400" />
                        {t.duel.playerArea.revealTop}
                      </span>
                      {!isTouchDevice && <kbd className="text-[10px] bg-gray-600 px-1.5 py-0.5 rounded">R</kbd>}
                    </button>
                    <div className="border-t border-gray-700 px-3 py-2">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-white flex items-center gap-2">
                          <Eye className="w-4 h-4 text-purple-400" />
                          {t.duel.playerArea.scry}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              if (Date.now() - lastTouchTimeRef.current < 500) return;
                              setScryCount(Math.max(1, scryCount - 1));
                            }}
                            onTouchEnd={(e) => {
                              e.preventDefault();
                              lastTouchTimeRef.current = Date.now();
                              if (scryCount > 1) setScryCount(scryCount - 1);
                            }}
                            disabled={scryCount <= 1}
                            className="p-1.5 bg-gray-700 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed rounded"
                          >
                            <Minus className="w-4 h-4 text-white" />
                          </button>
                          <span className="w-6 text-center text-base font-semibold text-white">{scryCount}</span>
                          <button
                            onClick={() => {
                              if (Date.now() - lastTouchTimeRef.current < 500) return;
                              setScryCount(Math.min(Math.min(10, deckCount || 0), scryCount + 1));
                            }}
                            onTouchEnd={(e) => {
                              e.preventDefault();
                              lastTouchTimeRef.current = Date.now();
                              if (scryCount < Math.min(10, deckCount || 0)) setScryCount(scryCount + 1);
                            }}
                            disabled={scryCount >= Math.min(10, deckCount || 0)}
                            className="p-1.5 bg-gray-700 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed rounded"
                          >
                            <Plus className="w-4 h-4 text-white" />
                          </button>
                          {!isTouchDevice && <kbd className="text-[10px] bg-gray-600 px-1.5 py-0.5 rounded ml-1">1-9</kbd>}
                        </div>
                      </div>
                      <button
                        onClick={() => { onStartScry?.(scryCount); setShowDeckMenu(false); }}
                        disabled={!deckCount || deckCount === 0}
                        className="w-full px-2 py-1 text-xs bg-purple-600 text-white rounded hover:bg-purple-700 disabled:opacity-50"
                      >
                        {t.duel.playerArea.lookAtCards.replace('{{count}}', String(scryCount))}
                      </button>
                    </div>
                    <button
                      onClick={() => { onDraw?.(); setShowDeckMenu(false); }}
                      disabled={!deckCount || deckCount === 0}
                      className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed flex justify-between items-center border-t border-gray-700 rounded-b-lg"
                    >
                      <span className="flex items-center gap-2">
                        <Hand className="w-4 h-4 text-blue-400" />
                        {t.duel.playerArea.drawCard}
                      </span>
                      {!isTouchDevice && <kbd className="text-[10px] bg-gray-600 px-1.5 py-0.5 rounded">D</kbd>}
                    </button>
                  </div>
                </>,
                document.body
              )}
            </div>
          </div>
        )}
      </div>

      {/* Hover preview - shows card above cursor */}
      {hoverPreviewUrl && !selectedCard && (
        <div
          ref={hoverPreviewRef}
          className="fixed pointer-events-none z-[55]"
          style={{
            left: hoverPositionRef.current.x,
            top: hoverPositionRef.current.y - 20,
            transform: 'translate(-50%, -100%)',
          }}
        >
          <img
            src={hoverPreviewUrl}
            alt="Card preview"
            className="h-96 w-auto object-contain rounded-xl shadow-2xl border-2 border-gray-600"
          />
        </div>
      )}

      {/* Zoom modal */}
      {zoomCard && (
        <div
          className="fixed inset-0 bg-black/40 z-[60] pointer-events-auto"
          onClick={() => setZoomCard(null)}
          onMouseMove={handleZoomMouseMove}
          onMouseUp={handleZoomMouseUp}
          onMouseLeave={handleZoomMouseUp}
        >
          <img
            src={zoomCard.url}
            alt="Card zoom"
            className="absolute max-h-[65vh] max-w-[65vw] object-contain rounded-xl shadow-2xl cursor-grab active:cursor-grabbing"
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

      {/* Reveal full hand confirmation modal */}
      {showRevealHandConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-xl p-6 max-w-sm w-full mx-4 border border-gray-700">
            <h3 className="text-xl font-bold text-white mb-4">{t.duel.hand?.revealAllConfirm || 'Reveal your hand?'}</h3>
            <p className="text-gray-400 mb-6">
              {t.duel.hand?.revealAllDesc || 'Reveal your entire hand to opponent'}
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowRevealHandConfirm(false)}
                className="flex-1 py-2 border border-gray-600 text-gray-300 rounded-lg hover:bg-gray-700"
              >
                {t.duel.lobby.cancel}
              </button>
              <button
                onClick={() => {
                  setShowRevealHandConfirm(false);
                  onRevealFullHand?.();
                  setSelectedCard(null);
                  setFocusedIndex(null);
                }}
                className="flex-1 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700"
              >
                {t.duel.hand?.revealAll || 'Reveal full hand'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );

  // DndContext is now at the page level (DuelGamePage), so just return content
  return handContent;
}
