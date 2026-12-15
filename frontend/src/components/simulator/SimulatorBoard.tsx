import { useState, useRef, useEffect } from 'react';
import { useDroppable, useDraggable } from '@dnd-kit/core';
import { Droplet, Search, Shuffle, Eye, Hand, Minus, Plus } from 'lucide-react';
import type { CardInGame } from '@/types/simulator.types';
import { formatShortcut, type SimulatorShortcuts } from '@/types/keyboardShortcuts';
import { useLanguage } from '@/i18n/LanguageContext';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { SimulatorCard } from './SimulatorCard';
import { SimulatorSheet } from './SimulatorSheet';

interface SimulatorBoardProps {
  board: CardInGame[];
  inkZone: CardInGame[];
  deckCount: number;
  discard: CardInGame[];
  playmatUrl?: string | null;
  isMobile?: boolean;
  onBoardCardClick?: (card: CardInGame) => void;
  onBoardCardContextMenu?: (card: CardInGame, position: { x: number; y: number }) => void;
  onInkCardClick?: (card: CardInGame, isHidden?: boolean) => void;
  onDiscardClick?: () => void;
  onTapCard?: (instanceId: string) => void;
  onUntapCard?: (instanceId: string) => void;
  onViewCard?: (card: CardInGame) => void;
  // Deck actions
  onDraw?: () => void;
  onShuffle?: () => void;
  onSearchDeck?: () => void;
  onInkFromDeck?: () => void;
  onRevealTop?: () => void;
  onStartScry?: (count: number) => void;
  shortcuts?: SimulatorShortcuts;
}

function DraggableHiddenInkZone({
  inkZone,
  onInkCardClick,
  onTapCard,
  onUntapCard,
  isMobile,
}: {
  inkZone: CardInGame[];
  onInkCardClick?: (card: CardInGame, isHidden?: boolean) => void;
  onTapCard?: (instanceId: string) => void;
  onUntapCard?: (instanceId: string) => void;
  isMobile?: boolean;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: 'inkZone-hidden',
    data: { source: 'inkZone', isHiddenInk: true, inkZone },
    disabled: isMobile || inkZone.length === 0,
  });

  const handleClick = () => {
    if (inkZone.length > 0 && onInkCardClick) {
      const randomIndex = Math.floor(Math.random() * inkZone.length);
      onInkCardClick(inkZone[randomIndex], true);
    }
  };

  const handleCardTapToggle = (cardInstance: CardInGame) => {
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
        const handleCardClick = (e: React.MouseEvent) => {
          e.stopPropagation();
          handleCardTapToggle(cardInstance);
        };

        const handleContextMenu = (e: React.MouseEvent) => {
          e.preventDefault();
          e.stopPropagation();
        };

        return (
          <img
            key={cardInstance.instanceId}
            src="/card-back.png"
            alt="Inked card"
            onClick={handleCardClick}
            onContextMenu={handleContextMenu}
            className={`w-10 sm:w-12 md:w-16 lg:w-24 short:w-9 h-auto rounded shadow-lg hover:scale-110 transition-transform duration-200 ${
              cardInstance.isTapped ? 'rotate-[33deg]' : ''
            }`}
            style={{ zIndex: index }}
          />
        );
      })}
      {inkZone.length > 8 && (
        <div className="w-10 sm:w-12 md:w-16 lg:w-24 short:w-9 aspect-[5/7] rounded bg-gray-700/80 flex items-center justify-center text-white text-xs lg:text-base font-bold">
          +{inkZone.length - 8}
        </div>
      )}
    </div>
  );
}

