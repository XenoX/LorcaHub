import { useState, useRef, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import type { OpponentState, PlayerState, SpectatorGameState, CardInGame } from '../../types/duel.types';
import { CardType } from '../../types/card.types';
import { DuelCard } from './DuelCard';
import { useLanguage } from '../../i18n/LanguageContext';
import { getCardImageUrl, getLocalizedImageUrl } from '../../utils/cardImageUtils';
import {
  Trash2,
  ZoomIn,
  Hand,
  Check,
  X,
  Target,
  MapPin,
} from 'lucide-react';

interface RevealedCard {
  imageUrl: string;
  imageUrls?: Record<string, string>;
  name: string;
  context: string;
  cardType?: string;
}

interface RevealedHandCard {
  instanceId: string;
  cardId: string;
  name: string;
  imageUrl: string;
  imageUrls?: Record<string, string>;
  cardNames?: Record<string, string>;
  cardType?: string;
}

interface DuelOpponentAreaProps {
  opponentState: OpponentState | PlayerState | null | undefined;
  isSpectator?: boolean;
  spectatorState?: SpectatorGameState;
  isPlayer2?: boolean;
  lastPlayedCard?: CardInGame;
  lastPlayedAnimating?: boolean;
  revealedCard?: RevealedCard;
  onChooseHandCards?: (cardIndices: number[]) => void;
  chosenCardIndices?: number[];
  onChooseBoardCards?: (cardInstanceIds: string[]) => void;
  chosenBoardCardIds?: string[];
  revealedHandCards?: RevealedHandCard[];
  opponentJustDrew?: boolean;
  onViewStackedCards?: (card: CardInGame) => void;
  showLoreOnCards?: boolean;
}

export function DuelOpponentArea({
  opponentState,
  isSpectator = false,
  spectatorState,
  lastPlayedCard,
  lastPlayedAnimating = false,
  revealedCard,
  onChooseHandCards,
  chosenCardIndices,
  onChooseBoardCards,
  chosenBoardCardIds,
  revealedHandCards,
  opponentJustDrew = false,
  onViewStackedCards,
  showLoreOnCards = false,
}: DuelOpponentAreaProps) {
  const { t, language } = useLanguage();
  const [showDiscardPile, setShowDiscardPile] = useState(false);
  const [zoomCard, setZoomCard] = useState<{ url: string; isLocation: boolean } | null>(null);
  const [zoomPosition, setZoomPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isSelectingHand, setIsSelectingHand] = useState(false);
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [isSelectingBoard, setIsSelectingBoard] = useState(false);
  const [selectedBoardIds, setSelectedBoardIds] = useState<string[]>([]);
  const dragRef = useRef<{ startX: number; startY: number; initialX: number; initialY: number } | null>(null);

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
  if (!opponentState) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-900/30">
        <span className="text-gray-500">{t.duel.opponentArea.waiting}</span>
      </div>
    );
  }

  // const isFullVisibility = isSpectator && spectatorState && 'player1State' in spectatorState;
  void (isSpectator && spectatorState);
  const canSeeHand = isSpectator ? true : false;

  // Type guard for OpponentState vs PlayerState
  const isOpponentState = 'handCount' in opponentState;

  const handCount = isOpponentState ? opponentState.handCount : opponentState.hand.length;
  const deckCount = isOpponentState ? opponentState.deckCount : opponentState.deck.length;

  const handleCardClick = (index: number) => {
    if (!isSelectingHand) return;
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
    setIsSelectingHand(false);
    setSelectedIndices([]);
  };

  const handleCancelSelection = () => {
    setIsSelectingHand(false);
    setSelectedIndices([]);
  };

  const handleBoardCardClick = (instanceId: string) => {
    if (!isSelectingBoard) return;
    setSelectedBoardIds(prev =>
      prev.includes(instanceId)
        ? prev.filter(id => id !== instanceId)
        : [...prev, instanceId]
    );
  };

  const handleConfirmBoardSelection = () => {
    if (selectedBoardIds.length > 0 && onChooseBoardCards) {
      onChooseBoardCards(selectedBoardIds);
    }
    setIsSelectingBoard(false);
    setSelectedBoardIds([]);
  };

  const handleCancelBoardSelection = () => {
    setIsSelectingBoard(false);
    setSelectedBoardIds([]);
  };

  const handleQuickTarget = (instanceId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (onChooseBoardCards) {
      onChooseBoardCards([instanceId]);
    }
  };

  // Calculate fan transform for opponent hand cards (similar to DuelHand but inverted)
  const getOpponentFanTransform = (index: number, total: number, isActive: boolean) => {
    const maxAngle = Math.min(10, total * 1.2);
    const normalizedPos = total > 1 ? (index - (total - 1) / 2) / ((total - 1) / 2) : 0;
    // Invert rotation for opponent (face-to-face simulation)
    const rotation = -normalizedPos * maxAngle;
    const spreadX = normalizedPos * 15;
    // Cards extend above the container (negative translateY)
    // When active (hovered/selected), bring card down into view
    const translateY = isActive ? 0 : -20; // percentage

    return {
      transform: `translateY(${translateY}%) translateX(${spreadX}px) rotate(${rotation}deg)`,
      transformOrigin: 'center bottom',
    };
  };

  // Separate location cards from non-location cards
  const locationCards = useMemo(
    () => opponentState.board.filter(c => c.card.type === CardType.LOCATION),
    [opponentState.board]
  );
  const nonLocationCards = useMemo(
    () => opponentState.board.filter(c => c.card.type !== CardType.LOCATION),
    [opponentState.board]
  );

  return (
    <div className="h-[30vh] flex flex-col bg-gray-900/30 rotate-180">
      <div className="rotate-180 h-full flex flex-col">
        {/* Hand (hidden or visible for spectators) */}
        <div className="h-24 flex items-end justify-center px-4 overflow-visible relative flex-shrink-0">
          {/* Hand count badge and choose button */}
          <div className="absolute top-1 right-4 flex items-center gap-2 z-10">
            {!isSpectator && !isSelectingHand && handCount > 0 && onChooseHandCards && (
              <button
                onClick={() => setIsSelectingHand(true)}
                className="bg-purple-600 hover:bg-purple-700 px-2 py-0.5 rounded text-xs text-white flex items-center gap-1"
                title={t.duel.opponentArea.chooseFromHand}
              >
                <Hand className="w-3 h-3" />
                {t.duel.opponentArea.choose}
              </button>
            )}
            {isSelectingHand && (
              <>
                <button
                  onClick={handleConfirmSelection}
                  disabled={selectedIndices.length === 0}
                  className="bg-green-600 hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed px-2 py-0.5 rounded text-xs text-white flex items-center gap-1"
                >
                  <Check className="w-3 h-3" />
                  {selectedIndices.length}
                </button>
                <button
                  onClick={handleCancelSelection}
                  className="bg-red-600 hover:bg-red-700 px-2 py-0.5 rounded text-xs text-white"
                >
                  <X className="w-3 h-3" />
                </button>
              </>
            )}
          </div>
          {canSeeHand && !isOpponentState ? (
            // Spectator can see opponent's hand
            (opponentState as PlayerState).hand.map((card) => (
              <DuelCard key={card.instanceId} card={card} size="small" />
            ))
          ) : (
            <>
              {/* Show card backs for unknown cards */}
              {Array.from({ length: Math.max(0, handCount - (revealedHandCards?.length || 0)) }).map((_, i, arr) => {
                const totalCards = arr.length + (revealedHandCards?.length || 0);
                const isLastCard = i === arr.length - 1;
                const isNewlyDrawn = opponentJustDrew && isLastCard;
                const isSelected = selectedIndices.includes(i);
                const isChosen = chosenCardIndices?.includes(i);
                const isActive = isSelected || isNewlyDrawn;
                const fanStyle = getOpponentFanTransform(i, totalCards, isActive);

                return (
                  <div
                    key={`back-${i}`}
                    onClick={() => handleCardClick(i)}
                    style={{
                      ...fanStyle,
                      marginLeft: i > 0 ? '-15px' : '0',
                      zIndex: isSelected ? 50 : isNewlyDrawn ? 45 : i,
                    }}
                    className={`relative transition-all duration-200 flex-shrink-0 ${
                      isSelectingHand
                        ? 'cursor-pointer hover:scale-105 hover:-translate-y-4'
                        : ''
                    }`}
                  >
                    <img
                      src="/card-back.png"
                      alt="Card back"
                      className={`w-20 h-auto rounded shadow-lg border-2 transition-all rotate-180 ${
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
              {/* Show revealed cards */}
              {revealedHandCards?.map((card, idx) => {
                // Index in the full hand (revealed cards come after hidden cards)
                const hiddenCount = Math.max(0, handCount - (revealedHandCards?.length || 0));
                const handIndex = hiddenCount + idx;
                const isSelected = selectedIndices.includes(handIndex);
                const isChosen = chosenCardIndices?.includes(handIndex);
                const isActive = isSelected;
                const fanStyle = getOpponentFanTransform(handIndex, handCount, isActive);

                return (
                  <div
                    key={card.instanceId}
                    onClick={() => isSelectingHand ? handleCardClick(handIndex) : setZoomCard({ url: getLocalizedImageUrl(card, language), isLocation: card.cardType === 'LOCATION' })}
                    style={{
                      ...fanStyle,
                      marginLeft: handIndex > 0 ? '-15px' : '0',
                      zIndex: isSelected ? 50 : handIndex,
                    }}
                    className={`relative transition-all duration-200 flex-shrink-0 cursor-pointer ${
                      isSelectingHand ? 'hover:scale-105 hover:-translate-y-4' : 'hover:scale-105'
                    }`}
                  >
                    <img
                      src={getLocalizedImageUrl(card, language)}
                      alt={card.name}
                      className={`w-20 h-auto rounded shadow-lg border-2 transition-all rotate-180 ${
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
              })}
            </>
          )}
          {handCount === 0 && (
            <span className="text-gray-500 text-sm">{t.duel.opponentArea.emptyHand}</span>
          )}
        </div>

        {/* Board area */}
        <div className="flex-1 p-2 flex gap-2 overflow-hidden min-h-0">
          {/* Left sidebar - Deck & Discard */}
          <div className="w-24 flex flex-col gap-3">
            {/* Deck */}
            <div className="w-full aspect-[2.5/3.5] bg-gray-800 rounded-lg border-2 border-gray-700 flex flex-col items-center justify-center relative overflow-hidden">
              <img
                src="/card-back.png"
                alt="Deck"
                className="absolute inset-0 w-full h-full object-cover opacity-30"
              />
              <div className="relative z-10 flex flex-col items-center">
                <span className="text-2xl font-bold text-white">{deckCount}</span>
                <span className="text-xs text-gray-500">{t.duel.opponentArea.deck}</span>
              </div>
            </div>

            {/* Discard pile */}
            <button
              onClick={() => setShowDiscardPile(!showDiscardPile)}
              className="w-full bg-gray-800 rounded-lg border-2 border-gray-700 hover:border-purple-500 transition-colors flex flex-col items-center justify-center relative overflow-hidden"
              style={{ paddingTop: '88%' }}
            >
              {opponentState.discard.length > 0 ? (
                <img
                  src={getCardImageUrl(opponentState.discard[opponentState.discard.length - 1], language)}
                  alt="Top of discard"
                  className="absolute inset-0 w-full rounded-lg opacity-50"
                  style={{ height: '159%', objectFit: 'cover', objectPosition: 'top' }}
                />
              ) : null}
              <div className="absolute inset-0 flex flex-col items-center justify-center z-10">
                <Trash2 className="w-5 h-5 text-gray-500 mb-1" />
                <span className="text-lg font-bold text-white">{opponentState.discard.length}</span>
                <span className="text-xs text-gray-500">{t.duel.opponentArea.discard}</span>
              </div>
            </button>
          </div>

          {/* Board - Center */}
          <div className="flex-1 flex flex-col gap-2">
            {/* Board zones container - column on mobile, row on desktop when locations exist */}
            <div className={`flex-1 flex min-h-0 gap-2 ${locationCards.length > 0 ? 'flex-col xl:flex-row' : 'flex-col'}`}>
              {/* Cards on board - Main zone for Characters/Items */}
              <div className="flex-1 bg-gray-800/50 rounded-lg p-2 border border-gray-700/50 overflow-auto min-h-[120px] relative">
              {/* Board selection controls */}
              {!isSpectator && opponentState.board.length > 0 && onChooseBoardCards && (
                <div className="absolute top-1 right-1 flex items-center gap-2 z-10">
                  {!isSelectingBoard ? (
                    <button
                      onClick={() => setIsSelectingBoard(true)}
                      className="bg-orange-600 hover:bg-orange-700 px-2 py-0.5 rounded text-xs text-white flex items-center gap-1"
                      title={t.duel.opponentArea.chooseFromBoard}
                    >
                      <Target className="w-3 h-3" />
                      {t.duel.opponentArea.target}
                    </button>
                  ) : (
                    <>
                      <button
                        onClick={handleConfirmBoardSelection}
                        disabled={selectedBoardIds.length === 0}
                        className="bg-green-600 hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed px-2 py-0.5 rounded text-xs text-white flex items-center gap-1"
                      >
                        <Check className="w-3 h-3" />
                        {selectedBoardIds.length}
                      </button>
                      <button
                        onClick={handleCancelBoardSelection}
                        className="bg-red-600 hover:bg-red-700 px-2 py-0.5 rounded text-xs text-white"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </>
                  )}
                </div>
              )}
              <div className="flex flex-wrap gap-2 content-start min-h-full">
                {nonLocationCards.map((card) => {
                  const locationMarker = card.markers?.find(m => m.type === 'location');
                  return (
                    <div
                      key={card.instanceId}
                      onClick={() => handleBoardCardClick(card.instanceId)}
                      className={`relative transition-all group/card ${
                        isSelectingBoard ? 'cursor-pointer' : ''
                      } ${
                        selectedBoardIds.includes(card.instanceId)
                          ? 'ring-2 ring-orange-400 rounded-lg scale-105'
                          : chosenBoardCardIds?.includes(card.instanceId)
                          ? 'ring-2 ring-red-500 rounded-lg'
                          : ''
                      }`}
                    >
                      <DuelCard
                        card={card}
                        size="large"
                        cropped
                        hideLore={!showLoreOnCards}
                        isOpponent
                        disableZoom={isSelectingBoard}
                        onViewStackedCards={() => onViewStackedCards?.(card)}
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
                      {/* Quick target button on hover */}
                      {!isSpectator && !isSelectingBoard && onChooseBoardCards && (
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
                      {chosenBoardCardIds?.includes(card.instanceId) && !selectedBoardIds.includes(card.instanceId) && (
                        <div className="absolute -top-1 -right-1 bg-red-500 rounded-full p-0.5 z-10 animate-pulse">
                          <Target className="w-3 h-3 text-white" />
                        </div>
                      )}
                    </div>
                  );
                })}
                {nonLocationCards.length === 0 && locationCards.length === 0 && (
                  <div className="flex-1 flex items-center justify-center text-gray-600 text-sm">
                    {t.duel.opponentArea.boardEmpty}
                  </div>
                )}
              </div>
            </div>

              {/* Location cards zone - Bottom row on mobile, right column on desktop */}
              {locationCards.length > 0 && (
                <div className="h-28 xl:h-auto xl:w-44 bg-gray-800/30 rounded-lg p-2 border border-purple-900/50 flex-shrink-0">
                  <div className="flex xl:flex-col gap-3 items-center h-full xl:overflow-y-auto overflow-x-auto">
                  {locationCards.map((card) => (
                    <div
                      key={card.instanceId}
                      onClick={() => handleBoardCardClick(card.instanceId)}
                      className={`relative group/card flex-shrink-0 ${
                        isSelectingBoard ? 'cursor-pointer' : ''
                      } ${
                        selectedBoardIds.includes(card.instanceId)
                          ? 'ring-2 ring-orange-400 rounded-lg scale-105'
                          : chosenBoardCardIds?.includes(card.instanceId)
                          ? 'ring-2 ring-red-500 rounded-lg'
                          : ''
                      }`}
                    >
                      <DuelCard
                        card={card}
                        size="medium"
                        cropped={false}
                        isLocation
                        isOpponent
                        disableZoom={isSelectingBoard}
                      />
                      {/* Quick target button on hover */}
                      {!isSpectator && !isSelectingBoard && onChooseBoardCards && (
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
                    </div>
                  ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Last played & Revealed cards - Right side */}
          <div className="w-24 flex flex-col gap-2 justify-center">
            {/* Last played card */}
            <div className="flex flex-col items-center">
              <span className={`text-xs mb-1 transition-colors ${lastPlayedAnimating ? 'text-red-400 font-semibold' : 'text-gray-500'}`}>{t.duel.opponentArea.lastPlayed}</span>
              {lastPlayedCard ? (
                <div
                  className={`relative group cursor-pointer w-24 overflow-hidden rounded-lg border-2 border-red-500 shadow-lg hover:border-red-400 transition-all ${lastPlayedAnimating ? 'animate-card-played animate-pulse-glow-red scale-105' : 'shadow-red-500/30'}`}
                  style={{ paddingTop: '88%' }}
                  onClick={() => setZoomCard({ url: getCardImageUrl(lastPlayedCard, language), isLocation: lastPlayedCard.card.type === 'LOCATION' })}
                >
                  <img
                    src={getCardImageUrl(lastPlayedCard, language)}
                    alt={lastPlayedCard.card.fullName || lastPlayedCard.card.name}
                    className="absolute inset-0 w-full"
                    style={{ height: '159%', objectFit: 'cover', objectPosition: 'top' }}
                  />
                  <div className="absolute bottom-1 right-1 bg-black/60 rounded p-0.5 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                    <ZoomIn className="w-3 h-3 text-white" />
                  </div>
                </div>
              ) : (
                <div className="w-24" style={{ paddingTop: '88%', position: 'relative' }}>
                  <div className="absolute inset-0 bg-gray-800/50 rounded-lg border border-dashed border-gray-700 flex items-center justify-center">
                    <span className="text-xs text-gray-600 text-center">-</span>
                  </div>
                </div>
              )}
            </div>

            {/* Revealed card */}
            <div className="flex flex-col items-center">
              <span className="text-xs text-gray-500 mb-1">{t.duel.opponentArea.revealed}</span>
              {revealedCard ? (
                <div
                  className="relative group cursor-pointer w-24 overflow-hidden rounded-lg border-2 border-yellow-500 shadow-lg shadow-yellow-500/30 hover:border-yellow-400 transition-colors"
                  style={{ paddingTop: '88%' }}
                  onClick={() => setZoomCard({ url: getLocalizedImageUrl(revealedCard, language), isLocation: revealedCard.cardType === 'LOCATION' })}
                >
                  <img
                    src={getLocalizedImageUrl(revealedCard, language)}
                    alt={revealedCard.name}
                    className="absolute inset-0 w-full"
                    style={{ height: '159%', objectFit: 'cover', objectPosition: 'top' }}
                  />
                  <div className="absolute bottom-1 right-1 bg-black/60 rounded p-0.5 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                    <ZoomIn className="w-3 h-3 text-white" />
                  </div>
                  <div className={`absolute top-1 right-1 rounded px-1 py-0.5 z-10 ${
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
                  <div className="absolute inset-0 bg-gray-800/50 rounded-lg border border-dashed border-gray-700 flex items-center justify-center">
                    <span className="text-xs text-gray-600 text-center">-</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Discard pile viewer modal - using portal to escape rotation context */}
        {showDiscardPile && createPortal(
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999] p-4" onClick={() => setShowDiscardPile(false)}>
            <div className="bg-gray-800 rounded-xl p-6 max-w-4xl w-full max-h-[80vh] overflow-y-auto border border-gray-700" onClick={(e) => e.stopPropagation()}>
              <h3 className="text-xl font-bold text-white mb-4">{t.duel.opponentArea.discardPile} ({opponentState.discard.length})</h3>
              <div className="flex flex-wrap gap-3">
                {opponentState.discard.map((card) => (
                  <DuelCard key={card.instanceId} card={card} size="large" cropped isOpponent isLocation={false} />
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
          </div>,
          document.body
        )}
      </div>
    </div>
  );
}
