import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useDraggable } from '@dnd-kit/core';
import type { PlayerState, CardInGame } from '../../types/duel.types';
import { CardType } from '../../types/card.types';
import { DuelCard } from './DuelCard';
import { DuelInkSidebar } from './DuelInkSidebar';
import { DuelActionButton } from './DuelActionButton';
import { DuelDropZone } from './DuelDropZone';
import { useLanguage } from '../../i18n/LanguageContext';
import { useIsTouchDevice } from '../../hooks/useIsTouchDevice';

// Tailwind xl breakpoint
const XL_BREAKPOINT = 1280;

// Board card size based on window width (same for player and opponent)
type BoardCardSize = 'medium' | 'large' | 'xlarge' | 'xxlarge';
const getBoardCardSize = (windowWidth: number): BoardCardSize => {
  if (windowWidth >= 1440) return 'xxlarge';
  if (windowWidth >= 1280) return 'xlarge';
  if (windowWidth >= 1024) return 'xlarge';
  if (windowWidth >= 768) return 'large';
  return 'medium';
};
import type { ClickModifier } from './DuelKeyboardShortcutsModal';
import { getLocalizedImageUrl, getCardName } from '../../utils/cardImageUtils';
import {
  Layers,
  Trash,
  ChevronDown,
  Hand,
  Droplet,
  Play,
  ArrowUp,
  ArrowDown,
  Shuffle,
  RotateCw,
  RotateCcw,
  X,
  Tag,
  Eraser,
  MapPin,
  Target,
  SkipForward,
  Eye,
  EyeOff,
} from 'lucide-react';

interface DuelPlayerAreaProps {
  playerState: PlayerState;
  isMyTurn: boolean;
  onTapCard: (card: CardInGame) => void;
  onMoveToDiscard: (card: CardInGame) => void;
  onMoveToInk: (card: CardInGame) => void;
  onReturnToHand: (card: CardInGame) => void;
  onMoveToDeck: (card: CardInGame, position: 'top' | 'bottom' | 'shuffle') => void;
  onAddMarker: (card: CardInGame, additionalCards?: CardInGame[]) => void;
  onEditDamage?: (card: CardInGame) => void;
  onRemoveMarker: (card: CardInGame, markerId: string) => void;
  onRevealInk: () => void;
  onNextTurn: () => void;
  // Discard to zone actions
  onMoveFromDiscardToHand?: (card: CardInGame) => void;
  onMoveFromDiscardToInk?: (card: CardInGame) => void;
  onMoveFromDiscardToDeck?: (card: CardInGame, position: 'top' | 'bottom' | 'shuffle') => void;
  onMoveFromDiscardToBoard?: (card: CardInGame) => void;
  // Ink to zone actions
  onMoveFromInkToHand?: (card: CardInGame) => void;
  onMoveFromInkToDiscard?: (card: CardInGame) => void;
  onMoveFromInkToBoard?: (card: CardInGame) => void;
  onMoveFromInkToDeck?: (card: CardInGame, position: 'top' | 'bottom' | 'shuffle') => void;
  // Boost (stacked cards) actions
  onBoostFromDeck?: (targetCard: CardInGame) => void;
  onBoostFromHand?: (targetCard: CardInGame) => void;
  onBoostFromDiscard?: (targetCard: CardInGame) => void;
  onBoostFromBoard?: (targetCard: CardInGame) => void;
  onViewStackedCards?: (card: CardInGame) => void;
  // Alter (play card on top of another)
  onAlter?: (targetCard: CardInGame) => void;
  // Location actions
  onMoveToLocation?: (card: CardInGame, locationCard: CardInGame) => void;
  onLeaveLocation?: (card: CardInGame) => void;
  // Board cards targeted by opponent
  targetedBoardCardIds?: string[];
  // Board cards targeted by self (different color)
  selfTargetedBoardCardIds?: string[];
  // Target own board cards
  onTargetOwnBoardCards?: (cardInstanceIds: string[]) => void;
  // Ink tracking
  inkedThisTurn?: number;
  // Display options
  showLoreOnCards?: boolean;
  croppedCards?: boolean;
  // Mouse controls
  multiSelectModifier?: ClickModifier;
  // External control of discard modal
  showDiscardPileExternal?: boolean;
  onDiscardPileClose?: () => void;
  // Spectator mode - hides end turn button
  isSpectator?: boolean;
  // Drag state from hand - shows drop zones when true
  isDraggingFromHand?: boolean;
  // Drag state from board - shows drop zones when true
  isDraggingFromBoard?: boolean;
  // Team logo for background
  teamLogoUrl?: string | null;
  // Team logo background color (for non-transparent logos)
  teamLogoBackgroundColor?: string | null;
  // Custom playmat URL (overrides team logo if set)
  playmatUrl?: string | null;
}

