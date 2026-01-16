import { useDroppable, useDraggable } from '@dnd-kit/core';
import { useState, useRef } from 'react';
import { Search, Droplet } from 'lucide-react';
import type { CardInGame } from '@/types/simulator.types';
import { useLanguage } from '@/i18n/LanguageContext';
import { useLongPress } from '@/hooks/useLongPress';
import { formatShortcut, type SimulatorShortcuts } from '@/types/keyboardShortcuts';

// Full screen card preview modal
function CardPreviewModal({ card, onClose }: { card: CardInGame; onClose: () => void }) {
  const { language } = useLanguage();
  const translation = card.card.translations.find((t) => t.language === language);
  const cardName = translation?.fullName || card.card.translations[0]?.fullName;
  const imageUrl = translation?.imageUrl || card.card.imageUrl;

  return (
    <div
      className="fixed inset-0 bg-black/90 flex items-center justify-center z-[100] p-4"
      onClick={onClose}
    >
      <img
        src={imageUrl}
        alt={cardName}
        className="max-h-[90vh] max-w-[90vw] object-contain rounded-xl shadow-2xl"
      />
    </div>
  );
}

interface SimulatorPlayAreaProps {
  board: CardInGame[];
  inkZone: CardInGame[];
  deckCount: number;
  discard: CardInGame[];
  canDraw: boolean;
  onDraw: () => void;
  onShuffle: () => void;
  onNextTurn: () => void;
  onStartScry: (count: number) => void;
  onInkTopCard: () => void;
  onBoardCardClick?: (card: CardInGame) => void;
  onInkCardClick?: (card: CardInGame, isHidden?: boolean) => void;
  onTapCard?: (instanceId: string) => void;
  onUntapCard?: (instanceId: string) => void;
  isMobile?: boolean;
  shortcuts: SimulatorShortcuts;
}

function DraggableBoardCard({ card, onBoardCardClick, onViewCard, onTapCard, onUntapCard, isMobile }: { card: CardInGame; onBoardCardClick?: (card: CardInGame) => void; onViewCard: (card: CardInGame) => void; onTapCard?: (instanceId: string) => void; onUntapCard?: (instanceId: string) => void; isMobile?: boolean }) {
  const { language } = useLanguage();
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `board-${card.instanceId}`,
    data: { card, source: 'board' },
    disabled: isMobile, // Disable drag on mobile
  });

  const translation = card.card.translations.find((t) => t.language === language);
  const cardName = translation?.fullName || card.card.translations[0]?.fullName;
  const imageUrl = translation?.imageUrl || card.card.imageUrl;

  // Track if long press was triggered
  const longPressTriggeredRef = useRef(false);

  // Handle tap/untap with long press or right-click
  const handleTapToggle = () => {
    longPressTriggeredRef.current = true;
    if (card.isTapped && onUntapCard) {
      onUntapCard(card.instanceId);
    } else if (!card.isTapped && onTapCard) {
      onTapCard(card.instanceId);
    }
  };

  const longPressHandlers = useLongPress({
    onLongPress: handleTapToggle,
    delay: 500,
  });

  const handleClick = (e: React.MouseEvent) => {
    // Don't trigger click if long press was detected
    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      return;
    }

    // On mobile: always trigger click
    // On desktop: only trigger if not dragging
    if (isMobile) {
      if (onBoardCardClick) {
        e.stopPropagation();
        onBoardCardClick(card);
      }
    } else {
      if (onBoardCardClick && !isDragging) {
        e.stopPropagation();
        onBoardCardClick(card);
      }
    }
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    handleTapToggle();
  };

  const handleZoomClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onViewCard(card);
  };

  const handleZoomPointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
  };

  return (
    <div
      ref={setNodeRef}
      {...(isMobile ? {} : listeners)}
      {...(isMobile ? {} : attributes)}
      {...longPressHandlers}
      onClick={handleClick}
      onContextMenu={handleContextMenu}
      className={`relative transition-all cursor-pointer group ${
        isDragging ? 'opacity-50 scale-95' : 'hover:scale-105'
      } ${card.isTapped ? 'rotate-90' : ''}`}
    >
      <img
        src={imageUrl}
        alt={cardName}
        className="w-32 h-auto rounded-lg shadow-lg transition-transform duration-200"
      />
      {/* Zoom icon */}
      <button
        onClick={handleZoomClick}
        onPointerDown={handleZoomPointerDown}
        className="absolute bottom-1 right-1 p-1.5 bg-black/70 rounded-full lg:opacity-0 lg:group-hover:opacity-100 transition-opacity hover:bg-black/90"
        title="View card"
      >
        <Search size={14} className="text-white" />
      </button>
    </div>
  );
}

