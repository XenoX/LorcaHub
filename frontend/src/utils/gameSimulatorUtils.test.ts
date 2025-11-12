import { describe, it, expect } from 'vitest';
import {
  shuffleArray,
  createDeckInstances,
  initializeGame,
  drawCards,
  processMulligan,
  returnCardToDeck,
  calculateProbabilities,
  calculateMulliganProbabilities,
  getCardName,
  shouldGoToBoard,
  isActionCard,
} from './gameSimulatorUtils';
import type { CardInGame } from '@/types/simulator.types';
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

// Helper to create a mock deck
const createMockDeck = (cardQuantities: [number, string, number, CardType?][]): DeckWithCards => ({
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
  deckCards: cardQuantities.map(([globalId, name, quantity, type], index) => ({
    id: `deck-card-${index}`,
    deckId: 'test-deck',
    cardId: `card-${globalId}`,
    quantity,
    isSideboard: false,
    card: createMockCard(globalId, name, type || CardType.CHARACTER),
  })),
});

// Helper to create a CardInGame
const createCardInGame = (globalId: number, name: string, instanceId: string, type: CardType = CardType.CHARACTER): CardInGame => ({
  instanceId,
  deckCardId: `deck-card-${globalId}`,
  card: createMockCard(globalId, name, type),
});

