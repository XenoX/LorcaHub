import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { DndContext, DragEndEvent, DragStartEvent, DragOverlay, PointerSensor, useSensor, useSensors, pointerWithin } from '@dnd-kit/core';
import { deckService } from '../services/deckService';
import { useLanguage } from '../i18n/LanguageContext';
import { useGameSimulator } from '../hooks/useGameSimulator';
import { useSimulatorDragMode } from '../hooks/useSimulatorDragMode';
import { useSimulatorShortcuts } from '../hooks/useSimulatorShortcuts';
import { usePlaymatPreference } from '../hooks/usePlaymatPreference';
import { matchesShortcut } from '../types/keyboardShortcuts';
import { isActionCard } from '../utils/gameSimulatorUtils';
import { SimulatorControlPanel } from '../components/simulator/SimulatorControlPanel';
import { SimulatorBoard } from '../components/simulator/SimulatorBoard';
import { SimulatorHandBar } from '../components/simulator/SimulatorHandBar';
import { SimulatorSidePanels, ProbabilitiesPanel } from '../components/simulator/SimulatorSidePanels';
import { SimulatorMobileTopBar } from '../components/simulator/SimulatorMobileTopBar';
import { SimulatorSheet } from '../components/simulator/SimulatorSheet';
import { StartingHandModal } from '../components/simulator/StartingHandModal';
import { MulliganModal } from '../components/simulator/MulliganModal';
import { SimulatorScryPanel } from '../components/simulator/SimulatorScryPanel';
import { SimulatorSearchDeckPanel } from '../components/simulator/SimulatorSearchDeckPanel';
import { SimulatorStackedCardsModal } from '../components/simulator/SimulatorStackedCardsModal';
import { SimulatorDiscardModal } from '../components/simulator/SimulatorDiscardModal';
import { SimulatorOptionsModal } from '../components/simulator/SimulatorOptionsModal';
import { CardActionModal, type CardActionSource, type CardAction } from '../components/simulator/CardActionModal';
import { SimulatorBoardCardContextMenu } from '../components/simulator/SimulatorBoardCardContextMenu';
import { FloatingActionCard } from '../components/simulator/FloatingActionCard';
import type { CardInGame, DragDropZone, ScryDestination } from '../types/simulator.types';