function DraggableInkCard({ card, onInkCardClick, onViewCard, onTapCard, onUntapCard, isMobile }: { card: CardInGame; onInkCardClick?: (card: CardInGame, isHidden?: boolean) => void; onViewCard: (card: CardInGame) => void; onTapCard?: (instanceId: string) => void; onUntapCard?: (instanceId: string) => void; isMobile?: boolean }) {
  const { language } = useLanguage();
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `inkZone-${card.instanceId}`,
    data: { card, source: 'inkZone' },
    disabled: isMobile, // Disable drag on mobile
  });

  const translation = card.card.translations.find((t) => t.language === language);
  const cardName = translation?.fullName || card.card.translations[0]?.fullName;
  const imageUrl = translation?.imageUrl || card.card.imageUrl;

  // Track if long press was triggered
  const longPressTriggeredRef = useRef(false);

  // Handle tap/untap with long press or right-click
  const handleTapToggle = () => {
    longPressTriggeredRef.current = true;
    if (card.isTapped && onUntapCard) {
      onUntapCard(card.instanceId);
    } else if (!card.isTapped && onTapCard) {
      onTapCard(card.instanceId);
    }
  };

  const longPressHandlers = useLongPress({
    onLongPress: handleTapToggle,
    delay: 500,
  });

  const handleClick = (e: React.MouseEvent) => {
    // Don't trigger click if long press was detected
    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      return;
    }

    // On mobile: always trigger click
    // On desktop: only trigger if not dragging
    if (isMobile) {
      if (onInkCardClick) {
        e.stopPropagation();
        onInkCardClick(card, false);
      }
    } else {
      if (onInkCardClick && !isDragging) {
        e.stopPropagation();
        onInkCardClick(card, false);
      }
    }
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    handleTapToggle();
  };

  const handleZoomClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onViewCard(card);
  };

  const handleZoomPointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
  };

  return (
    <div
      ref={setNodeRef}
      {...(isMobile ? {} : listeners)}
      {...(isMobile ? {} : attributes)}
      {...longPressHandlers}
      onClick={handleClick}
      onContextMenu={handleContextMenu}
      className={`relative group cursor-pointer transition-all ${
        isDragging ? 'opacity-50 scale-95' : ''
      } ${card.isTapped ? 'rotate-90' : ''}`}
      title={cardName}
    >
      <img
        src={imageUrl}
        alt={cardName}
        className="w-full h-auto rounded opacity-70 group-hover:opacity-100 transition-opacity hover:scale-105 transition-transform duration-200"
      />
      {/* Zoom icon */}
      <button
        onClick={handleZoomClick}
        onPointerDown={handleZoomPointerDown}
        className="absolute bottom-0.5 right-0.5 p-1 bg-black/70 rounded-full lg:opacity-0 lg:group-hover:opacity-100 transition-opacity hover:bg-black/90"
        title="View card"
      >
        <Search size={10} className="text-white" />
      </button>
    </div>
  );
}

