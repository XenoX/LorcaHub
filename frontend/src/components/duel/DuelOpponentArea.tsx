import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import type { OpponentState, PlayerState, SpectatorGameState, CardInGame } from '../../types/duel.types';
import { CardType } from '../../types/card.types';
import { DuelCard } from './DuelCard';
import { DuelActionButton } from './DuelActionButton';
import { DuelDropZone } from './DuelDropZone';
import { useLanguage } from '../../i18n/LanguageContext';
import { getCardImageUrl, getLocalizedImageUrl } from '../../utils/cardImageUtils';
import { extractEdgeColor } from '../../utils/imageColorUtils';
import {
  Eye,
  Hand,
  Check,
  X,
  Target,
  MapPin,
  ZoomIn,
} from 'lucide-react';
import type { ClickModifier } from './DuelKeyboardShortcutsModal';
import { useIsTouchDevice } from '../../hooks/useInputMethod';

// Tailwind xl breakpoint
const XL_BREAKPOINT = 1280;

// Board card size based on window width (same for player and opponent)
type BoardCardSize = 'small' | 'medium' | 'large';
const getBoardCardSize = (windowWidth: number): BoardCardSize => {
  if (windowWidth >= 1440) return 'large';
  if (windowWidth >= 1280) return 'medium';
  if (windowWidth >= 1024) return 'medium';
  return 'small';
};

interface RevealedHandCard {
  instanceId: string;
  cardId: string;
  name: string;
  imageUrl: string;
  imageUrls?: Record<string, string>;
  cardNames?: Record<string, string>;
  cardType?: string;
  handIndex?: number;
}

interface DuelOpponentAreaProps {
  opponentState: OpponentState | PlayerState | null | undefined;
  isSpectator?: boolean;
  spectatorState?: SpectatorGameState;
  isPlayer2?: boolean;
  playerLabel?: string; // For spectators: "Joueur 1" or "Joueur 2" instead of "adversaire"
  onChooseHandCards?: (cardIndices: number[]) => void;
  chosenCardIndices?: number[];
  onChooseBoardCards?: (cardInstanceIds: string[]) => void;
  chosenBoardCardIds?: string[];
  selfTargetedBoardCardIds?: string[];
  revealedHandCards?: RevealedHandCard[];
  opponentJustDrew?: boolean;
  onViewStackedCards?: (card: CardInGame) => void;
  showLoreOnCards?: boolean;
  croppedCards?: boolean;
  quickTargetModifier?: ClickModifier;
  multiSelectModifier?: ClickModifier;
  // Drag state from hand - shows drop zones when true
  isDraggingFromHand?: boolean;
  // Team logo for background
  teamLogoUrl?: string | null;
  // Custom playmat URL (overrides team logo if set)
  playmatUrl?: string | null;
  // Number of cards inked this turn (for +X display)
  inkedThisTurn?: number;
}