export function DeckSimulatorPage() {
  const { id } = useParams<{ id: string }>();
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const { useDragMode, isTouch } = useSimulatorDragMode();
  // Click mode (action menus instead of drag & drop): touch devices and screens below 1024px
  const isMobile = !useDragMode;

  // Sensors with activation distance
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    })
  );

  // State for UI
  const [animatingCard, setAnimatingCard] = useState<CardInGame | null>(null);
  const [draggingCard, setDraggingCard] = useState<CardInGame | null>(null);
  const [dragPointerPosition, setDragPointerPosition] = useState<{ x: number; y: number } | null>(null);
  const [dragVelocity, setDragVelocity] = useState({ x: 0, y: 0 });
  const lastDragPositionRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const [actionModalState, setActionModalState] = useState<{
    isOpen: boolean;
    card: CardInGame | null;
    source: CardActionSource;
    hideCardInfo?: boolean;
  }>({ isOpen: false, card: null, source: 'hand', hideCardInfo: false });

  // Options modal
  const [isOptionsOpen, setIsOptionsOpen] = useState(false);

  // Probabilities sheet (below lg, where the side panel is hidden)
  const [isProbabilitiesOpen, setIsProbabilitiesOpen] = useState(false);

  // Stacked cards modal
  const [stackedModalCard, setStackedModalCard] = useState<CardInGame | null>(null);

  // Context menu
  const [contextMenu, setContextMenu] = useState<{
    card: CardInGame;
    position: { x: number; y: number };
  } | null>(null);

  // Alter target (board card to replace)
  const [alterTargetCard, setAlterTargetCard] = useState<CardInGame | null>(null);

  // Card preview (zoom)
  const [previewCard, setPreviewCard] = useState<CardInGame | null>(null);

  // Boost selection
  const [boostSelection, setBoostSelection] = useState<{
    targetCard: CardInGame;
    source: 'hand' | 'discard' | 'board';
  } | null>(null);

  // Revealed card (FloatingActionCard)
  const [revealedCardUrl, setRevealedCardUrl] = useState<string | null>(null);

  // Discard modal
  const [isDiscardModalOpen, setIsDiscardModalOpen] = useState(false);

  // Playmat
  const { selection: playmatSelection, setSelection: setPlaymatSelection, currentPlaymatUrl } = usePlaymatPreference();

  // Fetch deck details
  const { data: deck, isLoading: deckLoading } = useQuery({
    queryKey: ['deck', id, language],
    queryFn: () => deckService.getDeckById(id!, language),
    enabled: !!id,
  });

  // Game simulator
  const { state, actions } = useGameSimulator(deck, language);

  // Keyboard shortcuts
  const { shortcuts, updateShortcut, resetToDefaults, hasConflict, isDefault } = useSimulatorShortcuts();

  const handleBack = () => navigate(`/decks/${id}`);

  // Keyboard shortcuts handler
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (state.phase === 'starting' || state.phase === 'mulligan' || state.scryState || state.searchDeckState || actionModalState.isOpen || isOptionsOpen) return;

      if (matchesShortcut(e, shortcuts.draw)) {
        if (state.deck.length > 0) actions.draw();
        return;
      }
      if (matchesShortcut(e, shortcuts.shuffle)) { actions.shuffle(); return; }
      if (matchesShortcut(e, shortcuts.nextTurn)) { actions.nextTurn(); return; }
      if (matchesShortcut(e, shortcuts.incrementLore)) { actions.updateLore(1); return; }
      if (matchesShortcut(e, shortcuts.decrementLore)) { actions.updateLore(-1); return; }
      if (matchesShortcut(e, shortcuts.inkTopCard)) {
        if (state.deck.length > 0) actions.inkFromDeck();
        return;
      }
      if (matchesShortcut(e, shortcuts.newSimulation)) {
        e.preventDefault();
        actions.reset();
        return;
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [state.deck.length, state.phase, state.scryState, state.searchDeckState, actionModalState.isOpen, isOptionsOpen, actions, shortcuts]);

  // Find card from drag ID
  const findCard = (dragId: string): CardInGame | null => {
    const instanceId = dragId.replace(/^(hand|board|inkZone|discard|scry-[a-z]+)-/, '');
    const allCards = [...state.hand, ...state.board, ...state.inkZone, ...state.discard];
    if (state.scryState) {
      allCards.push(
        ...state.scryState.viewedCards,
        ...state.scryState.toHand,
        ...state.scryState.toTop,
        ...state.scryState.toBottom,
        ...state.scryState.toInk,
        ...state.scryState.toDiscard
      );
    }
    return allCards.find((c) => c.instanceId === instanceId) || null;
  };

  // Track pointer position and velocity during drag for natural DragOverlay effect
  useEffect(() => {
    if (!draggingCard) {
      setDragPointerPosition(null);
      setDragVelocity({ x: 0, y: 0 });
      lastDragPositionRef.current = null;
      return;
    }

    const handlePointerMove = (e: PointerEvent) => {
      const now = Date.now();
      const newPos = { x: e.clientX, y: e.clientY };

      if (lastDragPositionRef.current) {
        const dt = Math.max(1, now - lastDragPositionRef.current.time);
        const vx = (newPos.x - lastDragPositionRef.current.x) / dt * 16;
        const vy = (newPos.y - lastDragPositionRef.current.y) / dt * 16;
        setDragVelocity(prev => ({
          x: prev.x * 0.7 + vx * 0.3,
          y: prev.y * 0.7 + vy * 0.3,
        }));
      }

      lastDragPositionRef.current = { ...newPos, time: now };
      setDragPointerPosition(newPos);
    };

    window.addEventListener('pointermove', handlePointerMove);
    return () => window.removeEventListener('pointermove', handlePointerMove);
  }, [draggingCard]);

  const handleDragStart = (event: DragStartEvent) => {
    setContextMenu(null);
    const isHiddenInk = event.active.data.current?.isHiddenInk;
    if (isHiddenInk) {
      setDraggingCard(null);
    } else {
      const card = findCard(event.active.id as string);
      if (card) setDraggingCard(card);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setDraggingCard(null);
    if (!over) return;

    const isHiddenInk = active.data.current?.isHiddenInk;
    const inkZone = active.data.current?.inkZone as CardInGame[] | undefined;

    let card: CardInGame | null = null;
    if (isHiddenInk && inkZone && inkZone.length > 0) {
      const randomIndex = Math.floor(Math.random() * inkZone.length);
      card = inkZone[randomIndex];
    } else {
      card = findCard(active.id as string);
    }
    if (!card) return;

    const sourceZone = active.data.current?.source as string;
    const targetZone = over.id as DragDropZone;

    if (targetZone === 'board') {
      if (sourceZone === 'hand') {
        if (isActionCard(card)) {
          actions.playCard(card);
          setAnimatingCard(card);
        } else {
          actions.playCard(card);
        }
      } else if (sourceZone === 'inkZone') {
        actions.moveFromInkToBoard(card);
      }
      return;
    }

    if (targetZone === 'hand') {
      if (sourceZone === 'board') actions.returnFromBoardToHand(card);
      else if (sourceZone === 'inkZone') actions.returnFromInkToHand(card);
      return;
    }

    if (targetZone === 'inkZone') {
      if (sourceZone === 'hand') actions.inkCard(card);
      else if (sourceZone === 'board') actions.inkFromBoard(card);
      return;
    }

    if (targetZone === 'discard') {
      if (sourceZone === 'hand') actions.discard(card);
      else if (sourceZone === 'board') actions.discardFromBoard(card);
      else if (sourceZone === 'inkZone') actions.discardFromInk(card);
      return;
    }

    if (targetZone.startsWith('deck_')) {
      const position = targetZone === 'deck_top' ? 'top' : targetZone === 'deck_bottom' ? 'bottom' : 'random';
      if (sourceZone === 'hand') actions.returnFromHandToDeck(card, position);
      else if (sourceZone === 'board') actions.returnFromBoardToDeck(card, position);
      else if (sourceZone === 'inkZone') actions.returnFromInkToDeck(card, position);
      return;
    }

    if (targetZone.startsWith('scry_')) {
      const destination = targetZone.replace('scry_', '') as ScryDestination;
      actions.moveScryCard(card, destination);
      return;
    }
  };

  const handleActionCardComplete = () => {
    if (animatingCard) {
      actions.completeActionCard(animatingCard);
      setAnimatingCard(null);
    }
  };

  // Card click handler (click mode): board cards open the full card menu, hand and ink cards the action modal
  const handleCardClick = (card: CardInGame, source: CardActionSource, hideCardInfo: boolean = false) => {
    if (!isMobile) return;
    if (source === 'board') {
      setContextMenu({ card, position: { x: 0, y: 0 } });
      return;
    }
    setActionModalState({ isOpen: true, card, source, hideCardInfo });
  };

  // Board card context menu
  const handleBoardCardContextMenu = (card: CardInGame, position: { x: number; y: number }) => {
    setContextMenu({ card, position });
  };

  // Card action from CardActionModal
  const handleCardAction = (action: CardAction) => {
    if (!actionModalState.card) return;
    const card = actionModalState.card;
    const source = actionModalState.source;

    switch (action) {
      case 'play':
        if (source === 'ink') {
          actions.moveFromInkToBoard(card);
        } else if (isActionCard(card)) {
          actions.playCard(card);
          setAnimatingCard(card);
        } else {
          actions.playCard(card);
        }
        break;
      case 'ink':
        if (source === 'hand') actions.inkCard(card);
        else if (source === 'board') actions.inkFromBoard(card);
        break;
      case 'hand':
        if (source === 'board') actions.returnFromBoardToHand(card);
        else if (source === 'ink') actions.returnFromInkToHand(card);
        break;
      case 'discard':
        if (source === 'hand') actions.discard(card);
        else if (source === 'board') actions.discardFromBoard(card);
        else if (source === 'ink') actions.discardFromInk(card);
        break;
      case 'deck-top':
        if (source === 'hand') actions.returnFromHandToDeck(card, 'top');
        else if (source === 'board') actions.returnFromBoardToDeck(card, 'top');
        else if (source === 'ink') actions.returnFromInkToDeck(card, 'top');
        break;
      case 'deck-bottom':
        if (source === 'hand') actions.returnFromHandToDeck(card, 'bottom');
        else if (source === 'board') actions.returnFromBoardToDeck(card, 'bottom');
        else if (source === 'ink') actions.returnFromInkToDeck(card, 'bottom');
        break;
      case 'deck-random':
        if (source === 'hand') actions.returnFromHandToDeck(card, 'random');
        else if (source === 'board') actions.returnFromBoardToDeck(card, 'random');
        else if (source === 'ink') actions.returnFromInkToDeck(card, 'random');
        break;
    }
  };

  // Reveal top card with floating display
  const handleRevealTopCard = () => {
    if (state.deck.length === 0) return;
    const topCard = state.deck[0];
    const translation = topCard.card.translations.find((tr) => tr.language === language);
    const imageUrl = translation?.imageUrl || topCard.card.imageUrl;
    actions.revealTopCard();
    setRevealedCardUrl(imageUrl);
  };

  // Loading state
  if (deckLoading || !deck) {
    return (
      <div className="h-[100dvh] bg-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>{`${deck.name} - ${t.simulator?.gameSimulator || 'Game Simulator'} - LorcaHub`}</title>
      </Helmet>

      <DndContext sensors={sensors} collisionDetection={pointerWithin} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="h-[100dvh] flex flex-col md:flex-row short:flex-col overflow-clip" style={{ backgroundColor: '#0f172a' }}>
          {/* Phones (and phones in landscape): compact top bar */}
          <SimulatorMobileTopBar
            deckName={deck.name}
            turnCounter={state.turnCounter}
            lore={state.lore}
            handCount={state.hand.length}
            deckCount={state.deck.length}
            inkCount={state.inkZone.length}
            inkUntapped={state.inkZone.filter((c) => !c.isTapped).length}
            history={state.history}
            onBack={handleBack}
            onNextTurn={actions.nextTurn}
            onUpdateLore={actions.updateLore}
            onReset={actions.reset}
            onOpenOptions={() => setIsOptionsOpen(true)}
            onOpenProbabilities={() => setIsProbabilitiesOpen(true)}
          />

          {/* Tablets and desktop: left sidebar - Control Panel */}
          <SimulatorControlPanel
            deckName={deck.name}
            deckColors={deck.colors}
            turnCounter={state.turnCounter}
            lore={state.lore}
            handCount={state.hand.length}
            deckCount={state.deck.length}
            inkCount={state.inkZone.length}
            inkUntapped={state.inkZone.filter((c) => !c.isTapped).length}
            history={state.history}
            onBack={handleBack}
            onNextTurn={actions.nextTurn}
            onUpdateLore={actions.updateLore}
            onReset={actions.reset}
            onOpenOptions={() => setIsOptionsOpen(true)}
            onOpenProbabilities={() => setIsProbabilitiesOpen(true)}
            shortcuts={shortcuts}
          />

          {/* Main content area */}
          <div className="flex-1 min-h-0 flex overflow-clip relative">
            {/* overflow-clip, not hidden: the hand cards overflow downwards and a hidden overflow can still be scrolled */}
            <div className="flex-1 min-w-0 flex flex-col overflow-clip">
              <main className="flex-1 min-h-0 flex overflow-clip">
                {/* Board area */}
                <div className="flex-1 flex flex-col overflow-hidden">
                  <SimulatorBoard
                    board={state.board}
                    inkZone={state.inkZone}
                    deckCount={state.deck.length}
                    discard={state.discard}
                    playmatUrl={currentPlaymatUrl}
                    isMobile={isMobile}
                    onBoardCardClick={(card) => handleCardClick(card, 'board')}
                    onBoardCardContextMenu={handleBoardCardContextMenu}
                    onInkCardClick={(card, isHidden) => handleCardClick(card, 'ink', isHidden)}
                    onDiscardClick={() => setIsDiscardModalOpen(true)}
                    onTapCard={actions.tapCard}
                    onUntapCard={actions.untapCard}
                    onDraw={actions.draw}
                    onShuffle={actions.shuffle}
                    onSearchDeck={actions.startSearchDeck}
                    onInkFromDeck={actions.inkFromDeck}
                    onRevealTop={handleRevealTopCard}
                    onStartScry={actions.startScry}
                    shortcuts={shortcuts}
                  />
                </div>
              </main>

              {/* Fixed hand at bottom */}
              <SimulatorHandBar
              hand={state.hand}
              onCardClick={(card) => handleCardClick(card, 'hand')}
              onPlayCard={(card) => {
                if (isActionCard(card)) {
                  actions.playCard(card);
                  setAnimatingCard(card);
                } else {
                  actions.playCard(card);
                }
              }}
              onInkCard={(card) => actions.inkCard(card)}
              onDiscardCard={(card) => actions.discard(card)}
              onReturnToDeck={(card, pos) => actions.returnFromHandToDeck(card, pos)}
              isMobile={isMobile}
            />
            </div>

            {/* Probabilities panel (lg and up, a sheet below) */}
            <SimulatorSidePanels deck={state.deck} />
            <SimulatorSheet
              isOpen={isProbabilitiesOpen}
              onClose={() => setIsProbabilitiesOpen(false)}
              title={`${t.simulator?.probabilities || 'Probabilities'} (${state.deck.length})`}
            >
              <ProbabilitiesPanel deck={state.deck} panelWidth={Math.min(window.innerWidth, 512)} />
            </SimulatorSheet>
          </div>
        </div>

        {/* Drag Overlay */}
        <DragOverlay
          dropAnimation={null}
          style={dragPointerPosition ? {
            position: 'fixed',
            left: dragPointerPosition.x - 60,
            top: dragPointerPosition.y - 138,
            zIndex: 9998,
            transform: 'none',
          } : undefined}
        >
          {draggingCard ? (() => {
            const imgUrl = draggingCard.card.translations.find((t) => t.language === language)?.imageUrl || draggingCard.card.imageUrl;
            const rotation = Math.max(-20, Math.min(20, dragVelocity.x * 1.2));
            const tiltX = Math.max(-40, Math.min(40, -dragVelocity.y * 2.5));
            const tiltY = Math.max(-40, Math.min(40, dragVelocity.x * 2.5));
            const speed = Math.sqrt(dragVelocity.x * dragVelocity.x + dragVelocity.y * dragVelocity.y);
            const elevation = Math.min(40, 15 + speed * 2);
            const shadowBlur = Math.min(60, 30 + speed * 3);
            const lightX = 50 - tiltY * 2;
            const lightY = 50 - tiltX * 2;
            const lightIntensity = Math.min(0.5, 0.2 + speed * 0.03);

            return (
              <div
                className="relative inline-block rounded-lg overflow-hidden"
                style={{
                  transform: `perspective(400px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) rotateZ(${rotation}deg) scale(1.15)`,
                  transition: 'transform 80ms ease-out',
                  willChange: 'transform',
                  opacity: 0.7,
                  boxShadow: `0 ${elevation}px ${shadowBlur}px rgba(0, 0, 0, 0.6), 0 ${elevation / 2}px ${shadowBlur / 2}px rgba(0, 0, 0, 0.4), 0 2px 8px rgba(0, 0, 0, 0.3)`,
                  pointerEvents: 'none',
                }}
              >
                <img src={imgUrl} alt="Dragging card" className="w-36 h-auto block" />
                <div
                  className="absolute inset-0"
                  style={{
                    background: `radial-gradient(ellipse 80% 50% at ${lightX}% ${lightY}%, rgba(255, 255, 255, ${lightIntensity}) 0%, transparent 60%)`,
                    pointerEvents: 'none',
                  }}
                />
              </div>
            );
          })() : null}
        </DragOverlay>
      </DndContext>

      {/* ── Modals ────────────────────────────────────────── */}

      {/* Card preview (zoom) */}
      {previewCard && (
        <div
          className="fixed inset-0 bg-black/90 flex items-center justify-center z-[100] p-4"
          onClick={() => setPreviewCard(null)}
        >
          <img
            src={
              previewCard.card.translations.find((tr) => tr.language === language)?.imageUrl ||
              previewCard.card.imageUrl
            }
            alt="Card preview"
            className="max-h-[90vh] max-w-[90vw] object-contain rounded-xl shadow-2xl"
          />
        </div>
      )}

      {/* Starting Hand Modal */}
      <StartingHandModal
        isOpen={state.phase === 'starting'}
        allCards={state.deck}
        onComplete={actions.completeStartingHand}
        onClose={handleBack}
      />

      {/* Mulligan Modal */}
      <MulliganModal
        isOpen={state.phase === 'mulligan'}
        hand={state.hand}
        deck={state.deck}
        onComplete={actions.completeMulligan}
        onBack={actions.goBackToStarting}
        shortcuts={shortcuts}
      />

      {/* Action Card Animation */}
      {animatingCard && (() => {
        const tr = animatingCard.card.translations.find((tr) => tr.language === language);
        const imgUrl = tr?.imageUrl || animatingCard.card.imageUrl;
        return (
          <FloatingActionCard
            imageUrl={imgUrl}
            position="bottom"
            variant="action"
            onComplete={handleActionCardComplete}
          />
        );
      })()}

      {/* Revealed Top Card */}
      {revealedCardUrl && (
        <FloatingActionCard
          imageUrl={revealedCardUrl}
          position="bottom"
          variant="reveal"
          label={t.simulator?.revealedCard || 'Revealed card'}
          onComplete={() => setRevealedCardUrl(null)}
        />
      )}

      {/* Scry Panel */}
      {state.scryState && (
        <SimulatorScryPanel
          scryState={state.scryState}
          onComplete={actions.completeScry}
          onCancel={actions.cancelScry}
          onMoveCard={actions.moveScryCard}
          onReorderZone={actions.reorderScryZone}
          onDigDeeper={actions.digDeeperScry}
          deckCount={state.deck.length}
        />
      )}

      {/* Search Deck Panel */}
      {state.searchDeckState && (
        <SimulatorSearchDeckPanel
          searchDeckState={state.searchDeckState}
          onAction={(card, action) => {
            actions.searchDeckAction(card, action);
            actions.closeSearchDeck();
          }}
          onClose={actions.closeSearchDeck}
        />
      )}

      {/* Stacked Cards Modal */}
      <SimulatorStackedCardsModal
        isOpen={!!stackedModalCard}
        card={stackedModalCard ? (state.board.find((c) => c.instanceId === stackedModalCard.instanceId) || stackedModalCard) : null}
        onMoveStackedCard={(parentCard, stackedCard, destination) => {
          const destMap: Record<string, string> = {
            hand: 'hand',
            board: 'board',
            ink: 'ink',
            discard: 'discard',
            deck_top: 'deck_top',
            deck_bottom: 'deck_bottom',
            deck_random: 'deck_random',
          };
          actions.moveStackedCard(parentCard, stackedCard, destMap[destination] as 'hand' | 'board' | 'ink' | 'discard' | 'deck_top' | 'deck_bottom' | 'deck_random');
        }}
        onClose={() => setStackedModalCard(null)}
      />

      {/* Discard Modal */}
      <SimulatorDiscardModal
        isOpen={isDiscardModalOpen}
        discard={state.discard}
        onMoveToHand={(card) => { actions.returnToHand(card); }}
        onMoveToBoard={(card) => { actions.moveFromDiscardToBoard(card); }}
        onMoveToInk={(card) => { actions.moveFromDiscardToInk(card); }}
        onMoveToDeck={(card, position) => { actions.moveFromDiscardToDeck(card, position); }}
        onClose={() => setIsDiscardModalOpen(false)}
      />

      {/* Options Modal */}
      <SimulatorOptionsModal
        isOpen={isOptionsOpen}
        shortcuts={shortcuts}
        onUpdateShortcut={updateShortcut}
        onResetShortcuts={resetToDefaults}
        hasConflict={hasConflict}
        isDefault={isDefault}
        playmatSelection={playmatSelection}
        onPlaymatSelect={setPlaymatSelection}
        showShortcuts={!isTouch}
        onClose={() => setIsOptionsOpen(false)}
      />

      {/* Board Card Context Menu */}
      {contextMenu && (
        <SimulatorBoardCardContextMenu
          card={contextMenu.card}
          position={contextMenu.position}
          boardCards={state.board}
          onTapToggle={(instanceId) => {
            const c = state.board.find((b) => b.instanceId === instanceId);
            if (c?.isTapped) actions.untapCard(instanceId);
            else actions.tapCard(instanceId);
          }}
          onReturnToHand={(card) => actions.returnFromBoardToHand(card)}
          onMoveToInk={(card) => actions.inkFromBoard(card)}
          onDiscard={(card) => actions.discardFromBoard(card)}
          onReturnToDeck={(card, pos) => actions.returnFromBoardToDeck(card, pos)}
          onBoostFromHand={(card) => setBoostSelection({ targetCard: card, source: 'hand' })}
          onBoostFromDeck={(card) => actions.boostFromDeck(card)}
          onBoostFromDiscard={(card) => setBoostSelection({ targetCard: card, source: 'discard' })}
          onBoostFromBoard={(card) => setBoostSelection({ targetCard: card, source: 'board' })}
          onViewStackedCards={(card) => setStackedModalCard(card)}
          onMoveToLocation={(card, locationCard) => actions.moveToLocation(card, locationCard)}
          onLeaveLocation={(card) => actions.leaveLocation(card)}
          onAlter={(card) => setAlterTargetCard(card)}
          onViewCard={(card) => setPreviewCard(card)}
          onClose={() => setContextMenu(null)}
          asSheet={isMobile}
        />
      )}

      {/* Alter Card Selection Modal */}
      {alterTargetCard && (
        <div
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
          onClick={() => setAlterTargetCard(null)}
        >
          <div
            className="bg-gray-900 rounded-xl border border-gray-700 shadow-2xl max-w-3xl w-full max-h-[80vh] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b border-gray-700">
              <div>
                <h2 className="text-lg font-semibold text-white">{t.simulator?.alter || 'Alter'}</h2>
                <p className="text-sm text-gray-400">
                  {t.simulator?.alterSelectCard || 'Choose a card from your hand to replace the board card. The board card will be moved to ink.'}
                </p>
              </div>
              <button
                onClick={() => setAlterTargetCard(null)}
                className="text-gray-400 hover:text-white transition-colors p-1"
              >
                <span className="text-xl">&times;</span>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {state.hand.length === 0 ? (
                <div className="text-center text-gray-500 py-8">
                  {t.simulator?.emptyHand || 'Your hand is empty'}
                </div>
              ) : (
                <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-2">
                  {state.hand.map((card) => {
                    const imgUrl = card.card.translations.find((tr) => tr.language === language)?.imageUrl || card.card.imageUrl;
                    const cardName = card.card.translations.find((tr) => tr.language === language)?.fullName || card.card.translations[0]?.fullName;
                    return (
                      <button
                        key={card.instanceId}
                        onClick={() => {
                          actions.alterBoardCard(alterTargetCard, card);
                          setAlterTargetCard(null);
                        }}
                        className="relative rounded-lg overflow-hidden border-2 border-gray-600 hover:border-amber-500 transition-colors"
                        style={{ paddingTop: '140%' }}
                      >
                        <img
                          src={imgUrl}
                          alt={cardName}
                          className="absolute top-0 left-0 w-full h-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            <div className="p-4 border-t border-gray-700 flex justify-end">
              <button
                onClick={() => setAlterTargetCard(null)}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
              >
                {t.simulator?.cancel || 'Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Boost Card Selection Modal */}
      {boostSelection && (() => {
        const cards = boostSelection.source === 'hand'
          ? state.hand
          : boostSelection.source === 'discard'
            ? state.discard
            : state.board.filter((c) => c.instanceId !== boostSelection.targetCard.instanceId);

        return cards.length > 0 ? (
          <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={() => setBoostSelection(null)}>
            <div className="bg-gray-800 rounded-xl max-w-lg w-full max-h-[80vh] flex flex-col shadow-2xl border border-gray-700" onClick={(e) => e.stopPropagation()}>
              <div className="p-4 border-b border-gray-700 flex items-center justify-between">
                <h3 className="text-white font-bold">
                  {boostSelection.source === 'hand'
                    ? t.simulator?.boostFromHand || 'Stack from hand'
                    : boostSelection.source === 'discard'
                      ? t.simulator?.boostFromDiscard || 'Stack from discard'
                      : t.simulator?.boostFromBoard || 'Stack from board'}
                </h3>
                <button onClick={() => setBoostSelection(null)} className="p-1 text-gray-400 hover:text-white">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 grid grid-cols-3 sm:grid-cols-4 gap-3">
                {cards.map((card) => {
                  const cardTranslation = card.card.translations.find((tr) => tr.language === language);
                  const cardImageUrl = cardTranslation?.imageUrl || card.card.imageUrl;
                  const cardName = cardTranslation?.fullName || card.card.translations[0]?.fullName;
                  return (
                    <button
                      key={card.instanceId}
                      onClick={() => {
                        if (boostSelection.source === 'hand') actions.boostFromHand(boostSelection.targetCard, card);
                        else if (boostSelection.source === 'discard') actions.boostFromDiscard(boostSelection.targetCard, card);
                        else actions.boostFromBoard(boostSelection.targetCard, card);
                        setBoostSelection(null);
                      }}
                      className="group relative"
                    >
                      <img src={cardImageUrl} alt={cardName} className="w-full h-auto rounded-lg shadow hover:scale-105 transition-transform" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : null;
      })()}

      {/* Card Action Modal (Mobile) */}
      <CardActionModal
        isOpen={actionModalState.isOpen}
        card={actionModalState.card}
        source={actionModalState.source}
        onAction={handleCardAction}
        onClose={() => setActionModalState({ ...actionModalState, isOpen: false })}
        hideCardInfo={actionModalState.hideCardInfo}
      />
    </>
  );
}