describe('gameSimulatorUtils', () => {
  describe('shuffleArray', () => {
    it('should shuffle an array', () => {
      const original = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      const shuffled = shuffleArray(original);

      // Same length
      expect(shuffled).toHaveLength(original.length);

      // Same elements (compare sorted arrays)
      const sortedOriginal = [...original].sort((a, b) => a - b);
      const sortedShuffled = [...shuffled].sort((a, b) => a - b);
      expect(sortedShuffled).toEqual(sortedOriginal);

      // Note: We don't check for different order as it's probabilistic
      // and may fail randomly. The important thing is that all elements are present.
    });

    it('should reset isSeen and isSeenBottom flags on CardInGame', () => {
      const cards: CardInGame[] = [
        { ...createCardInGame(1, 'Card1', 'id1'), isSeen: true, isSeenBottom: false },
        { ...createCardInGame(2, 'Card2', 'id2'), isSeen: false, isSeenBottom: true },
      ];

      const shuffled = shuffleArray(cards);

      shuffled.forEach((card) => {
        expect(card.isSeen).toBe(false);
        expect(card.isSeenBottom).toBe(false);
      });
    });
  });

  describe('createDeckInstances', () => {
    it('should create correct number of card instances', () => {
      const deck = createMockDeck([
        [1, 'Mickey', 4],
        [2, 'Elsa', 3],
      ]);

      const instances = createDeckInstances(deck);

      expect(instances).toHaveLength(7); // 4 + 3
      expect(instances.filter((c) => c.card.globalId === 1)).toHaveLength(4);
      expect(instances.filter((c) => c.card.globalId === 2)).toHaveLength(3);
    });

    it('should give each instance a unique ID', () => {
      const deck = createMockDeck([[1, 'Mickey', 3]]);
      const instances = createDeckInstances(deck);

      const ids = instances.map((c) => c.instanceId);
      const uniqueIds = new Set(ids);

      expect(uniqueIds.size).toBe(3);
    });

    it('should exclude sideboard cards from instances', () => {
      const deck: DeckWithCards = {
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
            id: 'main-card-1',
            deckId: 'test-deck',
            cardId: 'card-1',
            quantity: 4,
            isSideboard: false,
            card: createMockCard(1, 'Main Card', CardType.CHARACTER),
          },
          {
            id: 'main-card-2',
            deckId: 'test-deck',
            cardId: 'card-2',
            quantity: 3,
            isSideboard: false,
            card: createMockCard(2, 'Another Main Card', CardType.ACTION),
          },
          {
            id: 'sideboard-card-1',
            deckId: 'test-deck',
            cardId: 'card-3',
            quantity: 2,
            isSideboard: true,
            card: createMockCard(3, 'Sideboard Card', CardType.CHARACTER),
          },
        ],
      };

      const instances = createDeckInstances(deck);

      // Should only include main deck cards (4 + 3 = 7), not sideboard (2)
      expect(instances).toHaveLength(7);
      expect(instances.filter((c) => c.card.globalId === 1)).toHaveLength(4);
      expect(instances.filter((c) => c.card.globalId === 2)).toHaveLength(3);
      // Sideboard card should not be present
      expect(instances.filter((c) => c.card.globalId === 3)).toHaveLength(0);
    });
  });

  describe('initializeGame', () => {
    it('should draw 7 cards for opening hand', () => {
      const deck = createMockDeck([
        [1, 'Mickey', 4],
        [2, 'Elsa', 4],
      ]);

      const { deck: remainingDeck, hand } = initializeGame(deck);

      expect(hand).toHaveLength(7);
      expect(remainingDeck).toHaveLength(1); // 8 - 7
    });
  });

  describe('drawCards', () => {
    it('should draw the correct number of cards from the top', () => {
      const deck: CardInGame[] = [
        createCardInGame(1, 'Card1', 'id1'),
        createCardInGame(2, 'Card2', 'id2'),
        createCardInGame(3, 'Card3', 'id3'),
      ];

      const { drawnCards, remainingDeck } = drawCards(deck, 2);

      expect(drawnCards).toHaveLength(2);
      expect(drawnCards[0].card.globalId).toBe(1);
      expect(drawnCards[1].card.globalId).toBe(2);
      expect(remainingDeck).toHaveLength(1);
      expect(remainingDeck[0].card.globalId).toBe(3);
    });
  });

  describe('processMulligan', () => {
    it('should replace mulliganed cards with new draws', () => {
      const hand: CardInGame[] = [
        createCardInGame(1, 'Card1', 'hand1'),
        createCardInGame(2, 'Card2', 'hand2'),
        createCardInGame(3, 'Card3', 'hand3'),
      ];

      const deck: CardInGame[] = [
        createCardInGame(4, 'Card4', 'deck1'),
        createCardInGame(5, 'Card5', 'deck2'),
      ];

      const toMulligan = [hand[0], hand[2]]; // Mulligan cards 1 and 3

      const { newHand } = processMulligan(hand, deck, toMulligan);

      expect(newHand).toHaveLength(3);
      expect(newHand.some((c) => c.instanceId === 'hand2')).toBe(true); // Kept card 2
      expect(newHand.some((c) => c.instanceId === 'hand1')).toBe(false); // Mulliganed
      expect(newHand.some((c) => c.instanceId === 'hand3')).toBe(false); // Mulliganed
    });

    it('should shuffle mulliganed cards back into deck', () => {
      const hand: CardInGame[] = [createCardInGame(1, 'Card1', 'hand1')];
      const deck: CardInGame[] = [createCardInGame(2, 'Card2', 'deck1')];
      const toMulligan = [hand[0]];

      const { newDeck } = processMulligan(hand, deck, toMulligan);

      // Deck should contain the mulliganed card
      expect(newDeck.some((c) => c.instanceId === 'hand1')).toBe(true);
    });
  });

  describe('returnCardToDeck', () => {
    it('should place card on top with isSeen flag', () => {
      const card = createCardInGame(1, 'Card1', 'id1');
      const deck = [createCardInGame(2, 'Card2', 'id2')];

      const newDeck = returnCardToDeck(card, deck, 'top');

      expect(newDeck[0].instanceId).toBe('id1');
      expect(newDeck[0].isSeen).toBe(true);
      expect(newDeck[0].isSeenBottom).toBe(false);
    });

    it('should place card at bottom with isSeenBottom flag', () => {
      const card = createCardInGame(1, 'Card1', 'id1');
      const deck = [createCardInGame(2, 'Card2', 'id2')];

      const newDeck = returnCardToDeck(card, deck, 'bottom');

      expect(newDeck[newDeck.length - 1].instanceId).toBe('id1');
      expect(newDeck[newDeck.length - 1].isSeen).toBe(false);
      expect(newDeck[newDeck.length - 1].isSeenBottom).toBe(true);
    });

    it('should shuffle for random position', () => {
      const card = createCardInGame(1, 'Card1', 'id1');
      const deck = [createCardInGame(2, 'Card2', 'id2')];

      const newDeck = returnCardToDeck(card, deck, 'random');

      expect(newDeck).toHaveLength(2);
      expect(newDeck.some((c) => c.instanceId === 'id1')).toBe(true);
    });
  });

  describe('calculateProbabilities', () => {
    it('should calculate correct probabilities for normal deck', () => {
      const deck: CardInGame[] = [
        createCardInGame(1, 'Mickey', 'id1'),
        createCardInGame(1, 'Mickey', 'id2'),
        createCardInGame(2, 'Elsa', 'id3'),
        createCardInGame(3, 'Stitch', 'id4'),
      ];

      const probabilities = calculateProbabilities(deck);

      const mickeyProb = probabilities.find((p) => p.card.globalId === 1);
      expect(mickeyProb?.probability).toBeCloseTo(50, 0); // 2/4 = 50%

      const elsaProb = probabilities.find((p) => p.card.globalId === 2);
      expect(elsaProb?.probability).toBeCloseTo(25, 0); // 1/4 = 25%
    });

    it('should show 100% for cards with isSeen at top', () => {
      const deck: CardInGame[] = [
        { ...createCardInGame(1, 'Mickey', 'id1'), isSeen: true },
        createCardInGame(2, 'Elsa', 'id2'),
        createCardInGame(3, 'Stitch', 'id3'),
      ];

      const probabilities = calculateProbabilities(deck);

      const mickeyProb = probabilities.find((p) => p.card.globalId === 1);
      expect(mickeyProb?.probability).toBe(100);
      expect(mickeyProb?.nextDrawPosition).toBe(1);
    });

    it('should show 0% for other cards when top card is seen', () => {
      const deck: CardInGame[] = [
        { ...createCardInGame(1, 'Mickey', 'id1'), isSeen: true },
        createCardInGame(2, 'Elsa', 'id2'),
        createCardInGame(3, 'Stitch', 'id3'),
      ];

      const probabilities = calculateProbabilities(deck);

      const elsaProb = probabilities.find((p) => p.card.globalId === 2);
      expect(elsaProb?.probability).toBe(0);

      const stitchProb = probabilities.find((p) => p.card.globalId === 3);
      expect(stitchProb?.probability).toBe(0);
    });

    it('should exclude cards with isSeenBottom from probability calculation', () => {
      const deck: CardInGame[] = [
        createCardInGame(1, 'Mickey', 'id1'),
        createCardInGame(2, 'Elsa', 'id2'),
        { ...createCardInGame(3, 'Stitch', 'id3'), isSeenBottom: true },
        { ...createCardInGame(3, 'Stitch', 'id4'), isSeenBottom: true },
      ];

      const probabilities = calculateProbabilities(deck);

      const mickeyProb = probabilities.find((p) => p.card.globalId === 1);
      expect(mickeyProb?.probability).toBeCloseTo(50, 0); // 1/2 = 50% (excluding bottom cards)

      const stitchProb = probabilities.find((p) => p.card.globalId === 3);
      expect(stitchProb?.bottomCount).toBe(2);
    });

    it('should track bottomCount for cards at bottom', () => {
      const deck: CardInGame[] = [
        createCardInGame(1, 'Mickey', 'id1'),
        { ...createCardInGame(1, 'Mickey', 'id2'), isSeenBottom: true },
        { ...createCardInGame(1, 'Mickey', 'id3'), isSeenBottom: true },
      ];

      const probabilities = calculateProbabilities(deck);

      const mickeyProb = probabilities.find((p) => p.card.globalId === 1);
      expect(mickeyProb?.bottomCount).toBe(2);
    });
  });

  describe('calculateMulliganProbabilities', () => {
    it('should calculate probability of drawing at least 1 copy when mulliganing', () => {
      // Deck: 4 Mickey, 4 Elsa, 2 Stitch = 10 cards total
      // Mulliganing 3 cards
      const deck: CardInGame[] = [
        createCardInGame(1, 'Mickey', 'id1'),
        createCardInGame(1, 'Mickey', 'id2'),
        createCardInGame(1, 'Mickey', 'id3'),
        createCardInGame(1, 'Mickey', 'id4'),
        createCardInGame(2, 'Elsa', 'id5'),
        createCardInGame(2, 'Elsa', 'id6'),
        createCardInGame(2, 'Elsa', 'id7'),
        createCardInGame(2, 'Elsa', 'id8'),
        createCardInGame(3, 'Stitch', 'id9'),
        createCardInGame(3, 'Stitch', 'id10'),
      ];

      const mulliganCards = [
        createCardInGame(4, 'Other1', 'hand1'),
        createCardInGame(5, 'Other2', 'hand2'),
        createCardInGame(6, 'Other3', 'hand3'),
      ];

      const probabilities = calculateMulliganProbabilities(deck, mulliganCards);

      expect(probabilities).toHaveLength(3); // Mickey, Elsa, Stitch

      // With 4 copies in 10 cards, drawing 3 cards:
      // P(at least 1) = 1 - P(0) = 1 - C(6,3)/C(10,3) = 1 - 20/120 = 1 - 0.167 = 0.833 = 83.3%
      const mickeyProb = probabilities.find((p) => p.card.globalId === 1);
      expect(mickeyProb?.count).toBe(4);
      expect(mickeyProb?.probability).toBeCloseTo(83.3, 0);

      const elsaProb = probabilities.find((p) => p.card.globalId === 2);
      expect(elsaProb?.count).toBe(4);
      expect(elsaProb?.probability).toBeCloseTo(83.3, 0);

      // With 2 copies in 10 cards, drawing 3 cards:
      // P(at least 1) = 1 - P(0) = 1 - C(8,3)/C(10,3) = 1 - 56/120 = 0.533 = 53.3%
      const stitchProb = probabilities.find((p) => p.card.globalId === 3);
      expect(stitchProb?.count).toBe(2);
      expect(stitchProb?.probability).toBeCloseTo(53.3, 0);
    });

    it('should return empty array when mulliganing 0 cards', () => {
      const deck: CardInGame[] = [createCardInGame(1, 'Mickey', 'id1')];
      const mulliganCards: CardInGame[] = [];

      const probabilities = calculateMulliganProbabilities(deck, mulliganCards);

      expect(probabilities).toEqual([]);
    });

    it('should return empty array when deck is empty', () => {
      const deck: CardInGame[] = [];
      const mulliganCards = [createCardInGame(1, 'Card', 'hand1')];

      const probabilities = calculateMulliganProbabilities(deck, mulliganCards);

      expect(probabilities).toEqual([]);
    });

    it('should show 100% probability when drawing all cards', () => {
      const deck: CardInGame[] = [
        createCardInGame(1, 'Mickey', 'id1'),
        createCardInGame(1, 'Mickey', 'id2'),
      ];

      const mulliganCards = [
        createCardInGame(2, 'Other', 'hand1'),
        createCardInGame(3, 'Other', 'hand2'),
      ];

      const probabilities = calculateMulliganProbabilities(deck, mulliganCards);

      const mickeyProb = probabilities.find((p) => p.card.globalId === 1);
      expect(mickeyProb?.probability).toBe(100);
    });

    it('should sort results by probability descending', () => {
      const deck: CardInGame[] = [
        createCardInGame(1, 'Common', 'id1'), // 1 copy
        createCardInGame(2, 'Rare', 'id2'), // 3 copies
        createCardInGame(2, 'Rare', 'id3'),
        createCardInGame(2, 'Rare', 'id4'),
        createCardInGame(3, 'Uncommon', 'id5'), // 2 copies
        createCardInGame(3, 'Uncommon', 'id6'),
      ];

      const mulliganCards = [createCardInGame(4, 'Other', 'hand1')];

      const probabilities = calculateMulliganProbabilities(deck, mulliganCards);

      // Should be sorted: Rare (3 copies) > Uncommon (2 copies) > Common (1 copy)
      expect(probabilities[0].card.globalId).toBe(2); // Rare
      expect(probabilities[1].card.globalId).toBe(3); // Uncommon
      expect(probabilities[2].card.globalId).toBe(1); // Common
    });
  });

  describe('getCardName', () => {
    it('should return card name in specified language', () => {
      const card = createCardInGame(1, 'Mickey', 'id1');

      expect(getCardName(card, 'fr')).toBe('Mickey FR');
      expect(getCardName(card, 'en')).toBe('Mickey EN');
    });

    it('should fallback to first translation if language not found', () => {
      const card = createCardInGame(1, 'Mickey', 'id1');

      expect(getCardName(card, 'de')).toBe('Mickey FR');
    });
  });

  describe('shouldGoToBoard', () => {
    it('should return true for CHARACTER cards', () => {
      const card = createCardInGame(1, 'Mickey', 'id1', CardType.CHARACTER);
      expect(shouldGoToBoard(card)).toBe(true);
    });

    it('should return true for ITEM cards', () => {
      const card = createCardInGame(1, 'Item', 'id1', CardType.ITEM);
      expect(shouldGoToBoard(card)).toBe(true);
    });

    it('should return true for LOCATION cards', () => {
      const card = createCardInGame(1, 'Location', 'id1', CardType.LOCATION);
      expect(shouldGoToBoard(card)).toBe(true);
    });

    it('should return false for ACTION cards', () => {
      const card = createCardInGame(1, 'Action', 'id1', CardType.ACTION);
      expect(shouldGoToBoard(card)).toBe(false);
    });
  });

  describe('isActionCard', () => {
    it('should return true for ACTION cards', () => {
      const card = createCardInGame(1, 'Action', 'id1', CardType.ACTION);
      expect(isActionCard(card)).toBe(true);
    });

    it('should return false for CHARACTER cards', () => {
      const card = createCardInGame(1, 'Mickey', 'id1', CardType.CHARACTER);
      expect(isActionCard(card)).toBe(false);
    });
  });
});