export function DuelPlayerArea({
  playerState,
  isMyTurn,
  onTapCard,
  onMoveToDiscard,
  onMoveToInk,
  onReturnToHand,
  onMoveToDeck,
  onAddMarker,
  onEditDamage,
  onRemoveMarker,
  onRevealInk,
  onNextTurn,
  onMoveFromDiscardToHand,
  onMoveFromDiscardToInk,
  onMoveFromDiscardToDeck,
  onMoveFromDiscardToBoard,
  onMoveFromInkToHand,
  onMoveFromInkToDiscard,
  onMoveFromInkToBoard,
  onMoveFromInkToDeck,
  onBoostFromDeck,
  onBoostFromHand,
  onBoostFromDiscard,
  onBoostFromBoard,
  onViewStackedCards,
  onAlter,
  onMoveToLocation,
  onLeaveLocation,
  targetedBoardCardIds,
  selfTargetedBoardCardIds,
  onTargetOwnBoardCards,
  inkedThisTurn = 0,
  showLoreOnCards = false,
  croppedCards = false,
  multiSelectModifier = 'ctrl',
  showDiscardPileExternal,
  onDiscardPileClose,
  isSpectator = false,
  isDraggingFromHand = false,
  isDraggingFromBoard = false,
  teamLogoUrl,
  teamLogoBackgroundColor,
  playmatUrl,
}: DuelPlayerAreaProps) {
  const { t, language } = useLanguage();
  const isTouchDevice = useIsTouchDevice();

  // Discard pile state - controlled externally or internally
  const [showDiscardPileInternal, setShowDiscardPileInternal] = useState(false);
  const showDiscardPile = showDiscardPileExternal ?? showDiscardPileInternal;
  const setShowDiscardPile = (value: boolean) => {
    if (onDiscardPileClose && !value) {
      onDiscardPileClose();
    }
    setShowDiscardPileInternal(value);
  };
  const [selectedDiscardCard, setSelectedDiscardCard] = useState<CardInGame | null>(null);
  const [showDiscardDeckSubmenu, setShowDiscardDeckSubmenu] = useState(false);
  const [discardZoomCard, setDiscardZoomCard] = useState<CardInGame | null>(null);
  const discardLongPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [zoomCard, setZoomCard] = useState<{ url: string; isLocation: boolean } | null>(null);
  const [zoomPosition, setZoomPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{ startX: number; startY: number; initialX: number; initialY: number } | null>(null);

  // Track screen size for responsive item zone cropping
  const [isSmallScreen, setIsSmallScreen] = useState(window.innerWidth < XL_BREAKPOINT);
  // Track board card size based on window width
  const [boardCardSize, setBoardCardSize] = useState<BoardCardSize>(getBoardCardSize(window.innerWidth));

  useEffect(() => {
    const handleResize = () => {
      setIsSmallScreen(window.innerWidth < XL_BREAKPOINT);
      setBoardCardSize(getBoardCardSize(window.innerWidth));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Multi-select lasso state
  const [selectedCards, setSelectedCards] = useState<Set<string>>(new Set());
  const [isLassoing, setIsLassoing] = useState(false);
  const [lassoStart, setLassoStart] = useState<{ x: number; y: number } | null>(null);
  const [lassoEnd, setLassoEnd] = useState<{ x: number; y: number } | null>(null);

  const boardRef = useRef<HTMLDivElement>(null);
  const allZonesRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const rootRef = useRef<HTMLDivElement>(null);
  const justFinishedLasso = useRef(false);

  // Track potential click-to-deselect (mousedown position to detect if it's a click vs drag)
  const pendingDeselect = useRef<{ x: number; y: number; target: HTMLElement } | null>(null);

  // Global mousedown/mouseup to clear selection when clicking (not dragging) outside cards/buttons
  useEffect(() => {
    if (selectedCards.size === 0) return;

    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement;

      // Don't track if clicking on a card, button, or bulk-actions bar
      if (target.closest('[data-card]') || target.closest('button') || target.closest('[data-bulk-actions]')) {
        pendingDeselect.current = null;
        return;
      }
      // Don't track if clicking outside the component
      if (rootRef.current && !rootRef.current.contains(target)) {
        pendingDeselect.current = null;
        return;
      }
      // Check if multi-select modifier is pressed
      const isMultiSelectModifierPressed =
        (multiSelectModifier === 'alt' && e.altKey) ||
        (multiSelectModifier === 'shift' && e.shiftKey) ||
        (multiSelectModifier === 'ctrl' && (e.ctrlKey || e.metaKey));
      if (isMultiSelectModifierPressed) {
        pendingDeselect.current = null;
        return;
      }

      // Track this as a potential deselect click
      pendingDeselect.current = { x: e.clientX, y: e.clientY, target };
    };

    const handleMouseUp = (e: MouseEvent) => {
      if (!pendingDeselect.current) return;

      // Check if mouse moved significantly (> 5px = it was a drag/lasso, not a click)
      const dx = e.clientX - pendingDeselect.current.x;
      const dy = e.clientY - pendingDeselect.current.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance < 5) {
        // It was a click, not a drag - clear selection
        setSelectedCards(new Set());
      }

      pendingDeselect.current = null;
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('mouseup', handleMouseUp);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [selectedCards.size, multiSelectModifier]);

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

  // Lasso selection handlers
  const handleBoardMouseDown = useCallback((e: React.MouseEvent) => {
    // Only start lasso if clicking directly on a zone background (not on a card)
    const target = e.target as HTMLElement;
    const isZoneBackground = target === allZonesRef.current ||
      target.classList.contains('board-bg') ||
      target.closest('[data-zone-bg]') !== null ||
      (target.tagName === 'DIV' && !target.closest('[data-card]'));
    if (isZoneBackground) {
      const rect = allZonesRef.current?.getBoundingClientRect();
      if (rect) {
        setIsLassoing(true);
        setLassoStart({ x: e.clientX - rect.left, y: e.clientY - rect.top });
        setLassoEnd({ x: e.clientX - rect.left, y: e.clientY - rect.top });
      }
    }
  }, []);

  const handleBoardMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isLassoing || !allZonesRef.current || !lassoStart) return;
    const rect = allZonesRef.current.getBoundingClientRect();
    const newLassoEnd = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    setLassoEnd(newLassoEnd);

    // Calculate lasso rectangle for real-time selection
    const lassoRect = {
      left: Math.min(lassoStart.x, newLassoEnd.x),
      right: Math.max(lassoStart.x, newLassoEnd.x),
      top: Math.min(lassoStart.y, newLassoEnd.y),
      bottom: Math.max(lassoStart.y, newLassoEnd.y),
    };

    // Only select if lasso has some size
    if (lassoRect.right - lassoRect.left > 5 && lassoRect.bottom - lassoRect.top > 5) {
      const boardRect = allZonesRef.current.getBoundingClientRect();
      const newSelectedCards = new Set<string>();

      // Check each card if it intersects with the lasso
      cardRefs.current.forEach((cardEl, instanceId) => {
        const cardRect = cardEl.getBoundingClientRect();
        const cardRelative = {
          left: cardRect.left - boardRect.left,
          right: cardRect.right - boardRect.left,
          top: cardRect.top - boardRect.top,
          bottom: cardRect.bottom - boardRect.top,
        };

        // Check if card intersects with lasso
        const intersects = !(
          cardRelative.right < lassoRect.left ||
          cardRelative.left > lassoRect.right ||
          cardRelative.bottom < lassoRect.top ||
          cardRelative.top > lassoRect.bottom
        );

        if (intersects) {
          newSelectedCards.add(instanceId);
        }
      });

      setSelectedCards(newSelectedCards);
    }
  }, [isLassoing, lassoStart]);

  const handleBoardMouseUp = useCallback(() => {
    // Mark that we just finished a lasso if we were lassoing
    if (isLassoing) {
      justFinishedLasso.current = true;
      // Reset flag after a short delay (after click event fires)
      setTimeout(() => { justFinishedLasso.current = false; }, 100);
    }
    // Selection is already done in real-time during mouse move
    // Just stop the lassoing state
    setIsLassoing(false);
    setLassoStart(null);
    setLassoEnd(null);
  }, [isLassoing]);

  // Toggle card selection on click
  const handleCardSelect = useCallback((instanceId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const isMultiSelectModifierPressed =
      (multiSelectModifier === 'alt' && e.altKey) ||
      (multiSelectModifier === 'shift' && e.shiftKey) ||
      (multiSelectModifier === 'ctrl' && (e.ctrlKey || e.metaKey));

    if (isMultiSelectModifierPressed) {
      // Multi-select modifier+click: toggle selection
      setSelectedCards(prev => {
        const newSet = new Set(prev);
        if (newSet.has(instanceId)) {
          newSet.delete(instanceId);
        } else {
          newSet.add(instanceId);
        }
        return newSet;
      });
    } else if (selectedCards.size > 0 && !selectedCards.has(instanceId)) {
      // If we have selection and clicked outside, clear selection
      setSelectedCards(new Set());
    }
  }, [selectedCards, multiSelectModifier]);

  // Clear selection
  const clearSelection = useCallback(() => {
    setSelectedCards(new Set());
  }, []);

  // Get selected card objects
  const selectedCardObjects = playerState.board.filter(card => selectedCards.has(card.instanceId));

  // Bulk actions - use async/await with small delay to ensure backend processes each action
  const handleBulkTap = useCallback(async () => {
    // Only tap cards that are not already tapped
    const cardsToProcess = selectedCardObjects.filter(c => !c.isTapped);
    clearSelection();
    for (const card of cardsToProcess) {
      onTapCard(card);
      await new Promise(resolve => setTimeout(resolve, 50));
    }
  }, [selectedCardObjects, onTapCard, clearSelection]);

  const handleBulkUntap = useCallback(async () => {
    const cardsToProcess = selectedCardObjects.filter(c => c.isTapped);
    clearSelection();
    for (const card of cardsToProcess) {
      onTapCard(card);
      await new Promise(resolve => setTimeout(resolve, 50));
    }
  }, [selectedCardObjects, onTapCard, clearSelection]);

  const handleBulkDiscard = useCallback(async () => {
    const cardsToProcess = [...selectedCardObjects];
    clearSelection();
    for (const card of cardsToProcess) {
      onMoveToDiscard(card);
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }, [selectedCardObjects, onMoveToDiscard, clearSelection]);

  const handleBulkReturnToHand = useCallback(async () => {
    const cardsToProcess = [...selectedCardObjects];
    clearSelection();
    for (const card of cardsToProcess) {
      onReturnToHand(card);
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }, [selectedCardObjects, onReturnToHand, clearSelection]);

  const handleBulkMoveToInk = useCallback(async () => {
    const cardsToProcess = [...selectedCardObjects];
    clearSelection();
    for (const card of cardsToProcess) {
      onMoveToInk(card);
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }, [selectedCardObjects, onMoveToInk, clearSelection]);

  const handleBulkAddMarker = useCallback(() => {
    // Open marker modal for all selected cards
    if (selectedCardObjects.length > 0) {
      onAddMarker(selectedCardObjects[0], selectedCardObjects);
      clearSelection();
    }
  }, [selectedCardObjects, onAddMarker, clearSelection]);

  const handleBulkClearMarkers = useCallback(async () => {
    // Remove all markers from all selected cards
    const cardsWithMarkers = selectedCardObjects.filter(c => c.markers && c.markers.length > 0);
    clearSelection();
    for (const card of cardsWithMarkers) {
      if (card.markers) {
        for (const marker of card.markers) {
          onRemoveMarker(card, marker.id);
          await new Promise(resolve => setTimeout(resolve, 50));
        }
      }
    }
  }, [selectedCardObjects, onRemoveMarker, clearSelection]);

  // Check if any selected card has markers
  const selectedCardsHaveMarkers = selectedCardObjects.some(c => c.markers && c.markers.length > 0);

  // Separate location cards from non-location cards
  const locationCards = useMemo(
    () => playerState.board.filter(c => c.card.type === CardType.LOCATION),
    [playerState.board]
  );

  // Separate item cards from other cards
  const itemCards = useMemo(
    () => playerState.board.filter(c => c.card.type === CardType.ITEM),
    [playerState.board]
  );

  // Main board: only CHARACTER and ACTION cards (not ITEM, not LOCATION)
  const mainBoardCards = useMemo(
    () => playerState.board.filter(c =>
      c.card.type !== CardType.LOCATION && c.card.type !== CardType.ITEM
    ),
    [playerState.board]
  );

  // Calculate lasso rectangle for rendering
  const lassoRect = lassoStart && lassoEnd ? {
    left: Math.min(lassoStart.x, lassoEnd.x),
    top: Math.min(lassoStart.y, lassoEnd.y),
    width: Math.abs(lassoEnd.x - lassoStart.x),
    height: Math.abs(lassoEnd.y - lassoStart.y),
  } : null;

  // Draggable wrapper for board cards (desktop only)
  function DraggableBoardCard({
    card,
    children,
  }: {
    card: CardInGame;
    children: React.ReactNode;
  }) {
    const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
      id: card.instanceId,
      disabled: isTouchDevice,
    });

    if (isTouchDevice) {
      return <>{children}</>;
    }

    return (
      <div
        ref={setNodeRef}
        {...listeners}
        {...attributes}
        style={{ opacity: isDragging ? 0.5 : 1 }}
      >
        {children}
      </div>
    );
  }

  return (
    <div ref={rootRef} className="flex-1 min-h-[25vh] flex flex-col bg-gray-900/50 pb-40 board-bg relative z-10">
      {/* Custom playmat background - covers entire player zone including hand */}
      {playmatUrl ? (
        <div
          className="absolute inset-0 pointer-events-none z-0"
          style={{
            backgroundImage: `url(${playmatUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'top center',
            opacity: 0.5,
          }}
        />
      ) : (
        <>
          {/* LorcaHub gold logo repeated background */}
          <div
            className="absolute inset-0 pointer-events-none z-0"
            style={{
              backgroundImage: 'url(/lorcahub_gold_logo.png)',
              backgroundSize: '180px',
              backgroundRepeat: 'repeat',
              opacity: 0.01,
            }}
          />
          {/* Team logo background color (for non-transparent logos) - must be 100% to match logo edge color */}
          {teamLogoUrl && teamLogoBackgroundColor && (
            <div
              className="absolute inset-0 pointer-events-none z-0"
              style={{
                backgroundColor: teamLogoBackgroundColor,
              }}
            />
          )}
          {/* Team logo - centered in board area */}
          {teamLogoUrl && (
            <div
              className="absolute inset-0 flex items-center justify-center pointer-events-none z-[2]"
              style={{ opacity: teamLogoBackgroundColor ? 0.35 : 0.12 }}
            >
              <img
                src={teamLogoUrl}
                alt=""
                className="max-w-[50%] max-h-[80%] object-contain"
              />
            </div>
          )}
        </>
      )}
      {/* Board area */}
      <div className="flex-1 p-2 flex gap-2 min-h-0 relative">
        {/* Board - Center */}
        <div className="flex-1 flex flex-col gap-4">
          {/* Board zones container - always column, locations always at bottom */}
          <div
            ref={allZonesRef}
            className="flex-1 flex flex-col min-h-0 gap-2 relative select-none"
            onMouseDown={handleBoardMouseDown}
            onMouseMove={handleBoardMouseMove}
            onMouseUp={handleBoardMouseUp}
            onMouseLeave={handleBoardMouseUp}
          >
            {/* Drop zones overlay - shown when dragging from hand */}
            {isDraggingFromHand && (
              <div className="absolute inset-0 z-50 flex gap-2 p-2">
                {/* Play zone - full width */}
                <DuelDropZone
                  id="play"
                  label={t.duel.hand.play}
                  icon={<Play className="w-8 h-8" />}
                  color="green"
                  isVisible={true}
                  className="flex-1 !relative !inset-auto"
                />
              </div>
            )}
            {/* Lasso selection rectangle */}
            {isLassoing && lassoRect && (
              <div
                className="absolute border-2 border-purple-500 bg-purple-500/20 pointer-events-none z-[100]"
                style={{
                  left: lassoRect.left,
                  top: lassoRect.top,
                  width: lassoRect.width,
                  height: lassoRect.height,
                }}
              />
            )}
            {/* Main board and items row */}
            <div className={`flex-1 flex min-h-0 gap-2 ${itemCards.length > 0 ? 'flex-col xl:flex-row' : 'flex-col'} ${locationCards.length > 0 ? 'xl:max-h-[65%]' : ''}`}>
            {/* Cards on board - Main zone for Characters only */}
            <div
              ref={boardRef}
              className="flex-1 rounded-lg p-2 overflow-auto min-h-0 relative select-none"
            >
            <div className={`flex flex-wrap ${croppedCards ? 'gap-2' : 'gap-6'} content-start min-h-full`}>
              {mainBoardCards.map((card) => {
                const isSelected = selectedCards.has(card.instanceId);
                const isTargeted = targetedBoardCardIds?.includes(card.instanceId);
                const isSelfTargeted = selfTargetedBoardCardIds?.includes(card.instanceId);
                const hasMarkers = card.markers && card.markers.length > 0;
                // Find location marker if the card is at a location
                const locationMarker = card.markers?.find(m => m.type === 'location');

                const tapRotation = croppedCards ? 90 : 33;

                return (
                  <DraggableBoardCard key={card.instanceId} card={card}>
                  <div
                    data-card
                    ref={(el) => {
                      if (el) {
                        cardRefs.current.set(card.instanceId, el);
                      } else {
                        cardRefs.current.delete(card.instanceId);
                      }
                    }}
                    className={`relative group/card transition-transform ${
                      isSelected
                        ? 'ring-2 ring-purple-500 rounded-lg'
                        : ''
                    } ${card.isTapped ? 'z-0 hover:z-20' : 'z-10 hover:z-20'}`}
                    style={card.isTapped ? { transform: `rotate(${tapRotation}deg)`, transformOrigin: 'center' } : undefined}
                    onClick={(e) => handleCardSelect(card.instanceId, e)}
                  >
                    <DuelCard
                      card={card}
                      size={boardCardSize}
                      cropped={croppedCards}
                      tapRotation={0}
                      hideLore={!showLoreOnCards}
                      onClick={(e) => {
                        // Don't tap if multi-select modifier is pressed
                        const isMultiSelectPressed =
                          (multiSelectModifier === 'alt' && e?.altKey) ||
                          (multiSelectModifier === 'shift' && e?.shiftKey) ||
                          (multiSelectModifier === 'ctrl' && (e?.ctrlKey || e?.metaKey));
                        if (selectedCards.size === 0 && !isMultiSelectPressed) {
                          onTapCard(card);
                        }
                      }}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        // Show context menu
                      }}
                      showActions={selectedCards.size === 0}
                      onTap={() => onTapCard(card)}
                      onDiscard={() => onMoveToDiscard(card)}
                      onMoveToInk={() => onMoveToInk(card)}
                      onReturnToHand={() => onReturnToHand(card)}
                      onMoveToDeck={(position) => onMoveToDeck(card, position)}
                      onAddMarker={() => onAddMarker(card)}
                      onEditDamage={() => onEditDamage?.(card)}
                      onRemoveMarker={(markerId) => onRemoveMarker(card, markerId)}
                      onBoostFromDeck={() => onBoostFromDeck?.(card)}
                      onBoostFromHand={() => onBoostFromHand?.(card)}
                      onBoostFromDiscard={() => onBoostFromDiscard?.(card)}
                      onBoostFromBoard={() => onBoostFromBoard?.(card)}
                      onViewStackedCards={() => onViewStackedCards?.(card)}
                      onAlter={() => onAlter?.(card)}
                      locationCards={locationCards}
                      onMoveToLocation={(locationCard) => onMoveToLocation?.(card, locationCard)}
                      onLeaveLocation={() => onLeaveLocation?.(card)}
                      onTarget={onTargetOwnBoardCards ? () => onTargetOwnBoardCards([card.instanceId]) : undefined}
                    />
                    {/* Location marker indicator */}
                    {locationMarker && (
                      <div
                        className="absolute left-2 top-1/2 -translate-y-1/2 flex items-center justify-center w-7 h-7 rounded-full text-white border-2 border-white z-10"
                        style={{
                          backgroundColor: locationMarker.value as string,
                          boxShadow: `0 0 8px ${locationMarker.value as string}, 0 0 16px ${locationMarker.value as string}80`
                        }}
                      >
                        <MapPin className="w-4 h-4" />
                      </div>
                    )}
                    {/* Quick action buttons on hover (hidden on touch devices) */}
                    {!isTouchDevice && selectedCards.size === 0 && (
                      <div className="absolute -top-2 -right-2 flex gap-1 opacity-0 group-hover/card:opacity-100 transition-opacity z-20">
                        {onTargetOwnBoardCards && (
                          <button
                            onClick={(e) => { e.stopPropagation(); onTargetOwnBoardCards([card.instanceId]); }}
                            className="bg-cyan-500 hover:bg-cyan-400 rounded-full p-1.5 shadow-lg transition-colors"
                            title={t.duel.opponentArea.target}
                          >
                            <Target className="w-4 h-4 text-white" />
                          </button>
                        )}
                        <button
                          onClick={(e) => { e.stopPropagation(); onAddMarker(card); }}
                          className="bg-orange-500 hover:bg-orange-400 rounded-full p-1.5 shadow-lg transition-colors"
                          title={t.duel.playerArea.addMarker}
                        >
                          <Tag className="w-4 h-4 text-white" />
                        </button>
                        {hasMarkers && (
                          <button
                            onClick={async (e) => {
                              e.stopPropagation();
                              // Remove all markers from this card
                              if (card.markers) {
                                for (const marker of card.markers) {
                                  onRemoveMarker(card, marker.id);
                                  await new Promise(resolve => setTimeout(resolve, 50));
                                }
                              }
                            }}
                            className="bg-orange-700 hover:bg-orange-600 rounded-full p-1.5 shadow-lg transition-colors"
                            title={t.duel.playerArea.clearAllMarkers}
                          >
                            <Eraser className="w-4 h-4 text-white" />
                          </button>
                        )}
                        <button
                          onClick={(e) => { e.stopPropagation(); onMoveToDiscard(card); }}
                          className="bg-red-500 hover:bg-red-400 rounded-full p-1.5 shadow-lg transition-colors"
                          title={t.duel.playerArea.discard}
                        >
                          <Trash className="w-4 h-4 text-white" />
                        </button>
                      </div>
                    )}
                    {/* Sonar targeting effect - orange for opponent targeting, cyan for self-targeting */}
                    {(isTargeted || isSelfTargeted) && (
                      <>
                        <div className={`absolute inset-0 rounded-lg animate-pulse pointer-events-none ${isSelfTargeted ? 'bg-cyan-500/30' : 'bg-orange-500/30'}`} />
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden rounded-lg">
                          <div className={`absolute w-12 h-12 rounded-full border-4 animate-[sonar_1.2s_ease-out_infinite] ${isSelfTargeted ? 'border-cyan-400' : 'border-orange-400'}`} />
                          <div className={`absolute w-12 h-12 rounded-full border-4 animate-[sonar_1.2s_ease-out_infinite_0.4s] ${isSelfTargeted ? 'border-cyan-400' : 'border-orange-400'}`} />
                          <div className={`absolute w-12 h-12 rounded-full border-4 animate-[sonar_1.2s_ease-out_infinite_0.8s] ${isSelfTargeted ? 'border-cyan-400' : 'border-orange-400'}`} />
                        </div>
                      </>
                    )}
                    {isSelected && (
                      <div className="absolute -top-1 -left-1 bg-purple-500 rounded-full p-0.5 z-10">
                        <span className="text-[10px] text-white font-bold px-1">✓</span>
                      </div>
                    )}
                  </div>
                  </DraggableBoardCard>
                );
              })}
            </div>
          </div>

            {/* Item cards zone - Between main board and locations */}
            {itemCards.length > 0 && (
              <div className="h-28 xl:h-auto xl:w-72 p-2 flex-shrink-0 overflow-visible">
                <div className="flex xl:flex-row xl:flex-wrap gap-2 items-center xl:items-start xl:justify-center xl:content-start h-full xl:overflow-y-auto overflow-x-auto overflow-y-visible">
                  {itemCards.map((card) => {
                    const isSelected = selectedCards.has(card.instanceId);
                    const isTargeted = targetedBoardCardIds?.includes(card.instanceId);
                    const isSelfTargeted = selfTargetedBoardCardIds?.includes(card.instanceId);
                    const hasMarkers = card.markers && card.markers.length > 0;
                    const itemCropped = isSmallScreen || croppedCards;
                    const itemTapRotation = itemCropped ? 90 : 33;

                    return (
                      <DraggableBoardCard key={card.instanceId} card={card}>
                      <div
                        data-card
                        ref={(el) => {
                          if (el) {
                            cardRefs.current.set(card.instanceId, el);
                          } else {
                            cardRefs.current.delete(card.instanceId);
                          }
                        }}
                        className={`relative group/card flex-shrink-0 transition-transform ${
                          isSelected
                            ? 'ring-2 ring-purple-500 rounded-lg'
                            : ''
                        } ${card.isTapped ? 'z-0 hover:z-20' : 'z-10 hover:z-20'}`}
                        style={card.isTapped ? { transform: `rotate(${itemTapRotation}deg)`, transformOrigin: 'center' } : undefined}
                        onClick={(e) => handleCardSelect(card.instanceId, e)}
                      >
                        <DuelCard
                          card={card}
                          size={isSmallScreen ? 'small' : 'medium'}
                          cropped={itemCropped}
                          tapRotation={0}
                          isLocation={false}
                          showActions={selectedCards.size === 0}
                          onClick={(e) => {
                            // Don't tap if multi-select modifier is pressed
                            const isMultiSelectPressed =
                              (multiSelectModifier === 'alt' && e?.altKey) ||
                              (multiSelectModifier === 'shift' && e?.shiftKey) ||
                              (multiSelectModifier === 'ctrl' && (e?.ctrlKey || e?.metaKey));
                            if (selectedCards.size === 0 && !isMultiSelectPressed) {
                              onTapCard(card);
                            }
                          }}
                          onTap={() => onTapCard(card)}
                          onDiscard={() => onMoveToDiscard(card)}
                          onMoveToInk={() => onMoveToInk(card)}
                          onReturnToHand={() => onReturnToHand(card)}
                          onMoveToDeck={(position) => onMoveToDeck(card, position)}
                          onAddMarker={() => onAddMarker(card)}
                          onEditDamage={() => onEditDamage?.(card)}
                          onRemoveMarker={(markerId) => onRemoveMarker(card, markerId)}
                          onBoostFromDeck={() => onBoostFromDeck?.(card)}
                          onBoostFromHand={() => onBoostFromHand?.(card)}
                          onBoostFromDiscard={() => onBoostFromDiscard?.(card)}
                          onBoostFromBoard={() => onBoostFromBoard?.(card)}
                          onViewStackedCards={() => onViewStackedCards?.(card)}
                          onAlter={() => onAlter?.(card)}
                          onTarget={onTargetOwnBoardCards ? () => onTargetOwnBoardCards([card.instanceId]) : undefined}
                        />
                        {/* Quick action buttons on hover (hidden on touch devices) */}
                        {!isTouchDevice && selectedCards.size === 0 && (
                          <div className="absolute -top-1 -right-1 flex gap-0.5 opacity-0 group-hover/card:opacity-100 transition-opacity z-20">
                            {onTargetOwnBoardCards && (
                              <button
                                onClick={(e) => { e.stopPropagation(); onTargetOwnBoardCards([card.instanceId]); }}
                                className="bg-cyan-500 hover:bg-cyan-400 rounded-full p-1 shadow-lg transition-colors"
                                title={t.duel.opponentArea.target}
                              >
                                <Target className="w-3 h-3 text-white" />
                              </button>
                            )}
                            <button
                              onClick={(e) => { e.stopPropagation(); onAddMarker(card); }}
                              className="bg-orange-500 hover:bg-orange-400 rounded-full p-1 shadow-lg transition-colors"
                              title={t.duel.playerArea.addMarker}
                            >
                              <Tag className="w-3 h-3 text-white" />
                            </button>
                            {hasMarkers && (
                              <button
                                onClick={async (e) => {
                                  e.stopPropagation();
                                  if (card.markers) {
                                    for (const marker of card.markers) {
                                      onRemoveMarker(card, marker.id);
                                      await new Promise(resolve => setTimeout(resolve, 50));
                                    }
                                  }
                                }}
                                className="bg-orange-700 hover:bg-orange-600 rounded-full p-1 shadow-lg transition-colors"
                                title={t.duel.playerArea.clearAllMarkers}
                              >
                                <Eraser className="w-3 h-3 text-white" />
                              </button>
                            )}
                            <button
                              onClick={(e) => { e.stopPropagation(); onMoveToDiscard(card); }}
                              className="bg-red-500 hover:bg-red-400 rounded-full p-1 shadow-lg transition-colors"
                              title={t.duel.playerArea.discard}
                            >
                              <Trash className="w-3 h-3 text-white" />
                            </button>
                          </div>
                        )}
                        {/* Sonar targeting effect - orange for opponent targeting, cyan for self-targeting */}
                        {(isTargeted || isSelfTargeted) && (
                          <>
                            <div className={`absolute inset-0 rounded-lg animate-pulse pointer-events-none ${isSelfTargeted ? 'bg-cyan-500/30' : 'bg-orange-500/30'}`} />
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden rounded-lg">
                              <div className={`absolute w-12 h-12 rounded-full border-4 animate-[sonar_1.2s_ease-out_infinite] ${isSelfTargeted ? 'border-cyan-400' : 'border-orange-400'}`} />
                              <div className={`absolute w-12 h-12 rounded-full border-4 animate-[sonar_1.2s_ease-out_infinite_0.4s] ${isSelfTargeted ? 'border-cyan-400' : 'border-orange-400'}`} />
                              <div className={`absolute w-12 h-12 rounded-full border-4 animate-[sonar_1.2s_ease-out_infinite_0.8s] ${isSelfTargeted ? 'border-cyan-400' : 'border-orange-400'}`} />
                            </div>
                          </>
                        )}
                        {isSelected && (
                          <div className="absolute -top-1 -left-1 bg-purple-500 rounded-full p-0.5 z-10">
                            <span className="text-[10px] text-white font-bold px-1">✓</span>
                          </div>
                        )}
                      </div>
                      </DraggableBoardCard>
                    );
                  })}
                </div>
              </div>
            )}
            </div>

            {/* Location cards zone - Always horizontal, always at bottom, z-50 to be above hand (z-40) */}
            {locationCards.length > 0 && (
              <div className="h-28 p-2 flex-shrink-0 overflow-visible relative z-50">
                <div className="flex gap-3 items-center h-full overflow-x-auto overflow-y-visible">
                {locationCards.map((card) => {
                  const isSelected = selectedCards.has(card.instanceId);
                  const isTargeted = targetedBoardCardIds?.includes(card.instanceId);
                  const isSelfTargeted = selfTargetedBoardCardIds?.includes(card.instanceId);

                  return (
                    <DraggableBoardCard key={card.instanceId} card={card}>
                    <div
                      data-card
                      ref={(el) => {
                        if (el) {
                          cardRefs.current.set(card.instanceId, el);
                        } else {
                          cardRefs.current.delete(card.instanceId);
                        }
                      }}
                      className={`relative flex-shrink-0 overflow-visible group/location z-[51] ${
                        isSelected
                          ? 'ring-2 ring-purple-500 rounded-lg'
                          : ''
                      }`}
                      onClick={(e) => handleCardSelect(card.instanceId, e)}
                    >
                      <DuelCard
                        card={card}
                        size={isSmallScreen ? 'small' : 'medium'}
                        cropped={isSmallScreen}
                        isLocation
                        showActions={selectedCards.size === 0}
                        onClick={() => setZoomCard({ url: getLocalizedImageUrl(card.card, language), isLocation: true })}
                        onDiscard={() => onMoveToDiscard(card)}
                        onMoveToInk={() => onMoveToInk(card)}
                        onReturnToHand={() => onReturnToHand(card)}
                        onMoveToDeck={(position) => onMoveToDeck(card, position)}
                        onAddMarker={() => onAddMarker(card)}
                        onEditDamage={() => onEditDamage?.(card)}
                        onRemoveMarker={(markerId) => onRemoveMarker(card, markerId)}
                        onBoostFromDeck={() => onBoostFromDeck?.(card)}
                        onBoostFromHand={() => onBoostFromHand?.(card)}
                        onBoostFromDiscard={() => onBoostFromDiscard?.(card)}
                        onBoostFromBoard={() => onBoostFromBoard?.(card)}
                        onViewStackedCards={() => onViewStackedCards?.(card)}
                        onAlter={() => onAlter?.(card)}
                        onTarget={onTargetOwnBoardCards ? () => onTargetOwnBoardCards([card.instanceId]) : undefined}
                      />
                      {/* Quick action buttons on hover (hidden on touch devices) - using CSS group hover, z-[60] to be above hand */}
                      {!isTouchDevice && selectedCards.size === 0 && (
                        <div className="absolute top-1 right-1 flex gap-1 opacity-0 group-hover/location:opacity-100 transition-opacity z-[60]">
                          {onTargetOwnBoardCards && (
                            <button
                              onClick={(e) => { e.stopPropagation(); onTargetOwnBoardCards([card.instanceId]); }}
                              className="bg-cyan-500 hover:bg-cyan-400 rounded-full p-1.5 shadow-lg transition-colors"
                              title={t.duel.opponentArea.target}
                            >
                              <Target className="w-4 h-4 text-white" />
                            </button>
                          )}
                          <button
                            onClick={(e) => { e.stopPropagation(); onAddMarker(card); }}
                            className="bg-orange-500 hover:bg-orange-400 rounded-full p-1.5 shadow-lg transition-colors"
                            title={t.duel.playerArea.addMarker}
                          >
                            <Tag className="w-4 h-4 text-white" />
                          </button>
                          {card.markers && card.markers.length > 0 && (
                            <button
                              onClick={async (e) => {
                                e.stopPropagation();
                                if (card.markers) {
                                  for (const marker of card.markers) {
                                    onRemoveMarker(card, marker.id);
                                    await new Promise(resolve => setTimeout(resolve, 50));
                                  }
                                }
                              }}
                              className="bg-orange-700 hover:bg-orange-600 rounded-full p-1.5 shadow-lg transition-colors"
                              title={t.duel.playerArea.clearAllMarkers}
                            >
                              <Eraser className="w-4 h-4 text-white" />
                            </button>
                          )}
                          <button
                            onClick={(e) => { e.stopPropagation(); onMoveToDiscard(card); }}
                            className="bg-red-500 hover:bg-red-400 rounded-full p-1.5 shadow-lg transition-colors"
                            title={t.duel.playerArea.discard}
                          >
                            <Trash className="w-4 h-4 text-white" />
                          </button>
                        </div>
                      )}
                      {/* Sonar targeting effect - orange for opponent targeting, cyan for self-targeting */}
                      {(isTargeted || isSelfTargeted) && (
                        <>
                          <div className={`absolute inset-0 rounded-lg animate-pulse pointer-events-none ${card.isTapped ? 'rotate-90' : ''} ${isSelfTargeted ? 'bg-cyan-500/30' : 'bg-orange-500/30'}`} />
                          <div className={`absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden rounded-lg ${card.isTapped ? 'rotate-90' : ''}`}>
                            <div className={`absolute w-12 h-12 rounded-full border-4 animate-[sonar_1.2s_ease-out_infinite] ${isSelfTargeted ? 'border-cyan-400' : 'border-orange-400'}`} />
                            <div className={`absolute w-12 h-12 rounded-full border-4 animate-[sonar_1.2s_ease-out_infinite_0.4s] ${isSelfTargeted ? 'border-cyan-400' : 'border-orange-400'}`} />
                            <div className={`absolute w-12 h-12 rounded-full border-4 animate-[sonar_1.2s_ease-out_infinite_0.8s] ${isSelfTargeted ? 'border-cyan-400' : 'border-orange-400'}`} />
                          </div>
                        </>
                      )}
                    </div>
                    </DraggableBoardCard>
                  );
                })}
                </div>
              </div>
            )}
          </div>

        </div>

        {/* Right sidebar - End Turn & Ink */}
        <div className="w-36 flex flex-col gap-2">
          {/* End turn button - at the top */}
          {!isSpectator && (
            <DuelActionButton
              onClick={onNextTurn}
              disabled={!isMyTurn}
              icon={<SkipForward className="w-5 h-5" />}
              label={t.duel.playerArea.endTurn}
              color="green"
              shortcut="E"
              className="w-full justify-center"
            />
          )}

          {/* Ink Zone with drop zone for board cards */}
          <div className="relative flex-1">
            <DuelInkSidebar
              inkCards={playerState.inkZone}
              onTapCard={onTapCard}
              onQuickTap={() => {
                const untappedInk = playerState.inkZone.find(c => !c.isTapped);
                if (untappedInk) onTapCard(untappedInk);
              }}
              onQuickUntap={() => {
                // Find last tapped ink (from right to left)
                for (let i = playerState.inkZone.length - 1; i >= 0; i--) {
                  if (playerState.inkZone[i].isTapped) {
                    onTapCard(playerState.inkZone[i]);
                    break;
                  }
                }
              }}
              onUntapAll={async () => {
                // Untap all tapped ink with delay between each
                const tappedInk = playerState.inkZone.filter(c => c.isTapped);
                for (const card of tappedInk) {
                  onTapCard(card);
                  await new Promise(resolve => setTimeout(resolve, 50));
                }
              }}
              onRevealInk={onRevealInk}
              onMoveToHand={onMoveFromInkToHand}
              onMoveToDiscard={onMoveFromInkToDiscard}
              onMoveToBoard={onMoveFromInkToBoard}
              onMoveToDeck={onMoveFromInkToDeck}
              inkedThisTurn={inkedThisTurn}
              showLoreOnCards={showLoreOnCards}
            />
            {/* Ink drop zone for board cards */}
            {isDraggingFromBoard && (
              <div className="absolute top-0 left-0 right-0 bottom-10 flex flex-col rounded-lg overflow-hidden z-50">
                <DuelDropZone
                  id="board-to-ink"
                  label={t.duel.hand.ink}
                  icon={<Droplet className="w-6 h-6" />}
                  color="cyan"
                  isVisible={true}
                  className="flex-1 !relative !inset-auto !rounded-lg"
                />
              </div>
            )}
            {/* Ink drop zones for hand cards - two stacked zones (revealed/hidden) */}
            {isDraggingFromHand && (
              <div className="absolute top-0 left-0 right-0 bottom-10 flex flex-col rounded-lg border-2 border-dashed border-cyan-500 bg-cyan-500/10 overflow-hidden z-50">
                <DuelDropZone
                  id="ink-revealed"
                  label={t.duel.hand.revealed}
                  icon={<Eye className="w-5 h-5" />}
                  color="cyan"
                  isVisible={true}
                  className="flex-[2] !relative !inset-auto !rounded-none !border-0 !border-b !border-dashed !border-cyan-500/50"
                />
                <DuelDropZone
                  id="ink-hidden"
                  label={t.duel.hand.hidden}
                  icon={<EyeOff className="w-5 h-5" />}
                  color="orange"
                  isVisible={true}
                  className="flex-1 !relative !inset-auto !rounded-none !border-0"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Discard pile viewer modal - using portal to escape stacking context */}
      {showDiscardPile && createPortal(
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999] p-4"
          onClick={() => {
            setShowDiscardPile(false);
            setSelectedDiscardCard(null);
            setShowDiscardDeckSubmenu(false);
          }}
        >
          <div className="bg-gray-800 rounded-xl p-6 max-w-4xl w-full max-h-[80vh] overflow-y-auto border border-gray-700 relative" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => {
                setShowDiscardPile(false);
                setSelectedDiscardCard(null);
                setShowDiscardDeckSubmenu(false);
              }}
              className="absolute top-4 right-4 p-1 text-gray-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center justify-between mb-4 pr-8">
              <h3 className="text-xl font-bold text-white">{t.duel.playerArea.discardPile} ({playerState.discard.length})</h3>
            </div>

            {/* Action bar */}
            <div className="border-b border-gray-700 pb-4 mb-4">
              <div className="flex flex-col gap-3">
                <div className="text-center">
                  {selectedDiscardCard ? (
                    <span className="text-amber-400 font-semibold text-lg">
                      {getCardName(selectedDiscardCard, language)}
                    </span>
                  ) : (
                    <span className="text-gray-500 font-semibold text-lg">
                      {t.duel.searchDeck?.selectCardHint || 'Select a card'}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2 justify-center">
                  <DuelActionButton
                    onClick={() => {
                      // Find the current card reference in discard to ensure we have the latest instanceId
                      const currentCard = playerState.discard.find(c => c.instanceId === selectedDiscardCard?.instanceId);
                      if (currentCard) {
                        onMoveFromDiscardToHand?.(currentCard);
                      }
                      setSelectedDiscardCard(null);
                      setShowDiscardPile(false);
                    }}
                    icon={<Hand className="w-4 h-4" />}
                    label={t.duel.playerArea.toHand}
                    color="blue"
                    disabled={!selectedDiscardCard}
                  />
                  <DuelActionButton
                    onClick={() => {
                      const currentCard = playerState.discard.find(c => c.instanceId === selectedDiscardCard?.instanceId);
                      if (currentCard) {
                        onMoveFromDiscardToInk?.(currentCard);
                      }
                      setSelectedDiscardCard(null);
                      setShowDiscardPile(false);
                    }}
                    icon={<Droplet className="w-4 h-4" />}
                    label={t.duel.playerArea.inkZone}
                    color="cyan"
                    disabled={!selectedDiscardCard}
                  />
                  <DuelActionButton
                    onClick={() => {
                      const currentCard = playerState.discard.find(c => c.instanceId === selectedDiscardCard?.instanceId);
                      if (currentCard) {
                        onMoveFromDiscardToBoard?.(currentCard);
                      }
                      setSelectedDiscardCard(null);
                      setShowDiscardPile(false);
                    }}
                    icon={<Play className="w-4 h-4" />}
                    label={t.duel.playerArea.board}
                    color="green"
                    disabled={!selectedDiscardCard}
                  />

                  {/* Deck submenu */}
                  <div className="relative">
                    <DuelActionButton
                      onClick={() => selectedDiscardCard && setShowDiscardDeckSubmenu(!showDiscardDeckSubmenu)}
                      icon={<Layers className="w-4 h-4" />}
                      label="Deck"
                      color="purple"
                      disabled={!selectedDiscardCard}
                      suffix={<ChevronDown className={`w-4 h-4 transition-transform ${showDiscardDeckSubmenu ? 'rotate-180' : ''}`} />}
                    />
                    {showDiscardDeckSubmenu && selectedDiscardCard && (
                      <div className="absolute top-full left-0 mt-2 bg-gray-700 border border-gray-600 rounded-lg shadow-xl overflow-hidden min-w-[140px] z-10">
                        <button
                          onClick={() => {
                            const currentCard = playerState.discard.find(c => c.instanceId === selectedDiscardCard.instanceId);
                            if (currentCard) {
                              onMoveFromDiscardToDeck?.(currentCard, 'top');
                            }
                            setSelectedDiscardCard(null);
                            setShowDiscardPile(false);
                            setShowDiscardDeckSubmenu(false);
                          }}
                          className="w-full flex items-center gap-2 px-4 py-2 text-left text-white hover:bg-gray-600"
                        >
                          <ArrowUp className="w-4 h-4" />
                          {t.duel.hand.top}
                        </button>
                        <button
                          onClick={() => {
                            const currentCard = playerState.discard.find(c => c.instanceId === selectedDiscardCard.instanceId);
                            if (currentCard) {
                              onMoveFromDiscardToDeck?.(currentCard, 'shuffle');
                            }
                            setSelectedDiscardCard(null);
                            setShowDiscardPile(false);
                            setShowDiscardDeckSubmenu(false);
                          }}
                          className="w-full flex items-center gap-2 px-4 py-2 text-left text-white hover:bg-gray-600"
                        >
                          <Shuffle className="w-4 h-4" />
                          {t.duel.hand.shuffleIn}
                        </button>
                        <button
                          onClick={() => {
                            const currentCard = playerState.discard.find(c => c.instanceId === selectedDiscardCard.instanceId);
                            if (currentCard) {
                              onMoveFromDiscardToDeck?.(currentCard, 'bottom');
                            }
                            setSelectedDiscardCard(null);
                            setShowDiscardPile(false);
                            setShowDiscardDeckSubmenu(false);
                          }}
                          className="w-full flex items-center gap-2 px-4 py-2 text-left text-white hover:bg-gray-600"
                        >
                          <ArrowDown className="w-4 h-4" />
                          {t.duel.hand.bottom}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Cards list */}
            <div className="flex flex-wrap gap-3">
              {playerState.discard.map((card) => (
                <div
                  key={card.instanceId}
                  className={`cursor-pointer transition-all select-none ${
                    selectedDiscardCard?.instanceId === card.instanceId
                      ? 'ring-2 ring-white ring-offset-2 ring-offset-gray-800 rounded-lg scale-105'
                      : 'hover:scale-105'
                  }`}
                  onClick={() => setSelectedDiscardCard(
                    selectedDiscardCard?.instanceId === card.instanceId ? null : card
                  )}
                  onTouchStart={isTouchDevice ? () => {
                    discardLongPressTimerRef.current = setTimeout(() => {
                      setDiscardZoomCard(card);
                    }, 400);
                  } : undefined}
                  onTouchEnd={isTouchDevice ? () => {
                    if (discardLongPressTimerRef.current) {
                      clearTimeout(discardLongPressTimerRef.current);
                      discardLongPressTimerRef.current = null;
                    }
                  } : undefined}
                  onTouchMove={isTouchDevice ? () => {
                    if (discardLongPressTimerRef.current) {
                      clearTimeout(discardLongPressTimerRef.current);
                      discardLongPressTimerRef.current = null;
                    }
                  } : undefined}
                >
                  <DuelCard card={card} size="large" cropped={croppedCards} isLocation={false} hideLore={!showLoreOnCards} hideZoomButton={isTouchDevice} />
                </div>
              ))}
              {playerState.discard.length === 0 && (
                <p className="text-gray-500">{t.duel.playerArea.discardPileEmpty}</p>
              )}
            </div>
          </div>

          {/* Zoom modal for touch devices */}
          {discardZoomCard && createPortal(
            <div
              className="fixed inset-0 bg-black/80 flex items-center justify-center z-[10000]"
              onClick={(e) => { e.stopPropagation(); setDiscardZoomCard(null); }}
            >
              <img
                src={getLocalizedImageUrl(discardZoomCard.card, language)}
                alt={getCardName(discardZoomCard, language)}
                className="max-h-[80vh] max-w-[90vw] object-contain rounded-xl shadow-2xl"
              />
            </div>,
            document.body
          )}
        </div>,
        document.body
      )}

      {/* Floating bulk action bar when cards are selected */}
      {selectedCards.size > 0 && boardRef.current && createPortal(
        <div
          data-bulk-actions
          className="fixed flex items-center gap-3 px-4 py-2 bg-gray-900/95 border-2 border-purple-500 rounded-lg backdrop-blur-sm shadow-xl z-[9998] min-w-[600px]"
          style={{
            left: boardRef.current.getBoundingClientRect().left + boardRef.current.getBoundingClientRect().width / 2,
            top: boardRef.current.getBoundingClientRect().top - 50,
            transform: 'translateX(-50%)',
          }}
        >
          <span className="text-sm text-purple-300 font-medium">
            {t.duel.playerArea.cardsSelected.replace('{{count}}', String(selectedCards.size))}
          </span>
          <div className="flex items-center gap-1 flex-wrap">
            <DuelActionButton
              onClick={handleBulkTap}
              icon={<RotateCw className="w-3 h-3" />}
              label={t.duel.playerArea.tapAll}
              color="yellow"
              size="sm"
            />
            <DuelActionButton
              onClick={handleBulkUntap}
              icon={<RotateCcw className="w-3 h-3" />}
              label={t.duel.playerArea.untapAll}
              color="yellow"
              size="sm"
            />
            <DuelActionButton
              onClick={handleBulkDiscard}
              icon={<Trash className="w-3 h-3" />}
              label={t.duel.playerArea.discardAll}
              color="red"
              size="sm"
            />
            <DuelActionButton
              onClick={handleBulkReturnToHand}
              icon={<Hand className="w-3 h-3" />}
              label={t.duel.playerArea.toHand}
              color="blue"
              size="sm"
            />
            <DuelActionButton
              onClick={handleBulkMoveToInk}
              icon={<Droplet className="w-3 h-3" />}
              label={t.duel.playerArea.toInk}
              color="cyan"
              size="sm"
            />
            <DuelActionButton
              onClick={handleBulkAddMarker}
              icon={<Tag className="w-3 h-3" />}
              label={t.duel.playerArea.addMarker}
              color="orange"
              size="sm"
            />
            {selectedCardsHaveMarkers && (
              <DuelActionButton
                onClick={handleBulkClearMarkers}
                icon={<Eraser className="w-3 h-3" />}
                label={t.duel.playerArea.clearMarkers}
                color="orange"
                size="sm"
              />
            )}
          </div>
          <DuelActionButton
            onClick={clearSelection}
            icon={<X className="w-4 h-4" />}
            label={t.duel.lobby.cancel}
            color="gray"
            size="sm"
          />
        </div>,
        document.body
      )}

      {/* Zoom modal */}
      {zoomCard && (
        <div
          className="fixed inset-0 bg-black/40 z-50"
          onClick={() => setZoomCard(null)}
          onMouseMove={handleZoomMouseMove}
          onMouseUp={handleZoomMouseUp}
          onMouseLeave={handleZoomMouseUp}
        >
          <img
            src={zoomCard.url}
            alt={t.duel.playerArea.cardZoom}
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
  );
}
