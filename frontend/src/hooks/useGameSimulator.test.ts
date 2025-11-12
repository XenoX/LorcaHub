import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useGameSimulator } from './useGameSimulator';
import type { DeckWithCards } from '@/types/deck.types';
import { CardType, CardRarity } from '@/types/card.types';

// Helper to create a mock card
const createMockCard = (globalId: number, name: string, type: CardType = CardType.CHARACTER) => ({
  id: `card-${globalId}`,
  globalId,
  setCode: 'TEST',
  number: globalId,
  variant: null,
  name,
  type,
  cost: 3,
  inkwell: true,
  colors: ['Amber'],
  strength: null,
  willpower: null,
  lore: null,
  moveCost: null,
  rarity: CardRarity.COMMON,
  imageUrl: `/card-${globalId}.png`,
  imageFoilUrl: null,
    hasNonFoil: true,
    hasFoil: false,
  coreAllowed: true,
  coreBannedSince: null,
  infinityAllowed: true,
  infinityBannedSince: null,
  subtypes: [],
  artists: ['Test Artist'],
  translations: [
    {
      id: `trans-${globalId}-fr`,
      cardId: `card-${globalId}`,
      language: 'fr',
      name: `${name} FR`,
      version: null,
      fullName: `${name} FR`,
      text: 'Test',
      flavorText: '',
      imageUrl: `/card-${globalId}.png`,
      abilities: [],
      keywordAbilities: [],
          subtypes: [],
          subtypes: [],
    },
    {
      id: `trans-${globalId}-en`,
      cardId: `card-${globalId}`,
      language: 'en',
      name: `${name} EN`,
      version: null,
      fullName: `${name} EN`,
      text: 'Test',
      flavorText: '',
      imageUrl: `/card-${globalId}.png`,
      abilities: [],
      keywordAbilities: [],
          subtypes: [],
          subtypes: [],
    },
  ],
  createdAt: new Date(),
  updatedAt: new Date(),
});

// Helper to create a mock deck with enough cards
const createMockDeck = (): DeckWithCards => ({
  id: 'test-deck',
  name: 'Test Deck',
  userId: 'user1',
  format: 'INFINITY' as any,
  archetypes: [],
  isValid: true,
  createdAt: new Date(),
  updatedAt: new Date(),
  isPublic: true,
  colors: ['Amber'],
  deckCards: [
    {
      id: 'deck-card-1',
      deckId: 'test-deck',
      cardId: 'card-1',
      quantity: 10,
      isSideboard: false,
      card: createMockCard(1, 'Mickey', CardType.CHARACTER),
    },
    {
      id: 'deck-card-2',
      deckId: 'test-deck',
      cardId: 'card-2',
      quantity: 10,
      isSideboard: false,
      card: createMockCard(2, 'Elsa', CardType.CHARACTER),
    },
    {
      id: 'deck-card-3',
      deckId: 'test-deck',
      cardId: 'card-3',
      quantity: 10,
      isSideboard: false,
      card: createMockCard(3, 'Action', CardType.ACTION),
    },
  ],
});

