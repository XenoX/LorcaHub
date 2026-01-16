import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { DndContext, DragEndEvent, DragStartEvent, DragOverlay } from '@dnd-kit/core';
import { deckService } from '../services/deckService';
import { Header } from '../components/layout/Header';
import { useLanguage } from '../i18n/LanguageContext';
import { useGameSimulator } from '../hooks/useGameSimulator';
import { useSimulatorDragMode } from '../hooks/useSimulatorDragMode';
import { useSimulatorShortcuts } from '../hooks/useSimulatorShortcuts';
import { matchesShortcut } from '../types/keyboardShortcuts';
import { isActionCard } from '../utils/gameSimulatorUtils';
import { SimulatorHeader } from '../components/simulator/SimulatorHeader';
import { SimulatorHand } from '../components/simulator/SimulatorHand';
import { SimulatorPlayArea } from '../components/simulator/SimulatorPlayArea';
import { SimulatorSidebar } from '../components/simulator/SimulatorSidebar';
import { StartingHandModal } from '../components/simulator/StartingHandModal';
import { MulliganModal } from '../components/simulator/MulliganModal';
import { ActionCardAnimation } from '../components/simulator/ActionCardAnimation';
import { SimulatorScryPanel } from '../components/simulator/SimulatorScryPanel';
import { CardActionModal, type CardActionSource, type CardAction } from '../components/simulator/CardActionModal';
import type { CardInGame, DragDropZone, ScryDestination } from '../types/simulator.types';

