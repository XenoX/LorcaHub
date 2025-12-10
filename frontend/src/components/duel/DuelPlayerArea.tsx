import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import type { PlayerState, CardInGame } from '../../types/duel.types';
import { CardType } from '../../types/card.types';
import { DuelCard } from './DuelCard';
import { DuelCardReference } from './DuelCardReference';
import { DuelInkZone } from './DuelInkZone';
import { useLanguage } from '../../i18n/LanguageContext';
import { getCardImageUrl, getLocalizedImageUrl } from '../../utils/cardImageUtils';
import {
  Layers,
  Trash2,
  Plus,
  Minus,
  ChevronRight,
  ZoomIn,
  Hand,
  Droplet,
  LayoutGrid,
  ArrowUp,
  ArrowDown,
  Shuffle,
  Target,
  RotateCcw,
  X,
  Tag,
  Eraser,
  CircleDot,
  MapPin,
} from 'lucide-react';

interface RevealedCard {
  imageUrl: string;
  imageUrls?: Record<string, string>;
  name: string;
  context: string;
  cardType?: string;
}

interface DuelPlayerAreaProps {
  playerState: PlayerState;
  isMyTurn: boolean;
  onDraw: () => void;
  onInkFromDeck: () => void;
  onTapCard: (card: CardInGame) => void;
  onMoveToDiscard: (card: CardInGame) => void;
  onMoveToInk: (card: CardInGame) => void;
  onReturnToHand: (card: CardInGame) => void;
  onMoveToDeck: (card: CardInGame, position: 'top' | 'bottom' | 'shuffle') => void;
  onAddMarker: (card: CardInGame, additionalCards?: CardInGame[]) => void;
  onRemoveMarker: (card: CardInGame, markerId: string) => void;
  onStartScry: (count: number) => void;
  onRevealTop: () => void;
  onRevealInk: () => void;
  onShuffle: () => void;
  onNextTurn: () => void;
  onUpdateLore: (delta: number) => void;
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
  onViewStackedCards?: (card: CardInGame) => void;
  // Alter (play card on top of another)
  onAlter?: (targetCard: CardInGame) => void;
  // Location actions
  onMoveToLocation?: (card: CardInGame, locationCard: CardInGame) => void;
  onLeaveLocation?: (card: CardInGame) => void;
  lastPlayedCard?: CardInGame;
  revealedCard?: RevealedCard;
  // Board cards targeted by opponent
  targetedBoardCardIds?: string[];
  // Ink tracking
  inkedThisTurn?: number;
}