export function SimulatorBoard({
  board,
  inkZone,
  deckCount,
  discard,
  playmatUrl,
  isMobile = false,
  onBoardCardClick,
  onBoardCardContextMenu,
  onInkCardClick,
  onDiscardClick,
  onTapCard,
  onUntapCard,
  onViewCard,
  onDraw,
  onShuffle,
  onSearchDeck,
  onInkFromDeck,
  onRevealTop,
  onStartScry,
  shortcuts,
}: SimulatorBoardProps) {
  const { t, language } = useLanguage();
  const [showAllInk, setShowAllInk] = useState(false);
  const [previewCard, setPreviewCard] = useState<CardInGame | null>(null);
  const [showDeckMenu, setShowDeckMenu] = useState(false);
  const [scryCount, setScryCount] = useState(2);
  const deckMenuRef = useRef<HTMLDivElement>(null);
  // Phones (below md, or in landscape) get the deck menu as a bottom sheet instead of a popover above the deck
  const isDeckMenuPopover = useMediaQuery('(min-width: 768px) and (min-height: 501px)');

  // Close deck menu on outside click (popover only, the sheet has its own backdrop)
  useEffect(() => {
    if (!showDeckMenu || !isDeckMenuPopover) return;
    const handleClick = (e: MouseEvent) => {
      if (deckMenuRef.current && !deckMenuRef.current.contains(e.target as Node)) {
        setShowDeckMenu(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowDeckMenu(false);
    };
    window.addEventListener('mousedown', handleClick, true);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('mousedown', handleClick, true);
      window.removeEventListener('keydown', handleKey);
    };
  }, [showDeckMenu, isDeckMenuPopover]);

  // Droppables
  const { setNodeRef: setBoardRef, isOver: isBoardOver } = useDroppable({ id: 'board' });
  const { setNodeRef: setInkRef, isOver: isInkOver } = useDroppable({ id: 'inkZone' });
  const { setNodeRef: setDiscardRef, isOver: isDiscardOver } = useDroppable({ id: 'discard' });
  const { setNodeRef: setDeckTopRef, isOver: isDeckTopOver } = useDroppable({ id: 'deck_top' });
  const { setNodeRef: setDeckMiddleRef, isOver: isDeckMiddleOver } = useDroppable({ id: 'deck_middle' });
  const { setNodeRef: setDeckBottomRef, isOver: isDeckBottomOver } = useDroppable({ id: 'deck_bottom' });

  const topDiscardCard = discard[discard.length - 1];
  const topDiscardTranslation = topDiscardCard?.card.translations.find((t) => t.language === language);
  const topDiscardImageUrl = topDiscardTranslation?.imageUrl || topDiscardCard?.card.imageUrl;
  const topDiscardName = topDiscardTranslation?.fullName || topDiscardCard?.card.translations[0]?.fullName;

  const handleViewCard = (card: CardInGame) => {
    if (onViewCard) {
      onViewCard(card);
    } else {
      setPreviewCard(card);
    }
  };

  const handleTapToggle = (instanceId: string) => {
    const boardCard = board.find((c) => c.instanceId === instanceId);
    const inkCard = inkZone.find((c) => c.instanceId === instanceId);
    const card = boardCard || inkCard;
    if (!card) return;
    if (card.isTapped && onUntapCard) {
      onUntapCard(instanceId);
    } else if (!card.isTapped && onTapCard) {
      onTapCard(instanceId);
    }
  };

  const deckMenuItemPadding = isDeckMenuPopover ? 'px-3 py-2' : 'px-4 py-3';
  const deckMenuItems = (
    <>
      {/* Search Deck */}
      <button
        onClick={() => { onSearchDeck?.(); setShowDeckMenu(false); }}
        className={`w-full flex items-center gap-2.5 ${deckMenuItemPadding} text-sm text-amber-400 hover:bg-gray-700/80 transition-colors`}
      >
        <Search size={15} />
        {t.simulator?.searchDeck || 'Search Deck'}
      </button>

      {/* Shuffle */}
      <button
        onClick={() => { onShuffle?.(); setShowDeckMenu(false); }}
        disabled={deckCount === 0}
        className={`w-full flex items-center gap-2.5 ${deckMenuItemPadding} text-sm text-gray-400 hover:bg-gray-700/80 transition-colors disabled:opacity-40 disabled:cursor-not-allowed`}
      >
        <Shuffle size={15} />
        <span className="flex-1 text-left">{t.simulator?.shuffle || 'Shuffle Deck'}</span>
        {shortcuts && !isMobile && <kbd className="px-1.5 py-0.5 text-[10px] bg-white/10 rounded text-gray-500">{formatShortcut(shortcuts.shuffle)}</kbd>}
      </button>

      <div className="border-t border-gray-700 my-1" />

      {/* Ink From Deck */}
      <button
        onClick={() => { onInkFromDeck?.(); setShowDeckMenu(false); }}
        disabled={deckCount === 0}
        className={`w-full flex items-center gap-2.5 ${deckMenuItemPadding} text-sm text-cyan-400 hover:bg-gray-700/80 transition-colors disabled:opacity-40 disabled:cursor-not-allowed`}
      >
        <Droplet size={15} />
        <span className="flex-1 text-left">{t.simulator?.inkFromDeck || 'Ink from deck'}</span>
        {shortcuts && !isMobile && <kbd className="px-1.5 py-0.5 text-[10px] bg-white/10 rounded text-cyan-500/70">{formatShortcut(shortcuts.inkTopCard)}</kbd>}
      </button>

      {/* Reveal Top */}
      <button
        onClick={() => { onRevealTop?.(); setShowDeckMenu(false); }}
        disabled={deckCount === 0}
        className={`w-full flex items-center gap-2.5 ${deckMenuItemPadding} text-sm text-yellow-400 hover:bg-gray-700/80 transition-colors disabled:opacity-40 disabled:cursor-not-allowed`}
      >
        <Eye size={15} />
        {t.simulator?.revealTopCard || 'Reveal top card'}
      </button>

      <div className="border-t border-gray-700 my-1" />

      {/* Scry */}
      <div className={`${deckMenuItemPadding}`}>
        <div className="flex items-center gap-2 mb-2">
          <Eye size={15} className="text-purple-400" />
          <span className="text-sm text-purple-400">{t.simulator?.scry || 'Look at X cards'}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setScryCount(Math.max(1, scryCount - 1))}
            className={`${isDeckMenuPopover ? 'p-1' : 'p-2.5'} rounded bg-gray-700 hover:bg-gray-600 text-white transition-colors`}
          >
            <Minus size={12} />
          </button>
          <span className="text-white text-sm font-bold w-6 text-center">{scryCount}</span>
          <button
            onClick={() => setScryCount(Math.min(deckCount || 1, scryCount + 1))}
            className={`${isDeckMenuPopover ? 'p-1' : 'p-2.5'} rounded bg-gray-700 hover:bg-gray-600 text-white transition-colors`}
          >
            <Plus size={12} />
          </button>
          <button
            onClick={() => { onStartScry?.(scryCount); setShowDeckMenu(false); }}
            disabled={deckCount === 0}
            className={`flex-1 px-2 ${isDeckMenuPopover ? 'py-1 text-xs' : 'py-2.5 text-sm'} rounded bg-purple-600 hover:bg-purple-700 text-white font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed`}
          >
            {t.simulator?.scryValidate || 'Confirm'}
          </button>
        </div>
      </div>

      <div className="border-t border-gray-700 my-1" />

      {/* Draw */}
      <button
        onClick={() => { onDraw?.(); setShowDeckMenu(false); }}
        disabled={deckCount === 0}
        className={`w-full flex items-center gap-2.5 ${deckMenuItemPadding} text-sm text-blue-400 hover:bg-gray-700/80 transition-colors disabled:opacity-40 disabled:cursor-not-allowed`}
      >
        <Hand size={15} />
        <span className="flex-1 text-left">{t.simulator?.draw || 'Draw'}</span>
        {shortcuts && !isMobile && <kbd className="px-1.5 py-0.5 text-[10px] bg-white/10 rounded text-blue-500/70">{formatShortcut(shortcuts.draw)}</kbd>}
      </button>
    </>
  );

  return (
    <div className="flex-1 flex flex-col overflow-hidden relative">
      {/* Playmat background */}
      {playmatUrl && (
        <div
          className="absolute inset-0 bg-cover bg-center opacity-30 pointer-events-none"
          style={{ backgroundImage: `url(${playmatUrl})` }}
        />
      )}

      {/* Board zone */}
      <div className="flex-1 flex flex-col relative z-10">
        {/* Main board area */}
        <div
          ref={setBoardRef}
          className={`flex-1 p-2 lg:p-4 short:p-1.5 transition-all overflow-auto ${
            isBoardOver ? 'bg-green-400/20 ring-3 ring-green-400/70 ring-inset shadow-[inset_0_0_30px_rgba(74,222,128,0.15)]' : ''
          }`}
        >
          {board.length === 0 ? (
            <div className="flex items-center justify-center h-full text-gray-500 text-center">
              <div>
                <p className="text-sm md:text-lg mb-1 md:mb-2">{t.simulator?.emptyBoard || 'No cards on board'}</p>
                <p className="text-xs md:text-sm opacity-60">
                  {isMobile
                    ? t.simulator?.tapToPlay || 'Click on a card to play'
                    : t.simulator?.dropCardHere || 'Drop a card here to play it'}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-3 md:gap-4 lg:gap-6 short:gap-2 content-start">
              {board.map((card) => (
                <SimulatorCard
                  key={card.instanceId}
                  card={card}
                  source="board"
                  isMobile={isMobile}
                  onClick={onBoardCardClick}
                  onContextMenu={onBoardCardContextMenu}
                  onViewCard={handleViewCard}
                  onTapToggle={handleTapToggle}
                  size="medium"
                />
              ))}
            </div>
          )}
        </div>

        {/* Bottom row: Ink | Deck | Discard */}
        <div className="flex items-stretch border-t border-gray-700/50 bg-gray-900/40">
          {/* Ink Zone */}
          <div
            ref={setInkRef}
            className={`flex-1 min-w-0 p-1.5 sm:p-2 lg:p-3 border-r border-gray-700/50 transition-all ${
              isInkOver ? 'bg-cyan-400/20 ring-2 ring-cyan-400/60 ring-inset shadow-[inset_0_0_20px_rgba(34,211,238,0.15)]' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-1 mb-1 lg:mb-2">
              <h4 className="hidden sm:block text-[10px] lg:text-xs font-semibold text-gray-400 uppercase tracking-wider">
                {t.simulator?.inkZone || 'Ink'}
              </h4>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <Droplet className="w-4 h-4 lg:w-5 lg:h-5 text-cyan-400 fill-cyan-400/30" />
                  <span className="text-sm lg:text-lg font-bold">
                    <span className="text-cyan-300">{inkZone.filter((c) => !c.isTapped).length}</span>
                    <span className="text-gray-500">/{inkZone.length}</span>
                  </span>
                </div>
                {inkZone.length > 0 && (
                  <button
                    onClick={() => setShowAllInk(!showAllInk)}
                    className="text-[10px] text-purple-400 hover:text-purple-300 transition-colors px-1 py-1"
                  >
                    {showAllInk
                      ? t.simulator?.hide || 'Hide'
                      : t.simulator?.viewInkedCards || 'View all'}
                  </button>
                )}
              </div>
            </div>

            {inkZone.length === 0 ? (
              <div className="flex items-center justify-center h-10 lg:h-16 text-gray-600 text-[10px] lg:text-xs text-center">
                {t.simulator?.dropToInk || 'Drop to ink'}
              </div>
            ) : showAllInk ? (
              <div className="flex gap-1.5 overflow-x-auto lg:flex-wrap lg:overflow-x-visible lg:max-h-32 lg:overflow-y-auto pb-1">
                {inkZone.map((cardInstance) => (
                  <SimulatorCard
                    key={cardInstance.instanceId}
                    card={cardInstance}
                    source="inkZone"
                    isMobile={isMobile}
                    onClick={(card) => onInkCardClick?.(card, false)}
                    onTapToggle={handleTapToggle}
                    onViewCard={handleViewCard}
                    size="small"
                    showStackCount={false}
                    showLocationBand={false}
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

          {/* Deck */}
          <div className="w-[4.5rem] sm:w-24 lg:w-40 p-1.5 sm:p-2 lg:p-3 border-r border-gray-700/50 flex flex-col items-center justify-center relative flex-shrink-0" ref={deckMenuRef}>
            <h4 className="text-[10px] lg:text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1 lg:mb-2 whitespace-nowrap">
              <span className="hidden sm:inline">{t.simulator?.deck || 'Deck'} </span>({deckCount})
            </h4>
            <button
              onClick={() => setShowDeckMenu(!showDeckMenu)}
              className="relative w-12 h-[4.25rem] sm:w-16 sm:h-[5.75rem] lg:w-28 lg:h-[10rem] short:w-10 short:h-14 rounded-lg overflow-hidden hover:ring-2 hover:ring-purple-500 transition-all"
              style={{
                backgroundImage: deckCount > 0 ? 'url(/card-back.png)' : 'none',
                backgroundSize: 'contain',
                backgroundRepeat: 'no-repeat',
                backgroundPosition: 'center',
                backgroundColor: deckCount === 0 ? '#1a1a1a' : 'transparent',
              }}
            >
              {deckCount === 0 && (
                <span className="text-[10px] text-gray-500">{t.simulator?.emptyDeck || 'Empty'}</span>
              )}
              {/* Drop zones (visible during drag only) */}
              {!isMobile && (
                <>
                  <div
                    ref={setDeckTopRef}
                    className={`absolute top-0 left-0 right-0 h-1/3 border-2 border-dashed rounded-t-lg transition-colors z-10 ${
                      isDeckTopOver ? 'border-blue-400 bg-blue-400/30 shadow-[inset_0_0_15px_rgba(96,165,250,0.2)]' : 'border-transparent'
                    }`}
                  >
                    {isDeckTopOver && (
                      <div className="text-[9px] text-blue-400 font-semibold text-center mt-1">
                        {t.simulator?.deckTop || 'Top'}
                      </div>
                    )}
                  </div>
                  <div
                    ref={setDeckMiddleRef}
                    className={`absolute top-1/3 left-0 right-0 h-1/3 border-x-2 border-dashed transition-colors z-10 ${
                      isDeckMiddleOver ? 'border-green-400 bg-green-400/30 shadow-[inset_0_0_15px_rgba(74,222,128,0.2)]' : 'border-transparent'
                    }`}
                  >
                    {isDeckMiddleOver && (
                      <div className="absolute inset-0 flex items-center justify-center text-[9px] text-green-400 font-semibold">
                        {t.simulator?.deckRandom || 'Random'}
                      </div>
                    )}
                  </div>
                  <div
                    ref={setDeckBottomRef}
                    className={`absolute bottom-0 left-0 right-0 h-1/3 border-2 border-dashed rounded-b-lg transition-colors z-10 ${
                      isDeckBottomOver ? 'border-orange-400 bg-orange-400/30 shadow-[inset_0_0_15px_rgba(251,146,60,0.2)]' : 'border-transparent'
                    }`}
                  >
                    {isDeckBottomOver && (
                      <div className="absolute bottom-1 left-0 right-0 text-[9px] text-orange-400 font-semibold text-center">
                        {t.simulator?.deckBottom || 'Bottom'}
                      </div>
                    )}
                  </div>
                </>
              )}
            </button>

            {/* Deck menu: popover above the deck from md, bottom sheet on phones */}
            {showDeckMenu && isDeckMenuPopover && (
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-gray-800 border border-gray-600 rounded-lg shadow-2xl py-1 min-w-[260px] z-50">
                {deckMenuItems}
              </div>
            )}
            <SimulatorSheet
              isOpen={showDeckMenu && !isDeckMenuPopover}
              onClose={() => setShowDeckMenu(false)}
              title={`${t.simulator?.deck || 'Deck'} (${deckCount})`}
              contentClassName="py-1"
            >
              {deckMenuItems}
            </SimulatorSheet>
          </div>

          {/* Discard */}
          <div
            ref={setDiscardRef}
            className={`w-[4.5rem] sm:w-24 lg:w-40 p-1.5 sm:p-2 lg:p-3 flex flex-col items-center justify-center cursor-pointer transition-all flex-shrink-0 ${
              isDiscardOver ? 'bg-red-400/20 ring-2 ring-red-400/60 ring-inset shadow-[inset_0_0_20px_rgba(248,113,113,0.15)]' : ''
            }`}
            onClick={onDiscardClick}
          >
            <h4 className="text-[10px] lg:text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1 lg:mb-2 whitespace-nowrap">
              <span className="hidden sm:inline">{t.simulator?.discard || 'Discard'} </span>({discard.length})
            </h4>
            <div className="w-12 h-[4.25rem] sm:w-16 sm:h-[5.75rem] lg:w-28 lg:h-[10rem] short:w-10 short:h-14 rounded-lg overflow-hidden">
              {topDiscardCard ? (
                <img
                  src={topDiscardImageUrl}
                  alt={topDiscardName}
                  className="w-full h-full object-contain rounded-lg"
                />
              ) : (
                <div className="w-full h-full bg-gray-800 rounded-lg" />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Card preview modal */}
      {previewCard && (
        <div
          className="fixed inset-0 bg-black/90 flex items-center justify-center z-[100] p-4"
          onClick={() => setPreviewCard(null)}
        >
          <img
            src={
              previewCard.card.translations.find((t) => t.language === language)?.imageUrl ||
              previewCard.card.imageUrl
            }
            alt="Card preview"
            className="max-h-[90vh] max-w-[90vw] object-contain rounded-xl shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
