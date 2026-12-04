import { useState, useCallback, useEffect } from 'react';
import type { DeckWithCards } from '../types/deck.types';
import type {
  GameSimulatorState,
  CardInGame,
  DeckPosition,
  MulliganDecision,
  ScryDestination,
} from '../types/simulator.types';
import { CardType } from '../types/card.types';
import {
  createDeckInstances,
  drawCards,
  processMulligan,
  shuffleArray,
  returnCardToDeck,
  getCardName,
  shouldGoToBoard,
  assignLocationColor,
} from '../utils/gameSimulatorUtils';

/**
 * Main hook for game simulator logic
 */
export function useGameSimulator(deck: DeckWithCards | undefined, language: string) {
  const [state, setState] = useState<GameSimulatorState>(() => {
    if (!deck) {
      // Return empty state if deck is not loaded yet
      return {
        deck: [],
        hand: [],
        discard: [],
        board: [],
        inkZone: [],
        turnCounter: 1,
        history: [],
        phase: 'starting',
        scryState: null,
        lore: 0,
        searchDeckState: null,
        activeActionCard: null,
      };
    }

    // Create shuffled deck but don't draw cards yet - wait for starting hand choice
    const allCards = createDeckInstances(deck);
    const shuffledDeck = shuffleArray(allCards);

    return {
      deck: shuffledDeck,
      hand: [],
      discard: [],
      board: [],
      inkZone: [],
      turnCounter: 1,
      history: [],
      phase: 'starting',
      scryState: null,
      lore: 0,
      searchDeckState: null,
      activeActionCard: null,
    };
  });

  /**
   * Reinitialize game when deck changes (e.g., after page refresh)
   */
  useEffect(() => {
    if (deck && state.deck.length === 0 && state.hand.length === 0) {
      // Deck just became available, initialize the game in starting phase
      const allCards = createDeckInstances(deck);
      const shuffledDeck = shuffleArray(allCards);

      setState({
        deck: shuffledDeck,
        hand: [],
        discard: [],
        board: [],
        inkZone: [],
        turnCounter: 1,
        history: [],
        phase: 'starting',
        scryState: null,
        lore: 0,
        searchDeckState: null,
        activeActionCard: null,
      });
    }
  }, [deck]);

  /**
   * Complete starting hand phase
   * Choose between classic (random 7 cards) or manual (selected 7 cards)
   */
  const completeStartingHand = useCallback(
    (mode: 'classic' | 'manual', selectedCards?: CardInGame[]) => {
      setState((prev) => {
        let hand: CardInGame[];
        let remainingDeck: CardInGame[];

        if (mode === 'classic') {
          // Draw 7 random cards from the top
          hand = prev.deck.slice(0, 7);
          remainingDeck = prev.deck.slice(7);
        } else {
          // Use manually selected cards
          if (!selectedCards || selectedCards.length !== 7) {
            return prev; // Invalid selection
          }
          hand = selectedCards;
          // Remove selected cards from deck
          remainingDeck = prev.deck.filter(
            (card) => !selectedCards.some((sc) => sc.instanceId === card.instanceId)
          );
        }

        return {
          ...prev,
          hand,
          deck: remainingDeck,
          phase: 'mulligan',
          history: [
            {
              type: 'draw',
              timestamp: new Date(),
              turn: 1,
              translationKey: mode === 'classic' ? 'detailInitialDraw' : 'detailManualHandSelected',
            },
          ],
        };
      });
    },
    []
  );

  /**
   * Complete mulligan phase
   */
  const completeMulligan = useCallback(
    (
      decision: MulliganDecision,
      cardsToMulligan?: CardInGame[],
      finalHand?: CardInGame[],
      finalDeck?: CardInGame[],
      mulliganCount?: number
    ) => {
      setState((prev) => {
        if (decision === 'keep') {
          // If finalHand and finalDeck are provided, use them (from iterative mulligans)
          const hand = finalHand ?? prev.hand;
          const deck = finalDeck ?? prev.deck;
          const historyEntry =
            mulliganCount && mulliganCount > 0
              ? {
                  type: 'mulligan_iterative' as const,
                  timestamp: new Date(),
                  turn: prev.turnCounter,
                  translationKey: 'detailMulliganIterative' as const,
                  params: { count: mulliganCount },
                }
              : {
                  type: 'mulligan_keep' as const,
                  timestamp: new Date(),
                  turn: prev.turnCounter,
                  translationKey: 'detailKeptHand' as const,
                };

          return {
            ...prev,
            hand,
            deck,
            phase: 'playing',
            history: [...prev.history, historyEntry],
          };
        }

        if (decision === 'all') {
          const { newHand, newDeck } = processMulligan(prev.hand, prev.deck, prev.hand);
          return {
            ...prev,
            hand: newHand,
            deck: newDeck,
            phase: 'playing',
            history: [
              ...prev.history,
              {
                type: 'mulligan_all',
                timestamp: new Date(),
                turn: prev.turnCounter,
                translationKey: 'detailMulliganAll',
              },
            ],
          };
        }

        if (decision === 'partial' && cardsToMulligan) {
          const { newHand, newDeck } = processMulligan(prev.hand, prev.deck, cardsToMulligan);
          return {
            ...prev,
            hand: newHand,
            deck: newDeck,
            phase: 'playing',
            history: [
              ...prev.history,
              {
                type: 'mulligan_partial',
                timestamp: new Date(),
                turn: prev.turnCounter,
                translationKey: 'detailMulliganPartial',
                params: { count: cardsToMulligan.length },
              },
            ],
          };
        }

        return prev;
      });
    },
    [language]
  );

  /**
   * Draw a card from the deck
   */
  const draw = useCallback(() => {
    setState((prev) => {
      if (prev.deck.length === 0) {
        return prev;
      }

      const { drawnCards, remainingDeck } = drawCards(prev.deck, 1);
      const drawnCard = drawnCards[0];

      return {
        ...prev,
        deck: remainingDeck,
        hand: [...prev.hand, drawnCard],
        history: [
          ...prev.history,
          {
            type: 'draw',
            timestamp: new Date(),
            turn: prev.turnCounter,
            translationKey: 'actionDraw',
            params: { cardName: getCardName(drawnCard, language) },
          },
        ],
      };
    });
  }, [language]);

  /**
   * Discard a card from hand
   */
  const discard = useCallback(
    (card: CardInGame) => {
      setState((prev) => ({
        ...prev,
        hand: prev.hand.filter((c) => c.instanceId !== card.instanceId),
        discard: [...prev.discard, card],
        history: [
          ...prev.history,
          {
            type: 'discard',
            timestamp: new Date(),
            turn: prev.turnCounter,
            translationKey: 'actionDiscard',
            params: { cardName: getCardName(card, language) },
          },
        ],
      }));
    },
    [language]
  );

  /**
   * Shuffle the deck
   */
  const shuffle = useCallback(() => {
    setState((prev) => ({
      ...prev,
      deck: shuffleArray(prev.deck),
      history: [
        ...prev.history,
        {
          type: 'shuffle',
          timestamp: new Date(),
          turn: prev.turnCounter,
          translationKey: 'detailShuffled',
        },
      ],
    }));
  }, []);

  /**
   * Return a card from discard to deck
   */
  const returnToDeck = useCallback(
    (card: CardInGame, position: DeckPosition) => {
      setState((prev) => {
        const newDeck = returnCardToDeck(card, prev.deck, position);
        const actionMap = {
          top: 'return_to_deck_top',
          bottom: 'return_to_deck_bottom',
          random: 'return_to_deck_random',
        } as const;

        return {
          ...prev,
          discard: prev.discard.filter((c) => c.instanceId !== card.instanceId),
          deck: newDeck,
          history: [
            ...prev.history,
            {
              type: actionMap[position],
              timestamp: new Date(),
              turn: prev.turnCounter,
              translationKey: position === 'top' ? 'detailReturnedToTop' : position === 'bottom' ? 'detailReturnedToBottom' : 'detailReturnedToRandom',
              params: { cardName: getCardName(card, language), position },
            },
          ],
        };
      });
    },
    [language]
  );

  /**
   * Return a card from discard to hand
   */
  const returnToHand = useCallback(
    (card: CardInGame) => {
      setState((prev) => ({
        ...prev,
        discard: prev.discard.filter((c) => c.instanceId !== card.instanceId),
        hand: [...prev.hand, card],
        history: [
          ...prev.history,
          {
            type: 'return_to_hand',
            timestamp: new Date(),
            turn: prev.turnCounter,
            translationKey: 'actionReturnToHand',
            params: { cardName: getCardName(card, language) },
          },
        ],
      }));
    },
    [language]
  );

  /**
   * Advance to next turn
   */
  const nextTurn = useCallback(() => {
    setState((prev) => ({
      ...prev,
      turnCounter: prev.turnCounter + 1,
      // Untap all cards on board and in ink zone
      board: prev.board.map((c) => ({ ...c, isTapped: false })),
      inkZone: prev.inkZone.map((c) => ({ ...c, isTapped: false })),
      history: [
        ...prev.history,
        {
          type: 'next_turn',
          timestamp: new Date(),
          turn: prev.turnCounter + 1,
          translationKey: 'actionNextTurn',
          params: { count: prev.turnCounter + 1 },
        },
      ],
    }));
  }, []);

  /**
   * Play a card from hand
   * If it's a CHARACTER/ITEM/LOCATION, goes to board
   * If it's an ACTION, returns the card to trigger animation (caller handles animation + discard)
   */
  const playCard = useCallback(
    (card: CardInGame) => {
      setState((prev) => {
        if (shouldGoToBoard(card)) {
          // Assign location color if it's a LOCATION card
          const boardCard = card.card.type === CardType.LOCATION
            ? { ...card, locationColor: assignLocationColor(prev.board) }
            : card;
          return {
            ...prev,
            hand: prev.hand.filter((c) => c.instanceId !== card.instanceId),
            board: [...prev.board, boardCard],
            history: [
              ...prev.history,
              {
                type: 'play_card',
                timestamp: new Date(),
                turn: prev.turnCounter,
                translationKey: 'actionPlayCard',
                params: { cardName: getCardName(card, language) },
              },
            ],
          };
        }
        // For ACTION cards, just remove from hand (animation handled by caller)
        return {
          ...prev,
          hand: prev.hand.filter((c) => c.instanceId !== card.instanceId),
        };
      });
      // Return the card so caller can handle ACTION animation
      return card;
    },
    [language]
  );

  /**
   * Complete ACTION card animation by moving it to discard
   */
  const completeActionCard = useCallback(
    (card: CardInGame) => {
      setState((prev) => ({
        ...prev,
        discard: [...prev.discard, card],
        history: [
          ...prev.history,
          {
            type: 'play_action_card',
            timestamp: new Date(),
            turn: prev.turnCounter,
            translationKey: 'actionPlayActionCard',
            params: { cardName: getCardName(card, language) },
          },
        ],
      }));
    },
    [language]
  );

  /**
   * Ink a card from hand
   */
  const inkCard = useCallback(
    (card: CardInGame) => {
      setState((prev) => ({
        ...prev,
        hand: prev.hand.filter((c) => c.instanceId !== card.instanceId),
        inkZone: [...prev.inkZone, card],
        history: [
          ...prev.history,
          {
            type: 'ink_card',
            timestamp: new Date(),
            turn: prev.turnCounter,
            translationKey: 'actionInkCard',
            params: { cardName: getCardName(card, language) },
          },
        ],
      }));
    },
    [language]
  );

  /**
   * Ink the top card of the deck without looking at it
   */
  const inkTopCard = useCallback(() => {
    setState((prev) => {
      if (prev.deck.length === 0) return prev;

      const [topCard, ...remainingDeck] = prev.deck;

      return {
        ...prev,
        deck: remainingDeck,
        inkZone: [...prev.inkZone, topCard],
        history: [
          ...prev.history,
          {
            type: 'ink_card',
            timestamp: new Date(),
            turn: prev.turnCounter,
            translationKey: 'actionInkTopCard',
            params: {},
          },
        ],
      };
    });
  }, []);

  /**
   * Return a card from board to hand
   */
  const returnFromBoardToHand = useCallback(
    (card: CardInGame) => {
      setState((prev) => {
        const stacked = card.stackedCards || [];
        const cleanCard = { ...card, stackedCards: [] };
        const allCards = [cleanCard, ...stacked.map(c => ({ ...c, stackedCards: [] }))];
        return {
          ...prev,
          board: prev.board.filter((c) => c.instanceId !== card.instanceId),
          hand: [...prev.hand, ...allCards],
          history: [
            ...prev.history,
            {
              type: 'return_from_board',
              timestamp: new Date(),
              turn: prev.turnCounter,
              translationKey: 'detailReturnedToHand',
              params: { cardName: getCardName(card, language) },
            },
          ],
        };
      });
    },
    [language]
  );

  /**
   * Return a card from board to deck
   */
  const returnFromBoardToDeck = useCallback(
    (card: CardInGame, position: DeckPosition) => {
      setState((prev) => {
        const stacked = card.stackedCards || [];
        const cleanCard = { ...card, stackedCards: [] };
        const allCards = [cleanCard, ...stacked.map(c => ({ ...c, stackedCards: [] }))];
        let newDeck = prev.deck;
        for (const c of allCards) {
          newDeck = returnCardToDeck(c, newDeck, position);
        }
        const actionMap = {
          top: 'return_to_deck_top',
          bottom: 'return_to_deck_bottom',
          random: 'return_to_deck_random',
        } as const;

        return {
          ...prev,
          board: prev.board.filter((c) => c.instanceId !== card.instanceId),
          deck: newDeck,
          history: [
            ...prev.history,
            {
              type: actionMap[position],
              timestamp: new Date(),
              turn: prev.turnCounter,
              translationKey: position === 'top' ? 'detailReturnedToTop' : position === 'bottom' ? 'detailReturnedToBottom' : 'detailReturnedToRandom',
              params: { cardName: getCardName(card, language), position },
            },
          ],
        };
      });
    },
    [language]
  );

  /**
   * Discard a card from board
   */
  const discardFromBoard = useCallback(
    (card: CardInGame) => {
      setState((prev) => {
        const stacked = card.stackedCards || [];
        const cleanCard = { ...card, stackedCards: [] };
        const allCards = [cleanCard, ...stacked.map(c => ({ ...c, stackedCards: [] }))];
        return {
          ...prev,
          board: prev.board.filter((c) => c.instanceId !== card.instanceId),
          discard: [...prev.discard, ...allCards],
          history: [
            ...prev.history,
            {
              type: 'discard',
              timestamp: new Date(),
              turn: prev.turnCounter,
              translationKey: 'detailDiscardedFromBoard',
              params: { cardName: getCardName(card, language) },
            },
          ],
        };
      });
    },
    [language]
  );

  /**
   * Return a card from hand to deck
   */
  const returnFromHandToDeck = useCallback(
    (card: CardInGame, position: DeckPosition) => {
      setState((prev) => {
        const newDeck = returnCardToDeck(card, prev.deck, position);
        const actionMap = {
          top: 'return_to_deck_top',
          bottom: 'return_to_deck_bottom',
          random: 'return_to_deck_random',
        } as const;

        return {
          ...prev,
          hand: prev.hand.filter((c) => c.instanceId !== card.instanceId),
          deck: newDeck,
          history: [
            ...prev.history,
            {
              type: actionMap[position],
              timestamp: new Date(),
              turn: prev.turnCounter,
              translationKey: 'detailReturnedFromHand',
              params: { cardName: getCardName(card, language), position },
            },
          ],
        };
      });
    },
    [language]
  );

  /**
   * Ink a card from board
   */
  const inkFromBoard = useCallback(
    (card: CardInGame) => {
      setState((prev) => {
        const stacked = card.stackedCards || [];
        const cleanCard = { ...card, stackedCards: [] };
        const allCards = [cleanCard, ...stacked.map(c => ({ ...c, stackedCards: [] }))];
        return {
          ...prev,
          board: prev.board.filter((c) => c.instanceId !== card.instanceId),
          inkZone: [...prev.inkZone, ...allCards],
          history: [
            ...prev.history,
            {
              type: 'ink_card',
              timestamp: new Date(),
              turn: prev.turnCounter,
              translationKey: 'detailInkedFromBoard',
              params: { cardName: getCardName(card, language) },
            },
          ],
        };
      });
    },
    [language]
  );

  /**
   * Return a card from ink zone to hand
   */
  const returnFromInkToHand = useCallback(
    (card: CardInGame) => {
      setState((prev) => ({
        ...prev,
        inkZone: prev.inkZone.filter((c) => c.instanceId !== card.instanceId),
        hand: [...prev.hand, card],
        history: [
          ...prev.history,
          {
            type: 'return_to_hand',
            timestamp: new Date(),
            turn: prev.turnCounter,
            translationKey: 'detailReturnedFromInkToHand',
            params: { cardName: getCardName(card, language) },
          },
        ],
      }));
    },
    [language]
  );

  /**
   * Return a card from ink zone to deck
   */
  const returnFromInkToDeck = useCallback(
    (card: CardInGame, position: DeckPosition) => {
      setState((prev) => {
        const newDeck = returnCardToDeck(card, prev.deck, position);
        const actionMap = {
          top: 'return_to_deck_top',
          bottom: 'return_to_deck_bottom',
          random: 'return_to_deck_random',
        } as const;

        return {
          ...prev,
          inkZone: prev.inkZone.filter((c) => c.instanceId !== card.instanceId),
          deck: newDeck,
          history: [
            ...prev.history,
            {
              type: actionMap[position],
              timestamp: new Date(),
              turn: prev.turnCounter,
              translationKey: position === 'top' ? 'detailReturnedFromInkToTop' : position === 'bottom' ? 'detailReturnedFromInkToBottom' : 'detailReturnedFromInkToRandom',
              params: { cardName: getCardName(card, language), position },
            },
          ],
        };
      });
    },
    [language]
  );

  /**
   * Discard a card from ink zone
   */
  const discardFromInk = useCallback(
    (card: CardInGame) => {
      setState((prev) => ({
        ...prev,
        inkZone: prev.inkZone.filter((c) => c.instanceId !== card.instanceId),
        discard: [...prev.discard, card],
        history: [
          ...prev.history,
          {
            type: 'discard',
            timestamp: new Date(),
            turn: prev.turnCounter,
            translationKey: 'detailDiscardedFromInk',
            params: { cardName: getCardName(card, language) },
          },
        ],
      }));
    },
    [language]
  );

  /**
   * Move a card from ink zone to board
   */
  const moveFromInkToBoard = useCallback(
    (card: CardInGame) => {
      setState((prev) => ({
        ...prev,
        inkZone: prev.inkZone.filter((c) => c.instanceId !== card.instanceId),
        board: [...prev.board, card],
        history: [
          ...prev.history,
          {
            type: 'play_card',
            timestamp: new Date(),
            turn: prev.turnCounter,
            translationKey: 'detailMovedFromInkToBoard',
            params: { cardName: getCardName(card, language) },
          },
        ],
      }));
    },
    [language]
  );

  /**
   * Start scry: look at top X cards of deck
   */
  const startScry = useCallback(
    (count: number) => {
      setState((prev) => {
        // Can't scry if already active or not enough cards
        if (prev.scryState?.isActive || prev.deck.length === 0) {
          return prev;
        }

        // Take cards from top of deck
        const cardsToView = prev.deck.slice(0, Math.min(count, prev.deck.length));
        const remainingDeck = prev.deck.slice(cardsToView.length);

        return {
          ...prev,
          deck: remainingDeck,
          scryState: {
            isActive: true,
            viewedCards: cardsToView,
            toHand: [],
            toTop: [],
            toBottom: [],
            toInk: [],
            toDiscard: [],
          },
          history: [
            ...prev.history,
            {
              type: 'scry_start',
              timestamp: new Date(),
              turn: prev.turnCounter,
              translationKey: 'detailLookingAtCards',
              params: { count: cardsToView.length },
            },
          ],
        };
      });
    },
    [language]
  );

  /**
   * Move a card from one scry zone to another
   */
  const moveScryCard = useCallback((card: CardInGame, destination: ScryDestination) => {
    setState((prev) => {
      if (!prev.scryState?.isActive) return prev;

      const { viewedCards, toHand, toTop, toBottom, toInk, toDiscard } = prev.scryState;

      // Remove card from all zones
      const newViewedCards = viewedCards.filter((c) => c.instanceId !== card.instanceId);
      const newToHand = toHand.filter((c) => c.instanceId !== card.instanceId);
      const newToTop = toTop.filter((c) => c.instanceId !== card.instanceId);
      const newToBottom = toBottom.filter((c) => c.instanceId !== card.instanceId);
      const newToInk = toInk.filter((c) => c.instanceId !== card.instanceId);
      const newToDiscard = toDiscard.filter((c) => c.instanceId !== card.instanceId);

      // Add to destination zone
      const updatedScryState = { ...prev.scryState };
      switch (destination) {
        case 'viewed':
          updatedScryState.viewedCards = [...newViewedCards, card];
          break;
        case 'hand':
          updatedScryState.toHand = [...newToHand, card];
          break;
        case 'top':
          updatedScryState.toTop = [...newToTop, card];
          break;
        case 'bottom':
          updatedScryState.toBottom = [...newToBottom, card];
          break;
        case 'ink':
          updatedScryState.toInk = [...newToInk, card];
          break;
        case 'discard':
          updatedScryState.toDiscard = [...newToDiscard, card];
          break;
      }

      // Update other zones
      updatedScryState.viewedCards = destination === 'viewed' ? updatedScryState.viewedCards : newViewedCards;
      updatedScryState.toHand = destination === 'hand' ? updatedScryState.toHand : newToHand;
      updatedScryState.toTop = destination === 'top' ? updatedScryState.toTop : newToTop;
      updatedScryState.toBottom = destination === 'bottom' ? updatedScryState.toBottom : newToBottom;
      updatedScryState.toInk = destination === 'ink' ? updatedScryState.toInk : newToInk;
      updatedScryState.toDiscard = destination === 'discard' ? updatedScryState.toDiscard : newToDiscard;

      return {
        ...prev,
        scryState: updatedScryState,
      };
    });
  }, []);

  /**
   * Reorder cards in top or bottom zone
   */
  const reorderScryZone = useCallback((zone: 'top' | 'bottom', cards: CardInGame[]) => {
    setState((prev) => {
      if (!prev.scryState?.isActive) return prev;

      return {
        ...prev,
        scryState: {
          ...prev.scryState,
          [zone === 'top' ? 'toTop' : 'toBottom']: cards,
        },
      };
    });
  }, []);

  /**
   * Complete scry: apply all changes
   */
  const completeScry = useCallback(() => {
    setState((prev) => {
      if (!prev.scryState?.isActive) return prev;

      const { toHand, toTop, toBottom, toInk, toDiscard } = prev.scryState;

      // Mark cards going to top as seen (player has seen them during scry)
      const markedTopCards = toTop.map((card) => ({ ...card, isSeen: true, isSeenBottom: false }));

      // Mark cards going to bottom as seen at bottom (player has seen them during scry)
      const markedBottomCards = toBottom.reverse().map((card) => ({ ...card, isSeen: false, isSeenBottom: true }));

      // Put top cards back on deck (in order)
      const newDeck = [...markedTopCards, ...prev.deck, ...markedBottomCards];

      // Add cards to hand
      const newHand = [...prev.hand, ...toHand];

      // Add cards to ink zone
      const newInkZone = [...prev.inkZone, ...toInk];

      // Add cards to discard
      const newDiscard = [...prev.discard, ...toDiscard];

      return {
        ...prev,
        deck: newDeck,
        hand: newHand,
        inkZone: newInkZone,
        discard: newDiscard,
        scryState: null,
        history: [
          ...prev.history,
          {
            type: 'scry_complete',
            timestamp: new Date(),
            turn: prev.turnCounter,
            translationKey: 'detailScryCompleted',
            params: {
              count: toHand.length + toTop.length + toBottom.length + toInk.length + toDiscard.length,
            },
          },
        ],
      };
    });
  }, []);

  /**
   * Cancel scry: return all cards to top of deck
   */
  const cancelScry = useCallback(() => {
    setState((prev) => {
      if (!prev.scryState?.isActive) return prev;

      const { viewedCards, toHand, toTop, toBottom, toInk, toDiscard } = prev.scryState;
      const allCards = [...viewedCards, ...toHand, ...toTop, ...toBottom, ...toInk, ...toDiscard];

      // Mark all scry cards as seen at top (player has seen them)
      const markedCards = allCards.map((card) => ({ ...card, isSeen: true, isSeenBottom: false }));

      return {
        ...prev,
        deck: [...markedCards, ...prev.deck],
        scryState: null,
      };
    });
  }, []);

  /**
   * Tap a card (rotate 90°)
   */
  const tapCard = useCallback((instanceId: string) => {
    setState((prev) => {
      // Find card in board or inkZone
      const boardCard = prev.board.find((c) => c.instanceId === instanceId);
      const inkCard = prev.inkZone.find((c) => c.instanceId === instanceId);

      if (!boardCard && !inkCard) return prev;

      const isInk = !!inkCard;
      const card = boardCard || inkCard;
      const cardName = isInk ? undefined : getCardName(card!, language);

      return {
        ...prev,
        board: prev.board.map((c) =>
          c.instanceId === instanceId ? { ...c, isTapped: true } : c
        ),
        inkZone: prev.inkZone.map((c) =>
          c.instanceId === instanceId ? { ...c, isTapped: true } : c
        ),
        history: [
          ...prev.history,
          {
            type: 'tap_card',
            timestamp: new Date(),
            turn: prev.turnCounter,
            translationKey: isInk ? 'actionTappedInk' : 'actionTappedCard',
            params: cardName ? { cardName } : {},
          },
        ],
      };
    });
  }, [language]);

  /**
   * Untap a card (return to vertical)
   */
  const untapCard = useCallback((instanceId: string) => {
    setState((prev) => {
      // Find card in board or inkZone
      const boardCard = prev.board.find((c) => c.instanceId === instanceId);
      const inkCard = prev.inkZone.find((c) => c.instanceId === instanceId);

      if (!boardCard && !inkCard) return prev;

      const isInk = !!inkCard;
      const card = boardCard || inkCard;
      const cardName = isInk ? undefined : getCardName(card!, language);

      return {
        ...prev,
        board: prev.board.map((c) =>
          c.instanceId === instanceId ? { ...c, isTapped: false } : c
        ),
        inkZone: prev.inkZone.map((c) =>
          c.instanceId === instanceId ? { ...c, isTapped: false } : c
        ),
        history: [
          ...prev.history,
          {
            type: 'untap_card',
            timestamp: new Date(),
            turn: prev.turnCounter,
            translationKey: isInk ? 'actionUntappedInk' : 'actionUntappedCard',
            params: cardName ? { cardName } : {},
          },
        ],
      };
    });
  }, [language]);

  /**
   * Update lore counter
   */
  const updateLore = useCallback((delta: number) => {
    setState((prev) => ({
      ...prev,
      lore: Math.max(0, prev.lore + delta),
    }));
  }, []);

  /**
   * Boost (stack) a card from hand onto a board card
   */
  const boostFromHand = useCallback(
    (targetCard: CardInGame, sourceCard: CardInGame) => {
      setState((prev) => ({
        ...prev,
        hand: prev.hand.filter((c) => c.instanceId !== sourceCard.instanceId),
        board: prev.board.map((c) =>
          c.instanceId === targetCard.instanceId
            ? { ...c, stackedCards: [...(c.stackedCards || []), sourceCard] }
            : c
        ),
        history: [
          ...prev.history,
          {
            type: 'boost_card',
            timestamp: new Date(),
            turn: prev.turnCounter,
            translationKey: 'detailBoostedFromHand',
            params: { cardName: getCardName(targetCard, language) },
          },
        ],
      }));
    },
    [language]
  );

  /**
   * Boost from the top of the deck
   */
  const boostFromDeck = useCallback(
    (targetCard: CardInGame) => {
      setState((prev) => {
        if (prev.deck.length === 0) return prev;
        const [topCard, ...remainingDeck] = prev.deck;
        return {
          ...prev,
          deck: remainingDeck,
          board: prev.board.map((c) =>
            c.instanceId === targetCard.instanceId
              ? { ...c, stackedCards: [...(c.stackedCards || []), topCard] }
              : c
          ),
          history: [
            ...prev.history,
            {
              type: 'boost_card',
              timestamp: new Date(),
              turn: prev.turnCounter,
              translationKey: 'detailBoostedFromDeck',
              params: { cardName: getCardName(targetCard, language) },
            },
          ],
        };
      });
    },
    [language]
  );

  /**
   * Boost from discard
   */
  const boostFromDiscard = useCallback(
    (targetCard: CardInGame, sourceCard: CardInGame) => {
      setState((prev) => ({
        ...prev,
        discard: prev.discard.filter((c) => c.instanceId !== sourceCard.instanceId),
        board: prev.board.map((c) =>
          c.instanceId === targetCard.instanceId
            ? { ...c, stackedCards: [...(c.stackedCards || []), sourceCard] }
            : c
        ),
        history: [
          ...prev.history,
          {
            type: 'boost_card',
            timestamp: new Date(),
            turn: prev.turnCounter,
            translationKey: 'detailBoostedFromDiscard',
            params: { cardName: getCardName(targetCard, language) },
          },
        ],
      }));
    },
    [language]
  );

  /**
   * Boost from board (stack one board card onto another)
   */
  const boostFromBoard = useCallback(
    (targetCard: CardInGame, sourceCard: CardInGame) => {
      setState((prev) => ({
        ...prev,
        board: prev.board
          .filter((c) => c.instanceId !== sourceCard.instanceId)
          .map((c) =>
            c.instanceId === targetCard.instanceId
              ? { ...c, stackedCards: [...(c.stackedCards || []), sourceCard] }
              : c
          ),
        history: [
          ...prev.history,
          {
            type: 'boost_card',
            timestamp: new Date(),
            turn: prev.turnCounter,
            translationKey: 'detailBoostedFromBoard',
            params: { cardName: getCardName(targetCard, language) },
          },
        ],
      }));
    },
    [language]
  );

  /**
   * Move a stacked card to a destination
   */
  const moveStackedCard = useCallback(
    (parentCard: CardInGame, stackedCard: CardInGame, dest: 'hand' | 'discard' | 'board' | 'ink' | 'deck_top' | 'deck_bottom' | 'deck_random') => {
      setState((prev) => {
        const newBoard = prev.board.map((c) =>
          c.instanceId === parentCard.instanceId
            ? { ...c, stackedCards: (c.stackedCards || []).filter((s) => s.instanceId !== stackedCard.instanceId) }
            : c
        );

        const newState = { ...prev, board: newBoard };

        switch (dest) {
          case 'hand':
            newState.hand = [...prev.hand, stackedCard];
            break;
          case 'discard':
            newState.discard = [...prev.discard, stackedCard];
            break;
          case 'board':
            newState.board = [...newBoard, stackedCard];
            break;
          case 'ink':
            newState.inkZone = [...prev.inkZone, stackedCard];
            break;
          case 'deck_top':
            newState.deck = [{ ...stackedCard, isSeen: true, isSeenBottom: false }, ...prev.deck];
            break;
          case 'deck_bottom':
            newState.deck = [...prev.deck, { ...stackedCard, isSeen: false, isSeenBottom: true }];
            break;
          case 'deck_random':
            newState.deck = shuffleArray([...prev.deck, { ...stackedCard, isSeen: false, isSeenBottom: false }]);
            break;
        }

        newState.history = [
          ...prev.history,
          {
            type: 'unstack_card',
            timestamp: new Date(),
            turn: prev.turnCounter,
            translationKey: 'detailUnstackedCard',
            params: { cardName: getCardName(stackedCard, language) },
          },
        ];

        return newState;
      });
    },
    [language]
  );

  /**
   * Move a card to a location
   */
  const moveToLocation = useCallback(
    (card: CardInGame, locationCard: CardInGame) => {
      setState((prev) => ({
        ...prev,
        board: prev.board.map((c) =>
          c.instanceId === card.instanceId
            ? { ...c, locationColor: locationCard.locationColor }
            : c
        ),
        history: [
          ...prev.history,
          {
            type: 'move_to_location',
            timestamp: new Date(),
            turn: prev.turnCounter,
            translationKey: 'detailMovedToLocation',
            params: { cardName: getCardName(card, language) },
          },
        ],
      }));
    },
    [language]
  );

  /**
   * Remove a card from a location
   */
  const leaveLocation = useCallback(
    (card: CardInGame) => {
      setState((prev) => ({
        ...prev,
        board: prev.board.map((c) =>
          c.instanceId === card.instanceId
            ? { ...c, locationColor: undefined }
            : c
        ),
        history: [
          ...prev.history,
          {
            type: 'leave_location',
            timestamp: new Date(),
            turn: prev.turnCounter,
            translationKey: 'detailLeftLocation',
            params: { cardName: getCardName(card, language) },
          },
        ],
      }));
    },
    [language]
  );

  /**
   * Start browsing the deck
   */
  const startSearchDeck = useCallback(() => {
    setState((prev) => ({
      ...prev,
      searchDeckState: {
        isActive: true,
        cards: [...prev.deck],
      },
      history: [
        ...prev.history,
        {
          type: 'search_deck_start',
          timestamp: new Date(),
          turn: prev.turnCounter,
          translationKey: 'detailSearchDeckStart',
        },
      ],
    }));
  }, []);

  /**
   * Perform an action on a card from search deck
   */
  const searchDeckAction = useCallback(
    (card: CardInGame, action: 'hand' | 'top' | 'bottom' | 'ink' | 'discard') => {
      setState((prev) => {
        if (!prev.searchDeckState) return prev;

        // Remove card from deck
        const newDeck = prev.deck.filter((c) => c.instanceId !== card.instanceId);
        const newSearchCards = prev.searchDeckState.cards.filter((c) => c.instanceId !== card.instanceId);

        const newState = {
          ...prev,
          deck: newDeck,
          searchDeckState: { ...prev.searchDeckState, cards: newSearchCards },
        };

        switch (action) {
          case 'hand':
            newState.hand = [...prev.hand, card];
            break;
          case 'top':
            newState.deck = [{ ...card, isSeen: true, isSeenBottom: false }, ...newDeck];
            break;
          case 'bottom':
            newState.deck = [...newDeck, { ...card, isSeen: false, isSeenBottom: true }];
            break;
          case 'ink':
            newState.inkZone = [...prev.inkZone, card];
            break;
          case 'discard':
            newState.discard = [...prev.discard, card];
            break;
        }

        newState.history = [
          ...prev.history,
          {
            type: 'search_deck_action',
            timestamp: new Date(),
            turn: prev.turnCounter,
            translationKey: 'detailSearchDeckAction',
            params: { cardName: getCardName(card, language) },
          },
        ];

        return newState;
      });
    },
    [language]
  );

  /**
   * Close search deck
   */
  const closeSearchDeck = useCallback(() => {
    setState((prev) => ({
      ...prev,
      searchDeckState: null,
    }));
  }, []);

  /**
   * Reveal the top card of the deck
   */
  const revealTopCard = useCallback(() => {
    setState((prev) => {
      if (prev.deck.length === 0) return prev;
      return {
        ...prev,
        deck: prev.deck.map((c, i) => (i === 0 ? { ...c, isRevealed: true, isSeen: true } : c)),
        history: [
          ...prev.history,
          {
            type: 'reveal_top_card',
            timestamp: new Date(),
            turn: prev.turnCounter,
            translationKey: 'detailRevealedTopCard',
            params: { cardName: getCardName(prev.deck[0], language) },
          },
        ],
      };
    });
  }, [language]);

  /**
   * Ink the top card of the deck face down
   */
  const inkFromDeck = useCallback(() => {
    setState((prev) => {
      if (prev.deck.length === 0) return prev;
      const [topCard, ...remainingDeck] = prev.deck;
      return {
        ...prev,
        deck: remainingDeck,
        inkZone: [...prev.inkZone, topCard],
        history: [
          ...prev.history,
          {
            type: 'ink_from_deck',
            timestamp: new Date(),
            turn: prev.turnCounter,
            translationKey: 'actionInkTopCard',
          },
        ],
      };
    });
  }, []);

  /**
   * Move a card from discard to board
   */
  const moveFromDiscardToBoard = useCallback(
    (card: CardInGame) => {
      setState((prev) => {
        const boardCard = card.card.type === CardType.LOCATION
          ? { ...card, locationColor: assignLocationColor(prev.board) }
          : card;
        return {
          ...prev,
          discard: prev.discard.filter((c) => c.instanceId !== card.instanceId),
          board: [...prev.board, boardCard],
          history: [
            ...prev.history,
            {
              type: 'move_discard_to_board',
              timestamp: new Date(),
              turn: prev.turnCounter,
              translationKey: 'detailMovedFromDiscardToBoard',
              params: { cardName: getCardName(card, language) },
            },
          ],
        };
      });
    },
    [language]
  );

  /**
   * Move a card from discard to ink
   */
  const moveFromDiscardToInk = useCallback(
    (card: CardInGame) => {
      setState((prev) => ({
        ...prev,
        discard: prev.discard.filter((c) => c.instanceId !== card.instanceId),
        inkZone: [...prev.inkZone, card],
        history: [
          ...prev.history,
          {
            type: 'move_discard_to_ink',
            timestamp: new Date(),
            turn: prev.turnCounter,
            translationKey: 'detailMovedFromDiscardToInk',
            params: { cardName: getCardName(card, language) },
          },
        ],
      }));
    },
    [language]
  );

  /**
   * Move a card from discard to deck
   */
  const moveFromDiscardToDeck = useCallback(
    (card: CardInGame, position: DeckPosition) => {
      setState((prev) => {
        const newDeck = returnCardToDeck(card, prev.deck, position);
        return {
          ...prev,
          discard: prev.discard.filter((c) => c.instanceId !== card.instanceId),
          deck: newDeck,
          history: [
            ...prev.history,
            {
              type: 'move_discard_to_deck',
              timestamp: new Date(),
              turn: prev.turnCounter,
              translationKey: position === 'top' ? 'detailReturnedToTop' : position === 'bottom' ? 'detailReturnedToBottom' : 'detailReturnedToRandom',
              params: { cardName: getCardName(card, language), position },
            },
          ],
        };
      });
    },
    [language]
  );

  /**
   * Alter: ink a card from hand to play another card
   */
  const alterFromHand = useCallback(
    (targetCard: CardInGame, inkCard: CardInGame) => {
      setState((prev) => ({
        ...prev,
        hand: prev.hand.filter(
          (c) => c.instanceId !== targetCard.instanceId && c.instanceId !== inkCard.instanceId
        ),
        board: [...prev.board, targetCard],
        inkZone: [...prev.inkZone, inkCard],
        history: [
          ...prev.history,
          {
            type: 'alter',
            timestamp: new Date(),
            turn: prev.turnCounter,
            translationKey: 'detailAltered',
            params: { cardName: getCardName(targetCard, language) },
          },
        ],
      }));
    },
    [language]
  );

  /**
   * Alter a board card: hand card stacks on top, board card goes underneath
   */
  const alterBoardCard = useCallback(
    (boardCard: CardInGame, handCard: CardInGame) => {
      setState((prev) => {
        // The hand card replaces the board card, the board card becomes a stacked card underneath
        const alteredCard: CardInGame = {
          ...handCard,
          stackedCards: [...(boardCard.stackedCards || []), boardCard],
          isTapped: boardCard.isTapped,
          locationColor: boardCard.locationColor,
        };
        // Clean stacked refs from the old board card that's now underneath
        const stackedBoardCard: CardInGame = {
          ...boardCard,
          stackedCards: [],
          locationColor: undefined,
        };
        alteredCard.stackedCards = [...(alteredCard.stackedCards?.filter(c => c.instanceId !== boardCard.instanceId) || []), stackedBoardCard];

        return {
          ...prev,
          board: prev.board.map((c) =>
            c.instanceId === boardCard.instanceId ? alteredCard : c
          ),
          hand: prev.hand.filter((c) => c.instanceId !== handCard.instanceId),
          history: [
            ...prev.history,
            {
              type: 'alter',
              timestamp: new Date(),
              turn: prev.turnCounter,
              translationKey: 'detailAltered',
              params: { cardName: getCardName(handCard, language) },
            },
          ],
        };
      });
    },
    [language]
  );

  /**
   * Dig deeper during scry: view additional cards
   */
  const digDeeperScry = useCallback(
    (count: number) => {
      setState((prev) => {
        if (!prev.scryState?.isActive || prev.deck.length === 0) return prev;
        const additionalCards = prev.deck.slice(0, Math.min(count, prev.deck.length));
        const remainingDeck = prev.deck.slice(additionalCards.length);
        return {
          ...prev,
          deck: remainingDeck,
          scryState: {
            ...prev.scryState,
            viewedCards: [...prev.scryState.viewedCards, ...additionalCards],
          },
          history: [
            ...prev.history,
            {
              type: 'dig_deeper_scry',
              timestamp: new Date(),
              turn: prev.turnCounter,
              translationKey: 'detailDigDeeper',
              params: { count: additionalCards.length },
            },
          ],
        };
      });
    },
    []
  );

  /**
   * Go back to starting hand selection (from mulligan)
   */
  const goBackToStarting = useCallback(() => {
    setState((prev) => {
      // Put all hand cards back to deck and shuffle
      const allDeckCards = [...prev.deck, ...prev.hand];
      const shuffledDeck = shuffleArray(allDeckCards);

      return {
        ...prev,
        deck: shuffledDeck,
        hand: [],
        phase: 'starting',
        history: [],
      };
    });
  }, []);

  /**
   * Reset the game
   */
  const reset = useCallback(() => {
    if (!deck) return;

    // Reset to starting phase with shuffled deck
    const allCards = createDeckInstances(deck);
    const shuffledDeck = shuffleArray(allCards);

    setState({
      deck: shuffledDeck,
      hand: [],
      discard: [],
      board: [],
      inkZone: [],
      turnCounter: 1,
      history: [],
      phase: 'starting',
      scryState: null,
      lore: 0,
      searchDeckState: null,
      activeActionCard: null,
    });
  }, [deck]);

  return {
    state,
    actions: {
      completeStartingHand,
      completeMulligan,
      draw,
      discard,
      shuffle,
      returnToDeck,
      returnToHand,
      nextTurn,
      playCard,
      completeActionCard,
      inkCard,
      inkTopCard,
      inkFromBoard,
      returnFromBoardToHand,
      returnFromBoardToDeck,
      returnFromHandToDeck,
      discardFromBoard,
      returnFromInkToHand,
      returnFromInkToDeck,
      discardFromInk,
      moveFromInkToBoard,
      startScry,
      moveScryCard,
      reorderScryZone,
      completeScry,
      cancelScry,
      tapCard,
      untapCard,
      goBackToStarting,
      reset,
      // New actions
      updateLore,
      boostFromHand,
      boostFromDeck,
      boostFromDiscard,
      boostFromBoard,
      moveStackedCard,
      moveToLocation,
      leaveLocation,
      startSearchDeck,
      searchDeckAction,
      closeSearchDeck,
      revealTopCard,
      inkFromDeck,
      moveFromDiscardToBoard,
      moveFromDiscardToInk,
      moveFromDiscardToDeck,
      alterFromHand,
      alterBoardCard,
      digDeeperScry,
    },
  };
}