export function DuelPlayerArea({
  playerState,
  isMyTurn,
  onDraw,
  onInkFromDeck,
  onTapCard,
  onMoveToDiscard,
  onMoveToInk,
  onReturnToHand,
  onMoveToDeck,
  onAddMarker,
  onRemoveMarker,
  onStartScry,
  onRevealTop,
  onRevealInk,
  onShuffle,
  onNextTurn,
  onUpdateLore,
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
  onViewStackedCards,
  onAlter,
  onMoveToLocation,
  onLeaveLocation,
  lastPlayedCard,
  revealedCard,
  targetedBoardCardIds,
  inkedThisTurn = 0,
}: DuelPlayerAreaProps) {
  const { t, language } = useLanguage();
  const [showDeckMenu, setShowDeckMenu] = useState(false);
  const [showDiscardPile, setShowDiscardPile] = useState(false);
  const [selectedDiscardCard, setSelectedDiscardCard] = useState<CardInGame | null>(null);
  const [showDiscardDeckSubmenu, setShowDiscardDeckSubmenu] = useState(false);
  const [scryCount, setScryCount] = useState(1);
  const [zoomCard, setZoomCard] = useState<{ url: string; isLocation: boolean } | null>(null);
  const [zoomPosition, setZoomPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{ startX: number; startY: number; initialX: number; initialY: number } | null>(null);

  // Multi-select lasso state
  const [selectedCards, setSelectedCards] = useState<Set<string>>(new Set());
  const [isLassoing, setIsLassoing] = useState(false);
  const [lassoStart, setLassoStart] = useState<{ x: number; y: number } | null>(null);
  const [lassoEnd, setLassoEnd] = useState<{ x: number; y: number } | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Map<string, HTMLDivElement>>(new Map());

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
    // Only start lasso if clicking directly on the board background (not on a card)
    if (e.target === boardRef.current || (e.target as HTMLElement).classList.contains('board-bg')) {
      const rect = boardRef.current?.getBoundingClientRect();
      if (rect) {
        setIsLassoing(true);
        setLassoStart({ x: e.clientX - rect.left, y: e.clientY - rect.top });
        setLassoEnd({ x: e.clientX - rect.left, y: e.clientY - rect.top });
      }
    }
  }, []);

  const handleBoardMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isLassoing || !boardRef.current) return;
    const rect = boardRef.current.getBoundingClientRect();
    setLassoEnd({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  }, [isLassoing]);

  const handleBoardMouseUp = useCallback(() => {
    if (!isLassoing || !lassoStart || !lassoEnd || !boardRef.current) {
      setIsLassoing(false);
      setLassoStart(null);
      setLassoEnd(null);
      return;
    }

    // Calculate lasso rectangle
    const lassoRect = {
      left: Math.min(lassoStart.x, lassoEnd.x),
      right: Math.max(lassoStart.x, lassoEnd.x),
      top: Math.min(lassoStart.y, lassoEnd.y),
      bottom: Math.max(lassoStart.y, lassoEnd.y),
    };

    // Only select if lasso has some size (not just a click)
    if (lassoRect.right - lassoRect.left > 10 && lassoRect.bottom - lassoRect.top > 10) {
      const boardRect = boardRef.current.getBoundingClientRect();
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

    setIsLassoing(false);
    setLassoStart(null);
    setLassoEnd(null);
  }, [isLassoing, lassoStart, lassoEnd]);

  // Toggle card selection on click
  const handleCardSelect = useCallback((instanceId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (e.ctrlKey || e.metaKey) {
      // Ctrl/Cmd+click: toggle selection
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
  }, [selectedCards]);

  // Clear selection
  const clearSelection = useCallback(() => {
    setSelectedCards(new Set());
  }, []);

  // Get selected card objects
  const selectedCardObjects = playerState.board.filter(card => selectedCards.has(card.instanceId));

  // Bulk actions - use async/await with small delay to ensure backend processes each action
  const handleBulkTap = useCallback(async () => {
    const cardsToProcess = [...selectedCardObjects];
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
  const nonLocationCards = useMemo(
    () => playerState.board.filter(c => c.card.type !== CardType.LOCATION),
    [playerState.board]
  );

  // Calculate lasso rectangle for rendering
  const lassoRect = lassoStart && lassoEnd ? {
    left: Math.min(lassoStart.x, lassoEnd.x),
    top: Math.min(lassoStart.y, lassoEnd.y),
    width: Math.abs(lassoEnd.x - lassoStart.x),
    height: Math.abs(lassoEnd.y - lassoStart.y),
  } : null;

  return (
    <div className="h-[35vh] flex flex-col bg-gray-900/50">
      {/* Board area */}
      <div className="flex-1 p-2 flex gap-2 min-h-0">
        {/* Last played & Revealed cards - Left side */}
        <div className="w-24 flex flex-col gap-1 justify-center">
          {/* Last played card */}
          <div className="flex flex-col items-center">
            <span className="text-[10px] text-gray-500">{t.duel.playerArea.lastPlayed}</span>
            {lastPlayedCard ? (
              <div
                className="relative group cursor-pointer w-24 overflow-hidden rounded border-2 border-purple-500 shadow-md shadow-purple-500/30 hover:border-purple-400 transition-colors"
                style={{ paddingTop: '88%' }}
                onClick={() => setZoomCard({ url: getCardImageUrl(lastPlayedCard, language), isLocation: lastPlayedCard.card.type === 'LOCATION' })}
              >
                <img
                  src={getCardImageUrl(lastPlayedCard, language)}
                  alt={lastPlayedCard.card.fullName || lastPlayedCard.card.name}
                  className="absolute inset-0 w-full"
                  style={{ height: '159%', objectFit: 'cover', objectPosition: 'top' }}
                />
                <div className="absolute bottom-0.5 right-0.5 bg-black/60 rounded p-0.5 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                  <ZoomIn className="w-3 h-3 text-white" />
                </div>
              </div>
            ) : (
              <div className="w-24" style={{ paddingTop: '88%', position: 'relative' }}>
                <div className="absolute inset-0 bg-gray-800/50 rounded border border-dashed border-gray-700 flex items-center justify-center">
                  <span className="text-[10px] text-gray-600">-</span>
                </div>
              </div>
            )}
          </div>

          {/* Revealed card */}
          <div className="flex flex-col items-center">
            <span className="text-[10px] text-gray-500">{t.duel.playerArea.revealed}</span>
            {revealedCard ? (
              <div
                className="relative group cursor-pointer w-24 overflow-hidden rounded border-2 border-yellow-500 shadow-md shadow-yellow-500/30 hover:border-yellow-400 transition-colors"
                style={{ paddingTop: '88%' }}
                onClick={() => setZoomCard({ url: getLocalizedImageUrl(revealedCard, language), isLocation: revealedCard.cardType === 'LOCATION' })}
              >
                <img
                  src={getLocalizedImageUrl(revealedCard, language)}
                  alt={revealedCard.name}
                  className="absolute inset-0 w-full"
                  style={{ height: '159%', objectFit: 'cover', objectPosition: 'top' }}
                />
                <div className="absolute bottom-0.5 right-0.5 bg-black/60 rounded p-0.5 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                  <ZoomIn className="w-3 h-3 text-white" />
                </div>
                <div className={`absolute top-0.5 right-0.5 rounded px-1 py-0.5 z-10 ${
                  revealedCard.context.includes('scry') ? 'bg-purple-600/80' :
                  revealedCard.context.includes('ink') ? 'bg-blue-500/80' :
                  revealedCard.context.includes('hand') ? 'bg-purple-500/80' :
                  revealedCard.context.includes('Boost') ? 'bg-cyan-500/80' : 'bg-yellow-500/80'
                }`}>
                  <span className="text-[10px] text-white font-medium">
                    {revealedCard.context.includes('scry') ? t.duel.opponentArea.contextScry :
                     revealedCard.context.includes('ink') ? t.duel.opponentArea.contextInk :
                     revealedCard.context.includes('hand') ? t.duel.opponentArea.contextHand :
                     revealedCard.context.includes('Boost') ? t.duel.opponentArea.contextBoost : t.duel.opponentArea.contextDeck}
                  </span>
                </div>
              </div>
            ) : (
              <div className="w-24" style={{ paddingTop: '88%', position: 'relative' }}>
                <div className="absolute inset-0 bg-gray-800/50 rounded border border-dashed border-gray-700 flex items-center justify-center">
                  <span className="text-[10px] text-gray-600">-</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Board - Center */}
        <div className="flex-1 flex flex-col gap-4">
          {/* Bulk action bar when cards are selected */}
          {selectedCards.size > 0 && (
            <div className="flex items-center gap-2 px-3 py-2 bg-purple-900/50 border border-purple-500 rounded-lg">
              <span className="text-sm text-purple-300 font-medium">
                {t.duel.playerArea.cardsSelected.replace('{{count}}', String(selectedCards.size))}
              </span>
              <div className="flex-1 flex items-center gap-1 justify-center">
                <button
                  onClick={handleBulkTap}
                  className="px-2 py-1 text-xs bg-gray-700 hover:bg-gray-600 text-white rounded flex items-center gap-1"
                  title={t.duel.playerArea.tapAll}
                >
                  <RotateCcw className="w-3 h-3" />
                  {t.duel.playerArea.tapAll}
                </button>
                <button
                  onClick={handleBulkUntap}
                  className="px-2 py-1 text-xs bg-gray-700 hover:bg-gray-600 text-white rounded flex items-center gap-1"
                  title={t.duel.playerArea.untapAll}
                >
                  <RotateCcw className="w-3 h-3 rotate-180" />
                  {t.duel.playerArea.untapAll}
                </button>
                <button
                  onClick={handleBulkDiscard}
                  className="px-2 py-1 text-xs bg-red-700 hover:bg-red-600 text-white rounded flex items-center gap-1"
                  title={t.duel.playerArea.discardAll}
                >
                  <Trash2 className="w-3 h-3" />
                  {t.duel.playerArea.discardAll}
                </button>
                <button
                  onClick={handleBulkReturnToHand}
                  className="px-2 py-1 text-xs bg-blue-700 hover:bg-blue-600 text-white rounded flex items-center gap-1"
                  title={t.duel.playerArea.toHand}
                >
                  <Hand className="w-3 h-3" />
                  {t.duel.playerArea.toHand}
                </button>
                <button
                  onClick={handleBulkMoveToInk}
                  className="px-2 py-1 text-xs bg-cyan-700 hover:bg-cyan-600 text-white rounded flex items-center gap-1"
                  title={t.duel.playerArea.toInk}
                >
                  <Droplet className="w-3 h-3" />
                  {t.duel.playerArea.toInk}
                </button>
                <button
                  onClick={handleBulkAddMarker}
                  className="px-2 py-1 text-xs bg-orange-700 hover:bg-orange-600 text-white rounded flex items-center gap-1"
                  title={t.duel.playerArea.addMarker}
                >
                  <Tag className="w-3 h-3" />
                  {t.duel.playerArea.addMarker}
                </button>
                {selectedCardsHaveMarkers && (
                  <button
                    onClick={handleBulkClearMarkers}
                    className="px-2 py-1 text-xs bg-orange-700 hover:bg-orange-600 text-white rounded flex items-center gap-1"
                    title={t.duel.playerArea.clearMarkers}
                  >
                    <Eraser className="w-3 h-3" />
                    {t.duel.playerArea.clearMarkers}
                  </button>
                )}
              </div>
              <button
                onClick={clearSelection}
                className="p-1 text-gray-400 hover:text-white"
                title={t.duel.playerArea.clearSelection}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Board zones container - column on mobile, row on desktop when locations exist */}
          <div className={`flex-1 flex min-h-0 gap-2 ${locationCards.length > 0 ? 'flex-col xl:flex-row' : 'flex-col'}`}>
            {/* Cards on board - Main zone for Characters/Items */}
            <div
              ref={boardRef}
              className="flex-1 bg-gray-800/50 rounded-lg p-2 border border-green-900/50 overflow-auto min-h-0 relative select-none"
              onMouseDown={handleBoardMouseDown}
              onMouseMove={handleBoardMouseMove}
              onMouseUp={handleBoardMouseUp}
              onMouseLeave={handleBoardMouseUp}
            >
            {/* Lasso selection rectangle */}
            {isLassoing && lassoRect && (
              <div
                className="absolute border-2 border-purple-500 bg-purple-500/20 pointer-events-none z-20"
                style={{
                  left: lassoRect.left,
                  top: lassoRect.top,
                  width: lassoRect.width,
                  height: lassoRect.height,
                }}
              />
            )}

            <div className="flex flex-wrap gap-2 content-start min-h-full board-bg">
              {nonLocationCards.map((card) => {
                const isSelected = selectedCards.has(card.instanceId);
                const isTargeted = targetedBoardCardIds?.includes(card.instanceId);
                const hasMarkers = card.markers && card.markers.length > 0;
                // Find location marker if the card is at a location
                const locationMarker = card.markers?.find(m => m.type === 'location');

                return (
                  <div
                    key={card.instanceId}
                    ref={(el) => {
                      if (el) {
                        cardRefs.current.set(card.instanceId, el);
                      } else {
                        cardRefs.current.delete(card.instanceId);
                      }
                    }}
                    className={`relative group/card ${
                      isTargeted
                        ? 'ring-2 ring-red-500 rounded-lg animate-pulse'
                        : isSelected
                        ? 'ring-2 ring-purple-500 rounded-lg'
                        : ''
                    }`}
                    onClick={(e) => handleCardSelect(card.instanceId, e)}
                  >
                    <DuelCard
                      card={card}
                      size="large"
                      cropped
                      onClick={() => {
                        if (selectedCards.size === 0) {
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
                      onRemoveMarker={(markerId) => onRemoveMarker(card, markerId)}
                      onBoostFromDeck={() => onBoostFromDeck?.(card)}
                      onBoostFromHand={() => onBoostFromHand?.(card)}
                      onBoostFromDiscard={() => onBoostFromDiscard?.(card)}
                      onViewStackedCards={() => onViewStackedCards?.(card)}
                      onAlter={() => onAlter?.(card)}
                      locationCards={locationCards}
                      onMoveToLocation={(locationCard) => onMoveToLocation?.(card, locationCard)}
                      onLeaveLocation={() => onLeaveLocation?.(card)}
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
                    {/* Quick action buttons on hover */}
                    {selectedCards.size === 0 && !isTargeted && (
                      <div className="absolute -top-1 -right-1 flex gap-0.5 opacity-0 group-hover/card:opacity-100 transition-opacity z-20">
                        <button
                          onClick={(e) => { e.stopPropagation(); onAddMarker(card); }}
                          className="bg-orange-500 hover:bg-orange-400 rounded-full p-1 shadow-lg transition-colors"
                          title="Add marker"
                        >
                          <CircleDot className="w-3 h-3 text-white" />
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
                            className="bg-orange-700 hover:bg-orange-600 rounded-full p-1 shadow-lg transition-colors"
                            title="Clear all markers"
                          >
                            <Eraser className="w-3 h-3 text-white" />
                          </button>
                        )}
                        <button
                          onClick={(e) => { e.stopPropagation(); onMoveToDiscard(card); }}
                          className="bg-red-500 hover:bg-red-400 rounded-full p-1 shadow-lg transition-colors"
                          title="Discard"
                        >
                          <Trash2 className="w-3 h-3 text-white" />
                        </button>
                      </div>
                    )}
                    {isTargeted && (
                      <div className="absolute -top-1 -right-1 bg-red-500 rounded-full p-0.5 z-10">
                        <Target className="w-3 h-3 text-white" />
                      </div>
                    )}
                    {isSelected && (
                      <div className="absolute -top-1 -left-1 bg-purple-500 rounded-full p-0.5 z-10">
                        <span className="text-[10px] text-white font-bold px-1">✓</span>
                      </div>
                    )}
                  </div>
                );
              })}
              {nonLocationCards.length === 0 && locationCards.length === 0 && (
                <div className="flex-1 flex items-center justify-center text-gray-600 board-bg">
                  {t.duel.playerArea.boardEmpty}
                </div>
              )}
            </div>
          </div>

            {/* Location cards zone - Bottom row on mobile, right column on desktop */}
            {locationCards.length > 0 && (
              <div className="h-28 xl:h-auto xl:w-44 bg-gray-800/30 rounded-lg p-2 border border-purple-900/50 flex-shrink-0">
                <div className="flex xl:flex-col gap-3 items-center h-full xl:overflow-y-auto overflow-x-auto">
                {locationCards.map((card) => {
                  const isSelected = selectedCards.has(card.instanceId);
                  const isTargeted = targetedBoardCardIds?.includes(card.instanceId);
                  const hasMarkers = card.markers && card.markers.length > 0;

                  return (
                    <div
                      key={card.instanceId}
                      ref={(el) => {
                        if (el) {
                          cardRefs.current.set(card.instanceId, el);
                        } else {
                          cardRefs.current.delete(card.instanceId);
                        }
                      }}
                      className={`relative group/card flex-shrink-0 ${
                        isTargeted
                          ? 'ring-2 ring-red-500 rounded-lg animate-pulse'
                          : isSelected
                          ? 'ring-2 ring-purple-500 rounded-lg'
                          : ''
                      }`}
                      onClick={(e) => handleCardSelect(card.instanceId, e)}
                    >
                      <DuelCard
                        card={card}
                        size="medium"
                        cropped={false}
                        isLocation
                        showActions={selectedCards.size === 0}
                        onClick={() => setZoomCard({ url: getLocalizedImageUrl(card.card, language), isLocation: true })}
                        onDiscard={() => onMoveToDiscard(card)}
                        onMoveToInk={() => onMoveToInk(card)}
                        onReturnToHand={() => onReturnToHand(card)}
                        onMoveToDeck={(position) => onMoveToDeck(card, position)}
                        onAddMarker={() => onAddMarker(card)}
                        onRemoveMarker={(markerId) => onRemoveMarker(card, markerId)}
                      />
                      {/* Quick action buttons on hover */}
                      {selectedCards.size === 0 && !isTargeted && (
                        <div className="absolute -top-1 -right-1 flex gap-0.5 opacity-0 group-hover/card:opacity-100 transition-opacity z-20">
                          <button
                            onClick={(e) => { e.stopPropagation(); onAddMarker(card); }}
                            className="bg-orange-500 hover:bg-orange-400 rounded-full p-1 shadow-lg transition-colors"
                            title="Add marker"
                          >
                            <CircleDot className="w-3 h-3 text-white" />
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
                              title="Clear all markers"
                            >
                              <Eraser className="w-3 h-3 text-white" />
                            </button>
                          )}
                          <button
                            onClick={(e) => { e.stopPropagation(); onMoveToDiscard(card); }}
                            className="bg-red-500 hover:bg-red-400 rounded-full p-1 shadow-lg transition-colors"
                            title="Discard"
                          >
                            <Trash2 className="w-3 h-3 text-white" />
                          </button>
                        </div>
                      )}
                      {isTargeted && (
                        <div className="absolute -top-1 -right-1 bg-red-500 rounded-full p-0.5 z-10">
                          <Target className="w-3 h-3 text-white" />
                        </div>
                      )}
                    </div>
                  );
                })}
                </div>
              </div>
            )}
          </div>

          {/* Ink zone */}
          <DuelInkZone
            inkZone={playerState.inkZone}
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
          />
        </div>

        {/* Right sidebar - Deck & Discard */}
        <div className="w-20 flex flex-col gap-2">
          {/* Deck */}
          <div className="relative">
            <button
              onClick={() => setShowDeckMenu(!showDeckMenu)}
              className="w-full aspect-[2.5/3.5] bg-gray-800 rounded border-2 border-purple-900/50 hover:border-purple-500 transition-colors flex flex-col items-center justify-center relative overflow-hidden"
            >
              <img
                src="/card-back.png"
                alt="Deck"
                className="absolute inset-0 w-full h-full object-cover opacity-30"
              />
              <div className="relative z-10 flex flex-col items-center">
                <span className="text-2xl font-bold text-white">{playerState.deck.length}</span>
              </div>
            </button>

            {/* Deck menu */}
            {showDeckMenu && (
              <div className="absolute right-full top-0 mr-2 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-10 w-40">
                <button
                  onClick={() => { onDraw(); setShowDeckMenu(false); }}
                  disabled={playerState.deck.length === 0}
                  className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed flex justify-between items-center"
                >
                  <span>{t.duel.playerArea.drawCard}</span>
                  <kbd className="text-[10px] bg-gray-600 px-1.5 py-0.5 rounded">D</kbd>
                </button>
                <button
                  onClick={() => { onInkFromDeck(); setShowDeckMenu(false); }}
                  disabled={playerState.deck.length === 0}
                  className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 disabled:opacity-50 flex justify-between items-center"
                >
                  <span>{t.duel.playerArea.inkFromDeck}</span>
                  <kbd className="text-[10px] bg-gray-600 px-1.5 py-0.5 rounded">B</kbd>
                </button>
                <button
                  onClick={() => { onRevealTop(); setShowDeckMenu(false); }}
                  disabled={playerState.deck.length === 0}
                  className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 disabled:opacity-50 flex justify-between items-center"
                >
                  <span>{t.duel.playerArea.revealTop}</span>
                  <kbd className="text-[10px] bg-gray-600 px-1.5 py-0.5 rounded">R</kbd>
                </button>
                <div className="border-t border-gray-700 px-3 py-2">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-400">{t.duel.playerArea.scry}</span>
                      <input
                        type="number"
                        min="1"
                        max={Math.min(10, playerState.deck.length)}
                        value={scryCount}
                        onChange={(e) => setScryCount(Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-12 px-2 py-1 bg-gray-700 border border-gray-600 rounded text-white text-sm"
                      />
                    </div>
                    <kbd className="text-[10px] bg-gray-600 px-1.5 py-0.5 rounded">1-9</kbd>
                  </div>
                  <button
                    onClick={() => { onStartScry(scryCount); setShowDeckMenu(false); }}
                    disabled={playerState.deck.length === 0}
                    className="w-full px-2 py-1 text-sm bg-purple-600 text-white rounded hover:bg-purple-700 disabled:opacity-50"
                  >
                    {t.duel.playerArea.lookAtCards.replace('{{count}}', String(scryCount))}
                  </button>
                </div>
                <button
                  onClick={() => { onShuffle(); setShowDeckMenu(false); }}
                  className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 border-t border-gray-700 flex justify-between items-center"
                >
                  <span>{t.duel.playerArea.shuffleDeck}</span>
                  <kbd className="text-[10px] bg-gray-600 px-1.5 py-0.5 rounded">S</kbd>
                </button>
              </div>
            )}
          </div>

          {/* Discard pile */}
          <button
            onClick={() => setShowDiscardPile(!showDiscardPile)}
            className="w-full bg-gray-800 rounded border-2 border-red-900/50 hover:border-red-500 transition-colors flex flex-col items-center justify-center relative overflow-hidden"
            style={{ paddingTop: '88%' }}
          >
            {playerState.discard.length > 0 ? (
              <img
                src={getCardImageUrl(playerState.discard[playerState.discard.length - 1], language)}
                alt="Top of discard"
                className="absolute inset-0 w-full rounded opacity-50"
                style={{ height: '159%', objectFit: 'cover', objectPosition: 'top' }}
              />
            ) : null}
            <div className="absolute inset-0 flex flex-col items-center justify-center z-10">
              <Trash2 className="w-4 h-4 text-red-400" />
              <span className="text-sm font-bold text-white">{playerState.discard.length}</span>
            </div>
          </button>

          {/* Lore counter */}
          <div className="bg-gray-800 rounded p-1.5 border border-gray-700">
            <div className="text-center">
              <span className="text-xl font-bold text-yellow-400">{playerState.lore}</span>
              <span className="text-[10px] text-gray-500 block">{t.duel.playerArea.lore}</span>
            </div>
            <div className="flex gap-0.5 mt-1">
              <button
                onClick={() => onUpdateLore(-1)}
                className="flex-1 py-0.5 bg-gray-700 hover:bg-gray-600 rounded text-white"
                title={t.duel.playerArea.decreaseLore}
              >
                <Minus className="w-3 h-3 mx-auto" />
              </button>
              <button
                onClick={() => onUpdateLore(1)}
                className="flex-1 py-0.5 bg-gray-700 hover:bg-gray-600 rounded text-white"
                title={t.duel.playerArea.increaseLore}
              >
                <Plus className="w-3 h-3 mx-auto" />
              </button>
            </div>
            <div className="flex justify-center gap-1 mt-1">
              <kbd className="text-[8px] bg-gray-600 px-1 rounded">-</kbd>
              <kbd className="text-[8px] bg-gray-600 px-1 rounded">+</kbd>
            </div>
          </div>

          {/* End turn button */}
          <button
            onClick={onNextTurn}
            disabled={!isMyTurn}
            className={`w-full py-1.5 rounded text-xs font-medium flex items-center justify-center gap-1.5 ${
              isMyTurn
                ? 'bg-green-600 text-white hover:bg-green-700'
                : 'bg-gray-700 text-gray-500 cursor-not-allowed'
            }`}
            title={t.duel.playerArea.endTurnTooltip}
          >
            {t.duel.playerArea.endTurn}
            <kbd className={`text-[10px] px-1.5 py-0.5 rounded ${isMyTurn ? 'bg-green-700/50' : 'bg-gray-600/50'}`}>E</kbd>
          </button>
        </div>
      </div>

      {/* Discard pile viewer modal */}
      {showDiscardPile && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={() => {
            setShowDiscardPile(false);
            setSelectedDiscardCard(null);
            setShowDiscardDeckSubmenu(false);
          }}
        >
          <div className="bg-gray-800 rounded-xl p-6 max-w-4xl w-full max-h-[80vh] overflow-y-auto border border-gray-700" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-white">{t.duel.playerArea.discardPile} ({playerState.discard.length})</h3>
              {selectedDiscardCard && (
                <span className="text-sm text-purple-400">
                  {t.duel.playerArea.selectedCard.split('{{card}}')[0]}
                  <DuelCardReference
                    cardId={selectedDiscardCard.cardId}
                    fallbackName={selectedDiscardCard.card.fullName || selectedDiscardCard.card.name}
                    imageUrl={selectedDiscardCard.card.imageUrl}
                    imageUrls={selectedDiscardCard.card.imageUrls}
                  />
                  {t.duel.playerArea.selectedCard.split('{{card}}')[1] || ''}
                </span>
              )}
            </div>

            {/* Cards list */}
            <div className="flex flex-wrap gap-3 mb-4">
              {playerState.discard.map((card) => (
                <div
                  key={card.instanceId}
                  className={`cursor-pointer transition-all ${
                    selectedDiscardCard?.instanceId === card.instanceId
                      ? 'ring-2 ring-purple-500 ring-offset-2 ring-offset-gray-800 rounded-lg scale-105'
                      : 'hover:scale-105'
                  }`}
                  onClick={() => setSelectedDiscardCard(
                    selectedDiscardCard?.instanceId === card.instanceId ? null : card
                  )}
                >
                  <DuelCard card={card} size="large" cropped isLocation={false} />
                </div>
              ))}
              {playerState.discard.length === 0 && (
                <p className="text-gray-500">{t.duel.playerArea.discardPileEmpty}</p>
              )}
            </div>

            {/* Action buttons when card is selected */}
            {selectedDiscardCard && (
              <div className="border-t border-gray-700 pt-4">
                <p className="text-sm text-gray-400 mb-3">
                  {t.duel.playerArea.moveCardTo.split('{{card}}')[0]}
                  <DuelCardReference
                    cardId={selectedDiscardCard.cardId}
                    fallbackName={selectedDiscardCard.card.fullName || selectedDiscardCard.card.name}
                    imageUrl={selectedDiscardCard.card.imageUrl}
                    imageUrls={selectedDiscardCard.card.imageUrls}
                  />
                  {t.duel.playerArea.moveCardTo.split('{{card}}')[1] || ''}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => {
                      // Find the current card reference in discard to ensure we have the latest instanceId
                      const currentCard = playerState.discard.find(c => c.instanceId === selectedDiscardCard.instanceId);
                      if (currentCard) {
                        onMoveFromDiscardToHand?.(currentCard);
                      }
                      setSelectedDiscardCard(null);
                      setShowDiscardPile(false);
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                  >
                    <Hand className="w-4 h-4" />
                    {t.duel.playerArea.toHand}
                  </button>
                  <button
                    onClick={() => {
                      const currentCard = playerState.discard.find(c => c.instanceId === selectedDiscardCard.instanceId);
                      if (currentCard) {
                        onMoveFromDiscardToInk?.(currentCard);
                      }
                      setSelectedDiscardCard(null);
                      setShowDiscardPile(false);
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg transition-colors"
                  >
                    <Droplet className="w-4 h-4" />
                    {t.duel.playerArea.inkZone}
                  </button>
                  <button
                    onClick={() => {
                      const currentCard = playerState.discard.find(c => c.instanceId === selectedDiscardCard.instanceId);
                      if (currentCard) {
                        onMoveFromDiscardToBoard?.(currentCard);
                      }
                      setSelectedDiscardCard(null);
                      setShowDiscardPile(false);
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors"
                  >
                    <LayoutGrid className="w-4 h-4" />
                    {t.duel.playerArea.board}
                  </button>

                  {/* Deck submenu */}
                  <div className="relative">
                    <button
                      onClick={() => setShowDiscardDeckSubmenu(!showDiscardDeckSubmenu)}
                      className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
                    >
                      <Layers className="w-4 h-4" />
                      Deck
                      <ChevronRight className={`w-4 h-4 transition-transform ${showDiscardDeckSubmenu ? 'rotate-90' : ''}`} />
                    </button>
                    {showDiscardDeckSubmenu && (
                      <div className="absolute bottom-full left-0 mb-2 bg-gray-700 border border-gray-600 rounded-lg shadow-xl overflow-hidden min-w-[140px]">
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
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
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