export function DuelOpponentArea({
  opponentState,
  isSpectator = false,
  spectatorState,
  isPlayer2 = false,
  playerLabel,
  onChooseHandCards,
  chosenCardIndices,
  onChooseBoardCards,
  chosenBoardCardIds,
  selfTargetedBoardCardIds,
  revealedHandCards,
  opponentJustDrew = false,
  onViewStackedCards,
  showLoreOnCards = false,
  croppedCards = false,
  quickTargetModifier = 'alt',
  multiSelectModifier = 'ctrl',
  isDraggingFromHand = false,
  teamLogoUrl,
  playmatUrl,
  inkedThisTurn = 0,
}: DuelOpponentAreaProps) {
  const { t, language } = useLanguage();
  const [showDiscardPile, setShowDiscardPile] = useState(false);
  const [zoomCard, setZoomCard] = useState<{ url: string; isLocation: boolean } | null>(null);
  const [zoomPosition, setZoomPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  // Hover zoom state for revealed hand cards
  const [hoverZoomCard, setHoverZoomCard] = useState<{ url: string; name: string; instanceId: string } | null>(null);
  const [hoverZoomPosition, setHoverZoomPosition] = useState({ x: 0, y: 0 });
  const [logoBackgroundColor, setLogoBackgroundColor] = useState<string | null>(null);

  // Extract background color from team logo
  useEffect(() => {
    if (teamLogoUrl) {
      extractEdgeColor(teamLogoUrl).then(setLogoBackgroundColor);
    } else {
      setLogoBackgroundColor(null);
    }
  }, [teamLogoUrl]);

  // Clear hover zoom when the hovered card is no longer revealed
  useEffect(() => {
    if (hoverZoomCard) {
      // Check if card is still revealed via revealedHandCards prop
      const isInRevealedHandCards = revealedHandCards?.some(c => c.instanceId === hoverZoomCard.instanceId);
      // Check if card is still revealed via backend (isRevealed: true in opponent's hand)
      const isOpponent = opponentState && 'handCount' in opponentState;
      const handArray = isOpponent ? (opponentState as OpponentState).hand : [];
      const isInBackendRevealedCards = handArray.some(c => 'card' in c && (c as CardInGame).instanceId === hoverZoomCard.instanceId);

      if (!isInRevealedHandCards && !isInBackendRevealedCards) {
        setHoverZoomCard(null);
      }
    }
  }, [revealedHandCards, hoverZoomCard, opponentState]);
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [selectedBoardIds, setSelectedBoardIds] = useState<string[]>([]);
  const dragRef = useRef<{ startX: number; startY: number; initialX: number; initialY: number } | null>(null);

  // Ref for hand area positioning
  const handAreaRef = useRef<HTMLDivElement>(null);

  // Lasso selection state for opponent board
  const boardRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const [isLassoing, setIsLassoing] = useState(false);
  const [lassoStart, setLassoStart] = useState<{ x: number; y: number } | null>(null);
  const [lassoEnd, setLassoEnd] = useState<{ x: number; y: number } | null>(null);
  const justFinishedLasso = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);

  // Context menu state for touch devices
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; cardId: string } | null>(null);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressFiredRef = useRef(false);
  // Long press for revealed hand cards zoom
  const handCardLongPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handCardTouchStartRef = useRef<{ imageUrl: string; isLocation: boolean } | null>(null);
  const isTouchDevice = useIsTouchDevice();

  // Track potential click-to-deselect (mousedown position to detect if it's a click vs drag)
  const pendingDeselect = useRef<{ x: number; y: number; target: HTMLElement } | null>(null);

  // Global mousedown/mouseup to clear selection when clicking (not dragging) outside cards/buttons
  useEffect(() => {
    if (selectedBoardIds.length === 0) return;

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
        setSelectedBoardIds([]);
      }

      pendingDeselect.current = null;
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('mouseup', handleMouseUp);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [selectedBoardIds.length, multiSelectModifier]);

  // Track window width for responsive card overlap and card size
  const [windowWidth, setWindowWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1920);
  const isSmallScreen = windowWidth < XL_BREAKPOINT;
  // Track board card size based on window width
  const boardCardSize = getBoardCardSize(windowWidth);

  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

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
  // Board hooks: declared before the `!opponentState` early return below, because hooks must
  // run on every render (the opponent state arrives after the first renders).
  const opponentBoard = opponentState?.board;

  // Close context menu when clicking outside
  useEffect(() => {
    if (!contextMenu) return;
    const handleClick = () => setContextMenu(null);
    document.addEventListener('click', handleClick);
    document.addEventListener('touchstart', handleClick);
    return () => {
      document.removeEventListener('click', handleClick);
      document.removeEventListener('touchstart', handleClick);
    };
  }, [contextMenu]);

  // Separate location cards from non-location cards (declared early for use in handlers)
  const locationCards = useMemo(
    () => (opponentBoard ?? []).filter(c => c.card.type === CardType.LOCATION),
    [opponentBoard]
  );

  // Separate item cards from other cards
  const itemCards = useMemo(
    () => (opponentBoard ?? []).filter(c => c.card.type === CardType.ITEM),
    [opponentBoard]
  );

  // Main board: only CHARACTER and ACTION cards (not ITEM, not LOCATION)
  const mainBoardCards = useMemo(
    () => (opponentBoard ?? []).filter(c =>
      c.card.type !== CardType.LOCATION && c.card.type !== CardType.ITEM
    ),
    [opponentBoard]
  );

  // Combined board cards: characters first, then locations
  const combinedBoardCards = useMemo(
    () => [...mainBoardCards, ...locationCards],
    [mainBoardCards, locationCards]
  );

  // Target all selected cards
  const handleTargetSelected = () => {
    if (selectedBoardIds.length > 0 && onChooseBoardCards) {
      onChooseBoardCards(selectedBoardIds);
      setSelectedBoardIds([]);
    }
  };

  // Clear selection
  const clearBoardSelection = useCallback(() => {
    setSelectedBoardIds([]);
  }, []);

  // Lasso selection handlers for opponent board
  const handleBoardMouseDown = useCallback((e: React.MouseEvent) => {
    // Only start lasso on left click, not spectator, and not CTRL/CMD (which is for selection)
    if (e.button !== 0 || isSpectator) return;
    if (e.ctrlKey || e.metaKey) return; // CTRL+click is for card selection, not lasso

    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return;

    e.preventDefault(); // Prevent text selection during drag
    setIsLassoing(true);
    setLassoStart({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    setLassoEnd({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  }, [isSpectator]);

  // Use document-level listeners for mousemove/mouseup during lasso (to capture even outside board)
  useEffect(() => {
    if (!isLassoing) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!boardRef.current || !lassoStart) return;

      const rect = boardRef.current.getBoundingClientRect();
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
        const newSelectedIds: string[] = [];
        const boardRect = boardRef.current.getBoundingClientRect();

        // Check all board cards
        [...mainBoardCards, ...itemCards, ...locationCards].forEach((card) => {
          const cardEl = cardRefs.current.get(card.instanceId);
          if (!cardEl) return;

          const cardRect = cardEl.getBoundingClientRect();
          // Convert card rect to board-relative coordinates
          const cardBounds = {
            left: cardRect.left - boardRect.left,
            right: cardRect.right - boardRect.left,
            top: cardRect.top - boardRect.top,
            bottom: cardRect.bottom - boardRect.top,
          };

          // Check if card intersects with lasso rectangle (any overlap)
          const intersects =
            cardBounds.left < lassoRect.right &&
            cardBounds.right > lassoRect.left &&
            cardBounds.top < lassoRect.bottom &&
            cardBounds.bottom > lassoRect.top;

          if (intersects) {
            newSelectedIds.push(card.instanceId);
          }
        });

        setSelectedBoardIds(newSelectedIds);
      }
    };

    const handleMouseUp = () => {
      // Keep the selection, only stop lassoing
      justFinishedLasso.current = true;
      // Reset flag after a short delay (after click event fires)
      setTimeout(() => { justFinishedLasso.current = false; }, 100);
      setIsLassoing(false);
      setLassoStart(null);
      setLassoEnd(null);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isLassoing, lassoStart, mainBoardCards, itemCards, locationCards]);

  if (!opponentState) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-900/30">
        <span className="text-gray-500">
          {playerLabel
            ? (t.duel.opponentArea.waitingPlayer || t.duel.opponentArea.waiting).replace('{{player}}', playerLabel)
            : t.duel.opponentArea.waiting
          }
        </span>
      </div>
    );
  }

  // Type guard for OpponentState vs PlayerState
  const isOpponentState = 'handCount' in opponentState;

  // La visibilité de la main est déterminée par le type de données reçues du backend
  // PlayerState = main visible (hand array), OpponentState = main cachée (handCount)
  // Le backend envoie déjà le bon type selon les permissions (room.spectatorCanSeeHands ou room.revealedHands)
  // Avec revealedHands, OpponentState.hand contient des CardInGame[] au lieu de HiddenCard[]
  void (isSpectator && spectatorState); // Keep for potential future use

  // Check if hand cards are visible (CardInGame with 'card' property vs HiddenCard with 'hidden')
  const handHasVisibleCards = isOpponentState
    ? (opponentState as OpponentState).hand.length > 0 && 'card' in (opponentState as OpponentState).hand[0]
    : true;
  const canSeeHand = !isOpponentState || handHasVisibleCards;

  const handCount = isOpponentState ? opponentState.handCount : opponentState.hand.length;
  const deckCount = isOpponentState ? opponentState.deckCount : opponentState.deck.length;

  // Calculate card overlap based on hand count and window width
  // More negative = cards closer together
  const getOpponentCardOverlap = (): string => {
    const cardCount = handCount;

    // Small screens (< 1024px) - cards must be very close
    if (windowWidth < 1024) {
      if (cardCount > 10) return '-70px';
      if (cardCount > 7) return '-60px';
      if (cardCount > 5) return '-50px';
      return '-40px';
    }

    // Medium screens (1024px - 1440px)
    if (windowWidth < 1440) {
      if (cardCount > 12) return '-60px';
      if (cardCount > 9) return '-50px';
      if (cardCount > 6) return '-40px';
      return '-30px';
    }

    // Large screens (>= 1440px) - more space available
    if (cardCount > 12) return '-50px';
    if (cardCount > 9) return '-40px';
    if (cardCount > 6) return '-30px';
    return '-20px';
  };

  const cardOverlap = getOpponentCardOverlap();

  const handleCardClick = (index: number) => {
    // Spectators cannot select cards, and only allow selection when onChooseHandCards is available
    if (isSpectator || !onChooseHandCards) return;
    setSelectedIndices(prev =>
      prev.includes(index)
        ? prev.filter(i => i !== index)
        : [...prev, index]
    );
  };

  const handleConfirmSelection = () => {
    if (selectedIndices.length > 0 && onChooseHandCards) {
      onChooseHandCards(selectedIndices);
    }
    setSelectedIndices([]);
  };

  const handleCancelSelection = () => {
    setSelectedIndices([]);
  };

  // Handle modifier+click to toggle selection or quick target (using capture phase to intercept before DuelCard)
  const handleBoardCardClickCapture = (instanceId: string, e: React.MouseEvent) => {
    // Check which modifier is pressed
    const isQuickTargetModifierPressed =
      (quickTargetModifier === 'alt' && e.altKey) ||
      (quickTargetModifier === 'shift' && e.shiftKey) ||
      (quickTargetModifier === 'ctrl' && (e.ctrlKey || e.metaKey));

    const isMultiSelectModifierPressed =
      (multiSelectModifier === 'alt' && e.altKey) ||
      (multiSelectModifier === 'shift' && e.shiftKey) ||
      (multiSelectModifier === 'ctrl' && (e.ctrlKey || e.metaKey));

    // Multi-select takes precedence if pressed (and not the same as quick target) - not for spectators
    if (isMultiSelectModifierPressed && multiSelectModifier !== quickTargetModifier && !isSpectator) {
      e.stopPropagation();
      e.preventDefault();
      setSelectedBoardIds(prev =>
        prev.includes(instanceId)
          ? prev.filter(id => id !== instanceId)
          : [...prev, instanceId]
      );
    } else if (isQuickTargetModifierPressed && onChooseBoardCards && !isSpectator) {
      e.stopPropagation();
      e.preventDefault();
      // Clear selection so targeting animation is visible
      setSelectedBoardIds([]);
      onChooseBoardCards([instanceId]);
    }
  };

  const handleQuickTarget = (instanceId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (onChooseBoardCards) {
      onChooseBoardCards([instanceId]);
    }
  };

  // Context menu for targeting on touch devices (right-click only, not long press)
  const handleCardContextMenu = (cardId: string, e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    e.stopPropagation();
    // In touch mode, context menu is handled by long press - skip right-click handler
    if (isTouchDevice) return;
    if (isSpectator || !onChooseBoardCards) return;

    const clientX = 'touches' in e ? e.touches[0]?.clientX ?? 0 : e.clientX;
    const clientY = 'touches' in e ? e.touches[0]?.clientY ?? 0 : e.clientY;
    setContextMenu({ x: clientX, y: clientY, cardId });
  };

  const handleContextMenuTarget = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (contextMenu && onChooseBoardCards) {
      onChooseBoardCards([contextMenu.cardId]);
    }
    // Delay closing menu to prevent ghost click on touch devices
    setTimeout(() => setContextMenu(null), 50);
  };

  const handleLongPressStart = (cardId: string, e: React.TouchEvent | React.MouseEvent) => {
    const el = (e.currentTarget as HTMLElement);
    longPressFiredRef.current = false;
    longPressTimerRef.current = setTimeout(() => {
      longPressFiredRef.current = true;
      const cardRect = el.getBoundingClientRect();
      const menuWidth = 140;
      let x = cardRect.right + 4;
      if (x + menuWidth > window.innerWidth) {
        x = cardRect.left - menuWidth - 4;
      }
      if (x < 10) x = 10;
      setContextMenu({ x, y: cardRect.top, cardId });
    }, 400);
  };

  // Capture click after long press to prevent zoom from firing
  const handleLongPressClickCapture = (e: React.MouseEvent) => {
    if (longPressFiredRef.current) {
      e.stopPropagation();
      e.preventDefault();
      longPressFiredRef.current = false;
    }
  };

  const handleLongPressEnd = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  // Long press handlers for revealed hand cards zoom (touch devices)
  const handleHandCardLongPressStart = (imageUrl: string, isLocation: boolean) => {
    handCardTouchStartRef.current = { imageUrl, isLocation };
    handCardLongPressTimerRef.current = setTimeout(() => {
      if (handCardTouchStartRef.current) {
        setZoomCard({ url: handCardTouchStartRef.current.imageUrl, isLocation: handCardTouchStartRef.current.isLocation });
      }
    }, 400);
  };

  const handleHandCardLongPressEnd = () => {
    if (handCardLongPressTimerRef.current) {
      clearTimeout(handCardLongPressTimerRef.current);
      handCardLongPressTimerRef.current = null;
    }
    handCardTouchStartRef.current = null;
  };


  // Calculate fan transform for opponent hand cards (similar to DuelHand but inverted)
  const getOpponentFanTransform = (index: number, total: number, isActive: boolean) => {
    const maxAngle = Math.min(10, total * 1.2);
    const normalizedPos = total > 1 ? (index - (total - 1) / 2) / ((total - 1) / 2) : 0;
    // Invert rotation for opponent (face-to-face simulation)
    // For player 2 (bottom), use normal rotation like player's hand
    const rotation = isPlayer2 ? normalizedPos * maxAngle : -normalizedPos * maxAngle;
    const spreadX = normalizedPos * 15;
    // For opponent (top): cards extend slightly into container to show more content
    // For player 2 (bottom): cards positioned higher to show more content
    const translateY = isPlayer2
      ? (isActive ? -10 : 5)  // Cards positioned higher to show more content
      : (isActive ? 10 : -5); // Cards positioned lower to show more content

    return {
      transform: `translateY(${translateY}%) translateX(${spreadX}px) rotate(${rotation}deg)`,
      transformOrigin: isPlayer2 ? 'center top' : 'center bottom',
    };
  };

  // For spectators viewing player 2 (bottom), don't rotate the board
  const shouldRotate = !isPlayer2;

  // For spectators, use flex-1 to share space equally; for regular opponents, use flex-[1.2] to give more space
  const heightClass = isSpectator ? 'flex-1 min-h-0' : 'flex-[1.2] min-h-[35vh]';

  // For player 2 (bottom in spectator view), reverse the order so hand is at bottom
  const flexDirection = isPlayer2 ? 'flex-col-reverse' : 'flex-col';

  return (
    <div ref={rootRef} className={`${heightClass} flex ${flexDirection} bg-gray-900/30 ${shouldRotate ? 'rotate-180' : ''} relative overflow-hidden`}>
      {/* Custom playmat background - covers entire zone including hand */}
      {playmatUrl && (
        <div
          className="absolute inset-0 pointer-events-none z-0"
          style={{
            backgroundImage: `url(${playmatUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'top center',
            opacity: 0.5,
          }}
        />
      )}
      <div className={`${shouldRotate ? 'rotate-180' : ''} h-full flex ${flexDirection} relative z-[1]`}>
        {/* Hand (hidden or visible for spectators) with Deck & Discard on the right */}
        {/* For player 2 (bottom): items-start so cards extend downward; for opponent (top): items-end so cards extend upward */}
        <div className={`h-24 flex ${isPlayer2 ? 'items-start' : 'items-end'} justify-between px-4 overflow-visible relative flex-shrink-0`}>
          {/* Team logo background color behind hand (for non-transparent logos) - only when no playmat */}
          {!playmatUrl && teamLogoUrl && logoBackgroundColor && (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{ backgroundColor: logoBackgroundColor }}
            />
          )}
          {/* Hand zone - centered */}
          <div ref={handAreaRef} className="flex-1 flex items-end justify-center relative">
          {canSeeHand ? (
            // Can see opponent's hand (spectator with permission or revealedHands mode)
            // Cast hand to CardInGame[] since we checked canSeeHand
            ((isOpponentState ? (opponentState as OpponentState).hand : (opponentState as PlayerState).hand) as CardInGame[]).map((card, index) => {
              const total = handCount;
              const isChosen = chosenCardIndices?.includes(index);
              const fanStyle = getOpponentFanTransform(index, total, false);
              const isLocation = card.card.type === CardType.LOCATION;
              return (
                <div
                  key={card.instanceId}
                  onClick={() => setZoomCard({ url: getCardImageUrl(card, language), isLocation })}
                  style={{
                    ...fanStyle,
                    marginLeft: index > 0 ? cardOverlap : '0',
                    zIndex: index,
                  }}
                  className="relative transition-all duration-200 flex-shrink-0 cursor-pointer hover:scale-105"
                >
                  <div className={`${shouldRotate ? 'rotate-180' : ''} ${isChosen ? 'ring-2 ring-red-500 rounded-lg' : ''}`}>
                    <DuelCard card={card} size="medium" isLocation={false} />
                  </div>
                  {isChosen && (
                    <div className={`absolute inset-0 flex items-center justify-center bg-red-500/20 rounded ${shouldRotate ? 'rotate-180' : ''}`}>
                      <Hand className="w-5 h-5 text-red-400" />
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <>
              {/* Render hand cards at their correct positions */}
              {Array.from({ length: handCount }).map((_, index) => {
                // Check if there's a revealed card at this position
                // First try to match by handIndex (for single card reveals from revealedHandCards prop)
                // Then check if the card in hand array is a CardInGame (has 'card' property = revealed via isRevealed)
                const revealedCard = revealedHandCards?.find(c => c.handIndex === index)
                  ?? (revealedHandCards?.length === handCount ? revealedHandCards[index] : undefined);

                // Check if the card from backend hand array is revealed (CardInGame vs HiddenCard)
                const handArray = isOpponentState ? (opponentState as OpponentState).hand : [];
                const handCardAtIndex = handArray[index];
                const isCardInGameFromBackend = handCardAtIndex && 'card' in handCardAtIndex;
                const backendRevealedCard = isCardInGameFromBackend ? handCardAtIndex as CardInGame : null;

                const isLastCard = index === handCount - 1;
                const isNewlyDrawn = opponentJustDrew && isLastCard && !revealedCard && !backendRevealedCard;
                const isSelected = selectedIndices.includes(index);
                const isChosen = chosenCardIndices?.includes(index);
                const isActive = isSelected || isNewlyDrawn;
                const fanStyle = getOpponentFanTransform(index, handCount, isActive);

                // Priority: revealedHandCards prop > backend revealed card > hidden
                if (revealedCard) {
                  // Render revealed card from revealedHandCards prop
                  const canSelect = !isSpectator && onChooseHandCards;
                  const imageUrl = getLocalizedImageUrl(revealedCard, language);
                  const isLocationCard = revealedCard.cardType === 'LOCATION';
                  return (
                    <div
                      key={revealedCard.instanceId}
                      onClick={() => canSelect ? handleCardClick(index) : setZoomCard({ url: imageUrl, isLocation: isLocationCard })}
                      onMouseEnter={!isTouchDevice ? () => setHoverZoomCard({ url: imageUrl, name: revealedCard.name, instanceId: revealedCard.instanceId }) : undefined}
                      onMouseMove={!isTouchDevice ? (e) => setHoverZoomPosition({ x: e.clientX, y: e.clientY }) : undefined}
                      onMouseLeave={!isTouchDevice ? () => setHoverZoomCard(null) : undefined}
                      onTouchStart={isTouchDevice ? () => handleHandCardLongPressStart(imageUrl, isLocationCard) : undefined}
                      onTouchEnd={isTouchDevice ? handleHandCardLongPressEnd : undefined}
                      onTouchMove={isTouchDevice ? handleHandCardLongPressEnd : undefined}
                      style={{
                        ...fanStyle,
                        marginLeft: index > 0 ? cardOverlap : '0',
                        zIndex: index,
                      }}
                      className={`relative transition-all duration-200 flex-shrink-0 cursor-pointer ${
                        canSelect ? 'hover:scale-105 hover:-translate-y-4' : 'hover:scale-105'
                      }`}
                    >
                      <img
                        src={imageUrl}
                        alt={revealedCard.name}
                        className={`w-24 h-auto rounded shadow-lg border-2 transition-all ${shouldRotate ? 'rotate-180' : ''} ${
                          isSelected
                            ? 'border-yellow-400 ring-2 ring-yellow-400'
                            : isChosen
                            ? 'border-red-500 ring-2 ring-red-500'
                            : 'border-yellow-500 hover:border-yellow-300'
                        }`}
                      />
                      {isSelected && (
                        <div className="absolute inset-0 flex items-center justify-center bg-yellow-400/20 rounded">
                          <Check className="w-5 h-5 text-yellow-400" />
                        </div>
                      )}
                      {isChosen && !isSelected && (
                        <div className="absolute inset-0 flex items-center justify-center bg-red-500/20 rounded">
                          <Hand className="w-5 h-5 text-red-400" />
                        </div>
                      )}
                    </div>
                  );
                }

                if (backendRevealedCard) {
                  // Render revealed card from backend (isRevealed: true)
                  const canSelect = !isSpectator && onChooseHandCards;
                  const imageUrl = getCardImageUrl(backendRevealedCard, language);
                  const isLocation = backendRevealedCard.card.type === CardType.LOCATION;
                  const cardName = backendRevealedCard.card.fullName || backendRevealedCard.card.name;
                  return (
                    <div
                      key={backendRevealedCard.instanceId}
                      onClick={() => canSelect ? handleCardClick(index) : setZoomCard({ url: imageUrl, isLocation })}
                      onMouseEnter={!isTouchDevice ? () => setHoverZoomCard({ url: imageUrl, name: cardName, instanceId: backendRevealedCard.instanceId }) : undefined}
                      onMouseMove={!isTouchDevice ? (e) => setHoverZoomPosition({ x: e.clientX, y: e.clientY }) : undefined}
                      onMouseLeave={!isTouchDevice ? () => setHoverZoomCard(null) : undefined}
                      onTouchStart={isTouchDevice ? () => handleHandCardLongPressStart(imageUrl, isLocation) : undefined}
                      onTouchEnd={isTouchDevice ? handleHandCardLongPressEnd : undefined}
                      onTouchMove={isTouchDevice ? handleHandCardLongPressEnd : undefined}
                      style={{
                        ...fanStyle,
                        marginLeft: index > 0 ? cardOverlap : '0',
                        zIndex: index,
                      }}
                      className={`relative transition-all duration-200 flex-shrink-0 cursor-pointer ${
                        canSelect ? 'hover:scale-105 hover:-translate-y-4' : 'hover:scale-105'
                      }`}
                    >
                      <div className={`${shouldRotate ? 'rotate-180' : ''} ${isChosen ? 'ring-2 ring-red-500 rounded-lg' : ''}`}>
                        <DuelCard card={backendRevealedCard} size="medium" isLocation={false} />
                      </div>
                      {isSelected && (
                        <div className="absolute inset-0 flex items-center justify-center bg-yellow-400/20 rounded">
                          <Check className="w-5 h-5 text-yellow-400" />
                        </div>
                      )}
                      {isChosen && !isSelected && (
                        <div className="absolute inset-0 flex items-center justify-center bg-red-500/20 rounded">
                          <Hand className="w-5 h-5 text-red-400" />
                        </div>
                      )}
                    </div>
                  );
                }

                // Render hidden card (card back)
                const canSelectHidden = !isSpectator && onChooseHandCards;
                return (
                  <div
                    key={`back-${index}`}
                    onClick={() => handleCardClick(index)}
                    style={{
                      ...fanStyle,
                      marginLeft: index > 0 ? cardOverlap : '0',
                      zIndex: isNewlyDrawn ? 45 : index,
                    }}
                    className={`relative transition-all duration-200 flex-shrink-0 ${
                      canSelectHidden
                        ? 'cursor-pointer hover:scale-105 hover:-translate-y-4'
                        : ''
                    }`}
                  >
                    <img
                      src="/card-back.png"
                      alt="Card back"
                      className={`w-24 h-auto rounded shadow-lg border-2 transition-all ${shouldRotate ? 'rotate-180' : ''} ${
                        isSelected
                          ? 'border-yellow-400 ring-2 ring-yellow-400'
                          : isChosen
                          ? 'border-red-500 ring-2 ring-red-500'
                          : isNewlyDrawn
                          ? 'border-green-500 ring-2 ring-green-500 animate-pulse'
                          : 'border-gray-700'
                      }`}
                    />
                    {isSelected && (
                      <div className="absolute inset-0 flex items-center justify-center bg-yellow-400/20 rounded">
                        <Check className="w-5 h-5 text-yellow-400" />
                      </div>
                    )}
                    {isChosen && !isSelected && (
                      <div className="absolute inset-0 flex items-center justify-center bg-red-500/20 rounded">
                        <Hand className="w-5 h-5 text-red-400" />
                      </div>
                    )}
                  </div>
                );
              })}
            </>
          )}
          </div>

          {/* Deck & Discard - on the right, styled as cards */}
          <div className={`flex ${isPlayer2 ? 'items-start' : 'items-end'} gap-1 ml-4 flex-shrink-0`}>
            {/* Discard pile */}
            <button
              onClick={() => setShowDiscardPile(!showDiscardPile)}
              className="w-24 aspect-[2.5/3.5] bg-gray-800 rounded-lg border-2 border-gray-700 hover:border-purple-500 transition-colors relative overflow-hidden flex-shrink-0"
            >
              {opponentState.discard.length > 0 ? (
                <img
                  src={getCardImageUrl(opponentState.discard[opponentState.discard.length - 1], language)}
                  alt="Top of discard"
                  className={`absolute inset-0 w-full h-full object-cover object-top opacity-70 rounded-lg ${shouldRotate ? 'rotate-180' : ''}`}
                />
              ) : null}
              <div className={`absolute inset-0 flex ${shouldRotate ? 'items-start pt-10' : 'items-end pb-10'} justify-center z-10`}>
                <span className="text-lg font-bold text-white bg-black/50 px-1.5 rounded">{opponentState.discard.length}</span>
              </div>
            </button>

            {/* Deck */}
            <div className="w-24 aspect-[2.5/3.5] bg-gray-800 rounded-lg border-2 border-gray-700 relative overflow-hidden flex-shrink-0">
              <img
                src="/card-back.png"
                alt="Deck"
                className={`absolute inset-0 w-full h-full object-cover opacity-80 ${shouldRotate ? 'rotate-180' : ''}`}
              />
              <div className={`absolute inset-0 flex ${shouldRotate ? 'items-start pt-10' : 'items-end pb-10'} justify-center z-10`}>
                <span className="text-lg font-bold text-white bg-black/50 px-1.5 rounded">{deckCount}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Board area */}
        <div
          ref={boardRef}
          className="flex-1 p-2 flex gap-2 overflow-hidden min-h-0 relative select-none"
          onMouseDown={handleBoardMouseDown}
        >
          {/* Team logo background (only when no playmat) */}
          {!playmatUrl && (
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
              {teamLogoUrl && logoBackgroundColor && (
                <div
                  className="absolute inset-0 pointer-events-none z-0"
                  style={{
                    backgroundColor: logoBackgroundColor,
                  }}
                />
              )}
              {/* Team logo - centered in board area */}
              {teamLogoUrl && (
                <div
                  className="absolute inset-0 flex items-center justify-center pointer-events-none z-[2]"
                  style={{ opacity: logoBackgroundColor ? 0.35 : 0.12 }}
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
          {/* Board - Center */}
          <div className="flex-1 flex flex-col gap-2 min-w-0">
            {/* Board zones container - always column, locations always at bottom */}
            <div className="flex-1 flex flex-col min-h-0 gap-2 relative">
              {/* Reveal drop zone - shown when dragging from hand (player's own board) */}
              {!isSpectator && isDraggingFromHand && (
                <DuelDropZone
                  id="reveal"
                  label={t.duel.hand.revealed}
                  icon={<Eye className="w-8 h-8" />}
                  color="yellow"
                  isVisible={true}
                />
              )}
              {/* Main board and items row */}
              <div className={`flex-1 flex min-h-0 gap-2 ${itemCards.length > 0 ? 'flex-col xl:flex-row' : 'flex-col'}`}>
              {/* Cards on board - Combined zone for Characters and Locations */}
              <div className="flex-1 rounded-lg p-2 overflow-auto min-h-[120px] relative">
              <div className={`flex flex-wrap ${croppedCards ? 'gap-2' : 'gap-6'} content-start min-h-full`}>
                {combinedBoardCards.map((card, index) => {
                  const isLocation = card.card.type === CardType.LOCATION;
                  // Check if this is the first location card to add a line break
                  const isFirstLocation = isLocation && (index === 0 || combinedBoardCards[index - 1].card.type !== CardType.LOCATION);
                  const locationMarker = card.markers?.find(m => m.type === 'location');

                  // Card size and cropping based on type
                  const cardSize = isLocation
                    ? (isSmallScreen ? 'xsmall' : 'small')
                    : boardCardSize;
                  const isCropped = isLocation ? isSmallScreen : croppedCards;
                  const tapRotation = isCropped ? 90 : 33;

                  return (
                    <React.Fragment key={card.instanceId}>
                    {/* Line break before first location */}
                    {isFirstLocation && <div className="w-full h-0" />}
                    <div
                      ref={(el) => { if (el) cardRefs.current.set(card.instanceId, el); }}
                      data-card
                      onClickCapture={(e) => { if (isTouchDevice) handleLongPressClickCapture(e); handleBoardCardClickCapture(card.instanceId, e); }}
                      onContextMenu={(e) => handleCardContextMenu(card.instanceId, e)}
                      onTouchStart={isTouchDevice ? (e) => handleLongPressStart(card.instanceId, e) : undefined}
                      onTouchEnd={isTouchDevice ? handleLongPressEnd : undefined}
                      onTouchMove={isTouchDevice ? handleLongPressEnd : undefined}
                      onMouseDown={isTouchDevice ? (e) => handleLongPressStart(card.instanceId, e) : undefined}
                      onMouseUp={isTouchDevice ? handleLongPressEnd : undefined}
                      className={`relative transition-all group/card cursor-pointer ${
                        selectedBoardIds.includes(card.instanceId)
                          ? 'ring-2 ring-orange-400 rounded-lg scale-105'
                          : ''
                      } ${isTouchDevice ? (card.isTapped ? 'z-0' : 'z-10') : (card.isTapped ? 'z-0 hover:z-20' : 'z-10 hover:z-20')}`}
                      style={card.isTapped ? { transform: `rotate(${tapRotation}deg)`, transformOrigin: 'center' } : undefined}
                    >
                      <DuelCard
                        card={card}
                        size={cardSize}
                        cropped={isCropped}
                        tapRotation={0}
                        isLocation={isLocation}
                        hideLore={!showLoreOnCards}
                        isOpponent
                        disableZoom={selectedBoardIds.length > 0}
                        hideZoomButton={isTouchDevice}
                        onViewStackedCards={() => onViewStackedCards?.(card)}
                        onContextMenu={(e) => handleCardContextMenu(card.instanceId, e)}
                      />
                      {/* Location marker indicator (only for non-location cards) */}
                      {!isLocation && locationMarker && (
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
                      {/* Quick target button on hover (hidden on touch and when selection active) */}
                      {!isSpectator && !isTouchDevice && selectedBoardIds.length === 0 && onChooseBoardCards && (
                        <button
                          onClick={(e) => handleQuickTarget(card.instanceId, e)}
                          className={`absolute ${isLocation ? 'top-1 right-1' : '-top-2 -right-2'} bg-orange-500 hover:bg-orange-600 rounded-full ${isLocation ? 'p-1' : 'p-1.5'} z-20 opacity-0 group-hover/card:opacity-100 transition-opacity`}
                          title={t.duel.opponentArea.target}
                        >
                          <Target className={`${isLocation ? 'w-3 h-3' : 'w-4 h-4'} text-white`} />
                        </button>
                      )}
                      {selectedBoardIds.includes(card.instanceId) && (
                        <div className={`absolute ${isLocation ? 'top-1 right-1' : '-top-1 -right-1'} bg-orange-500 rounded-full p-0.5 z-10`}>
                          <Check className="w-3 h-3 text-white" />
                        </div>
                      )}
                      {/* Sonar targeting effect - orange for opponent targeting, cyan for self-targeting */}
                      {(chosenBoardCardIds?.includes(card.instanceId) || selfTargetedBoardCardIds?.includes(card.instanceId)) && !selectedBoardIds.includes(card.instanceId) && (
                        <>
                          <div className={`absolute inset-0 rounded-lg animate-pulse pointer-events-none ${selfTargetedBoardCardIds?.includes(card.instanceId) ? 'bg-cyan-500/30' : 'bg-orange-500/30'}`} />
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden rounded-lg">
                            <div className={`absolute w-12 h-12 rounded-full border-4 animate-[sonar_1.2s_ease-out_infinite] ${selfTargetedBoardCardIds?.includes(card.instanceId) ? 'border-cyan-400' : 'border-orange-400'}`} />
                            <div className={`absolute w-12 h-12 rounded-full border-4 animate-[sonar_1.2s_ease-out_infinite_0.4s] ${selfTargetedBoardCardIds?.includes(card.instanceId) ? 'border-cyan-400' : 'border-orange-400'}`} />
                            <div className={`absolute w-12 h-12 rounded-full border-4 animate-[sonar_1.2s_ease-out_infinite_0.8s] ${selfTargetedBoardCardIds?.includes(card.instanceId) ? 'border-cyan-400' : 'border-orange-400'}`} />
                          </div>
                        </>
                      )}
                    </div>
                    </React.Fragment>
                  );
                })}
              </div>
            </div>

              {/* Item cards zone - Between main board and locations */}
              {itemCards.length > 0 && (
                <div className="h-28 xl:h-auto xl:w-72 p-2 flex-shrink-0 overflow-visible">
                  <div className="flex xl:flex-row xl:flex-wrap gap-2 items-center xl:items-start xl:justify-center xl:content-start h-full xl:overflow-y-auto overflow-x-auto overflow-y-visible">
                    {itemCards.map((card) => {
                      const itemCropped = isSmallScreen || croppedCards;
                      const itemTapRotation = itemCropped ? 90 : 33;
                      return (
                      <div
                        key={card.instanceId}
                        ref={(el) => { if (el) cardRefs.current.set(card.instanceId, el); }}
                        data-card
                        onClickCapture={(e) => { if (isTouchDevice) handleLongPressClickCapture(e); handleBoardCardClickCapture(card.instanceId, e); }}
                        onContextMenu={(e) => handleCardContextMenu(card.instanceId, e)}
                        onTouchStart={isTouchDevice ? (e) => handleLongPressStart(card.instanceId, e) : undefined}
                        onTouchEnd={isTouchDevice ? handleLongPressEnd : undefined}
                        onTouchMove={isTouchDevice ? handleLongPressEnd : undefined}
                        onMouseDown={isTouchDevice ? (e) => handleLongPressStart(card.instanceId, e) : undefined}
                        onMouseUp={isTouchDevice ? handleLongPressEnd : undefined}
                        className={`relative group/card flex-shrink-0 cursor-pointer transition-transform ${
                          selectedBoardIds.includes(card.instanceId)
                            ? 'ring-2 ring-orange-400 rounded-lg scale-105'
                            : ''
                        } ${isTouchDevice ? (card.isTapped ? 'z-0' : 'z-10') : (card.isTapped ? 'z-0 hover:z-20' : 'z-10 hover:z-20')}`}
                        style={card.isTapped ? { transform: `rotate(${itemTapRotation}deg)`, transformOrigin: 'center' } : undefined}
                      >
                        <DuelCard
                          card={card}
                          size={isSmallScreen ? 'small' : 'medium'}
                          cropped={itemCropped}
                          tapRotation={0}
                          isLocation={false}
                          isOpponent
                          disableZoom={selectedBoardIds.length > 0}
                          hideZoomButton={isTouchDevice}
                          onViewStackedCards={() => onViewStackedCards?.(card)}
                          onContextMenu={(e) => handleCardContextMenu(card.instanceId, e)}
                        />
                        {/* Quick target button on hover (hidden on touch and when selection active) */}
                        {!isSpectator && !isTouchDevice && selectedBoardIds.length === 0 && onChooseBoardCards && (
                          <button
                            onClick={(e) => handleQuickTarget(card.instanceId, e)}
                            className="absolute -top-1 -right-1 bg-orange-500 hover:bg-orange-600 rounded-full p-1 z-20 opacity-0 group-hover/card:opacity-100 transition-opacity"
                            title={t.duel.opponentArea.target}
                          >
                            <Target className="w-3 h-3 text-white" />
                          </button>
                        )}
                        {selectedBoardIds.includes(card.instanceId) && (
                          <div className="absolute -top-1 -right-1 bg-orange-500 rounded-full p-0.5 z-10">
                            <Check className="w-3 h-3 text-white" />
                          </div>
                        )}
                        {/* Sonar targeting effect - orange for opponent targeting, cyan for self-targeting */}
                        {(chosenBoardCardIds?.includes(card.instanceId) || selfTargetedBoardCardIds?.includes(card.instanceId)) && !selectedBoardIds.includes(card.instanceId) && (
                          <>
                            <div className={`absolute inset-0 rounded-lg animate-pulse pointer-events-none ${selfTargetedBoardCardIds?.includes(card.instanceId) ? 'bg-cyan-500/30' : 'bg-orange-500/30'}`} />
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden rounded-lg">
                              <div className={`absolute w-12 h-12 rounded-full border-4 animate-[sonar_1.2s_ease-out_infinite] ${selfTargetedBoardCardIds?.includes(card.instanceId) ? 'border-cyan-400' : 'border-orange-400'}`} />
                              <div className={`absolute w-12 h-12 rounded-full border-4 animate-[sonar_1.2s_ease-out_infinite_0.4s] ${selfTargetedBoardCardIds?.includes(card.instanceId) ? 'border-cyan-400' : 'border-orange-400'}`} />
                              <div className={`absolute w-12 h-12 rounded-full border-4 animate-[sonar_1.2s_ease-out_infinite_0.8s] ${selfTargetedBoardCardIds?.includes(card.instanceId) ? 'border-cyan-400' : 'border-orange-400'}`} />
                            </div>
                          </>
                        )}
                      </div>
                    );
                    })}
                  </div>
                </div>
              )}
              </div>
            </div>
          </div>

          {/* Opponent Ink Sidebar - display only, no actions */}
          {opponentState.inkZone.length > 0 && (() => {
            const tappedInkCount = opponentState.inkZone.filter(c => 'isTapped' in c && c.isTapped).length;
            const untappedInkCount = opponentState.inkZone.length - tappedInkCount;
            const stackOffset = 7;
            const cardWidth = 88;
            const cardHeight = cardWidth * (3.5 / 2.5);
            const containerHeight = Math.max(120, cardHeight + (opponentState.inkZone.length - 1) * stackOffset + 16);
            const untappedInkCards = opponentState.inkZone.filter(c => !('isTapped' in c) || !c.isTapped);
            const tappedInkCards = opponentState.inkZone.filter(c => 'isTapped' in c && c.isTapped);

            // For player 2 (bottom in spectator view): counter on top, cards below, cards upright
            // For opponent (top): cards on top, counter below, cards rotated 180deg
            const cardRotation = isPlayer2 ? '' : 'rotate(180deg)';

            const counterElement = (
              <div className={`flex items-center gap-1.5 ${isPlayer2 ? 'mb-2' : 'mt-2'}`}>
                <div className="text-lg font-bold">
                  <span className="text-cyan-300">{untappedInkCount}</span>
                  <span className="text-gray-500">/</span>
                  <span className="text-gray-400">{opponentState.inkZone.length}</span>
                </div>
                {/* Inked this turn badge */}
                {inkedThisTurn > 0 && (
                  <span className="text-sm font-medium text-green-400">
                    (+{inkedThisTurn})
                  </span>
                )}
              </div>
            );

            const cardsElement = (
              <div
                className="relative w-full flex items-start justify-center"
                style={{ height: `${containerHeight}px` }}
              >
                {/* Untapped cards - vertical stack */}
                {untappedInkCards.map((card, idx) => (
                  <div
                    key={card.instanceId}
                    className="absolute transition-all duration-200 rounded overflow-hidden border border-cyan-500/50"
                    style={{
                      width: `${cardWidth}px`,
                      aspectRatio: '2.5 / 3.5',
                      top: '4px',
                      transform: `translateY(${idx * stackOffset}px) ${cardRotation}`,
                      zIndex: idx,
                    }}
                  >
                    <img
                      src={card.card?.imageUrl ?? '/card-back.png'}
                      alt={card.card?.fullName ?? 'Opponent Ink'}
                      className="w-full h-full object-cover rounded"
                      style={card.card?.imageUrl ? undefined : { filter: 'brightness(0.35) sepia(1) hue-rotate(180deg) saturate(3)' }}
                    />
                  </div>
                ))}
                {/* Tapped cards - rotated 90° on top of the stack */}
                {tappedInkCards.map((card, idx) => {
                  const baseOffset = untappedInkCards.length;
                  return (
                    <div
                      key={card.instanceId}
                      className="absolute transition-all duration-200 rounded overflow-hidden border border-cyan-500/50"
                      style={{
                        width: `${cardWidth}px`,
                        aspectRatio: '2.5 / 3.5',
                        top: '4px',
                        transform: `translateY(${(baseOffset + idx) * stackOffset}px) ${cardRotation} rotate(90deg)`,
                        zIndex: baseOffset + idx,
                      }}
                    >
                      <img
                        src={card.card?.imageUrl ?? '/card-back.png'}
                        alt={card.card?.fullName ?? 'Opponent Tapped Ink'}
                        className="w-full h-full object-cover rounded"
                        style={card.card?.imageUrl ? undefined : { filter: 'brightness(0.35) sepia(1) hue-rotate(180deg) saturate(3)' }}
                      />
                    </div>
                  );
                })}
              </div>
            );

            return (
              <div className={`w-36 flex flex-col items-center ${isPlayer2 ? 'justify-start pt-2' : 'justify-end pb-2'} flex-shrink-0`}>
                {isPlayer2 ? (
                  <>
                    {counterElement}
                    {cardsElement}
                  </>
                ) : (
                  <>
                    {cardsElement}
                    {counterElement}
                  </>
                )}
              </div>
            );
          })()}
        </div>

        {/* Lasso selection rectangle - using portal to escape rotation context */}
        {isLassoing && lassoStart && lassoEnd && boardRef.current && createPortal(
          <div
            className="fixed border-2 border-orange-400 bg-orange-400/20 pointer-events-none z-[9998]"
            style={{
              left: boardRef.current.getBoundingClientRect().left + Math.min(lassoStart.x, lassoEnd.x),
              top: boardRef.current.getBoundingClientRect().top + Math.min(lassoStart.y, lassoEnd.y),
              width: Math.abs(lassoEnd.x - lassoStart.x),
              height: Math.abs(lassoEnd.y - lassoStart.y),
            }}
          />,
          document.body
        )}

        {/* Floating target button when cards are selected - using portal to escape rotation context */}
        {!isSpectator && selectedBoardIds.length > 0 && onChooseBoardCards && boardRef.current && createPortal(
          <div
            data-bulk-actions
            className="fixed flex items-center gap-2 z-[9998]"
            style={{
              left: boardRef.current.getBoundingClientRect().left + boardRef.current.getBoundingClientRect().width / 2,
              top: boardRef.current.getBoundingClientRect().bottom - 60,
              transform: 'translateX(-50%)',
            }}
          >
            <DuelActionButton
              onClick={handleTargetSelected}
              icon={<Target className="w-4 h-4" />}
              label={`${t.duel.opponentArea.target} (${selectedBoardIds.length})`}
              color="orange"
            />
            <DuelActionButton
              onClick={clearBoardSelection}
              icon={<X className="w-4 h-4" />}
              label={t.duel.lobby.cancel}
              color="gray"
            />
          </div>,
          document.body
        )}

        {/* Floating confirmation button for hand card selection - using portal to escape rotation context */}
        {!isSpectator && selectedIndices.length > 0 && onChooseHandCards && handAreaRef.current && createPortal(
          <div
            className="fixed flex items-center gap-2 z-[9998]"
            style={{
              left: '50%',
              top: handAreaRef.current.getBoundingClientRect().bottom + 10,
              transform: 'translateX(-50%)',
            }}
          >
            <DuelActionButton
              onClick={handleConfirmSelection}
              icon={<Hand className="w-4 h-4" />}
              label={t.duel.opponentArea.chooseCards?.replace('{{count}}', selectedIndices.length.toString())
                || `Choisir ${selectedIndices.length} carte(s)`}
              color="purple"
            />
            <DuelActionButton
              onClick={handleCancelSelection}
              icon={<X className="w-4 h-4" />}
              label={t.duel.lobby.cancel}
              color="gray"
            />
          </div>,
          document.body
        )}

        {/* Discard pile viewer modal - using portal to escape rotation context */}
        {showDiscardPile && createPortal(
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999] p-4" onClick={() => setShowDiscardPile(false)}>
            <div className="bg-gray-800 rounded-xl p-6 max-w-4xl w-full max-h-[80vh] overflow-y-auto border border-gray-700 relative" onClick={(e) => e.stopPropagation()}>
              <button
                onClick={() => setShowDiscardPile(false)}
                className="absolute top-4 right-4 p-1 text-gray-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
              <h3 className="text-xl font-bold text-white mb-4 pr-8">
                {playerLabel
                  ? (t.duel.opponentArea.discardPilePlayer || t.duel.opponentArea.discardPile).replace('{{player}}', playerLabel)
                  : t.duel.opponentArea.discardPile
                } ({opponentState.discard.length})
              </h3>
              <div className="flex flex-wrap gap-3">
                {opponentState.discard.map((card) => (
                  <DuelCard key={card.instanceId} card={card} size="large" cropped={croppedCards} isOpponent isLocation={false} hideLore={!showLoreOnCards} />
                ))}
                {opponentState.discard.length === 0 && (
                  <p className="text-gray-500">Discard pile is empty</p>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

        {/* Zoom modal - using portal to escape rotation context */}
        {zoomCard && createPortal(
          <div
            className="fixed inset-0 bg-black/40 z-[9999]"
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
          </div>,
          document.body
        )}

        {/* Hover zoom for revealed hand cards - using portal */}
        {hoverZoomCard && createPortal(
          <div
            className="fixed pointer-events-none z-[9998]"
            style={{
              left: hoverZoomPosition.x + 20,
              // Show above cursor if in bottom half of screen
              top: hoverZoomPosition.y > window.innerHeight / 2
                ? hoverZoomPosition.y - 470
                : hoverZoomPosition.y + 20,
            }}
          >
            <img
              src={hoverZoomCard.url}
              alt={hoverZoomCard.name}
              className="h-[450px] w-auto object-contain rounded-xl shadow-2xl border-2 border-yellow-500"
            />
          </div>,
          document.body
        )}

        {/* Context menu for touch devices - targeting and zoom */}
        {contextMenu && createPortal(
          <div
            className="fixed z-[10000] bg-gray-800 rounded-lg shadow-xl border border-gray-700 py-1 min-w-[120px]"
            style={{
              left: Math.min(contextMenu.x, window.innerWidth - 140),
              top: Math.min(contextMenu.y, window.innerHeight - 100),
            }}
            onClick={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onTouchEnd={(e) => e.stopPropagation()}
          >
            {/* Zoom entry */}
            <button
              onClick={() => {
                const card = opponentState.board.find(c => c.instanceId === contextMenu.cardId);
                if (card) {
                  const isLoc = card.card.type === CardType.LOCATION;
                  setZoomCard({ url: getCardImageUrl(card, language), isLocation: isLoc });
                }
                setContextMenu(null);
              }}
              onTouchEnd={(e) => {
                e.preventDefault();
                e.stopPropagation();
                const card = opponentState.board.find(c => c.instanceId === contextMenu.cardId);
                if (card) {
                  const isLoc = card.card.type === CardType.LOCATION;
                  setZoomCard({ url: getCardImageUrl(card, language), isLocation: isLoc });
                }
                setTimeout(() => setContextMenu(null), 50);
              }}
              className="w-full px-4 py-2 text-left text-sm text-white hover:bg-purple-500/20 flex items-center gap-2"
            >
              <ZoomIn className="w-4 h-4 text-purple-400" />
              {t.duel.card.viewCard}
            </button>
            {/* Target entry - only when targeting is available */}
            {!isSpectator && onChooseBoardCards && (
              <button
                onClick={handleContextMenuTarget}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (contextMenu && onChooseBoardCards) {
                    onChooseBoardCards([contextMenu.cardId]);
                  }
                  setTimeout(() => setContextMenu(null), 50);
                }}
                className="w-full px-4 py-2 text-left text-sm text-white hover:bg-orange-500/20 flex items-center gap-2"
              >
                <Target className="w-4 h-4 text-orange-400" />
                {t.duel.opponentArea.target}
              </button>
            )}
          </div>,
          document.body
        )}
      </div>
    </div>
  );
}