function DraggableHiddenInkZone({ inkZone, onInkCardClick, onTapCard, onUntapCard, isMobile }: { inkZone: CardInGame[]; onInkCardClick?: (card: CardInGame, isHidden?: boolean) => void; onTapCard?: (instanceId: string) => void; onUntapCard?: (instanceId: string) => void; isMobile?: boolean }) {
  // Use a stable ID for the draggable zone
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: 'inkZone-hidden',
    data: {
      source: 'inkZone',
      isHiddenInk: true,
      inkZone, // Pass the entire ink zone so we can select randomly on drop
    },
    disabled: isMobile || inkZone.length === 0, // Disable drag on mobile or if no cards
  });

  // Track which cards had long press triggered (using a Map with instanceId as key)
  const longPressTriggeredMap = useRef<Map<string, boolean>>(new Map());

  const handleClick = () => {
    if (inkZone.length > 0 && onInkCardClick) {
      // Select a random card from ink zone
      const randomIndex = Math.floor(Math.random() * inkZone.length);
      onInkCardClick(inkZone[randomIndex], true);
    }
  };

  // Handle tap/untap for a specific card
  const handleCardTapToggle = (cardInstance: CardInGame) => {
    longPressTriggeredMap.current.set(cardInstance.instanceId, true);
    if (cardInstance.isTapped && onUntapCard) {
      onUntapCard(cardInstance.instanceId);
    } else if (!cardInstance.isTapped && onTapCard) {
      onTapCard(cardInstance.instanceId);
    }
  };

  return (
    <div
      ref={setNodeRef}
      {...(isMobile ? {} : listeners)}
      {...(isMobile ? {} : attributes)}
      onClick={handleClick}
      className={`flex justify-center -space-x-2 cursor-pointer transition-all ${
        isDragging ? 'opacity-50 scale-95' : ''
      }`}
    >
      {inkZone.slice(0, 8).map((cardInstance, index) => {
        const handleContextMenu = (e: React.MouseEvent) => {
          e.preventDefault();
          e.stopPropagation();
          handleCardTapToggle(cardInstance);
        };

        const handleClick = (e: React.MouseEvent) => {
          // Check if long press was triggered for this specific card
          if (longPressTriggeredMap.current.get(cardInstance.instanceId)) {
            longPressTriggeredMap.current.delete(cardInstance.instanceId);
            e.stopPropagation();
            return;
          }
          // If no long press, let the event bubble up to the parent's handleClick
        };

        const handleMouseDown = (e: React.MouseEvent) => {
          const target = e.currentTarget;
          const timer = setTimeout(() => {
            handleCardTapToggle(cardInstance);
          }, 500);

          const cleanup = () => {
            clearTimeout(timer);
            target.removeEventListener('mouseup', cleanup);
            target.removeEventListener('mouseleave', cleanup);
          };

          target.addEventListener('mouseup', cleanup);
          target.addEventListener('mouseleave', cleanup);
        };

        const handleTouchStart = (e: React.TouchEvent) => {
          const target = e.currentTarget;
          const timer = setTimeout(() => {
            handleCardTapToggle(cardInstance);
          }, 500);

          const cleanup = () => {
            clearTimeout(timer);
            target.removeEventListener('touchend', cleanup as any);
            target.removeEventListener('touchcancel', cleanup as any);
          };

          target.addEventListener('touchend', cleanup as any);
          target.addEventListener('touchcancel', cleanup as any);
        };

        return (
          <img
            key={cardInstance.instanceId}
            src="/card-back.png"
            alt="Inked card"
            onClick={handleClick}
            onMouseDown={handleMouseDown}
            onTouchStart={handleTouchStart}
            onContextMenu={handleContextMenu}
            className={`w-20 h-auto rounded shadow-lg hover:scale-110 transition-transform duration-200 ${cardInstance.isTapped ? 'rotate-90' : ''}`}
            style={{ zIndex: index }}
          />
        );
      })}
      {inkZone.length > 8 && (
        <div className="w-20 h-24 rounded bg-gray-700/80 flex items-center justify-center text-white text-base font-bold hover:bg-gray-600/80 transition-colors">
          +{inkZone.length - 8}
        </div>
      )}
    </div>
  );
}