describe('useGameSimulator', () => {
  let deck: DeckWithCards;

  beforeEach(() => {
    deck = createMockDeck();
  });

  // Helper to start game in classic mode (like before)
  const startClassicMode = (result: any) => {
    act(() => {
      result.current.actions.completeStartingHand('classic');
    });
  };

  describe('initialization', () => {
    it('should initialize game in starting phase', () => {
      const { result } = renderHook(() => useGameSimulator(deck, 'fr'));

      expect(result.current.state.hand).toHaveLength(0);
      expect(result.current.state.deck).toHaveLength(30);
      expect(result.current.state.phase).toBe('starting');
      expect(result.current.state.turnCounter).toBe(1);
    });

    it('should transition to mulligan with 7 cards after classic mode selection', () => {
      const { result } = renderHook(() => useGameSimulator(deck, 'fr'));

      startClassicMode(result);

      expect(result.current.state.hand).toHaveLength(7);
      expect(result.current.state.deck).toHaveLength(23); // 30 - 7
      expect(result.current.state.phase).toBe('mulligan');
      expect(result.current.state.turnCounter).toBe(1);
    });

    it('should return empty state when deck is undefined', () => {
      const { result } = renderHook(() => useGameSimulator(undefined, 'fr'));

      expect(result.current.state.hand).toHaveLength(0);
      expect(result.current.state.deck).toHaveLength(0);
    });

    it('should create history entry after classic mode selection', () => {
      const { result } = renderHook(() => useGameSimulator(deck, 'fr'));

      startClassicMode(result);

      expect(result.current.state.history).toHaveLength(1);
      expect(result.current.state.history[0].type).toBe('draw');
      expect(result.current.state.history[0].translationKey).toBe('detailInitialDraw');
    });
  });

  describe('manual starting hand selection', () => {
    it('should allow manual selection of exactly 7 cards', () => {
      const { result } = renderHook(() => useGameSimulator(deck, 'fr'));

      // Select first 7 cards from deck
      const selectedCards = result.current.state.deck.slice(0, 7);

      act(() => {
        result.current.actions.completeStartingHand('manual', selectedCards);
      });

      expect(result.current.state.hand).toHaveLength(7);
      expect(result.current.state.deck).toHaveLength(23); // 30 - 7
      expect(result.current.state.phase).toBe('mulligan');
    });

    it('should place selected cards in hand', () => {
      const { result } = renderHook(() => useGameSimulator(deck, 'fr'));

      const selectedCards = result.current.state.deck.slice(0, 7);
      const selectedIds = selectedCards.map(c => c.instanceId);

      act(() => {
        result.current.actions.completeStartingHand('manual', selectedCards);
      });

      // All selected cards should be in hand
      selectedIds.forEach(id => {
        expect(result.current.state.hand.some(c => c.instanceId === id)).toBe(true);
      });

      // No selected cards should remain in deck
      selectedIds.forEach(id => {
        expect(result.current.state.deck.some(c => c.instanceId === id)).toBe(false);
      });
    });

    it('should create manual hand history entry', () => {
      const { result } = renderHook(() => useGameSimulator(deck, 'fr'));

      const selectedCards = result.current.state.deck.slice(0, 7);

      act(() => {
        result.current.actions.completeStartingHand('manual', selectedCards);
      });

      expect(result.current.state.history).toHaveLength(1);
      expect(result.current.state.history[0].type).toBe('draw');
      expect(result.current.state.history[0].translationKey).toBe('detailManualHandSelected');
    });

    it('should not accept less than 7 cards', () => {
      const { result } = renderHook(() => useGameSimulator(deck, 'fr'));

      const selectedCards = result.current.state.deck.slice(0, 5); // Only 5 cards

      act(() => {
        result.current.actions.completeStartingHand('manual', selectedCards);
      });

      // Should remain in starting phase
      expect(result.current.state.phase).toBe('starting');
      expect(result.current.state.hand).toHaveLength(0);
    });

    it('should not accept more than 7 cards', () => {
      const { result } = renderHook(() => useGameSimulator(deck, 'fr'));

      const selectedCards = result.current.state.deck.slice(0, 10); // 10 cards

      act(() => {
        result.current.actions.completeStartingHand('manual', selectedCards);
      });

      // Should remain in starting phase
      expect(result.current.state.phase).toBe('starting');
      expect(result.current.state.hand).toHaveLength(0);
    });

    it('should allow selection of specific cards from different positions in deck', () => {
      const { result } = renderHook(() => useGameSimulator(deck, 'fr'));

      // Select cards from different positions: 0, 5, 10, 15, 20, 25, 29
      const selectedCards = [
        result.current.state.deck[0],
        result.current.state.deck[5],
        result.current.state.deck[10],
        result.current.state.deck[15],
        result.current.state.deck[20],
        result.current.state.deck[25],
        result.current.state.deck[29],
      ];

      act(() => {
        result.current.actions.completeStartingHand('manual', selectedCards);
      });

      expect(result.current.state.hand).toHaveLength(7);
      expect(result.current.state.phase).toBe('mulligan');

      // All selected cards should be in hand
      selectedCards.forEach(card => {
        expect(result.current.state.hand.some(c => c.instanceId === card.instanceId)).toBe(true);
      });
    });
  });

  describe('draw action', () => {
    it('should draw a card from deck to hand', () => {
      const { result } = renderHook(() => useGameSimulator(deck, 'fr'));

      const initialDeckSize = result.current.state.deck.length;
      const initialHandSize = result.current.state.hand.length;

      act(() => {
        result.current.actions.draw();
      });

      expect(result.current.state.deck).toHaveLength(initialDeckSize - 1);
      expect(result.current.state.hand).toHaveLength(initialHandSize + 1);
    });

    it('should not draw when deck is empty', () => {
      const { result } = renderHook(() => useGameSimulator(deck, 'fr'));

      // Draw all cards
      act(() => {
        for (let i = 0; i < 30; i++) {
          result.current.actions.draw();
        }
      });

      const finalDeckSize = result.current.state.deck.length;
      const finalHandSize = result.current.state.hand.length;

      expect(finalDeckSize).toBe(0);

      // Try to draw again - should not change anything
      act(() => {
        result.current.actions.draw();
      });

      expect(result.current.state.deck).toHaveLength(finalDeckSize);
      expect(result.current.state.hand).toHaveLength(finalHandSize);
    });

    it('should add action to history', () => {
      const { result } = renderHook(() => useGameSimulator(deck, 'fr'));

      const initialHistoryLength = result.current.state.history.length;

      act(() => {
        result.current.actions.draw();
      });

      expect(result.current.state.history).toHaveLength(initialHistoryLength + 1);
      const lastAction = result.current.state.history[result.current.state.history.length - 1];
      expect(lastAction.type).toBe('draw');
    });
  });

  describe('discard action', () => {
    it('should move card from hand to discard', () => {
      const { result } = renderHook(() => useGameSimulator(deck, 'fr'));

      startClassicMode(result);

      const cardToDiscard = result.current.state.hand[0];

      act(() => {
        result.current.actions.discard(cardToDiscard);
      });

      expect(result.current.state.hand.some((c) => c.instanceId === cardToDiscard.instanceId)).toBe(false);
      expect(result.current.state.discard.some((c) => c.instanceId === cardToDiscard.instanceId)).toBe(true);
    });
  });

  describe('shuffle action', () => {
    it('should shuffle the deck', () => {
      const { result } = renderHook(() => useGameSimulator(deck, 'fr'));

      const originalDeck = [...result.current.state.deck];

      act(() => {
        result.current.actions.shuffle();
      });

      const shuffledDeck = result.current.state.deck;

      expect(shuffledDeck).toHaveLength(originalDeck.length);
      // Probabilistically different order
      expect(shuffledDeck).not.toEqual(originalDeck);
    });

    it('should reset isSeen and isSeenBottom flags', () => {
      const { result } = renderHook(() => useGameSimulator(deck, 'fr'));

      startClassicMode(result);

      const cardFromHand = result.current.state.hand[0];

      // Return card to top (isSeen = true)
      act(() => {
        result.current.actions.returnFromHandToDeck(cardFromHand, 'top');
      });

      expect(result.current.state.deck[0].isSeen).toBe(true);

      // Shuffle
      act(() => {
        result.current.actions.shuffle();
      });

      // All cards should have isSeen = false
      result.current.state.deck.forEach((card) => {
        expect(card.isSeen).toBe(false);
        expect(card.isSeenBottom).toBe(false);
      });
    });

    it('should add action to history', () => {
      const { result } = renderHook(() => useGameSimulator(deck, 'fr'));

      const initialHistoryLength = result.current.state.history.length;

      act(() => {
        result.current.actions.shuffle();
      });

      expect(result.current.state.history).toHaveLength(initialHistoryLength + 1);
      const lastAction = result.current.state.history[result.current.state.history.length - 1];
      expect(lastAction.type).toBe('shuffle');
    });
  });

  describe('playCard action', () => {
    it('should move CHARACTER card from hand to board', () => {
      const { result } = renderHook(() => useGameSimulator(deck, 'fr'));

      const characterCard = result.current.state.hand.find((c) => c.card.type === CardType.CHARACTER);

      if (characterCard) {
        act(() => {
          result.current.actions.playCard(characterCard);
        });

        expect(result.current.state.hand.some((c) => c.instanceId === characterCard.instanceId)).toBe(false);
        expect(result.current.state.board.some((c) => c.instanceId === characterCard.instanceId)).toBe(true);
      }
    });

    it('should move ACTION card from hand to discard after animation', () => {
      const { result } = renderHook(() => useGameSimulator(deck, 'fr'));

      const actionCard = result.current.state.hand.find((c) => c.card.type === CardType.ACTION);

      if (actionCard) {
        act(() => {
          result.current.actions.playCard(actionCard);
        });

        // Card should still be in hand (waiting for animation)
        expect(result.current.state.hand.some((c) => c.instanceId === actionCard.instanceId)).toBe(false);

        // Complete the animation
        act(() => {
          result.current.actions.completeActionCard(actionCard);
        });

        // Now card should be in discard
        expect(result.current.state.discard.some((c) => c.instanceId === actionCard.instanceId)).toBe(true);
      }
    });
  });

  describe('inkCard action', () => {
    it('should move card from hand to ink zone', () => {
      const { result } = renderHook(() => useGameSimulator(deck, 'fr'));

      startClassicMode(result);

      const cardToInk = result.current.state.hand[0];

      act(() => {
        result.current.actions.inkCard(cardToInk);
      });

      expect(result.current.state.hand.some((c) => c.instanceId === cardToInk.instanceId)).toBe(false);
      expect(result.current.state.inkZone.some((c) => c.instanceId === cardToInk.instanceId)).toBe(true);
    });
  });

  describe('returnFromHandToDeck action', () => {
    it('should place card on top with isSeen flag', () => {
      const { result } = renderHook(() => useGameSimulator(deck, 'fr'));

      startClassicMode(result);

      const cardToReturn = result.current.state.hand[0];

      act(() => {
        result.current.actions.returnFromHandToDeck(cardToReturn, 'top');
      });

      expect(result.current.state.deck[0].instanceId).toBe(cardToReturn.instanceId);
      expect(result.current.state.deck[0].isSeen).toBe(true);
      expect(result.current.state.deck[0].isSeenBottom).toBe(false);
    });

    it('should place card at bottom with isSeenBottom flag', () => {
      const { result } = renderHook(() => useGameSimulator(deck, 'fr'));

      startClassicMode(result);

      const cardToReturn = result.current.state.hand[0];
      const deckLength = result.current.state.deck.length;

      act(() => {
        result.current.actions.returnFromHandToDeck(cardToReturn, 'bottom');
      });

      const newDeck = result.current.state.deck;
      expect(newDeck[newDeck.length - 1].instanceId).toBe(cardToReturn.instanceId);
      expect(newDeck[newDeck.length - 1].isSeen).toBe(false);
      expect(newDeck[newDeck.length - 1].isSeenBottom).toBe(true);
      expect(newDeck).toHaveLength(deckLength + 1);
    });
  });

  describe('nextTurn action', () => {
    it('should increment turn counter', () => {
      const { result } = renderHook(() => useGameSimulator(deck, 'fr'));

      const initialTurn = result.current.state.turnCounter;

      act(() => {
        result.current.actions.nextTurn();
      });

      expect(result.current.state.turnCounter).toBe(initialTurn + 1);
    });

    it('should add action to history', () => {
      const { result } = renderHook(() => useGameSimulator(deck, 'fr'));

      const initialHistoryLength = result.current.state.history.length;

      act(() => {
        result.current.actions.nextTurn();
      });

      expect(result.current.state.history).toHaveLength(initialHistoryLength + 1);
      const lastAction = result.current.state.history[result.current.state.history.length - 1];
      expect(lastAction.type).toBe('next_turn');
    });
  });

  describe('mulligan actions', () => {
    it('should keep all cards', () => {
      const { result } = renderHook(() => useGameSimulator(deck, 'fr'));

      startClassicMode(result);

      const originalHand = [...result.current.state.hand];

      act(() => {
        result.current.actions.completeMulligan('keep', []);
      });

      expect(result.current.state.phase).toBe('playing');
      expect(result.current.state.hand).toEqual(originalHand);
    });

    it('should mulligan selected cards', () => {
      const { result } = renderHook(() => useGameSimulator(deck, 'fr'));

      startClassicMode(result);

      const cardsToMulligan = [result.current.state.hand[0], result.current.state.hand[1]];

      act(() => {
        result.current.actions.completeMulligan('partial', cardsToMulligan);
      });

      expect(result.current.state.phase).toBe('playing');
      expect(result.current.state.hand).toHaveLength(7);
      cardsToMulligan.forEach((card) => {
        expect(result.current.state.hand.some((c) => c.instanceId === card.instanceId)).toBe(false);
      });
    });

    it('should mulligan all 7 cards', () => {
      const { result } = renderHook(() => useGameSimulator(deck, 'fr'));

      startClassicMode(result);

      const originalHand = [...result.current.state.hand];

      act(() => {
        result.current.actions.completeMulligan('all', originalHand);
      });

      expect(result.current.state.phase).toBe('playing');
      expect(result.current.state.hand).toHaveLength(7);
      originalHand.forEach((card) => {
        expect(result.current.state.hand.some((c) => c.instanceId === card.instanceId)).toBe(false);
      });
    });
  });

  describe('scry actions', () => {
    it('should start scry and move cards to viewed', () => {
      const { result } = renderHook(() => useGameSimulator(deck, 'fr'));

      const initialDeckSize = result.current.state.deck.length;

      act(() => {
        result.current.actions.startScry(3);
      });

      expect(result.current.state.scryState?.isActive).toBe(true);
      expect(result.current.state.scryState?.viewedCards).toHaveLength(3);
      expect(result.current.state.deck).toHaveLength(initialDeckSize - 3);
    });

    it('should move cards between scry zones', () => {
      const { result } = renderHook(() => useGameSimulator(deck, 'fr'));

      act(() => {
        result.current.actions.startScry(3);
      });

      const cardToMove = result.current.state.scryState!.viewedCards[0];

      act(() => {
        result.current.actions.moveScryCard(cardToMove, 'hand');
      });

      expect(result.current.state.scryState?.toHand.some((c) => c.instanceId === cardToMove.instanceId)).toBe(true);
      expect(result.current.state.scryState?.viewedCards.some((c) => c.instanceId === cardToMove.instanceId)).toBe(false);
    });

    it('should complete scry and apply changes', () => {
      const { result } = renderHook(() => useGameSimulator(deck, 'fr'));

      const initialHandSize = result.current.state.hand.length;

      act(() => {
        result.current.actions.startScry(3);
      });

      const cardToHand = result.current.state.scryState!.viewedCards[0];
      const cardToTop = result.current.state.scryState!.viewedCards[1];
      const cardToBottom = result.current.state.scryState!.viewedCards[2];

      act(() => {
        result.current.actions.moveScryCard(cardToHand, 'hand');
        result.current.actions.moveScryCard(cardToTop, 'top');
        result.current.actions.moveScryCard(cardToBottom, 'bottom');
      });

      act(() => {
        result.current.actions.completeScry();
      });

      expect(result.current.state.scryState).toBeNull();
      expect(result.current.state.hand).toHaveLength(initialHandSize + 1);
      expect(result.current.state.deck[0].instanceId).toBe(cardToTop.instanceId);
      expect(result.current.state.deck[0].isSeen).toBe(true);
    });

    it('should cancel scry and return all cards to top', () => {
      const { result } = renderHook(() => useGameSimulator(deck, 'fr'));

      const initialDeckSize = result.current.state.deck.length;

      act(() => {
        result.current.actions.startScry(3);
      });

      act(() => {
        result.current.actions.cancelScry();
      });

      expect(result.current.state.scryState).toBeNull();
      expect(result.current.state.deck).toHaveLength(initialDeckSize);
    });
  });

  describe('reset action', () => {
    it('should reset game to starting phase', () => {
      const { result } = renderHook(() => useGameSimulator(deck, 'fr'));

      // Start in classic mode
      startClassicMode(result);

      // Make some actions
      act(() => {
        result.current.actions.draw();
        result.current.actions.nextTurn();
        result.current.actions.shuffle();
      });

      expect(result.current.state.turnCounter).toBeGreaterThan(1);
      expect(result.current.state.history.length).toBeGreaterThan(1);

      // Reset
      act(() => {
        result.current.actions.reset();
      });

      // Should be back to starting phase with full deck and empty hand
      expect(result.current.state.turnCounter).toBe(1);
      expect(result.current.state.phase).toBe('starting');
      expect(result.current.state.hand).toHaveLength(0);
      expect(result.current.state.deck).toHaveLength(30);
      expect(result.current.state.board).toHaveLength(0);
      expect(result.current.state.discard).toHaveLength(0);
      expect(result.current.state.inkZone).toHaveLength(0);
      expect(result.current.state.history).toHaveLength(0);
    });
  });
});