export function DeckSimulatorPage() {
  const { id } = useParams<{ id: string }>();
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const { useDragMode } = useSimulatorDragMode();
  // isMobile means "use click mode" (opposite of drag mode)
  const isMobile = !useDragMode;

  // State for action card animation
  const [animatingCard, setAnimatingCard] = useState<CardInGame | null>(null);

  // State for drag overlay
  const [draggingCard, setDraggingCard] = useState<CardInGame | null>(null);

  // State for card action modal (mobile)
  const [actionModalState, setActionModalState] = useState<{
    isOpen: boolean;
    card: CardInGame | null;
    source: CardActionSource;
    hideCardInfo?: boolean;
  }>({
    isOpen: false,
    card: null,
    source: 'hand',
    hideCardInfo: false,
  });

  // State for lore counter
  const [loreCounter, setLoreCounter] = useState(0);

  // State for shortcuts modal
  const [isShortcutsModalOpen, setIsShortcutsModalOpen] = useState(false);

  // Fetch deck details
  const { data: deck, isLoading: deckLoading } = useQuery({
    queryKey: ['deck', id, language],
    queryFn: () => deckService.getDeckById(id!, language),
    enabled: !!id,
  });

  // Initialize game simulator
  const { state, actions } = useGameSimulator(deck, language);

  // Initialize keyboard shortcuts
  const { shortcuts, updateShortcut, resetToDefaults, hasConflict } = useSimulatorShortcuts();

  // Handle back button
  const handleBack = () => {
    navigate(`/decks/${id}`);
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      // Ignore if user is typing in an input field
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      // Ignore if a modal is open
      if (state.phase === 'starting' || state.phase === 'mulligan' || state.scryState || actionModalState.isOpen || isShortcutsModalOpen) {
        return;
      }

      // Draw card
      if (matchesShortcut(e, shortcuts.draw)) {
        if (state.deck.length > 0) {
          actions.draw();
        }
        return;
      }

      // Shuffle deck
      if (matchesShortcut(e, shortcuts.shuffle)) {
        actions.shuffle();
        return;
      }

      // Next turn
      if (matchesShortcut(e, shortcuts.nextTurn)) {
        actions.nextTurn();
        return;
      }

      // Increment lore counter
      if (matchesShortcut(e, shortcuts.incrementLore)) {
        setLoreCounter(prev => prev + 1);
        return;
      }

      // Decrement lore counter
      if (matchesShortcut(e, shortcuts.decrementLore)) {
        setLoreCounter(prev => Math.max(0, prev - 1));
        return;
      }

      // Ink top card
      if (matchesShortcut(e, shortcuts.inkTopCard)) {
        if (state.deck.length > 0) {
          actions.inkTopCard();
        }
        return;
      }

      // New simulation
      if (matchesShortcut(e, shortcuts.newSimulation)) {
        e.preventDefault();
        actions.reset();
        setLoreCounter(0);
        return;
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [state.deck.length, state.phase, state.scryState, actionModalState.isOpen, isShortcutsModalOpen, actions, shortcuts]);

  // Find card from drag event
  const findCard = (dragId: string): CardInGame | null => {
    // Remove prefix (hand-, board-, scry-{zone}-, etc.) and find card
    const instanceId = dragId.replace(/^(hand|board|inkZone|discard|scry-[a-z]+)-/, '');

    // Search in all zones
    const allCards = [
      ...state.hand,
      ...state.board,
      ...state.inkZone,
      ...state.discard,
    ];

    // Also search in scry state if active
    if (state.scryState) {
      allCards.push(
        ...state.scryState.viewedCards,
        ...state.scryState.toHand,
        ...state.scryState.toTop,
        ...state.scryState.toBottom
      );
    }

    return allCards.find((c) => c.instanceId === instanceId) || null;
  };

  // Handle drag start
  const handleDragStart = (event: DragStartEvent) => {
    // Check if dragging from hidden ink zone
    const isHiddenInk = event.active.data.current?.isHiddenInk;

    if (isHiddenInk) {
      // Don't show a specific card in the overlay for hidden ink
      setDraggingCard(null);
    } else {
      const card = findCard(event.active.id as string);
      if (card) {
        setDraggingCard(card);
      }
    }
  };

  // Handle drag end
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    // Reset dragging state
    setDraggingCard(null);

    if (!over) return;

    // Check if dragging from hidden ink zone
    const isHiddenInk = active.data.current?.isHiddenInk;
    const inkZone = active.data.current?.inkZone as CardInGame[] | undefined;

    let card: CardInGame | null = null;

    if (isHiddenInk && inkZone && inkZone.length > 0) {
      // Select a random card from the ink zone
      const randomIndex = Math.floor(Math.random() * inkZone.length);
      card = inkZone[randomIndex];
    } else {
      card = findCard(active.id as string);
    }

    if (!card) return;

    const sourceZone = active.data.current?.source as string;
    const targetZone = over.id as DragDropZone;

    // Handle drag to board (play card)
    if (targetZone === 'board') {
      if (sourceZone === 'hand') {
        if (isActionCard(card)) {
          // ACTION card: show animation then discard
          actions.playCard(card);
          setAnimatingCard(card);
        } else {
          // CHARACTER/ITEM/LOCATION: goes to board
          actions.playCard(card);
        }
      } else if (sourceZone === 'inkZone') {
        // Move from ink to board
        actions.moveFromInkToBoard(card);
      }
      return;
    }

    // Handle drag to hand
    if (targetZone === 'hand') {
      if (sourceZone === 'board') {
        actions.returnFromBoardToHand(card);
      } else if (sourceZone === 'inkZone') {
        actions.returnFromInkToHand(card);
      }
      return;
    }

    // Handle drag to ink zone
    if (targetZone === 'inkZone') {
      if (sourceZone === 'hand') {
        actions.inkCard(card);
      } else if (sourceZone === 'board') {
        actions.inkFromBoard(card);
      }
      return;
    }

    // Handle drag to discard
    if (targetZone === 'discard') {
      if (sourceZone === 'hand') {
        actions.discard(card);
      } else if (sourceZone === 'board') {
        actions.discardFromBoard(card);
      } else if (sourceZone === 'inkZone') {
        actions.discardFromInk(card);
      }
      return;
    }

    // Handle drag to deck (from hand, board, or ink)
    if (targetZone.startsWith('deck_')) {
      const position = targetZone === 'deck_top' ? 'top'
                    : targetZone === 'deck_bottom' ? 'bottom'
                    : 'random';

      if (sourceZone === 'hand') {
        actions.returnFromHandToDeck(card, position);
      } else if (sourceZone === 'board') {
        actions.returnFromBoardToDeck(card, position);
      } else if (sourceZone === 'inkZone') {
        actions.returnFromInkToDeck(card, position);
      }
      return;
    }

    // Handle drag within scry panel
    if (targetZone.startsWith('scry_')) {
      const destination = targetZone.replace('scry_', '') as ScryDestination;
      actions.moveScryCard(card, destination);
      return;
    }
  };

  // Handle action card animation complete
  const handleActionCardComplete = () => {
    if (animatingCard) {
      actions.completeActionCard(animatingCard);
      setAnimatingCard(null);
    }
  };

  // Handle discard card click (from sidebar)
  const handleDiscardCardClick = (card: CardInGame) => {
    // For now, just return to hand
    actions.returnToHand(card);
  };

  // Handle card click (for mobile/touch devices)
  const handleCardClick = (card: CardInGame, source: CardActionSource, hideCardInfo: boolean = false) => {
    // Only open modal on mobile devices
    if (isMobile) {
      setActionModalState({
        isOpen: true,
        card,
        source,
        hideCardInfo,
      });
    }
  };

  // Handle card action from modal
  const handleCardAction = (action: CardAction) => {
    if (!actionModalState.card) return;

    const card = actionModalState.card;
    const source = actionModalState.source;

    switch (action) {
      case 'play':
        if (source === 'ink') {
          // Move from ink to board
          actions.moveFromInkToBoard(card);
        } else if (isActionCard(card)) {
          actions.playCard(card);
          setAnimatingCard(card);
        } else {
          actions.playCard(card);
        }
        break;

      case 'ink':
        if (source === 'hand') {
          actions.inkCard(card);
        } else if (source === 'board') {
          actions.inkFromBoard(card);
        }
        break;

      case 'hand':
        if (source === 'board') {
          actions.returnFromBoardToHand(card);
        } else if (source === 'ink') {
          actions.returnFromInkToHand(card);
        }
        break;

      case 'discard':
        if (source === 'hand') {
          actions.discard(card);
        } else if (source === 'board') {
          actions.discardFromBoard(card);
        } else if (source === 'ink') {
          actions.discardFromInk(card);
        }
        break;

      case 'deck-top':
        if (source === 'hand') {
          actions.returnFromHandToDeck(card, 'top');
        } else if (source === 'board') {
          actions.returnFromBoardToDeck(card, 'top');
        } else if (source === 'ink') {
          actions.returnFromInkToDeck(card, 'top');
        }
        break;

      case 'deck-bottom':
        if (source === 'hand') {
          actions.returnFromHandToDeck(card, 'bottom');
        } else if (source === 'board') {
          actions.returnFromBoardToDeck(card, 'bottom');
        } else if (source === 'ink') {
          actions.returnFromInkToDeck(card, 'bottom');
        }
        break;

      case 'deck-random':
        if (source === 'hand') {
          actions.returnFromHandToDeck(card, 'random');
        } else if (source === 'board') {
          actions.returnFromBoardToDeck(card, 'random');
        } else if (source === 'ink') {
          actions.returnFromInkToDeck(card, 'random');
        }
        break;
    }
  };

  // Loading state
  if (deckLoading || !deck) {
    return (
      <div className="min-h-screen bg-gray-900">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="text-white text-xl">Loading...</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>{`${deck.name} - ${t.simulator?.gameSimulator || 'Game Simulator'} - LorcaHub`}</title>
      </Helmet>

      <DndContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="min-h-screen bg-gray-900 overflow-x-hidden">
          <Header />

          <div className="container mx-auto px-4 py-8 max-w-full">
            <SimulatorHeader
              deckName={deck.name}
              deckColors={deck.colors}
              turnCounter={state.turnCounter}
              loreCounter={loreCounter}
              onLoreIncrement={() => setLoreCounter(prev => prev + 1)}
              onLoreDecrement={() => setLoreCounter(prev => Math.max(0, prev - 1))}
              onReset={() => {
                actions.reset();
                setLoreCounter(0);
              }}
              onBack={handleBack}
              shortcuts={shortcuts}
              onUpdateShortcut={updateShortcut}
              onResetShortcuts={resetToDefaults}
              hasShortcutConflict={hasConflict}
              isShortcutsModalOpen={isShortcutsModalOpen}
              onShortcutsModalToggle={setIsShortcutsModalOpen}
            />

            <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
              {/* Main game area (3/4 width) */}
              <div className="xl:col-span-3 space-y-6">
                {/* Play Area - Board + Ink Zone + Deck + Discard */}
                <SimulatorPlayArea
                  board={state.board}
                  inkZone={state.inkZone}
                  deckCount={state.deck.length}
                  discard={state.discard}
                  canDraw={state.deck.length > 0}
                  onDraw={actions.draw}
                  onShuffle={actions.shuffle}
                  onNextTurn={actions.nextTurn}
                  onStartScry={actions.startScry}
                  onInkTopCard={actions.inkTopCard}
                  onBoardCardClick={(card) => handleCardClick(card, 'board')}
                  onInkCardClick={(card, isHidden) => handleCardClick(card, 'ink', isHidden)}
                  onTapCard={actions.tapCard}
                  onUntapCard={actions.untapCard}
                  isMobile={isMobile}
                  shortcuts={shortcuts}
                />

                {/* Hand */}
                <SimulatorHand
                  hand={state.hand}
                  onCardClick={(card) => handleCardClick(card, 'hand')}
                  isMobile={isMobile}
                />
              </div>

              {/* Right sidebar (1/4 width) */}
              <div className="space-y-6">
                <SimulatorSidebar
                  deck={state.deck}
                  discard={state.discard}
                  history={state.history}
                  onDiscardCardClick={handleDiscardCardClick}
                />
              </div>
            </div>
          </div>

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
          <ActionCardAnimation
            card={animatingCard}
            onComplete={handleActionCardComplete}
          />

          {/* Scry Panel */}
          {state.scryState && (
            <SimulatorScryPanel
              scryState={state.scryState}
              onComplete={actions.completeScry}
              onCancel={actions.cancelScry}
              onMoveCard={actions.moveScryCard}
            />
          )}

          {/* Card Action Modal (Mobile) */}
          <CardActionModal
            isOpen={actionModalState.isOpen}
            card={actionModalState.card}
            source={actionModalState.source}
            onAction={handleCardAction}
            onClose={() => setActionModalState({ ...actionModalState, isOpen: false })}
            hideCardInfo={actionModalState.hideCardInfo}
          />
        </div>

        {/* Drag Overlay */}
        <DragOverlay>
          {draggingCard ? (
            <div className="opacity-60 cursor-grabbing">
              <img
                src={draggingCard.card.imageUrl}
                alt="Dragging card"
                className="w-32 h-auto rounded-lg shadow-2xl"
              />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </>
  );
}