export function SimulatorPlayArea({ board, inkZone, deckCount, discard, canDraw, onDraw, onShuffle, onNextTurn, onStartScry, onInkTopCard, onBoardCardClick, onInkCardClick, onTapCard, onUntapCard, isMobile, shortcuts }: SimulatorPlayAreaProps) {
  const { t, language } = useLanguage();
  const [showAllInk, setShowAllInk] = useState(false);
  const [showScryMenu, setShowScryMenu] = useState(false);
  const [previewCard, setPreviewCard] = useState<CardInGame | null>(null);

  // Droppables
  const { setNodeRef: setBoardRef, isOver: isBoardOver } = useDroppable({ id: 'board' });
  const { setNodeRef: setInkRef, isOver: isInkOver } = useDroppable({ id: 'inkZone' });
  const { setNodeRef: setDiscardRef, isOver: isDiscardOver } = useDroppable({ id: 'discard' });
  const { setNodeRef: setDeckTopRef, isOver: isDeckTopOver } = useDroppable({ id: 'deck_top' });
  const { setNodeRef: setDeckMiddleRef, isOver: isDeckMiddleOver } = useDroppable({ id: 'deck_middle' });
  const { setNodeRef: setDeckBottomRef, isOver: isDeckBottomOver } = useDroppable({ id: 'deck_bottom' });

  const topDiscardCard = discard[discard.length - 1];
  const topDiscardTranslation = topDiscardCard?.card.translations.find((t) => t.language === language);
  const topDiscardName = topDiscardTranslation?.fullName || topDiscardCard?.card.translations[0]?.fullName;
  const topDiscardImageUrl = topDiscardTranslation?.imageUrl || topDiscardCard?.card.imageUrl;

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between mb-4 gap-3">
        <h3 className="text-xl font-bold text-white">
          {t.simulator?.board || 'Board'}
        </h3>

        {/* Control buttons */}
        <div className="flex flex-wrap gap-2 sm:gap-3">
          <button
            onClick={onDraw}
            disabled={!canDraw}
            className={`px-4 py-2 rounded-lg font-semibold transition-all text-sm ${
              canDraw
                ? 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white shadow-lg hover:shadow-xl'
                : 'bg-gray-700 text-gray-500 cursor-not-allowed'
            }`}
          >
            {t.simulator?.draw || 'Draw'} <kbd className="ml-1 px-1.5 py-0.5 text-xs bg-white/20 rounded">{formatShortcut(shortcuts.draw)}</kbd>
          </button>

          <button
            onClick={onShuffle}
            className="px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-semibold rounded-lg transition-all shadow-lg hover:shadow-xl text-sm"
          >
            {t.simulator?.shuffle || 'Shuffle Deck'} <kbd className="ml-1 px-1.5 py-0.5 text-xs bg-white/20 rounded">{formatShortcut(shortcuts.shuffle)}</kbd>
          </button>

          <button
            onClick={onInkTopCard}
            disabled={deckCount === 0}
            className={`px-4 py-2 rounded-lg font-semibold transition-all text-sm ${
              deckCount > 0
                ? 'bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-700 hover:to-teal-700 text-white shadow-lg hover:shadow-xl'
                : 'bg-gray-700 text-gray-500 cursor-not-allowed'
            }`}
          >
            💧 {t.simulator?.inkTopCard || 'Ink Top Card'} <kbd className="ml-1 px-1.5 py-0.5 text-xs bg-white/20 rounded">{formatShortcut(shortcuts.inkTopCard)}</kbd>
          </button>

          {/* Scry button with dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowScryMenu(!showScryMenu)}
              disabled={deckCount === 0}
              className={`px-4 py-2 rounded-lg font-semibold transition-all text-sm ${
                deckCount > 0
                  ? 'bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-700 hover:to-orange-700 text-white shadow-lg hover:shadow-xl'
                  : 'bg-gray-700 text-gray-500 cursor-not-allowed'
              }`}
            >
              {t.simulator?.scry || 'Regarder X cartes'}
            </button>

            {showScryMenu && deckCount > 0 && (
              <div className="absolute right-0 bottom-full mb-2 w-48 bg-gray-900 rounded-lg shadow-xl border border-gray-700 z-10">
                <div className="p-2 text-xs text-gray-400 border-b border-gray-700">
                  {t.simulator?.scryChooseCount || 'Combien de cartes ?'}
                </div>
                {[2, 3, 4, 5, 7, 10].map((count) => (
                  <button
                    key={count}
                    onClick={() => {
                      onStartScry(Math.min(count, deckCount));
                      setShowScryMenu(false);
                    }}
                    disabled={deckCount < count}
                    className={`w-full text-left px-4 py-2 text-sm transition-colors ${
                      deckCount >= count
                        ? 'text-white hover:bg-gray-800'
                        : 'text-gray-600 cursor-not-allowed'
                    }`}
                  >
                    {count} {count > 1 ? t.simulator?.cards || 'cartes' : t.simulator?.card || 'carte'}
                    {deckCount < count && ` (${deckCount} max)`}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={onNextTurn}
            className="px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-semibold rounded-lg transition-all shadow-lg hover:shadow-xl text-sm"
          >
            {t.simulator?.nextTurn || 'Next Turn'} <kbd className="ml-1 px-1.5 py-0.5 text-xs bg-white/20 rounded">{formatShortcut(shortcuts.nextTurn)}</kbd>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Zone principale de jeu + Zone d'encre (pleine largeur sur mobile/tablette, 9 colonnes sur desktop) */}
        <div className="col-span-1 lg:col-span-9 space-y-4">
          {/* Board - Zone de jeu principale */}
          <div>
            {board.length > 0 && (
              <div className="mb-2 text-xs text-gray-400 italic">
                💡 {isMobile ? (t.simulator?.tapHintMobile || 'Long press to tap/untap') : (t.simulator?.tapHintDesktop || 'Right-click to tap/untap')}
              </div>
            )}
            <div
              ref={setBoardRef}
              className={`min-h-[400px] rounded-lg border-2 ${isMobile ? '' : 'border-dashed'} p-4 transition-all ${
                isBoardOver ? 'border-green-400 bg-green-400/10' : 'border-gray-600 bg-gray-900/50'
              }`}
            >
              {board.length === 0 ? (
                <div className="flex items-center justify-center h-full text-gray-400 text-center">
                  <div>
                    <p className="text-lg mb-2">{t.simulator?.emptyBoard || 'No cards on board'}</p>
                    <p className="text-sm">{t.simulator?.dropCardHere || 'Drop a card here to play it'}</p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-8">
                  {board.map((card) => (
                    <DraggableBoardCard key={card.instanceId} card={card} onBoardCardClick={onBoardCardClick} onViewCard={setPreviewCard} onTapCard={onTapCard} onUntapCard={onUntapCard} isMobile={isMobile} />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Ink Zone - Zone d'encre */}
          <div>
            {inkZone.length > 0 && (
              <div className="mb-2 text-xs text-gray-400 italic">
                💡 {isMobile ? (t.simulator?.tapHintMobile || 'Long press to tap/untap') : (t.simulator?.tapHintDesktop || 'Right-click to tap/untap')}
              </div>
            )}
            <div
              ref={setInkRef}
              className={`min-h-[150px] rounded-lg border-2 ${isMobile ? '' : 'border-dashed'} p-4 transition-all ${
                isInkOver ? 'border-blue-400 bg-blue-400/10' : 'border-gray-600 bg-gray-900/50'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-md font-semibold text-white">
                  {t.simulator?.inkZone || 'Ink Zone'}
                </h4>
                {inkZone.length > 0 && (
                  <button
                    onClick={() => setShowAllInk(!showAllInk)}
                    className="text-xs text-purple-400 hover:text-purple-300 transition-colors"
                  >
                    {showAllInk ? t.simulator?.hide || 'Hide' : t.simulator?.viewInkedCards || 'View all'}
                  </button>
                )}
              </div>

            {inkZone.length === 0 ? (
              <div className="flex items-center justify-center h-full text-gray-400 text-center py-8">
                <div>
                  <p className="text-2xl flex items-center justify-center gap-1"><Droplet className="w-6 h-6" /> 0</p>
                  <p className="text-xs mt-2">{t.simulator?.dropToInk || 'Drop a card here to ink it'}</p>
                </div>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-center gap-6 mb-3">
                  <div className="text-center">
                    <div className="text-sm text-gray-400">{t.simulator?.availableInk || 'Disponible'}</div>
                    <div className="text-3xl font-bold text-green-400 flex items-center justify-center gap-1"><Droplet className="w-7 h-7" /> {inkZone.filter(c => !c.isTapped).length}</div>
                  </div>
                  <div className="text-center">
                    <div className="text-sm text-gray-400">{t.simulator?.tappedInk || 'Engagée'}</div>
                    <div className="text-3xl font-bold text-gray-500 flex items-center justify-center gap-1"><Droplet className="w-7 h-7" /> {inkZone.filter(c => c.isTapped).length}</div>
                  </div>
                </div>

                {showAllInk ? (
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 max-h-48 overflow-y-auto">
                    {inkZone.map((cardInstance) => (
                      <DraggableInkCard
                        key={cardInstance.instanceId}
                        card={cardInstance}
                        onInkCardClick={onInkCardClick}
                        onViewCard={setPreviewCard}
                        onTapCard={onTapCard}
                        onUntapCard={onUntapCard}
                        isMobile={isMobile}
                      />
                    ))}
                  </div>
                ) : (
                  <DraggableHiddenInkZone
                    inkZone={inkZone}
                    onInkCardClick={onInkCardClick}
                    onTapCard={onTapCard}
                    onUntapCard={onUntapCard}
                    isMobile={isMobile}
                  />
                )}
              </div>
            )}
            </div>
          </div>
        </div>

        {/* Colonne de droite - Deck et Défausse (3 colonnes) - masqué sur mobile/tablette */}
        <div className="hidden lg:block lg:col-span-3 space-y-4">
          {/* Deck Pile */}
          <div className="bg-gray-900/50 rounded-lg p-3 border border-gray-700">
            <h4 className="text-sm font-semibold text-white mb-3 text-center">
              {t.simulator?.deck || 'Deck'} ({deckCount})
            </h4>

            <div
              className={`relative w-full h-64 rounded-lg overflow-hidden border-2 ${isMobile ? '' : 'border-dashed'} border-gray-600`}
              style={{
                backgroundImage: deckCount > 0 ? 'url(/card-back.png)' : 'none',
                backgroundSize: 'contain',
                backgroundRepeat: 'no-repeat',
                backgroundPosition: 'center',
                backgroundColor: deckCount === 0 ? '#1a1a1a' : 'transparent',
              }}
            >
              {/* Empty deck display */}
              {deckCount === 0 && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
                  <div className="text-xs text-gray-400">{t.simulator?.emptyDeck || 'Empty'}</div>
                </div>
              )}

              {/* Top drop zone (1/3 height) - hidden on mobile */}
              {!isMobile && (
                <div
                  ref={setDeckTopRef}
                  className={`absolute top-0 left-0 right-0 h-1/3 border-2 border-dashed rounded-t-lg transition-colors z-10 ${
                    isDeckTopOver ? 'border-blue-400 bg-blue-400/20' : 'border-transparent'
                  }`}
                >
                  {isDeckTopOver && (
                    <div className="text-xs text-blue-400 font-semibold text-center mt-2" style={{ textShadow: '1px 1px 2px rgba(0,0,0,0.8)' }}>
                      {t.simulator?.deckTop || 'Top'}
                    </div>
                  )}
                </div>
              )}

              {/* Middle drop zone (1/3 height) - hidden on mobile */}
              {!isMobile && (
                <div
                  ref={setDeckMiddleRef}
                  className={`absolute top-1/3 left-0 right-0 h-1/3 border-x-2 border-dashed transition-colors z-10 ${
                    isDeckMiddleOver ? 'border-green-400 bg-green-400/20 shadow-lg' : 'border-transparent'
                  }`}
                >
                  {isDeckMiddleOver && (
                    <div className="absolute inset-0 flex items-center justify-center text-xs text-green-400 font-semibold z-10" style={{ textShadow: '1px 1px 2px rgba(0,0,0,0.8)' }}>
                      {t.simulator?.deckRandom || 'Random'}
                    </div>
                  )}
                </div>
              )}

              {/* Bottom drop zone (1/3 height) - hidden on mobile */}
              {!isMobile && (
                <div
                  ref={setDeckBottomRef}
                  className={`absolute bottom-0 left-0 right-0 h-1/3 border-2 border-dashed rounded-b-lg transition-colors z-10 ${
                    isDeckBottomOver ? 'border-orange-400 bg-orange-400/20' : 'border-transparent'
                  }`}
                >
                  {isDeckBottomOver && (
                    <div className="absolute bottom-2 left-0 right-0 text-xs text-orange-400 font-semibold text-center" style={{ textShadow: '1px 1px 2px rgba(0,0,0,0.8)' }}>
                      {t.simulator?.deckBottom || 'Bottom'}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Discard Pile */}
          <div className="bg-gray-900/50 rounded-lg p-3 border border-gray-700">
            <h4 className="text-sm font-semibold text-white mb-3 text-center">
              {t.simulator?.discard || 'Discard'} ({discard.length})
            </h4>

            <div
              ref={setDiscardRef}
              className={`relative w-full h-64 mx-auto rounded-lg transition-all ${
                isDiscardOver ? 'border-2 border-red-400 shadow-lg shadow-red-400/50' : `border-2 ${isMobile ? '' : 'border-dashed'} border-gray-600`
              }`}
            >
              {topDiscardCard ? (
                <img
                  src={topDiscardImageUrl}
                  alt={topDiscardName}
                  className="w-full h-full object-contain rounded-lg"
                />
              ) : (
                <div className="flex items-center justify-center h-full bg-gray-900 rounded-lg">
                  <div className="text-xs text-gray-500 text-center">
                    {t.simulator?.emptyDiscard || 'Empty'}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Card preview modal */}
      {previewCard && (
        <CardPreviewModal card={previewCard} onClose={() => setPreviewCard(null)} />
      )}
    </div>
  );
}
