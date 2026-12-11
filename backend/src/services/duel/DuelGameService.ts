import { prisma } from '../../config/database';
import { DuelRoomStatus, DuelActionType, CardType, DeckFormat, Prisma } from '@prisma/client';
import { DuelSocketService } from './DuelSocketService';
import { DuelRoomService } from './DuelRoomService';
import { randomUUID } from 'crypto';

// ============================================
// TYPES
// ============================================

export interface CardMarker {
  id: string;
  type: 'damage' | 'color' | 'location';
  value: number | string;
  locationInstanceId?: string; // ID of the location the card is at (for location markers)
}

// Predefined colors for location cards
const LOCATION_COLORS = [
  '#FF5733', // Orange-red
  '#33FF57', // Green
  '#3357FF', // Blue
  '#FF33F5', // Pink
  '#F5FF33', // Yellow
  '#33FFF5', // Cyan
  '#FF8C33', // Orange
  '#8C33FF', // Violet
];

export interface CardInGame {
  instanceId: string;
  cardId: string;
  deckCardId: string;
  card: {
    id: string;
    globalId: number;
    type: CardType;
    cost: number;
    inkwell: boolean;
    colors: string[];
    imageUrl: string;
    imageUrls?: Record<string, string>; // Localized image URLs by language code (en, fr, de, it)
    name: string;
    fullName: string;
    cardNames?: Record<string, string>; // Localized card names by language code (en, fr, de, it)
    lore?: number | null;
    strength?: number | null;
    willpower?: number | null;
  };
  isSeen?: boolean;
  isSeenBottom?: boolean;
  isTapped?: boolean;
  isRevealed?: boolean; // For ink reveal
  markers?: CardMarker[];
  stackedCards?: CardInGame[]; // Cards stacked under this card (boost)
  locationColor?: string; // Hex color assigned to Location cards (e.g., "#FF5733")
}

export interface PlayerState {
  deck: CardInGame[];
  hand: CardInGame[];
  board: CardInGame[];
  inkZone: CardInGame[];
  discard: CardInGame[];
  lore: number;
  scryState: ScryState | null;
}

export interface ScryState {
  isActive: boolean;
  count: number;
  revealed: boolean; // If true, opponent and spectators can see the scry
  viewedCards: CardInGame[];
  toHand: CardInGame[];
  toTop: CardInGame[];
  toBottom: CardInGame[];
  toInk: CardInGame[];
  toDiscard: CardInGame[];
}

export interface ActiveActionCard {
  card: CardInGame;
  ownerPlayerNumber: 1 | 2;
  playedAtTurn: number;
}

export interface DuelGameStateData {
  player1State: PlayerState;
  player2State: PlayerState;
  currentTurn: number;
  activePlayer: 1 | 2;
  phase: 'starting' | 'mulligan' | 'playing';
  victoryClaimBy: 1 | 2 | null;
  drawClaimBy: 1 | 2 | null;
  activeActionCard: ActiveActionCard | null;
}

export interface MulliganDecision {
  type: 'keep_all' | 'mulligan_all' | 'mulligan_partial';
  cardInstanceIds?: string[]; // Cards to put back in deck (for partial mulligan)
}

export interface ScryCardDestination {
  instanceId: string;
  revealed?: boolean;
}

export interface ScryDestinations {
  toHand: ScryCardDestination[];
  toTop: ScryCardDestination[]; // Ordered, first = top of deck
  toBottom: ScryCardDestination[]; // Ordered, first = closest to top
  toInk: ScryCardDestination[];
  toDiscard: ScryCardDestination[];
  remainingCardsAction?: 'top' | 'bottom' | 'shuffle';
  shuffledCount?: number;
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

function shuffleArray<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// ============================================
// DUEL GAME SERVICE
// ============================================

export class DuelGameService {
  // ============================================
  // DECK SELECTION & INITIALIZATION
  // ============================================

  /**
   * Select deck for a player
   */
  static async selectDeck(
    roomId: string,
    userId: string,
    deckId: string,
    trackingSessionId?: string | null
  ): Promise<{ playerNumber: 1 | 2; deckInfo: { id: string; name: string; colors: string[] } }> {
    const room = await prisma.duelRoom.findUnique({
      where: { id: roomId },
      include: { gameState: true },
    });

    if (!room) throw new Error('ROOM_NOT_FOUND');
    if (room.status !== DuelRoomStatus.DECK_SELECTION) {
      throw new Error('INVALID_ROOM_STATUS');
    }

    const playerNumber = room.hostId === userId ? 1 : room.guestId === userId ? 2 : null;
    if (!playerNumber) throw new Error('NOT_A_PLAYER');

    // Verify deck belongs to user OR is a team deck shared with user, and matches format
    // INFINITY rooms accept both CORE and INFINITY decks (CORE is a subset of INFINITY)
    const allowedFormats: DeckFormat[] = room.format === DeckFormat.INFINITY
      ? [DeckFormat.CORE, DeckFormat.INFINITY]
      : [room.format];

    // First, try to find deck owned by user
    let deck = await prisma.deck.findFirst({
      where: {
        id: deckId,
        userId,
        kind: 'DECK',
        format: { in: allowedFormats },
      },
      select: {
        id: true,
        name: true,
        colors: true,
        deckCards: {
          where: { isSideboard: false },
          select: { quantity: true },
        },
      },
    });

    // If not found, check if it's a team deck shared with the user
    if (!deck) {
      // First fetch the deck to check if it's a shared team deck
      const teamDeck = await prisma.deck.findFirst({
        where: {
          id: deckId,
          kind: 'DECK',
          format: { in: allowedFormats },
          sharedWithTeam: true,
        },
        select: {
          id: true,
          name: true,
          colors: true,
          userId: true,
          deckCards: {
            where: { isSideboard: false },
            select: { quantity: true },
          },
        },
      });

      // If found, verify user is in the same team as the deck owner
      if (teamDeck) {
        const isTeammate = await prisma.teamMember.findFirst({
          where: {
            userId,
            team: {
              members: {
                some: {
                  userId: teamDeck.userId,
                },
              },
            },
          },
        });

        if (isTeammate) {
          deck = teamDeck;
        }
      }
    }

    if (!deck) throw new Error('INVALID_DECK');

    // Validate deck has at least 60 cards (excluding sideboard)
    const mainDeckCount = deck.deckCards.reduce((sum, c) => sum + c.quantity, 0);
    if (mainDeckCount < 60) {
      throw new Error('INVALID_DECK_SIZE');
    }

    // Create or update game state
    if (room.gameState) {
      // Update existing game state
      const updateData = playerNumber === 1
        ? {
            player1DeckId: deckId,
            ...(trackingSessionId !== undefined && { player1TrackingSessionId: trackingSessionId }),
          }
        : {
            player2DeckId: deckId,
            ...(trackingSessionId !== undefined && { player2TrackingSessionId: trackingSessionId }),
          };

      await prisma.duelGameState.update({
        where: { roomId },
        data: updateData,
      });
    } else {
      // Create initial game state (first player selecting deck)
      const emptyState: PlayerState = {
        deck: [],
        hand: [],
        board: [],
        inkZone: [],
        discard: [],
        lore: 0,
        scryState: null,
      };

      await prisma.duelGameState.create({
        data: {
          roomId,
          player1State: emptyState as any,
          player2State: emptyState as any,
          player1DeckId: playerNumber === 1 ? deckId : deckId, // Will be updated
          player2DeckId: playerNumber === 2 ? deckId : deckId, // Will be updated
          currentTurn: 1,
          activePlayer: 1,
          phase: 'starting',
          ...(playerNumber === 1 && trackingSessionId !== undefined && { player1TrackingSessionId: trackingSessionId }),
          ...(playerNumber === 2 && trackingSessionId !== undefined && { player2TrackingSessionId: trackingSessionId }),
        },
      });
    }

    // Emit deck selected
    DuelSocketService.emitDeckSelected(roomId, userId, playerNumber, deck);

    // Record action in history
    await this.recordAction(roomId, userId, 0, DuelActionType.SELECT_DECK, {
      deckId: deck.id,
      deckName: deck.name,
      colors: deck.colors,
    });

    return { playerNumber, deckInfo: deck };
  }

  /**
   * Mark player as ready and start game if both ready
   */
  static async setPlayerReady(roomId: string, userId: string): Promise<boolean> {
    const room = await prisma.duelRoom.findUnique({
      where: { id: roomId },
      include: { gameState: true },
    });

    if (!room) throw new Error('ROOM_NOT_FOUND');
    if (!room.gameState) throw new Error('GAME_STATE_NOT_FOUND');

    const playerNumber = room.hostId === userId ? 1 : room.guestId === userId ? 2 : null;
    if (!playerNumber) throw new Error('NOT_A_PLAYER');

    // Check if player has selected a deck
    const gameState = room.gameState;
    if (playerNumber === 1 && !gameState.player1DeckId) {
      throw new Error('DECK_NOT_SELECTED');
    }
    if (playerNumber === 2 && !gameState.player2DeckId) {
      throw new Error('DECK_NOT_SELECTED');
    }

    // Mark player as ready
    const updateData = playerNumber === 1 ? { player1Ready: true } : { player2Ready: true };
    const updatedGameState = await prisma.duelGameState.update({
      where: { roomId },
      data: updateData,
    });

    DuelSocketService.emitPlayerReady(roomId, userId, playerNumber);

    // Check if both players are ready
    const bothReady = playerNumber === 1
      ? updatedGameState.player1Ready && gameState.player2Ready
      : gameState.player1Ready && updatedGameState.player2Ready;

    if (bothReady) {
      // Both ready, go to TOSS phase (host will decide who goes first)
      await prisma.duelRoom.update({
        where: { id: roomId },
        data: { status: DuelRoomStatus.TOSS },
      });
      // Clear previous deck IDs (no longer needed once game starts)
      await prisma.duelGameState.update({
        where: { roomId },
        data: {
          previousPlayer1DeckId: null,
          previousPlayer2DeckId: null,
        },
      });
      DuelSocketService.emitRoomStatusChanged(roomId, DuelRoomStatus.TOSS);
      return true;
    }

    return false;
  }

  /**
   * Cancel player ready status
   */
  static async cancelPlayerReady(roomId: string, userId: string): Promise<void> {
    const room = await prisma.duelRoom.findUnique({
      where: { id: roomId },
      include: { gameState: true },
    });

    if (!room) throw new Error('ROOM_NOT_FOUND');
    if (!room.gameState) throw new Error('GAME_STATE_NOT_FOUND');
    if (room.status !== DuelRoomStatus.DECK_SELECTION) throw new Error('CANNOT_CANCEL_READY');

    const playerNumber = room.hostId === userId ? 1 : room.guestId === userId ? 2 : null;
    if (!playerNumber) throw new Error('NOT_A_PLAYER');

    // Check if player is actually ready
    const isReady = playerNumber === 1 ? room.gameState.player1Ready : room.gameState.player2Ready;
    if (!isReady) throw new Error('NOT_READY');

    // Mark player as not ready
    const updateData = playerNumber === 1 ? { player1Ready: false } : { player2Ready: false };
    await prisma.duelGameState.update({
      where: { roomId },
      data: updateData,
    });

    DuelSocketService.emitPlayerUnready(roomId, userId, playerNumber);
  }

  /**
   * Go back to deck selection from TOSS phase (host only)
   */
  static async backToDeckSelection(roomId: string, userId: string): Promise<void> {
    const room = await prisma.duelRoom.findUnique({
      where: { id: roomId },
      include: { gameState: true },
    });

    if (!room) throw new Error('ROOM_NOT_FOUND');
    if (!room.gameState) throw new Error('GAME_STATE_NOT_FOUND');
    if (room.status !== DuelRoomStatus.TOSS) throw new Error('NOT_IN_TOSS_PHASE');
    if (room.hostId !== userId) throw new Error('ONLY_HOST_CAN_GO_BACK');

    // Reset both players' ready status
    await prisma.duelGameState.update({
      where: { roomId },
      data: {
        player1Ready: false,
        player2Ready: false,
      },
    });

    // Revert to DECK_SELECTION status
    await prisma.duelRoom.update({
      where: { id: roomId },
      data: { status: DuelRoomStatus.DECK_SELECTION },
    });

    // Emit events
    DuelSocketService.emitPlayerUnready(roomId, room.hostId, 1);
    DuelSocketService.emitPlayerUnready(roomId, room.guestId!, 2);
    DuelSocketService.emitRoomStatusChanged(roomId, DuelRoomStatus.DECK_SELECTION);
  }

  /**
   * Process the TOSS decision by the host
   */
  static async processToss(
    roomId: string,
    userId: string,
    decision: { method: 'random' | 'manual'; firstPlayer?: 1 | 2 }
  ): Promise<{ firstPlayer: 1 | 2 }> {
    const room = await prisma.duelRoom.findUnique({
      where: { id: roomId },
      include: { gameState: true },
    });

    if (!room) throw new Error('ROOM_NOT_FOUND');
    if (!room.gameState) throw new Error('GAME_STATE_NOT_FOUND');
    if (room.status !== DuelRoomStatus.TOSS) throw new Error('INVALID_ROOM_STATUS');

    // Only the host can make the toss decision
    if (room.hostId !== userId) throw new Error('ONLY_HOST_CAN_TOSS');

    let firstPlayer: 1 | 2;

    if (decision.method === 'random') {
      // Random 50/50 coin flip
      firstPlayer = Math.random() < 0.5 ? 1 : 2;
    } else {
      // Manual selection by host
      if (!decision.firstPlayer || ![1, 2].includes(decision.firstPlayer)) {
        throw new Error('FIRST_PLAYER_REQUIRED');
      }
      firstPlayer = decision.firstPlayer;
    }

    // Save toss result in game state
    await prisma.duelGameState.update({
      where: { roomId },
      data: {
        tossMethod: decision.method,
        firstPlayer,
        tossCompletedAt: new Date(),
      },
    });

    // Emit toss result to all players
    DuelSocketService.emitTossResult(roomId, {
      method: decision.method,
      firstPlayer,
    });

    // Wait 2 seconds for players to see the toss result before initializing the game
    await new Promise((resolve) => setTimeout(resolve, 2000));

    // Initialize the game with the correct first player
    await this.initializeGame(roomId, firstPlayer);

    return { firstPlayer };
  }

  /**
   * Initialize the game with shuffled decks
   * @param firstPlayer - Which player goes first (1 or 2), defaults to 1
   */
  static async initializeGame(roomId: string, firstPlayer: 1 | 2 = 1): Promise<void> {
    const room = await prisma.duelRoom.findUnique({
      where: { id: roomId },
      include: { gameState: true },
    });

    if (!room || !room.gameState) throw new Error('GAME_STATE_NOT_FOUND');

    if (!room.gameState.player1DeckId || !room.gameState.player2DeckId) {
      throw new Error('DECK_NOT_FOUND');
    }

    // Load both decks with cards
    const [deck1, deck2] = await Promise.all([
      this.loadDeckWithCards(room.gameState.player1DeckId),
      this.loadDeckWithCards(room.gameState.player2DeckId),
    ]);

    // Create card instances and shuffle
    const player1Deck = shuffleArray(this.createCardInstances(deck1));
    const player2Deck = shuffleArray(this.createCardInstances(deck2));

    const player1State: PlayerState = {
      deck: player1Deck,
      hand: [],
      board: [],
      inkZone: [],
      discard: [],
      lore: 0,
      scryState: null,
    };

    const player2State: PlayerState = {
      deck: player2Deck,
      hand: [],
      board: [],
      inkZone: [],
      discard: [],
      lore: 0,
      scryState: null,
    };

    // Update game state - reset ready flags for mulligan phase and set active player
    await prisma.duelGameState.update({
      where: { roomId },
      data: {
        player1State: player1State as any,
        player2State: player2State as any,
        phase: 'starting',
        player1Ready: false,
        player2Ready: false,
        activePlayer: firstPlayer,
      },
    });

    // Update room status
    await prisma.duelRoom.update({
      where: { id: roomId },
      data: {
        status: DuelRoomStatus.STARTING_HANDS,
        startedAt: new Date(),
      },
    });

    // Emit room status changed (fallback for multi-instance sync)
    DuelSocketService.emitRoomStatusChanged(roomId, DuelRoomStatus.STARTING_HANDS);

    // Emit game started to players
    DuelSocketService.emitGameStarted(roomId, {
      phase: 'starting',
      currentTurn: 1,
      activePlayer: firstPlayer,
    });

    // Record action
    await this.recordAction(roomId, room.hostId, 1, DuelActionType.READY, {});
  }

  /**
   * Load deck with all card data including all translations for localization
   */
  private static async loadDeckWithCards(deckId: string) {
    return prisma.deck.findUnique({
      where: { id: deckId },
      include: {
        deckCards: {
          where: { isSideboard: false },
          include: {
            card: {
              include: {
                translations: true, // Load all translations for localized images
              },
            },
          },
        },
      },
    });
  }

  /**
   * Create card instances from deck cards
   */
  private static createCardInstances(deck: any): CardInGame[] {
    const instances: CardInGame[] = [];

    for (const deckCard of deck.deckCards) {
      const translations = deckCard.card.translations || [];
      // Find English translation as default, or first available
      const enTranslation = translations.find((t: any) => t.language === 'en');
      const defaultTranslation = enTranslation || translations[0];

      // Build imageUrls and cardNames mappings for all available languages
      const imageUrls: Record<string, string> = {};
      const cardNames: Record<string, string> = {};
      for (const t of translations) {
        if (t.imageUrl) {
          imageUrls[t.language] = t.imageUrl;
        }
        if (t.fullName) {
          cardNames[t.language] = t.fullName;
        }
      }

      for (let i = 0; i < deckCard.quantity; i++) {
        instances.push({
          instanceId: randomUUID(),
          cardId: deckCard.card.id,
          deckCardId: deckCard.id,
          card: {
            id: deckCard.card.id,
            globalId: deckCard.card.globalId,
            type: deckCard.card.type,
            cost: deckCard.card.cost,
            inkwell: deckCard.card.inkwell,
            colors: deckCard.card.colors,
            imageUrl: defaultTranslation?.imageUrl || deckCard.card.imageUrl,
            imageUrls, // All localized image URLs
            name: defaultTranslation?.name || 'Unknown',
            fullName: defaultTranslation?.fullName || defaultTranslation?.name || 'Unknown',
            cardNames, // All localized card names
            lore: deckCard.card.lore,
            strength: deckCard.card.strength,
            willpower: deckCard.card.willpower,
          },
          isSeen: false,
          isSeenBottom: false,
          isTapped: false,
          markers: [],
        });
      }
    }

    return instances;
  }

  /**
   * Remove location markers from all board cards when a Location is removed from board
   */
  private static removeLocationMarkersFromBoard(
    state: { board: CardInGame[] },
    locationInstanceId: string
  ): void {
    for (const boardCard of state.board) {
      if (boardCard.markers) {
        boardCard.markers = boardCard.markers.filter(
          (m) => !(m.type === 'location' && m.locationInstanceId === locationInstanceId)
        );
      }
    }
  }

  // ============================================
  // STARTING HAND & MULLIGAN
  // ============================================

  /**
   * Draw starting hand (7 cards)
   */
  static async drawStartingHand(
    roomId: string,
    userId: string,
    mode: 'classic' | 'manual',
    selectedCardIds?: string[]
  ): Promise<CardInGame[]> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    if (state.hand.length > 0) {
      throw new Error('HAND_ALREADY_DRAWN');
    }

    let drawnCards: CardInGame[];

    if (mode === 'classic') {
      // Draw 7 random cards from deck
      drawnCards = state.deck.slice(0, 7);
      state.deck = state.deck.slice(7);
    } else if (mode === 'manual' && selectedCardIds) {
      // Manual selection of 7 specific cards
      drawnCards = [];
      for (const instanceId of selectedCardIds) {
        const index = state.deck.findIndex((c) => c.instanceId === instanceId);
        if (index !== -1) {
          drawnCards.push(state.deck[index]);
          state.deck.splice(index, 1);
        }
      }
      if (drawnCards.length !== 7) {
        throw new Error('MUST_SELECT_7_CARDS');
      }
      // Shuffle remaining deck
      state.deck = shuffleArray(state.deck);
    } else {
      throw new Error('INVALID_MODE');
    }

    state.hand = drawnCards;

    await this.savePlayerState(roomId, playerNumber, gameState);

    // Record action
    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.DRAW_STARTING_HAND, {
      mode,
      count: 7,
    });

    // RE-FETCH fresh state to check other player's hand (prevents race condition)
    const freshDbState = await prisma.duelGameState.findUnique({
      where: { roomId },
    });
    if (!freshDbState) throw new Error('GAME_STATE_NOT_FOUND');

    // Cast to proper types (same as getGameStateForPlayer)
    const freshGameState: DuelGameStateData = {
      player1State: freshDbState.player1State as unknown as PlayerState,
      player2State: freshDbState.player2State as unknown as PlayerState,
      currentTurn: freshDbState.currentTurn,
      activePlayer: freshDbState.activePlayer as 1 | 2,
      phase: freshDbState.phase as 'starting' | 'mulligan' | 'playing',
      victoryClaimBy: freshDbState.victoryClaimBy as 1 | 2 | null,
      drawClaimBy: freshDbState.drawClaimBy as 1 | 2 | null,
      activeActionCard: (freshDbState as any).activeActionCard as ActiveActionCard | null,
    };

    // Check with fresh data if both players have drawn, move to mulligan
    const otherState = this.getPlayerState(freshGameState, playerNumber === 1 ? 2 : 1);
    if (otherState.hand.length > 0) {
      await prisma.duelGameState.update({
        where: { roomId },
        data: { phase: 'mulligan' },
      });
      await prisma.duelRoom.update({
        where: { id: roomId },
        data: { status: DuelRoomStatus.MULLIGAN },
      });
    }

    // Emit state to all players
    await this.emitStateToAllPlayers(roomId);

    return drawnCards;
  }

  /**
   * Process mulligan decision
   */
  static async processMulligan(
    roomId: string,
    userId: string,
    decision: MulliganDecision
  ): Promise<CardInGame[]> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    if (decision.type === 'keep_all') {
      // Keep current hand, do nothing
    } else if (decision.type === 'mulligan_all') {
      // Put all cards back and draw 7 new
      state.deck = shuffleArray([...state.deck, ...state.hand]);
      state.hand = state.deck.slice(0, 7);
      state.deck = state.deck.slice(7);
    } else if (decision.type === 'mulligan_partial' && decision.cardInstanceIds) {
      // Put selected cards at bottom, draw same number
      const cardsToReturn: CardInGame[] = [];
      for (const instanceId of decision.cardInstanceIds) {
        const index = state.hand.findIndex((c) => c.instanceId === instanceId);
        if (index !== -1) {
          cardsToReturn.push(state.hand[index]);
          state.hand.splice(index, 1);
        }
      }
      // Put at bottom of deck
      state.deck = [...state.deck, ...cardsToReturn];
      // Draw same number from top
      const newCards = state.deck.slice(0, cardsToReturn.length);
      state.deck = state.deck.slice(cardsToReturn.length);
      state.hand = [...state.hand, ...newCards];
    }

    await this.savePlayerState(roomId, playerNumber, gameState);

    // Record action
    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.MULLIGAN, {
      type: decision.type,
      count: decision.cardInstanceIds?.length || 0,
    });

    // Emit state to all players
    await this.emitStateToAllPlayers(roomId);

    return state.hand;
  }

  /**
   * Finish mulligan phase for a player
   * Game only starts when both players have finished
   * @param mulliganCount - Number of cards the player chose to mulligan (optional, for spectator display)
   */
  static async finishMulligan(roomId: string, userId: string, mulliganCount?: number): Promise<{ bothReady: boolean }> {
    const room = await prisma.duelRoom.findUnique({
      where: { id: roomId },
      include: { gameState: true },
    });

    if (!room) throw new Error('ROOM_NOT_FOUND');
    if (!room.gameState) throw new Error('GAME_NOT_STARTED');

    // Determine player number
    const playerNumber = room.hostId === userId ? 1 : room.guestId === userId ? 2 : null;
    if (!playerNumber) throw new Error('NOT_A_PLAYER');

    // Mark this player as ready
    const updateData = playerNumber === 1
      ? { player1Ready: true }
      : { player2Ready: true };

    const updatedGameState = await prisma.duelGameState.update({
      where: { roomId },
      data: updateData,
    });

    // Emit that this player is ready for mulligan (with mulligan count for spectators)
    DuelSocketService.emitPlayerReady(roomId, userId, playerNumber, mulliganCount);

    // Check if both players are ready
    const bothReady = updatedGameState.player1Ready && updatedGameState.player2Ready;

    if (bothReady) {
      // Reset ready flags for future use and move to playing phase
      await prisma.duelGameState.update({
        where: { roomId },
        data: {
          phase: 'playing',
          player1Ready: false,
          player2Ready: false,
        },
      });

      await prisma.duelRoom.update({
        where: { id: roomId },
        data: { status: DuelRoomStatus.IN_PROGRESS },
      });

      DuelSocketService.emitRoomStatusChanged(roomId, 'IN_PROGRESS');

      // Emit state to all players
      await this.emitStateToAllPlayers(roomId);
    }

    return { bothReady };
  }

  // ============================================
  // CORE GAME ACTIONS
  // ============================================

  /**
   * Draw a card
   */
  static async drawCard(roomId: string, userId: string): Promise<CardInGame | null> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    if (state.deck.length === 0) {
      return null;
    }

    const drawnCard = state.deck.shift()!;
    drawnCard.isSeen = false;
    drawnCard.isSeenBottom = false;

    // Clear isRevealed on all hand cards when a new card enters (opponent loses track of positions)
    state.hand.forEach(c => c.isRevealed = false);

    state.hand.push(drawnCard);

    await this.savePlayerState(roomId, playerNumber, gameState);

    // Record action
    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.DRAW_CARD, {
      cardName: drawnCard.card.fullName,
      cardImageUrl: drawnCard.card.imageUrl,
      cardImageUrls: drawnCard.card.imageUrls,
    });

    // Emit action for history update
    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.DRAW_CARD,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: {},
      timestamp: new Date(),
    });

    // Emit private action to player
    DuelSocketService.emitPrivateAction(roomId, userId, {
      type: DuelActionType.DRAW_CARD,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: { card: drawnCard },
      timestamp: new Date(),
    });

    // Emit public action (opponent just sees "drew a card")
    DuelSocketService.emitOpponentAction(roomId, userId, {
      type: 'DRAW_CARD',
      playerNumber,
      summary: `Player ${playerNumber} drew a card`,
    });

    // Emit state to all players
    await this.emitStateToAllPlayers(roomId);

    return drawnCard;
  }

  /**
   * Play a card from hand to board
   */
  static async playCard(
    roomId: string,
    userId: string,
    instanceId: string
  ): Promise<{ card: CardInGame; goesToDiscard: boolean }> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    const cardIndex = state.hand.findIndex((c) => c.instanceId === instanceId);
    if (cardIndex === -1) {
      throw new Error('CARD_NOT_IN_HAND');
    }

    const card = state.hand.splice(cardIndex, 1)[0];
    const isAction = card.card.type === CardType.ACTION;

    // Reset revealed flag when leaving hand
    card.isRevealed = false;

    // Clear isRevealed on all remaining hand cards (opponent loses track of positions)
    state.hand.forEach(c => c.isRevealed = false);

    if (isAction) {
      // Actions go to discard after being played
      state.discard.push(card);

      // Set active action card (replaces any existing one)
      gameState.activeActionCard = {
        card,
        ownerPlayerNumber: playerNumber,
        playedAtTurn: gameState.currentTurn,
      };
    } else {
      // Characters, Items, Locations go to board
      card.isTapped = false;

      // If it's a Location card, assign a unique color
      if (card.card.type === CardType.LOCATION) {
        // Get colors already used by locations on the board
        const usedColors = state.board
          .filter((c) => c.card.type === CardType.LOCATION && c.locationColor)
          .map((c) => c.locationColor);

        // Find an available color
        const availableColors = LOCATION_COLORS.filter((c) => !usedColors.includes(c));
        card.locationColor = availableColors.length > 0
          ? availableColors[0]
          : LOCATION_COLORS[Math.floor(Math.random() * LOCATION_COLORS.length)];
      }

      state.board.push(card);
    }

    await this.savePlayerState(roomId, playerNumber, gameState);

    // Record and emit
    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.PLAY_CARD, {
      cardName: card.card.fullName,
      cardImageUrl: card.card.imageUrl,
      cardImageUrls: card.card.imageUrls,
      cardType: card.card.type,
      goesToDiscard: isAction,
    });

    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.PLAY_CARD,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: { card, goesToDiscard: isAction },
      timestamp: new Date(),
    });

    // Emit action card active event for ACTION cards
    if (isAction) {
      DuelSocketService.emitActionCardActive(roomId, card, playerNumber, gameState.currentTurn);
    }

    // Emit state to all players
    await this.emitStateToAllPlayers(roomId);

    return { card, goesToDiscard: isAction };
  }

  /**
   * Ink a card from hand
   */
  static async inkCardFromHand(
    roomId: string,
    userId: string,
    instanceId: string,
    reveal: boolean
  ): Promise<CardInGame> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    const cardIndex = state.hand.findIndex((c) => c.instanceId === instanceId);
    if (cardIndex === -1) {
      throw new Error('CARD_NOT_IN_HAND');
    }

    const card = state.hand.splice(cardIndex, 1)[0];
    card.isTapped = false;
    card.isRevealed = reveal;

    // Clear isRevealed on all remaining hand cards (opponent loses track of positions)
    state.hand.forEach(c => c.isRevealed = false);

    state.inkZone.push(card);

    await this.savePlayerState(roomId, playerNumber, gameState);

    // Record action
    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.INK_CARD_FROM_HAND, {
      cardName: card.card.fullName,
      cardImageUrl: card.card.imageUrl,
      cardImageUrls: card.card.imageUrls,
      revealed: reveal,
    });

    if (reveal) {
      DuelSocketService.emitCardRevealed(roomId, playerNumber, {
        instanceId: card.instanceId,
        cardId: card.cardId,
        name: card.card.fullName,
        imageUrl: card.card.imageUrl,
        imageUrls: card.card.imageUrls,
        cardNames: card.card.cardNames,
        cardType: card.card.type,
      }, 'inked from hand');
    }

    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.INK_CARD_FROM_HAND,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: { revealed: reveal, card: reveal ? card : { instanceId: card.instanceId } },
      timestamp: new Date(),
    });

    // Emit state to all players
    await this.emitStateToAllPlayers(roomId);

    return card;
  }

  /**
   * Ink top card of deck (blind ink)
   */
  static async inkCardFromDeck(roomId: string, userId: string): Promise<void> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    if (state.deck.length === 0) {
      throw new Error('DECK_EMPTY');
    }

    const card = state.deck.shift()!;
    card.isTapped = false;
    card.isRevealed = false;
    state.inkZone.push(card);

    await this.savePlayerState(roomId, playerNumber, gameState);

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.INK_CARD_FROM_DECK, {});

    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.INK_CARD_FROM_DECK,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: {},
      timestamp: new Date(),
    });

    // Emit state to all players
    await this.emitStateToAllPlayers(roomId);
  }

  /**
   * Ink a card from board
   */
  static async inkCardFromBoard(
    roomId: string,
    userId: string,
    instanceId: string
  ): Promise<CardInGame> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    const cardIndex = state.board.findIndex((c) => c.instanceId === instanceId);
    if (cardIndex === -1) {
      throw new Error('CARD_NOT_ON_BOARD');
    }

    const card = state.board.splice(cardIndex, 1)[0];

    // If this is a Location, remove location markers from all cards pointing to it
    if (card.card.type === CardType.LOCATION) {
      this.removeLocationMarkersFromBoard(state, instanceId);
    }

    // Count total cards being inked (main card + stacked cards)
    const stackedCount = card.stackedCards?.length || 0;
    const totalInkedCount = 1 + stackedCount;

    // Move stacked cards to ink as well (they become separate cards)
    if (card.stackedCards && card.stackedCards.length > 0) {
      for (const stackedCard of card.stackedCards) {
        stackedCard.isTapped = false;
        stackedCard.markers = [];
        state.inkZone.push(stackedCard);
      }
      card.stackedCards = [];
    }

    card.isTapped = false;
    card.markers = [];
    state.inkZone.push(card);

    await this.savePlayerState(roomId, playerNumber, gameState);

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.INK_CARD_FROM_BOARD, {
      cardName: card.card.fullName,
      cardImageUrl: card.card.imageUrl,
      cardImageUrls: card.card.imageUrls,
      inkedCount: totalInkedCount,
    });

    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.INK_CARD_FROM_BOARD,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: { card, inkedCount: totalInkedCount },
      timestamp: new Date(),
    });

    // Emit state to all players
    await this.emitStateToAllPlayers(roomId);

    return card;
  }

  /**
   * Tap or untap a card
   */
  static async tapCard(
    roomId: string,
    userId: string,
    instanceId: string,
    tap: boolean
  ): Promise<void> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    // Find card in board or ink zone
    let card = state.board.find((c) => c.instanceId === instanceId);
    const isInkCard = !card;
    if (!card) {
      card = state.inkZone.find((c) => c.instanceId === instanceId);
    }

    if (!card) {
      throw new Error('CARD_NOT_FOUND');
    }

    card.isTapped = tap;

    await this.savePlayerState(roomId, playerNumber, gameState);

    // Record tap/untap actions
    if (!isInkCard) {
      // Board cards - record in history and emit action with card details
      await this.recordAction(roomId, userId, gameState.currentTurn, tap ? DuelActionType.TAP_CARD : DuelActionType.UNTAP_CARD, {
        cardId: card.cardId,
        cardName: card.card.fullName,
        cardImageUrl: card.card.imageUrl,
        cardImageUrls: card.card.imageUrls,
      });

      DuelSocketService.emitActionPerformed(roomId, {
        type: tap ? DuelActionType.TAP_CARD : DuelActionType.UNTAP_CARD,
        playerId: userId,
        playerNumber,
        turn: gameState.currentTurn,
        data: { instanceId, tapped: tap, cardId: card.cardId, cardName: card.card.fullName, cardImageUrl: card.card.imageUrl, cardImageUrls: card.card.imageUrls, from: 'board' },
        timestamp: new Date(),
      });
    } else {
      // Ink cards - emit action for notifications (no history record)
      DuelSocketService.emitActionPerformed(roomId, {
        type: tap ? DuelActionType.TAP_CARD : DuelActionType.UNTAP_CARD,
        playerId: userId,
        playerNumber,
        turn: gameState.currentTurn,
        data: { instanceId, tapped: tap, from: 'ink' },
        timestamp: new Date(),
      });
    }

    // Emit state to all players
    await this.emitStateToAllPlayers(roomId);
  }

  /**
   * Discard a card from hand
   */
  static async discardCard(
    roomId: string,
    userId: string,
    instanceId: string
  ): Promise<CardInGame> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    const cardIndex = state.hand.findIndex((c) => c.instanceId === instanceId);
    if (cardIndex === -1) {
      throw new Error('CARD_NOT_IN_HAND');
    }

    const card = state.hand.splice(cardIndex, 1)[0];
    // Reset revealed flag when leaving hand
    card.isRevealed = false;

    // Clear isRevealed on all remaining hand cards (opponent loses track of positions)
    state.hand.forEach(c => c.isRevealed = false);

    state.discard.push(card);

    await this.savePlayerState(roomId, playerNumber, gameState);

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.DISCARD_CARD, {
      cardName: card.card.fullName,
      cardImageUrl: card.card.imageUrl,
      cardImageUrls: card.card.imageUrls,
    });

    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.DISCARD_CARD,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: { card },
      timestamp: new Date(),
    });

    // Emit state to all players
    await this.emitStateToAllPlayers(roomId);

    return card;
  }

  /**
   * Move card from hand to deck
   */
  static async moveFromHandToDeck(
    roomId: string,
    userId: string,
    instanceId: string,
    position: 'top' | 'bottom' | 'shuffle'
  ): Promise<CardInGame> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    const cardIndex = state.hand.findIndex((c) => c.instanceId === instanceId);
    if (cardIndex === -1) {
      throw new Error('CARD_NOT_IN_HAND');
    }

    const card = state.hand.splice(cardIndex, 1)[0];
    // Save the revealed state before resetting
    const wasRevealed = card.isRevealed;
    // Reset revealed flag when leaving hand
    card.isRevealed = false;

    // Clear isRevealed on all remaining hand cards (opponent loses track of positions)
    state.hand.forEach(c => c.isRevealed = false);

    if (position === 'top') {
      card.isSeen = true;
      card.isSeenBottom = false;
      state.deck.unshift(card);
    } else if (position === 'bottom') {
      card.isSeen = false;
      card.isSeenBottom = true;
      state.deck.push(card);
    } else {
      card.isSeen = false;
      card.isSeenBottom = false;
      state.deck.push(card);
      // Reset all seen flags when shuffling
      state.deck = shuffleArray(state.deck.map((c) => ({ ...c, isSeen: false, isSeenBottom: false })));
    }

    await this.savePlayerState(roomId, playerNumber, gameState);

    // Only include card details in history if the card was revealed
    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.MOVE_FROM_HAND_TO_DECK, {
      cardName: wasRevealed ? card.card.fullName : undefined,
      cardImageUrl: wasRevealed ? card.card.imageUrl : undefined,
      cardImageUrls: wasRevealed ? card.card.imageUrls : undefined,
      position,
    });

    // Include wasRevealed in the action data for frontend to know if card was revealed
    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.MOVE_FROM_HAND_TO_DECK,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: { card: wasRevealed ? card : { ...card, card: undefined }, position, wasRevealed },
      timestamp: new Date(),
    });

    // Emit state to all players
    await this.emitStateToAllPlayers(roomId);

    return card;
  }

  /**
   * Move card from board to discard
   */
  static async moveToDiscard(
    roomId: string,
    userId: string,
    instanceId: string
  ): Promise<CardInGame> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    const cardIndex = state.board.findIndex((c) => c.instanceId === instanceId);
    if (cardIndex === -1) {
      throw new Error('CARD_NOT_ON_BOARD');
    }

    const card = state.board.splice(cardIndex, 1)[0];

    // If this is a Location, remove location markers from all cards pointing to it
    if (card.card.type === CardType.LOCATION) {
      this.removeLocationMarkersFromBoard(state, instanceId);
    }

    // Move stacked cards to discard as well (they become separate cards)
    if (card.stackedCards && card.stackedCards.length > 0) {
      for (const stackedCard of card.stackedCards) {
        stackedCard.isTapped = false;
        stackedCard.markers = [];
        state.discard.push(stackedCard);
      }
      card.stackedCards = [];
    }

    card.markers = [];
    card.isTapped = false;
    state.discard.push(card);

    await this.savePlayerState(roomId, playerNumber, gameState);

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.MOVE_TO_DISCARD, {
      cardName: card.card.fullName,
      cardImageUrl: card.card.imageUrl,
      cardImageUrls: card.card.imageUrls,
    });

    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.MOVE_TO_DISCARD,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: { card },
      timestamp: new Date(),
    });

    // Emit state to all players
    await this.emitStateToAllPlayers(roomId);

    return card;
  }

  /**
   * Return card from board to hand
   */
  static async returnToHand(
    roomId: string,
    userId: string,
    instanceId: string
  ): Promise<CardInGame> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    const cardIndex = state.board.findIndex((c) => c.instanceId === instanceId);
    if (cardIndex === -1) {
      throw new Error('CARD_NOT_ON_BOARD');
    }

    const card = state.board.splice(cardIndex, 1)[0];

    // If this is a Location, remove location markers from all cards pointing to it
    if (card.card.type === CardType.LOCATION) {
      this.removeLocationMarkersFromBoard(state, instanceId);
    }

    // Clear isRevealed on all hand cards when a new card enters (opponent loses track of positions)
    state.hand.forEach(c => c.isRevealed = false);

    // Move stacked cards to hand as well (they become separate cards)
    if (card.stackedCards && card.stackedCards.length > 0) {
      for (const stackedCard of card.stackedCards) {
        stackedCard.isTapped = false;
        stackedCard.markers = [];
        state.hand.push(stackedCard);
      }
      card.stackedCards = [];
    }

    card.markers = [];
    card.isTapped = false;
    state.hand.push(card);

    await this.savePlayerState(roomId, playerNumber, gameState);

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.MOVE_TO_HAND, {
      cardName: card.card.fullName,
      cardImageUrl: card.card.imageUrl,
      cardImageUrls: card.card.imageUrls,
    });

    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.MOVE_TO_HAND,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: { card },
      timestamp: new Date(),
    });

    // Emit state to all players
    await this.emitStateToAllPlayers(roomId);

    return card;
  }

  /**
   * Move card from board to deck
   */
  static async moveToDeck(
    roomId: string,
    userId: string,
    instanceId: string,
    position: 'top' | 'bottom' | 'shuffle'
  ): Promise<CardInGame> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    const cardIndex = state.board.findIndex((c) => c.instanceId === instanceId);
    if (cardIndex === -1) {
      throw new Error('CARD_NOT_ON_BOARD');
    }

    const card = state.board.splice(cardIndex, 1)[0];

    // If this is a Location, remove location markers from all cards pointing to it
    if (card.card.type === CardType.LOCATION) {
      this.removeLocationMarkersFromBoard(state, instanceId);
    }

    // Move stacked cards to deck as well (they become separate cards)
    if (card.stackedCards && card.stackedCards.length > 0) {
      for (const stackedCard of card.stackedCards) {
        stackedCard.isTapped = false;
        stackedCard.markers = [];
        stackedCard.isRevealed = false;
        if (position === 'top') {
          stackedCard.isSeen = true;
          stackedCard.isSeenBottom = false;
          state.deck.unshift(stackedCard);
        } else if (position === 'bottom') {
          stackedCard.isSeen = false;
          stackedCard.isSeenBottom = true;
          state.deck.push(stackedCard);
        } else {
          stackedCard.isSeen = false;
          stackedCard.isSeenBottom = false;
          state.deck.push(stackedCard);
        }
      }
      card.stackedCards = [];
    }

    card.markers = [];
    card.isTapped = false;

    if (position === 'top') {
      card.isSeen = true;
      card.isSeenBottom = false;
      state.deck.unshift(card);
    } else if (position === 'bottom') {
      card.isSeen = false;
      card.isSeenBottom = true;
      state.deck.push(card);
    } else {
      // shuffle - insert at random position then shuffle
      card.isSeen = false;
      card.isSeenBottom = false;
      state.deck.push(card);
      // Reset all seen flags when shuffling
      state.deck = shuffleArray(state.deck.map((c) => ({ ...c, isSeen: false, isSeenBottom: false })));
    }

    await this.savePlayerState(roomId, playerNumber, gameState);

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.MOVE_TO_DECK, {
      cardName: card.card.fullName,
      cardImageUrl: card.card.imageUrl,
      cardImageUrls: card.card.imageUrls,
      position,
    });

    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.MOVE_TO_DECK,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: { card, position },
      timestamp: new Date(),
    });

    // Emit state to all players
    await this.emitStateToAllPlayers(roomId);

    return card;
  }

  /**
   * Move card from hand to board
   */
  static async moveToBoard(
    roomId: string,
    userId: string,
    instanceId: string
  ): Promise<CardInGame> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    const cardIndex = state.hand.findIndex((c) => c.instanceId === instanceId);
    if (cardIndex === -1) {
      throw new Error('CARD_NOT_IN_HAND');
    }

    const card = state.hand.splice(cardIndex, 1)[0];
    card.isTapped = false;
    card.markers = card.markers || [];
    state.board.push(card);

    await this.savePlayerState(roomId, playerNumber, gameState);

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.MOVE_TO_BOARD, {
      cardName: card.card.fullName,
      cardImageUrl: card.card.imageUrl,
      cardImageUrls: card.card.imageUrls,
    });

    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.MOVE_TO_BOARD,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: { card },
      timestamp: new Date(),
    });

    // Emit state to all players
    await this.emitStateToAllPlayers(roomId);

    return card;
  }

  // ============================================
  // MOVE FROM DISCARD
  // ============================================

  /**
   * Move card from discard to hand
   */
  static async moveFromDiscardToHand(
    roomId: string,
    userId: string,
    instanceId: string
  ): Promise<CardInGame> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    console.log('moveFromDiscardToHand - instanceId:', instanceId);
    console.log('moveFromDiscardToHand - discard instanceIds:', state.discard.map(c => c.instanceId));

    const cardIndex = state.discard.findIndex((c) => c.instanceId === instanceId);
    if (cardIndex === -1) {
      throw new Error('CARD_NOT_IN_DISCARD');
    }

    const card = state.discard.splice(cardIndex, 1)[0];

    // Clear isRevealed on all hand cards when a new card enters (opponent loses track of positions)
    state.hand.forEach(c => c.isRevealed = false);

    state.hand.push(card);

    await this.savePlayerState(roomId, playerNumber, gameState);

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.MOVE_FROM_DISCARD_TO_HAND, {
      cardName: card.card.fullName,
      cardImageUrl: card.card.imageUrl,
      cardImageUrls: card.card.imageUrls,
    });

    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.MOVE_FROM_DISCARD_TO_HAND,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: { card },
      timestamp: new Date(),
    });

    // Emit state to all players
    await this.emitStateToAllPlayers(roomId);

    return card;
  }

  /**
   * Move card from discard to ink zone
   */
  static async moveFromDiscardToInk(
    roomId: string,
    userId: string,
    instanceId: string
  ): Promise<CardInGame> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    const cardIndex = state.discard.findIndex((c) => c.instanceId === instanceId);
    if (cardIndex === -1) {
      throw new Error('CARD_NOT_IN_DISCARD');
    }

    const card = state.discard.splice(cardIndex, 1)[0];
    card.isTapped = false;
    card.isRevealed = true;
    state.inkZone.push(card);

    await this.savePlayerState(roomId, playerNumber, gameState);

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.MOVE_FROM_DISCARD_TO_INK, {
      cardName: card.card.fullName,
      cardImageUrl: card.card.imageUrl,
      cardImageUrls: card.card.imageUrls,
    });

    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.MOVE_FROM_DISCARD_TO_INK,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: { card },
      timestamp: new Date(),
    });

    // Emit state to all players
    await this.emitStateToAllPlayers(roomId);

    return card;
  }

  /**
   * Move card from discard to deck
   */
  static async moveFromDiscardToDeck(
    roomId: string,
    userId: string,
    instanceId: string,
    position: 'top' | 'bottom' | 'shuffle'
  ): Promise<CardInGame> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    const cardIndex = state.discard.findIndex((c) => c.instanceId === instanceId);
    if (cardIndex === -1) {
      throw new Error('CARD_NOT_IN_DISCARD');
    }

    const card = state.discard.splice(cardIndex, 1)[0];

    if (position === 'top') {
      card.isSeen = true;
      card.isSeenBottom = false;
      state.deck.unshift(card);
    } else if (position === 'bottom') {
      card.isSeen = false;
      card.isSeenBottom = true;
      state.deck.push(card);
    } else {
      card.isSeen = false;
      card.isSeenBottom = false;
      state.deck.push(card);
      // Reset all seen flags when shuffling
      state.deck = shuffleArray(state.deck.map((c) => ({ ...c, isSeen: false, isSeenBottom: false })));
    }

    await this.savePlayerState(roomId, playerNumber, gameState);

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.MOVE_FROM_DISCARD_TO_DECK, {
      cardName: card.card.fullName,
      cardImageUrl: card.card.imageUrl,
      cardImageUrls: card.card.imageUrls,
      position,
    });

    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.MOVE_FROM_DISCARD_TO_DECK,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: { card, position },
      timestamp: new Date(),
    });

    // Emit state to all players
    await this.emitStateToAllPlayers(roomId);

    return card;
  }

  /**
   * Move card from discard to board
   */
  static async moveFromDiscardToBoard(
    roomId: string,
    userId: string,
    instanceId: string
  ): Promise<{ card: CardInGame; goesToDiscard: boolean }> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    const cardIndex = state.discard.findIndex((c) => c.instanceId === instanceId);
    if (cardIndex === -1) {
      throw new Error('CARD_NOT_IN_DISCARD');
    }

    const card = state.discard.splice(cardIndex, 1)[0];
    card.isTapped = false;
    card.markers = [];

    // ACTION cards stay in discard (they were already there), others go to board
    const goesToDiscard = card.card.type === CardType.ACTION;
    if (goesToDiscard) {
      // Put it back in discard (ACTION cards can't go to board)
      state.discard.push(card);

      // Set active action card (replaces any existing one)
      gameState.activeActionCard = {
        card,
        ownerPlayerNumber: playerNumber,
        playedAtTurn: gameState.currentTurn,
      };
    } else {
      state.board.push(card);
    }

    await this.savePlayerState(roomId, playerNumber, gameState);

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.MOVE_FROM_DISCARD_TO_BOARD, {
      cardName: card.card.fullName,
      cardImageUrl: card.card.imageUrl,
      cardImageUrls: card.card.imageUrls,
      goesToDiscard,
    });

    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.MOVE_FROM_DISCARD_TO_BOARD,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: { card, goesToDiscard },
      timestamp: new Date(),
    });

    // Emit state to all players
    await this.emitStateToAllPlayers(roomId);

    return { card, goesToDiscard };
  }

  // ============================================
  // MOVE FROM INK
  // ============================================

  /**
   * Move card from ink to hand
   */
  static async moveFromInkToHand(
    roomId: string,
    userId: string,
    instanceId: string
  ): Promise<CardInGame> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    const cardIndex = state.inkZone.findIndex((c) => c.instanceId === instanceId);
    if (cardIndex === -1) {
      throw new Error('CARD_NOT_IN_INK');
    }

    const card = state.inkZone.splice(cardIndex, 1)[0];
    card.isTapped = false;
    card.isRevealed = false;

    // Clear isRevealed on all hand cards when a new card enters (opponent loses track of positions)
    state.hand.forEach(c => c.isRevealed = false);

    state.hand.push(card);

    await this.savePlayerState(roomId, playerNumber, gameState);

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.MOVE_FROM_INK_TO_HAND, {
      cardName: card.card.fullName,
      cardImageUrl: card.card.imageUrl,
      cardImageUrls: card.card.imageUrls,
    });

    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.MOVE_FROM_INK_TO_HAND,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: { card },
      timestamp: new Date(),
    });

    // Emit state to all players
    await this.emitStateToAllPlayers(roomId);

    return card;
  }

  /**
   * Move card from ink to discard
   */
  static async moveFromInkToDiscard(
    roomId: string,
    userId: string,
    instanceId: string
  ): Promise<CardInGame> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    const cardIndex = state.inkZone.findIndex((c) => c.instanceId === instanceId);
    if (cardIndex === -1) {
      throw new Error('CARD_NOT_IN_INK');
    }

    const card = state.inkZone.splice(cardIndex, 1)[0];
    card.isTapped = false;
    card.isRevealed = false;
    state.discard.push(card);

    await this.savePlayerState(roomId, playerNumber, gameState);

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.MOVE_FROM_INK_TO_DISCARD, {
      cardName: card.card.fullName,
      cardImageUrl: card.card.imageUrl,
      cardImageUrls: card.card.imageUrls,
    });

    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.MOVE_FROM_INK_TO_DISCARD,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: { card },
      timestamp: new Date(),
    });

    // Emit state to all players
    await this.emitStateToAllPlayers(roomId);

    return card;
  }

  /**
   * Move card from ink to board
   */
  static async moveFromInkToBoard(
    roomId: string,
    userId: string,
    instanceId: string
  ): Promise<{ card: CardInGame; goesToDiscard: boolean }> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    const cardIndex = state.inkZone.findIndex((c) => c.instanceId === instanceId);
    if (cardIndex === -1) {
      throw new Error('CARD_NOT_IN_INK');
    }

    const card = state.inkZone.splice(cardIndex, 1)[0];
    card.isTapped = false;
    card.isRevealed = false;
    card.markers = [];

    // ACTION cards go directly to discard, others go to board
    const goesToDiscard = card.card.type === CardType.ACTION;
    if (goesToDiscard) {
      state.discard.push(card);

      // Set active action card (replaces any existing one)
      gameState.activeActionCard = {
        card,
        ownerPlayerNumber: playerNumber,
        playedAtTurn: gameState.currentTurn,
      };
    } else {
      state.board.push(card);
    }

    await this.savePlayerState(roomId, playerNumber, gameState);

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.MOVE_FROM_INK_TO_BOARD, {
      cardName: card.card.fullName,
      cardImageUrl: card.card.imageUrl,
      cardImageUrls: card.card.imageUrls,
      goesToDiscard,
    });

    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.MOVE_FROM_INK_TO_BOARD,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: { card, goesToDiscard },
      timestamp: new Date(),
    });

    // Emit state to all players
    await this.emitStateToAllPlayers(roomId);

    return { card, goesToDiscard };
  }

  /**
   * Move card from ink to deck
   */
  static async moveFromInkToDeck(
    roomId: string,
    userId: string,
    instanceId: string,
    position: 'top' | 'bottom' | 'shuffle'
  ): Promise<CardInGame> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    const cardIndex = state.inkZone.findIndex((c) => c.instanceId === instanceId);
    if (cardIndex === -1) {
      throw new Error('CARD_NOT_IN_INK');
    }

    const card = state.inkZone.splice(cardIndex, 1)[0];
    card.isTapped = false;
    card.isRevealed = false;

    if (position === 'top') {
      card.isSeen = true;
      card.isSeenBottom = false;
      state.deck.unshift(card);
    } else if (position === 'bottom') {
      card.isSeen = false;
      card.isSeenBottom = true;
      state.deck.push(card);
    } else {
      card.isSeen = false;
      card.isSeenBottom = false;
      state.deck.push(card);
      // Reset all seen flags when shuffling
      state.deck = shuffleArray(state.deck.map((c) => ({ ...c, isSeen: false, isSeenBottom: false })));
    }

    await this.savePlayerState(roomId, playerNumber, gameState);

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.MOVE_FROM_INK_TO_DECK, {
      cardName: card.card.fullName,
      cardImageUrl: card.card.imageUrl,
      cardImageUrls: card.card.imageUrls,
      position,
    });

    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.MOVE_FROM_INK_TO_DECK,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: { card, position },
      timestamp: new Date(),
    });

    // Emit state to all players
    await this.emitStateToAllPlayers(roomId);

    return card;
  }

  // ============================================
  // MARKERS
  // ============================================

  /**
   * Add marker to a card
   */
  static async addMarker(
    roomId: string,
    userId: string,
    instanceId: string,
    marker: Omit<CardMarker, 'id'>
  ): Promise<CardMarker> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    const card = state.board.find((c) => c.instanceId === instanceId);
    if (!card) {
      throw new Error('CARD_NOT_ON_BOARD');
    }

    const newMarker: CardMarker = {
      id: randomUUID(),
      ...marker,
    };

    if (!card.markers) card.markers = [];
    card.markers.push(newMarker);

    await this.savePlayerState(roomId, playerNumber, gameState);

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.ADD_MARKER, {
      cardId: card.cardId,
      cardName: card.card.fullName,
      cardImageUrl: card.card.imageUrl,
      cardImageUrls: card.card.imageUrls,
      marker: newMarker,
    });

    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.ADD_MARKER,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: { instanceId, marker: newMarker, cardId: card.cardId, cardName: card.card.fullName, cardImageUrl: card.card.imageUrl, cardImageUrls: card.card.imageUrls },
      timestamp: new Date(),
    });

    // Emit state to all players
    await this.emitStateToAllPlayers(roomId);

    return newMarker;
  }

  /**
   * Remove marker from a card
   */
  static async removeMarker(
    roomId: string,
    userId: string,
    instanceId: string,
    markerId: string
  ): Promise<void> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    const card = state.board.find((c) => c.instanceId === instanceId);
    if (!card) {
      throw new Error('CARD_NOT_ON_BOARD');
    }

    if (!card.markers) {
      throw new Error('NO_MARKERS');
    }

    const markerIndex = card.markers.findIndex((m) => m.id === markerId);
    if (markerIndex === -1) {
      throw new Error('MARKER_NOT_FOUND');
    }

    card.markers.splice(markerIndex, 1);

    await this.savePlayerState(roomId, playerNumber, gameState);

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.REMOVE_MARKER, {
      cardId: card.cardId,
      cardName: card.card.fullName,
      cardImageUrl: card.card.imageUrl,
      cardImageUrls: card.card.imageUrls,
      markerId,
    });

    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.REMOVE_MARKER,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: { instanceId, markerId, cardId: card.cardId, cardName: card.card.fullName, cardImageUrl: card.card.imageUrl, cardImageUrls: card.card.imageUrls },
      timestamp: new Date(),
    });

    // Emit state to all players
    await this.emitStateToAllPlayers(roomId);
  }

  /**
   * Modify total damage on a card (replaces all damage markers with a single new value)
   * This is used when editing damage via the marker modal
   */
  static async modifyDamage(
    roomId: string,
    userId: string,
    instanceId: string,
    newDamageValue: number
  ): Promise<void> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    const card = state.board.find((c) => c.instanceId === instanceId);
    if (!card) {
      throw new Error('CARD_NOT_ON_BOARD');
    }

    // Calculate current total damage
    const currentDamage = card.markers?.filter(m => m.type === 'damage').reduce((sum, m) => sum + (typeof m.value === 'number' ? m.value : 0), 0) || 0;

    // Calculate the delta (can be positive or negative)
    const delta = newDamageValue - currentDamage;

    // If no change, do nothing
    if (delta === 0) {
      return;
    }

    // Remove all damage markers
    if (card.markers) {
      card.markers = card.markers.filter(m => m.type !== 'damage');
    } else {
      card.markers = [];
    }

    // Add new damage marker if value > 0
    if (newDamageValue > 0) {
      card.markers.push({
        id: randomUUID(),
        type: 'damage',
        value: newDamageValue,
      });
    }

    await this.savePlayerState(roomId, playerNumber, gameState);

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.MODIFY_DAMAGE, {
      cardId: card.cardId,
      cardName: card.card.fullName,
      cardImageUrl: card.card.imageUrl,
      cardImageUrls: card.card.imageUrls,
      delta,
      newValue: newDamageValue,
    });

    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.MODIFY_DAMAGE,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: {
        instanceId,
        cardId: card.cardId,
        cardName: card.card.fullName,
        cardImageUrl: card.card.imageUrl,
        cardImageUrls: card.card.imageUrls,
        delta,
        newValue: newDamageValue,
      },
      timestamp: new Date(),
    });

    // Emit state to all players
    await this.emitStateToAllPlayers(roomId);
  }

  // ============================================
  // LOCATION (MOVE CHARACTER TO LOCATION)
  // ============================================

  /**
   * Move a character to a location
   */
  static async moveToLocation(
    roomId: string,
    userId: string,
    cardInstanceId: string,
    locationInstanceId: string
  ): Promise<void> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    // Find the character card on board
    const card = state.board.find((c) => c.instanceId === cardInstanceId);
    if (!card) {
      throw new Error('CARD_NOT_ON_BOARD');
    }

    // Check that it's a character
    if (card.card.type !== CardType.CHARACTER) {
      throw new Error('CARD_IS_NOT_CHARACTER');
    }

    // Find the location card on board
    const locationCard = state.board.find((c) => c.instanceId === locationInstanceId);
    if (!locationCard) {
      throw new Error('LOCATION_NOT_ON_BOARD');
    }

    // Check that it's a location
    if (locationCard.card.type !== CardType.LOCATION) {
      throw new Error('TARGET_IS_NOT_LOCATION');
    }

    // Remove any existing location marker
    if (!card.markers) card.markers = [];
    card.markers = card.markers.filter((m) => m.type !== 'location');

    // Add new location marker with the location's color
    const newMarker: CardMarker = {
      id: randomUUID(),
      type: 'location',
      value: locationCard.locationColor || '#888888',
      locationInstanceId: locationInstanceId,
    };
    card.markers.push(newMarker);

    await this.savePlayerState(roomId, playerNumber, gameState);

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.MOVE_TO_LOCATION, {
      cardId: card.card.id,
      cardName: card.card.fullName,
      cardImageUrl: card.card.imageUrl,
      cardImageUrls: card.card.imageUrls,
      locationCardId: locationCard.card.id,
      locationName: locationCard.card.fullName,
      locationImageUrl: locationCard.card.imageUrl,
      locationImageUrls: locationCard.card.imageUrls,
      locationColor: locationCard.locationColor,
    });

    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.MOVE_TO_LOCATION,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: {
        cardInstanceId,
        locationInstanceId,
        cardId: card.card.id,
        cardName: card.card.fullName,
        cardImageUrl: card.card.imageUrl,
        cardImageUrls: card.card.imageUrls,
        locationCardId: locationCard.card.id,
        locationName: locationCard.card.fullName,
        locationImageUrl: locationCard.card.imageUrl,
        locationImageUrls: locationCard.card.imageUrls,
        locationColor: locationCard.locationColor,
      },
      timestamp: new Date(),
    });

    // Emit state to all players
    await this.emitStateToAllPlayers(roomId);
  }

  /**
   * Leave a location (remove location marker)
   */
  static async leaveLocation(
    roomId: string,
    userId: string,
    cardInstanceId: string
  ): Promise<void> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    // Find the character card on board
    const card = state.board.find((c) => c.instanceId === cardInstanceId);
    if (!card) {
      throw new Error('CARD_NOT_ON_BOARD');
    }

    // Check that the card has a location marker
    const locationMarker = card.markers?.find((m) => m.type === 'location');
    if (!locationMarker) {
      throw new Error('CARD_NOT_AT_LOCATION');
    }

    // Find the location for logging
    const locationCard = state.board.find(
      (c) => c.instanceId === locationMarker.locationInstanceId
    );

    // Remove the location marker
    card.markers = card.markers!.filter((m) => m.type !== 'location');

    await this.savePlayerState(roomId, playerNumber, gameState);

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.LEAVE_LOCATION, {
      cardId: card.card.id,
      cardName: card.card.fullName,
      cardImageUrl: card.card.imageUrl,
      cardImageUrls: card.card.imageUrls,
      locationCardId: locationCard?.card.id,
      locationName: locationCard?.card.fullName || 'unknown',
      locationImageUrl: locationCard?.card.imageUrl,
      locationImageUrls: locationCard?.card.imageUrls,
    });

    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.LEAVE_LOCATION,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: {
        cardInstanceId,
        cardId: card.card.id,
        cardName: card.card.fullName,
        cardImageUrl: card.card.imageUrl,
        cardImageUrls: card.card.imageUrls,
        locationCardId: locationCard?.card.id,
        locationName: locationCard?.card.fullName || 'unknown',
        locationImageUrl: locationCard?.card.imageUrl,
        locationImageUrls: locationCard?.card.imageUrls,
      },
      timestamp: new Date(),
    });

    // Emit state to all players
    await this.emitStateToAllPlayers(roomId);
  }

  // ============================================
  // SCRY (LOOK AT TOP X)
  // ============================================

  /**
   * Start scry (look at top X cards)
   */
  static async startScry(
    roomId: string,
    userId: string,
    count: number
  ): Promise<CardInGame[]> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    // If a scry is already active, cancel it first (cards stay on top of deck)
    if (state.scryState?.isActive) {
      // If the previous scry was revealed, hide it for spectators
      if (state.scryState.revealed) {
        DuelSocketService.emitScryHidden(roomId, userId, playerNumber);
      }
      // Clear the previous scry state
      state.scryState = null;
    }

    const viewedCards = state.deck.slice(0, count);

    state.scryState = {
      isActive: true,
      count,
      revealed: false,
      viewedCards,
      toHand: [],
      toTop: [],
      toBottom: [],
      toInk: [],
      toDiscard: [],
    };

    await this.savePlayerState(roomId, playerNumber, gameState);

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.SCRY_START, {
      count,
    });

    // Emit action to all players (for notifications - including the scrying player)
    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.SCRY_START,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: { count },
      timestamp: new Date(),
    });

    // Private action - only player sees the cards
    DuelSocketService.emitPrivateAction(roomId, userId, {
      type: DuelActionType.SCRY_START,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: { cards: viewedCards },
      timestamp: new Date(),
    });

    // Public action
    DuelSocketService.emitOpponentAction(roomId, userId, {
      type: 'SCRY_START',
      playerNumber,
      summary: `Player ${playerNumber} is looking at top ${count} cards`,
      scryCount: count,
    });

    // Emit state to all players (scry state is private, handled by getVisibleState)
    await this.emitStateToAllPlayers(roomId);

    return viewedCards;
  }

  /**
   * Complete scry with destinations
   */
  static async completeScry(
    roomId: string,
    userId: string,
    destinations: ScryDestinations
  ): Promise<void> {
    // Get room to check spectatorCanSeeHands
    const room = await prisma.duelRoom.findUnique({
      where: { id: roomId },
      select: { spectatorCanSeeHands: true },
    });
    const spectatorCanSeeHands = room?.spectatorCanSeeHands ?? false;

    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    if (!state.scryState?.isActive) {
      throw new Error('NO_ACTIVE_SCRY');
    }

    const scry = state.scryState;
    const allCardIds = [
      ...destinations.toHand.map(d => d.instanceId),
      ...destinations.toTop.map(d => d.instanceId),
      ...destinations.toBottom.map(d => d.instanceId),
      ...destinations.toInk.map(d => d.instanceId),
      ...destinations.toDiscard.map(d => d.instanceId),
    ];

    // Verify all viewed cards are accounted for
    if (allCardIds.length !== scry.viewedCards.length) {
      throw new Error('INVALID_SCRY_DESTINATIONS');
    }

    // Remove cards from deck (they're at the top)
    state.deck = state.deck.slice(scry.viewedCards.length);

    // Track cards to reveal to opponent (separate by destination for different contexts)
    const cardsToRevealToHand: CardInGame[] = [];
    const cardsToRevealToInk: CardInGame[] = [];

    // Clear isRevealed on all hand cards when new cards enter from scry (opponent loses track of positions)
    if (destinations.toHand.length > 0) {
      state.hand.forEach(c => c.isRevealed = false);
    }

    // Process destinations
    for (const dest of destinations.toHand) {
      const card = scry.viewedCards.find((c) => c.instanceId === dest.instanceId);
      if (card) {
        if (dest.revealed) {
          card.isRevealed = true;
          cardsToRevealToHand.push(card);
        }
        state.hand.push(card);
      }
    }

    // Top of deck (in order)
    const toTopReversed = [...destinations.toTop].reverse();
    for (const dest of toTopReversed) {
      const card = scry.viewedCards.find((c) => c.instanceId === dest.instanceId);
      if (card) {
        card.isSeen = true;
        state.deck.unshift(card);
      }
    }

    // Bottom of deck
    for (const dest of destinations.toBottom) {
      const card = scry.viewedCards.find((c) => c.instanceId === dest.instanceId);
      if (card) {
        card.isSeenBottom = true;
        state.deck.push(card);
      }
    }

    // Ink (revealed by default, unless explicitly hidden)
    for (const dest of destinations.toInk) {
      const card = scry.viewedCards.find((c) => c.instanceId === dest.instanceId);
      if (card) {
        card.isTapped = false;
        // Ink cards are revealed by default (dest.revealed === true or undefined)
        // Only hide if explicitly set to false
        if (dest.revealed !== false) {
          card.isRevealed = true;
          cardsToRevealToInk.push(card);
        }
        state.inkZone.push(card);
      }
    }

    // Discard
    for (const dest of destinations.toDiscard) {
      const card = scry.viewedCards.find((c) => c.instanceId === dest.instanceId);
      if (card) state.discard.push(card);
    }

    // If scry was revealed, notify spectators that it's ending
    const wasRevealed = scry.revealed;

    // Shuffle deck if requested
    if ((destinations.shuffledCount && destinations.shuffledCount > 0) || destinations.remainingCardsAction === 'shuffle') {
      state.deck = shuffleArray(state.deck.map((c) => ({ ...c, isSeen: false, isSeenBottom: false })));
    }

    // Clear scry state
    state.scryState = null;

    await this.savePlayerState(roomId, playerNumber, gameState);

    // Calculate actual toTop count (excluding shuffled cards)
    const shuffledCount = destinations.shuffledCount || 0;
    const actualToTopCount = destinations.toTop.length - shuffledCount;

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.SCRY_COMPLETE, {
      toHand: destinations.toHand.length,
      toTop: actualToTopCount,
      toBottom: destinations.toBottom.length,
      toInk: destinations.toInk.length,
      toDiscard: destinations.toDiscard.length,
      shuffled: shuffledCount,
    });

    DuelSocketService.emitOpponentAction(roomId, userId, {
      type: 'SCRY_COMPLETE',
      playerNumber,
      summary: `Player ${playerNumber} finished looking at cards`,
      toHand: destinations.toHand.length,
      toTop: actualToTopCount,
      toBottom: destinations.toBottom.length,
      toInk: destinations.toInk.length,
      toDiscard: destinations.toDiscard.length,
      shuffled: shuffledCount,
    });

    // Hide scry for opponent/spectators
    if (wasRevealed) {
      // Scry was manually revealed - hide from opponent and spectators
      DuelSocketService.emitScryHidden(roomId, userId, playerNumber);
    } else if (spectatorCanSeeHands) {
      // Scry wasn't revealed but spectators could see it - hide from spectators only
      DuelSocketService.emitScryHiddenToSpectators(roomId, playerNumber);
    }

    // Emit card revealed events for cards that were revealed to hand (no floating card)
    for (const card of cardsToRevealToHand) {
      DuelSocketService.emitCardRevealed(roomId, playerNumber, {
        instanceId: card.instanceId,
        cardId: card.cardId,
        name: card.card.fullName,
        imageUrl: card.card.imageUrl,
        imageUrls: card.card.imageUrls,
        cardNames: card.card.cardNames,
        cardType: card.card.type,
      }, 'scry-to-hand');
    }

    // Emit card revealed events for cards that were revealed to ink (no floating card, ink notification)
    for (const card of cardsToRevealToInk) {
      DuelSocketService.emitCardRevealed(roomId, playerNumber, {
        instanceId: card.instanceId,
        cardId: card.cardId,
        name: card.card.fullName,
        imageUrl: card.card.imageUrl,
        imageUrls: card.card.imageUrls,
        cardNames: card.card.cardNames,
        cardType: card.card.type,
      }, 'scry-to-ink');
    }

    // Emit state to all players
    await this.emitStateToAllPlayers(roomId);
  }

  /**
   * Dig deeper - add one more card to the active scry
   */
  static async digDeeperScry(
    roomId: string,
    userId: string
  ): Promise<{ card: CardInGame | null; newCount: number }> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    if (!state.scryState?.isActive) {
      throw new Error('NO_ACTIVE_SCRY');
    }

    // Calculate how many cards are already in the scry (across all zones)
    const currentScryCardCount =
      state.scryState.viewedCards.length +
      state.scryState.toHand.length +
      state.scryState.toTop.length +
      state.scryState.toBottom.length +
      state.scryState.toInk.length +
      state.scryState.toDiscard.length;

    // Check if there are more cards in the deck to dig
    if (state.deck.length <= currentScryCardCount) {
      return { card: null, newCount: state.scryState.count };
    }

    // Get the next card from the deck (at position currentScryCardCount)
    const newCard = state.deck[currentScryCardCount];
    state.scryState.viewedCards.push(newCard);
    state.scryState.count += 1;

    await this.savePlayerState(roomId, playerNumber, gameState);

    // Record the action in history
    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.SCRY_DIG_DEEPER, {
      newCount: state.scryState.count,
    });

    // If scry is revealed, sync the new card to spectators/opponent
    if (state.scryState.revealed) {
      DuelSocketService.emitRevealedScryState(roomId, userId, playerNumber, state.scryState);
    }

    // Notify opponent about the dig deeper action
    DuelSocketService.emitOpponentAction(roomId, userId, {
      type: 'SCRY_DIG_DEEPER',
      playerNumber,
      summary: `dug deeper (now ${state.scryState.count} cards)`,
      scryCount: state.scryState.count,
    });

    // Emit action performed for notifications
    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.SCRY_DIG_DEEPER,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: { newCount: state.scryState.count },
      timestamp: new Date(),
    });

    return { card: newCard, newCount: state.scryState.count };
  }

  /**
   * Cancel scry - cards stay on top of deck in the same order
   */
  static async cancelScry(roomId: string, userId: string): Promise<void> {
    // Get room to check spectatorCanSeeHands
    const room = await prisma.duelRoom.findUnique({
      where: { id: roomId },
      select: { spectatorCanSeeHands: true },
    });
    const spectatorCanSeeHands = room?.spectatorCanSeeHands ?? false;

    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    if (!state.scryState?.isActive) {
      // No active scry, nothing to cancel
      return;
    }

    // Check if scry was revealed before clearing
    const wasRevealed = state.scryState.revealed;

    // Simply clear the scry state - cards remain at top of deck unchanged
    state.scryState = null;

    await this.savePlayerState(roomId, playerNumber, gameState);

    // Hide scry for opponent/spectators
    if (wasRevealed) {
      // Scry was manually revealed - hide from opponent and spectators
      DuelSocketService.emitScryHidden(roomId, userId, playerNumber);
    } else if (spectatorCanSeeHands) {
      // Scry wasn't revealed but spectators could see it - hide from spectators only
      DuelSocketService.emitScryHiddenToSpectators(roomId, playerNumber);
    }

    // Emit state to all players
    await this.emitStateToAllPlayers(roomId);
  }

  /**
   * Reveal a specific card from an active scry to opponent/spectators
   */
  static async revealScryCard(
    roomId: string,
    userId: string,
    cardInstanceId: string
  ): Promise<void> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    if (!state.scryState?.isActive) {
      throw new Error('NO_ACTIVE_SCRY');
    }

    // Find the card in all scry zones
    const allScryCards = [
      ...state.scryState.viewedCards,
      ...state.scryState.toHand,
      ...state.scryState.toTop,
      ...state.scryState.toBottom,
      ...state.scryState.toInk,
      ...state.scryState.toDiscard,
    ];

    const card = allScryCards.find((c) => c.instanceId === cardInstanceId);
    if (!card) {
      throw new Error('CARD_NOT_IN_SCRY');
    }

    // Emit card revealed event
    DuelSocketService.emitCardRevealed(roomId, playerNumber, {
      instanceId: card.instanceId,
      cardId: card.cardId,
      name: card.card.fullName,
      imageUrl: card.card.imageUrl,
      imageUrls: card.card.imageUrls,
      cardNames: card.card.cardNames,
      cardType: card.card.type,
    }, 'scry');
  }

  /**
   * Reveal the entire scry to opponent and spectators
   */
  static async revealScry(
    roomId: string,
    userId: string,
    localScryState?: ScryState
  ): Promise<void> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    if (!state.scryState?.isActive) {
      throw new Error('NO_ACTIVE_SCRY');
    }

    state.scryState.revealed = true;
    await this.savePlayerState(roomId, playerNumber, gameState);

    // Use local scry state if provided (has current card positions), otherwise use backend state
    const scryStateToEmit = localScryState
      ? { ...localScryState, revealed: true }
      : state.scryState;

    // Emit scry state to opponent and spectators
    DuelSocketService.emitRevealedScryState(roomId, userId, playerNumber, scryStateToEmit);
  }

  /**
   * Hide the scry from opponent and spectators
   */
  static async hideScry(
    roomId: string,
    userId: string
  ): Promise<void> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    if (!state.scryState?.isActive) {
      throw new Error('NO_ACTIVE_SCRY');
    }

    state.scryState.revealed = false;
    await this.savePlayerState(roomId, playerNumber, gameState);

    // Emit scry hidden event
    DuelSocketService.emitScryHidden(roomId, userId, playerNumber);
  }

  /**
   * Sync scry state for revealed mode (called on card moves to update spectators)
   */
  static async syncRevealedScryState(
    roomId: string,
    userId: string,
    scryState: ScryState
  ): Promise<void> {
    // Get room to check spectatorCanSeeHands
    const room = await prisma.duelRoom.findUnique({
      where: { id: roomId },
      include: { gameState: true },
    });

    if (!room) throw new Error('ROOM_NOT_FOUND');
    if (!room.gameState) throw new Error('GAME_STATE_NOT_FOUND');

    const playerNumber = room.hostId === userId ? 1 : room.guestId === userId ? 2 : null;
    if (!playerNumber) throw new Error('NOT_A_PLAYER');

    const gameState = {
      player1State: room.gameState.player1State as unknown as PlayerState,
      player2State: room.gameState.player2State as unknown as PlayerState,
    };
    const state = this.getPlayerState(gameState as DuelGameStateData, playerNumber);

    if (!state.scryState?.isActive) {
      throw new Error('NO_ACTIVE_SCRY');
    }

    // If scry is revealed, emit to opponent and spectators
    if (state.scryState.revealed) {
      DuelSocketService.emitRevealedScryState(roomId, userId, playerNumber, scryState);
    }
    // If spectatorCanSeeHands is true (but scry not revealed), emit only to spectators
    else if (room.spectatorCanSeeHands) {
      DuelSocketService.emitScryStateToSpectators(roomId, playerNumber, scryState);
    }
  }

  /**
   * Reveal top card of deck
   */
  static async revealTopCard(roomId: string, userId: string): Promise<CardInGame | null> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    if (state.deck.length === 0) {
      return null;
    }

    const card = state.deck[0];
    card.isSeen = true;

    await this.savePlayerState(roomId, playerNumber, gameState);

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.REVEAL_TOP_CARD, {
      cardName: card.card.fullName,
      cardImageUrl: card.card.imageUrl,
      cardImageUrls: card.card.imageUrls,
    });

    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.REVEAL_TOP_CARD,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      timestamp: new Date(),
      data: {
        cardId: card.cardId,
        cardName: card.card.fullName,
        cardNames: card.card.cardNames,
        cardImageUrl: card.card.imageUrl,
        cardImageUrls: card.card.imageUrls,
      },
    });

    DuelSocketService.emitCardRevealed(roomId, playerNumber, {
      instanceId: card.instanceId,
      cardId: card.cardId,
      name: card.card.fullName,
      imageUrl: card.card.imageUrl,
      imageUrls: card.card.imageUrls,
      cardNames: card.card.cardNames,
      cardType: card.card.type,
    }, 'revealed from deck');

    // Emit state to all players
    await this.emitStateToAllPlayers(roomId);

    return card;
  }

  /**
   * Reveal a card from hand to opponent
   */
  static async revealHandCard(roomId: string, userId: string, instanceId: string): Promise<CardInGame | null> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    const handIndex = state.hand.findIndex(c => c.instanceId === instanceId);
    if (handIndex === -1) {
      throw new Error('Card not found in hand');
    }

    const card = state.hand[handIndex];

    // Mark the card as revealed so it stays visible to opponent while in hand
    card.isRevealed = true;

    await this.savePlayerState(roomId, playerNumber, gameState);

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.REVEAL_HAND_CARD, {
      cardName: card.card.fullName,
      cardImageUrl: card.card.imageUrl,
      cardImageUrls: card.card.imageUrls,
    });

    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.REVEAL_HAND_CARD,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      timestamp: new Date(),
      data: {
        cardId: card.cardId,
        cardName: card.card.fullName,
        cardNames: card.card.cardNames,
        cardImageUrl: card.card.imageUrl,
        cardImageUrls: card.card.imageUrls,
      },
    });

    DuelSocketService.emitCardRevealed(roomId, playerNumber, {
      instanceId: card.instanceId,
      cardId: card.cardId,
      name: card.card.fullName,
      imageUrl: card.card.imageUrl,
      imageUrls: card.card.imageUrls,
      cardNames: card.card.cardNames,
      cardType: card.card.type,
    }, 'revealed from hand', handIndex);

    await this.emitStateToAllPlayers(roomId);

    return card;
  }

  /**
   * Reveal entire hand to opponent
   */
  static async revealFullHand(roomId: string, userId: string): Promise<void> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    if (state.hand.length === 0) {
      throw new Error('Hand is empty');
    }

    // Mark all cards as revealed
    for (const card of state.hand) {
      card.isRevealed = true;
    }

    await this.savePlayerState(roomId, playerNumber, gameState);

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.REVEAL_FULL_HAND, {
      cardCount: state.hand.length,
    });

    // Emit full hand revealed event with card details
    DuelSocketService.emitFullHandRevealed(
      roomId,
      playerNumber,
      state.hand.map(card => ({
        instanceId: card.instanceId,
        cardId: card.cardId,
        name: card.card.fullName,
        imageUrl: card.card.imageUrl,
        imageUrls: card.card.imageUrls,
        cardNames: card.card.cardNames,
        cardType: card.card.type,
      }))
    );

    await this.emitStateToAllPlayers(roomId);
  }

  /**
   * Choose cards from opponent's hand (by index, face down)
   */
  static async chooseOpponentHandCards(
    roomId: string,
    userId: string,
    cardIndices: number[]
  ): Promise<void> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const opponentNumber = playerNumber === 1 ? 2 : 1;
    const opponentState = this.getPlayerState(gameState, opponentNumber);

    // Validate indices
    const validIndices = cardIndices.filter(i => i >= 0 && i < opponentState.hand.length);
    if (validIndices.length === 0) {
      throw new Error('No valid card indices provided');
    }

    // Get the instanceIds of chosen cards for tracking
    const chosenCardInstanceIds = validIndices.map(i => opponentState.hand[i].instanceId);

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.CHOOSE_OPPONENT_HAND_CARDS, {
      cardIndices: validIndices,
      cardInstanceIds: chosenCardInstanceIds,
      count: validIndices.length,
    });

    DuelSocketService.emitHandCardsChosen(roomId, playerNumber, opponentNumber, validIndices, chosenCardInstanceIds);
  }

  /**
   * Choose cards from opponent's board (by instanceId)
   */
  static async chooseOpponentBoardCards(
    roomId: string,
    userId: string,
    cardInstanceIds: string[]
  ): Promise<void> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const opponentNumber = playerNumber === 1 ? 2 : 1;
    const opponentState = this.getPlayerState(gameState, opponentNumber);

    // Validate instanceIds and get card info
    const targetedCards = cardInstanceIds
      .map(id => opponentState.board.find(c => c.instanceId === id))
      .filter((c): c is NonNullable<typeof c> => c !== undefined);

    if (targetedCards.length === 0) {
      throw new Error('No valid card instance IDs provided');
    }

    const validInstanceIds = targetedCards.map(c => c.instanceId);

    // Build card names for history
    const cardNames = targetedCards.map(c => c.card.fullName).join(', ');
    const firstCard = targetedCards[0];

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.CHOOSE_OPPONENT_BOARD_CARDS, {
      cardInstanceIds: validInstanceIds,
      count: validInstanceIds.length,
      cardId: firstCard.cardId,
      cardName: cardNames,
      cardImageUrl: firstCard.card.imageUrl,
      cardImageUrls: firstCard.card.imageUrls,
    });

    // Emit for real-time history update
    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.CHOOSE_OPPONENT_BOARD_CARDS,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: {
        cardInstanceIds: validInstanceIds,
        count: validInstanceIds.length,
        cardId: firstCard.cardId,
        cardName: cardNames,
        cardImageUrl: firstCard.card.imageUrl,
        cardImageUrls: firstCard.card.imageUrls,
      },
      timestamp: new Date(),
    });

    DuelSocketService.emitBoardCardsChosen(roomId, playerNumber, opponentNumber, validInstanceIds);
  }

  /**
   * Choose cards from own board (by instanceId) - for self-targeting
   */
  static async chooseOwnBoardCards(
    roomId: string,
    userId: string,
    cardInstanceIds: string[]
  ): Promise<void> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const myState = this.getPlayerState(gameState, playerNumber);

    // Validate instanceIds and get card info
    const targetedCards = cardInstanceIds
      .map(id => myState.board.find(c => c.instanceId === id))
      .filter((c): c is NonNullable<typeof c> => c !== undefined);

    if (targetedCards.length === 0) {
      throw new Error('No valid card instance IDs provided');
    }

    const validInstanceIds = targetedCards.map(c => c.instanceId);

    // Build card names for history
    const cardNames = targetedCards.map(c => c.card.fullName).join(', ');
    const firstCard = targetedCards[0];

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.CHOOSE_OWN_BOARD_CARDS, {
      cardInstanceIds: validInstanceIds,
      count: validInstanceIds.length,
      cardId: firstCard.cardId,
      cardName: cardNames,
      cardImageUrl: firstCard.card.imageUrl,
      cardImageUrls: firstCard.card.imageUrls,
    });

    // Emit for real-time history update
    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.CHOOSE_OWN_BOARD_CARDS,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: {
        cardInstanceIds: validInstanceIds,
        count: validInstanceIds.length,
        cardId: firstCard.cardId,
        cardName: cardNames,
        cardImageUrl: firstCard.card.imageUrl,
        cardImageUrls: firstCard.card.imageUrls,
      },
      timestamp: new Date(),
    });

    // Emit to show targeting on own board (targetPlayerNumber is same as chooserPlayerNumber)
    DuelSocketService.emitBoardCardsChosen(roomId, playerNumber, playerNumber, validInstanceIds);
  }

  /**
   * Shuffle deck
   */
  static async shuffleDeck(roomId: string, userId: string): Promise<void> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    // Clear seen flags and shuffle
    state.deck = shuffleArray(state.deck.map((c) => ({
      ...c,
      isSeen: false,
      isSeenBottom: false,
    })));

    await this.savePlayerState(roomId, playerNumber, gameState);

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.SHUFFLE_DECK, {});

    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.SHUFFLE_DECK,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: {},
      timestamp: new Date(),
    });

    // Emit state to all players
    await this.emitStateToAllPlayers(roomId);
  }

  /**
   * Start searching the deck (notification only, no state change)
   */
  static async startSearchDeck(roomId: string, userId: string): Promise<void> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.SEARCH_DECK_START, {});

    // Send deck cards to the player so they can browse and pick a card
    DuelSocketService.emitSearchDeckCards(userId, state.deck);

    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.SEARCH_DECK_START,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: {},
      timestamp: new Date(),
    });
  }

  /**
   * Search deck and perform an action on a card
   * @param action - Action to perform: 'hand', 'hand-revealed', 'board', 'ink', 'discard'
   * @param cardId - The instanceId of the card to act upon
   */
  static async searchDeckAction(
    roomId: string,
    userId: string,
    action: 'hand' | 'hand-revealed' | 'board' | 'ink' | 'ink-hidden' | 'discard',
    cardId: string
  ): Promise<{ card: CardInGame }> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    // Find the card in the deck
    const cardIndex = state.deck.findIndex((c) => c.instanceId === cardId);
    if (cardIndex === -1) {
      throw new Error('CARD_NOT_IN_DECK');
    }

    const card = state.deck.splice(cardIndex, 1)[0];

    // Determine the action type and perform the action
    let actionType: DuelActionType;
    let isRevealed = false;

    switch (action) {
      case 'hand':
        // Clear isRevealed on all hand cards when a new card enters
        state.hand.forEach(c => c.isRevealed = false);
        state.hand.push(card);
        actionType = DuelActionType.SEARCH_DECK_TO_HAND;
        break;

      case 'hand-revealed':
        // Clear isRevealed on all hand cards, then mark this one as revealed
        state.hand.forEach(c => c.isRevealed = false);
        card.isRevealed = true;
        state.hand.push(card);
        actionType = DuelActionType.SEARCH_DECK_TO_HAND_REVEALED;
        isRevealed = true;
        break;

      case 'board':
        // ACTION cards cannot go to board, they go to discard
        if (card.card.type === CardType.ACTION) {
          state.discard.push(card);
        } else {
          state.board.push(card);
        }
        actionType = DuelActionType.SEARCH_DECK_TO_BOARD;
        isRevealed = true;
        break;

      case 'ink':
        // Allow inking any card from search deck (no inkwell check)
        state.inkZone.push(card);
        actionType = DuelActionType.SEARCH_DECK_TO_INK;
        isRevealed = true;
        break;

      case 'ink-hidden':
        // Allow inking any card from search deck (no inkwell check)
        state.inkZone.push(card);
        actionType = DuelActionType.SEARCH_DECK_TO_INK_HIDDEN;
        isRevealed = false;
        break;

      case 'discard':
        state.discard.push(card);
        actionType = DuelActionType.SEARCH_DECK_TO_DISCARD;
        isRevealed = true;
        break;

      default:
        throw new Error('INVALID_ACTION');
    }

    // Shuffle the deck after search
    state.deck = shuffleArray(state.deck.map((c) => ({
      ...c,
      isSeen: false,
      isSeenBottom: false,
    })));

    await this.savePlayerState(roomId, playerNumber, gameState);

    // Record the action with card info (only if revealed)
    await this.recordAction(roomId, userId, gameState.currentTurn, actionType, {
      ...(isRevealed ? {
        cardId: card.card.id,
        cardName: card.card.fullName,
        cardNames: card.card.cardNames,
        cardImageUrl: card.card.imageUrl,
        cardImageUrls: card.card.imageUrls,
      } : {}),
    });

    DuelSocketService.emitActionPerformed(roomId, {
      type: actionType,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: {
        ...(isRevealed ? {
          cardId: card.card.id,
          cardName: card.card.fullName,
          cardNames: card.card.cardNames,
          cardImageUrl: card.card.imageUrl,
          cardImageUrls: card.card.imageUrls,
        } : {}),
      },
      timestamp: new Date(),
    });

    // Emit state to all players
    await this.emitStateToAllPlayers(roomId);

    return { card };
  }

  /**
   * Reveal all ink cards to opponent
   */
  static async revealInkCards(roomId: string, userId: string): Promise<void> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    if (state.inkZone.length === 0) {
      throw new Error('Ink zone is empty');
    }

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.REVEAL_INK_CARDS, {
      cardCount: state.inkZone.length,
    });

    // Emit ink cards revealed event with card details
    DuelSocketService.emitInkCardsRevealed(
      roomId,
      playerNumber,
      state.inkZone.map(card => ({
        instanceId: card.instanceId,
        cardId: card.cardId,
        name: card.card?.fullName || card.card?.name || 'Unknown',
        imageUrl: card.card?.imageUrl,
        imageUrls: card.card?.imageUrls,
        isTapped: card.isTapped ?? false,
      }))
    );
  }

  // ============================================
  // TURN & LORE MANAGEMENT
  // ============================================

  /**
   * Dismiss active action card
   * Only the owner of the action card can dismiss it
   */
  static async dismissActionCard(roomId: string, userId: string): Promise<void> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);

    // Check if there is an active action card
    if (!gameState.activeActionCard) {
      throw new Error('NO_ACTIVE_ACTION_CARD');
    }

    // Check if the player is the owner
    if (gameState.activeActionCard.ownerPlayerNumber !== playerNumber) {
      throw new Error('NOT_ACTION_CARD_OWNER');
    }

    // Clear the active action card
    gameState.activeActionCard = null;

    // Save the state
    await prisma.duelGameState.update({
      where: { roomId },
      data: {
        activeActionCard: Prisma.JsonNull,
      },
    });

    // Emit dismiss event
    DuelSocketService.emitActionCardDismissed(roomId, playerNumber);

    // Emit state to all players
    await this.emitStateToAllPlayers(roomId);
  }

  /**
   * Go to next turn
   */
  static async nextTurn(roomId: string, userId: string): Promise<{ turn: number; activePlayer: 1 | 2 }> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);

    const newTurn = gameState.currentTurn + 1;
    const newActivePlayer = gameState.activePlayer === 1 ? 2 : 1;

    // Auto-dismiss action card if owned by the player passing their turn
    if (gameState.activeActionCard && gameState.activeActionCard.ownerPlayerNumber === playerNumber) {
      gameState.activeActionCard = null;
      DuelSocketService.emitActionCardDismissed(roomId, playerNumber);
    }

    // Untap all ink for the next player (who is starting their turn)
    const nextPlayerState = this.getPlayerState(gameState, newActivePlayer);
    nextPlayerState.inkZone.forEach((c) => (c.isTapped = false));

    // Clear isRevealed on all hand cards for both players (revealed cards are only visible during the turn they were revealed)
    gameState.player1State.hand.forEach((c: CardInGame) => (c.isRevealed = false));
    gameState.player2State.hand.forEach((c: CardInGame) => (c.isRevealed = false));

    // Same rule for cards inked face-up: they stay revealed only until the inking player's turn ends.
    gameState.player1State.inkZone.forEach((c: CardInGame) => (c.isRevealed = false));
    gameState.player2State.inkZone.forEach((c: CardInGame) => (c.isRevealed = false));

    await prisma.duelGameState.update({
      where: { roomId },
      data: {
        currentTurn: newTurn,
        activePlayer: newActivePlayer,
        player1State: gameState.player1State as any,
        player2State: gameState.player2State as any,
        activeActionCard: gameState.activeActionCard ? (gameState.activeActionCard as any) : Prisma.JsonNull,
      },
    });

    await this.recordAction(roomId, userId, newTurn, DuelActionType.NEXT_TURN, {});

    DuelSocketService.emitTurnChanged(roomId, newTurn, newActivePlayer as 1 | 2);

    // Emit state to all players
    await this.emitStateToAllPlayers(roomId);

    return { turn: newTurn, activePlayer: newActivePlayer as 1 | 2 };
  }

  /**
   * Update lore counter
   */
  static async updateLore(
    roomId: string,
    userId: string,
    delta: number
  ): Promise<number> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    const newLore = Math.max(0, state.lore + delta);
    state.lore = newLore;

    await this.savePlayerState(roomId, playerNumber, gameState);

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.UPDATE_LORE, {
      delta,
      newLore,
    });

    // Emit action for history update
    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.UPDATE_LORE,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: { delta, newLore },
      timestamp: new Date(),
    });

    DuelSocketService.emitLoreUpdated(roomId, playerNumber, newLore, delta);

    // Emit state to all players
    await this.emitStateToAllPlayers(roomId);

    return newLore;
  }

  // ============================================
  // GAME END
  // ============================================

  /**
   * Surrender the game
   */
  static async surrender(roomId: string, userId: string): Promise<void> {
    const room = await prisma.duelRoom.findUnique({
      where: { id: roomId },
    });

    if (!room) throw new Error('ROOM_NOT_FOUND');

    const playerNumber = room.hostId === userId ? 1 : room.guestId === userId ? 2 : null;
    if (!playerNumber) throw new Error('NOT_A_PLAYER');

    const winnerId = playerNumber === 1 ? room.guestId : room.hostId;

    await this.recordAction(roomId, userId, 0, DuelActionType.SURRENDER, {});

    // Use recordGameResult for multi-game match support
    const { matchComplete, matchWinnerId } = await DuelRoomService.recordGameResult(
      roomId,
      winnerId,
      'surrender'
    );

    // Get updated room state
    const updatedRoom = await prisma.duelRoom.findUnique({ where: { id: roomId } });

    // Emit game result with match score
    DuelSocketService.emitGameResult(
      roomId,
      winnerId,
      'surrender',
      {
        player1Wins: updatedRoom!.player1Wins,
        player2Wins: updatedRoom!.player2Wins,
        draws: updatedRoom!.draws,
      },
      matchComplete,
      matchWinnerId
    );

    // Also emit legacy game completed for backwards compatibility
    if (matchComplete) {
      DuelSocketService.emitGameCompleted(roomId, matchWinnerId, 'surrender');
    }
  }

  /**
   * Declare victory (requires opponent confirmation)
   */
  static async declareVictory(roomId: string, userId: string): Promise<void> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);

    if (gameState.victoryClaimBy) {
      throw new Error('VICTORY_ALREADY_CLAIMED');
    }

    await prisma.duelGameState.update({
      where: { roomId },
      data: { victoryClaimBy: playerNumber },
    });

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.DECLARE_VICTORY, {});

    DuelSocketService.emitVictoryClaimed(roomId, playerNumber);
  }

  /**
   * Confirm or reject victory claim
   */
  static async respondToVictoryClaim(
    roomId: string,
    userId: string,
    confirm: boolean
  ): Promise<void> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);

    if (!gameState.victoryClaimBy) {
      throw new Error('NO_VICTORY_CLAIM');
    }

    // Can't respond to own claim
    if (gameState.victoryClaimBy === playerNumber) {
      throw new Error('CANNOT_RESPOND_TO_OWN_CLAIM');
    }

    if (confirm) {
      const room = await prisma.duelRoom.findUnique({ where: { id: roomId } });
      if (!room) throw new Error('ROOM_NOT_FOUND');

      const winnerId = gameState.victoryClaimBy === 1 ? room.hostId : room.guestId;

      // Reset the victory claim
      await prisma.duelGameState.update({
        where: { roomId },
        data: { victoryClaimBy: null },
      });

      await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.CONFIRM_VICTORY, {});

      // Use recordGameResult for multi-game match support
      const { matchComplete, matchWinnerId } = await DuelRoomService.recordGameResult(
        roomId,
        winnerId,
        'victory_confirmed'
      );

      // Get updated room state
      const updatedRoom = await prisma.duelRoom.findUnique({ where: { id: roomId } });

      // Emit game result with match score
      DuelSocketService.emitGameResult(
        roomId,
        winnerId,
        'victory_confirmed',
        {
          player1Wins: updatedRoom!.player1Wins,
          player2Wins: updatedRoom!.player2Wins,
          draws: updatedRoom!.draws,
        },
        matchComplete,
        matchWinnerId
      );

      // Also emit legacy game completed for backwards compatibility
      if (matchComplete) {
        DuelSocketService.emitGameCompleted(roomId, matchWinnerId, 'victory_confirmed');
      }
    } else {
      await prisma.duelGameState.update({
        where: { roomId },
        data: { victoryClaimBy: null },
      });

      await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.REJECT_VICTORY, {});

      DuelSocketService.emitVictoryResponse(roomId, false);
    }
  }

  /**
   * Declare draw (requires opponent confirmation)
   */
  static async declareDraw(roomId: string, userId: string): Promise<void> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);

    if (gameState.victoryClaimBy) {
      throw new Error('VICTORY_CLAIM_IN_PROGRESS');
    }

    // Check for existing draw claim
    const dbGameState = await prisma.duelGameState.findUnique({ where: { roomId } });
    if (dbGameState?.drawClaimBy) {
      throw new Error('DRAW_ALREADY_CLAIMED');
    }

    await prisma.duelGameState.update({
      where: { roomId },
      data: { drawClaimBy: playerNumber },
    });

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.DECLARE_DRAW, {});

    DuelSocketService.emitDrawClaimed(roomId, playerNumber);
  }

  /**
   * Confirm or reject draw claim
   */
  static async respondToDrawClaim(
    roomId: string,
    userId: string,
    confirm: boolean
  ): Promise<void> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);

    const dbGameState = await prisma.duelGameState.findUnique({ where: { roomId } });
    if (!dbGameState?.drawClaimBy) {
      throw new Error('NO_DRAW_CLAIM');
    }

    // Can't respond to own claim
    if (dbGameState.drawClaimBy === playerNumber) {
      throw new Error('CANNOT_RESPOND_TO_OWN_CLAIM');
    }

    if (confirm) {
      // Reset the draw claim
      await prisma.duelGameState.update({
        where: { roomId },
        data: { drawClaimBy: null },
      });

      await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.CONFIRM_DRAW, {});

      // Use recordGameResult with null winner (draw)
      const { matchComplete, matchWinnerId } = await DuelRoomService.recordGameResult(
        roomId,
        null, // No winner for draw
        'draw'
      );

      // Get updated room state
      const updatedRoom = await prisma.duelRoom.findUnique({ where: { id: roomId } });

      // Emit game result with match score
      DuelSocketService.emitGameResult(
        roomId,
        null,
        'draw',
        {
          player1Wins: updatedRoom!.player1Wins,
          player2Wins: updatedRoom!.player2Wins,
          draws: updatedRoom!.draws,
        },
        matchComplete,
        matchWinnerId
      );

      // Also emit legacy game completed for backwards compatibility
      if (matchComplete) {
        DuelSocketService.emitGameCompleted(roomId, matchWinnerId, 'draw');
      }
    } else {
      await prisma.duelGameState.update({
        where: { roomId },
        data: { drawClaimBy: null },
      });

      await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.REJECT_DRAW, {});

      DuelSocketService.emitDrawResponse(roomId, false);
    }
  }

  // ============================================
  // STATE ACCESS HELPERS
  // ============================================

  /**
   * Get game state for a player
   */
  static async getGameStateForPlayer(
    roomId: string,
    userId: string
  ): Promise<{ gameState: DuelGameStateData; playerNumber: 1 | 2 }> {
    const room = await prisma.duelRoom.findUnique({
      where: { id: roomId },
      include: { gameState: true },
    });

    if (!room) throw new Error('ROOM_NOT_FOUND');
    if (!room.gameState) throw new Error('GAME_STATE_NOT_FOUND');

    const playerNumber = room.hostId === userId ? 1 : room.guestId === userId ? 2 : null;
    if (!playerNumber) throw new Error('NOT_A_PLAYER');

    return {
      gameState: {
        player1State: room.gameState.player1State as unknown as PlayerState,
        player2State: room.gameState.player2State as unknown as PlayerState,
        currentTurn: room.gameState.currentTurn,
        activePlayer: room.gameState.activePlayer as 1 | 2,
        phase: room.gameState.phase as 'starting' | 'mulligan' | 'playing',
        victoryClaimBy: room.gameState.victoryClaimBy as 1 | 2 | null,
        drawClaimBy: room.gameState.drawClaimBy as 1 | 2 | null,
        activeActionCard: (room.gameState as any).activeActionCard as ActiveActionCard | null,
      },
      playerNumber,
    };
  }

  /**
   * Get visible state for a user (filtered based on role)
   */
  static async getVisibleState(
    roomId: string,
    userId: string
  ): Promise<any> {
    const room = await prisma.duelRoom.findUnique({
      where: { id: roomId },
      include: {
        gameState: true,
        spectators: { where: { userId } },
      },
    });

    if (!room || !room.gameState) throw new Error('GAME_STATE_NOT_FOUND');

    const isHost = room.hostId === userId;
    const isGuest = room.guestId === userId;
    // User is spectator if already in spectators list OR if spectators are allowed and user is not a player
    const isSpectator = room.spectators.length > 0 || (room.allowSpectators && !isHost && !isGuest);
    const trainingMode = room.trainingMode;
    const revealedHands = room.revealedHands;

    const gameState = room.gameState;
    const player1State = gameState.player1State as unknown as PlayerState;
    const player2State = gameState.player2State as unknown as PlayerState;

    const activeActionCard = (gameState as any).activeActionCard as ActiveActionCard | null;

    if (isHost) {
      return {
        myState: this.sanitizeMyState(player1State, trainingMode),
        opponentState: this.sanitizeOpponentState(player2State, revealedHands),
        currentTurn: gameState.currentTurn,
        activePlayer: gameState.activePlayer,
        phase: gameState.phase,
        victoryClaimBy: gameState.victoryClaimBy,
        drawClaimBy: gameState.drawClaimBy,
        myPlayerNumber: 1,
        activeActionCard,
      };
    } else if (isGuest) {
      return {
        myState: this.sanitizeMyState(player2State, trainingMode),
        opponentState: this.sanitizeOpponentState(player1State, revealedHands),
        currentTurn: gameState.currentTurn,
        activePlayer: gameState.activePlayer,
        phase: gameState.phase,
        victoryClaimBy: gameState.victoryClaimBy,
        drawClaimBy: gameState.drawClaimBy,
        myPlayerNumber: 2,
        activeActionCard,
      };
    } else if (isSpectator) {
      // Spectators can only see hands if spectatorCanSeeHands is enabled
      // revealedHands is only for players, not spectators
      const canSeeHands = room.spectatorCanSeeHands;
      return {
        // Spectators don't get training mode features (no deck data)
        player1State: canSeeHands ? this.sanitizeMyState(player1State, false) : this.sanitizeOpponentState(player1State),
        player2State: canSeeHands ? this.sanitizeMyState(player2State, false) : this.sanitizeOpponentState(player2State),
        currentTurn: gameState.currentTurn,
        activePlayer: gameState.activePlayer,
        phase: gameState.phase,
        victoryClaimBy: gameState.victoryClaimBy,
        drawClaimBy: gameState.drawClaimBy,
        isSpectator: true,
        activeActionCard,
      };
    }

    throw new Error('NOT_AUTHORIZED');
  }

  /**
   * Sanitize my own state (hide deck contents - deck order is secret)
   * If trainingMode is true, send deck data for probability calculations
   */
  private static sanitizeMyState(state: PlayerState, trainingMode: boolean = false): any {
    return {
      ...state,
      // Training mode: send deck cards for probability calculations
      // Normal mode: hide deck contents - only show count
      deck: trainingMode ? state.deck : state.deck.map(() => ({ hidden: true })),
      deckCount: state.deck.length,
    };
  }

  /**
   * Sanitize opponent state (hide hand and deck details)
   * If revealedHands is true, the opponent's hand is visible (for training mode)
   */
  private static sanitizeOpponentState(state: PlayerState, revealedHands: boolean = false): any {
    // Sanitize stacked cards on board - hide unrevealed cards
    const sanitizeStackedCards = (stackedCards?: CardInGame[]): any[] | undefined => {
      if (!stackedCards || stackedCards.length === 0) return undefined;
      return stackedCards.map((c) => {
        if (c.isRevealed) {
          return c; // Revealed cards are fully visible
        }
        // Hidden stacked cards - only show that a card exists
        return {
          instanceId: c.instanceId,
          hidden: true,
          isRevealed: false,
        };
      });
    };

    return {
      deck: state.deck.map(() => ({ hidden: true })),
      // If revealedHands is true, show opponent's hand cards (for training mode)
      // Otherwise, show only cards that are individually revealed (isRevealed: true)
      hand: revealedHands ? state.hand : state.hand.map((c) => c.isRevealed ? c : { hidden: true }),
      board: state.board.map((c) => ({
        ...c,
        stackedCards: sanitizeStackedCards(c.stackedCards),
      })),
      inkZone: state.inkZone.map((c) => ({
        ...c,
        card: c.isRevealed ? c.card : undefined,
      })),
      discard: state.discard,
      lore: state.lore,
      deckCount: state.deck.length,
      handCount: state.hand.length,
    };
  }

  private static getPlayerState(gameState: DuelGameStateData, playerNumber: 1 | 2): PlayerState {
    return playerNumber === 1 ? gameState.player1State : gameState.player2State;
  }

  private static async savePlayerState(
    roomId: string,
    playerNumber: 1 | 2,
    gameState: DuelGameStateData
  ): Promise<void> {
    const state = this.getPlayerState(gameState, playerNumber);
    await prisma.duelGameState.update({
      where: { roomId },
      data: {
        [`player${playerNumber}State`]: state as any,
        // Also save activeActionCard if it changed
        activeActionCard: gameState.activeActionCard ? (gameState.activeActionCard as any) : Prisma.JsonNull,
      },
    });
  }

  private static async recordAction(
    roomId: string,
    playerId: string,
    turn: number,
    actionType: DuelActionType,
    actionData: any
  ): Promise<void> {
    await prisma.duelHistory.create({
      data: {
        roomId,
        playerId,
        turn,
        actionType,
        actionData,
      },
    });
    // Update room activity timestamp
    await DuelRoomService.updateActivity(roomId);
  }

  /**
   * Emit state to all players in the room via Socket.IO
   * This sends the visible state (filtered per player) directly to each player
   */
  static async emitStateToAllPlayers(roomId: string): Promise<void> {
    const room = await prisma.duelRoom.findUnique({
      where: { id: roomId },
      include: {
        gameState: true,
        spectators: true,
      },
    });

    if (!room || !room.gameState) return;

    const gameState = room.gameState;
    const player1State = gameState.player1State as unknown as PlayerState;
    const player2State = gameState.player2State as unknown as PlayerState;
    const trainingMode = room.trainingMode; // Training mode: players can see their deck for probability calculations
    const revealedHands = room.revealedHands; // Revealed hands: both players see each other's hands

    const activeActionCard = (gameState as any).activeActionCard as ActiveActionCard | null;

    // Send to host (player 1)
    if (room.hostId) {
      const hostState = {
        myState: this.sanitizeMyState(player1State, trainingMode),
        opponentState: this.sanitizeOpponentState(player2State, revealedHands),
        currentTurn: gameState.currentTurn,
        activePlayer: gameState.activePlayer,
        phase: gameState.phase,
        victoryClaimBy: gameState.victoryClaimBy,
        drawClaimBy: gameState.drawClaimBy,
        myPlayerNumber: 1,
        activeActionCard,
      };
      DuelSocketService.emitStateToPlayer(roomId, room.hostId, hostState);
    }

    // Send to guest (player 2)
    if (room.guestId) {
      const guestState = {
        myState: this.sanitizeMyState(player2State, trainingMode),
        opponentState: this.sanitizeOpponentState(player1State, revealedHands),
        currentTurn: gameState.currentTurn,
        activePlayer: gameState.activePlayer,
        phase: gameState.phase,
        victoryClaimBy: gameState.victoryClaimBy,
        drawClaimBy: gameState.drawClaimBy,
        myPlayerNumber: 2,
        activeActionCard,
      };
      DuelSocketService.emitStateToPlayer(roomId, room.guestId, guestState);
    }

    // Send to spectators
    // Note: Spectators NEVER see deck contents (no probabilities for spectators)
    if (room.spectators.length > 0) {
      // Spectators can only see hands if spectatorCanSeeHands is enabled
      // revealedHands is only for players, not spectators
      const canSeeHands = room.spectatorCanSeeHands;
      const spectatorState = {
        // Spectators don't get training mode features (no deck data)
        player1State: canSeeHands ? this.sanitizeMyState(player1State, false) : this.sanitizeOpponentState(player1State),
        player2State: canSeeHands ? this.sanitizeMyState(player2State, false) : this.sanitizeOpponentState(player2State),
        currentTurn: gameState.currentTurn,
        activePlayer: gameState.activePlayer,
        phase: gameState.phase,
        victoryClaimBy: gameState.victoryClaimBy,
        drawClaimBy: gameState.drawClaimBy,
        isSpectator: true,
        activeActionCard,
      };
      DuelSocketService.emitStateToSpectators(roomId, spectatorState, canSeeHands);
    }
  }

  /**
   * Get action history for a room
   */
  static async getHistory(
    roomId: string,
    userId: string,
    limit: number = 100
  ): Promise<any[]> {
    // Verify access
    const room = await prisma.duelRoom.findUnique({
      where: { id: roomId },
      include: { spectators: { where: { userId } } },
    });

    if (!room) throw new Error('ROOM_NOT_FOUND');

    const hasAccess =
      room.hostId === userId ||
      room.guestId === userId ||
      room.spectators.length > 0 ||
      room.allowSpectators; // Public rooms allow anyone to view

    if (!hasAccess) throw new Error('NOT_AUTHORIZED');

    return prisma.duelHistory.findMany({
      where: { roomId },
      include: {
        player: { select: { id: true, username: true, discordUsername: true } },
      },
      orderBy: { timestamp: 'desc' },
      take: limit,
    });
  }

  // ============================================
  // BOOST (STACKED CARDS)
  // ============================================

  /**
   * Boost a card from the deck (blind - player doesn't see the card)
   */
  static async boostFromDeck(
    roomId: string,
    userId: string,
    targetInstanceId: string
  ): Promise<{ targetCard: CardInGame; boostedCard: CardInGame }> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    // Find the target card on board
    const targetCard = state.board.find((c) => c.instanceId === targetInstanceId);
    if (!targetCard) {
      throw new Error('TARGET_CARD_NOT_ON_BOARD');
    }

    // Take top card from deck
    if (state.deck.length === 0) {
      throw new Error('DECK_EMPTY');
    }

    const boostedCard = state.deck.shift()!;
    boostedCard.isRevealed = false; // Hidden from everyone initially
    boostedCard.isTapped = false;
    boostedCard.markers = [];

    // Initialize stackedCards array if needed
    if (!targetCard.stackedCards) {
      targetCard.stackedCards = [];
    }
    targetCard.stackedCards.push(boostedCard);

    await this.savePlayerState(roomId, playerNumber, gameState);

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.BOOST_FROM_DECK, {
      cardId: targetCard.cardId,
      cardName: targetCard.card.fullName,
      cardImageUrl: targetCard.card.imageUrl,
      cardImageUrls: targetCard.card.imageUrls,
    });

    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.BOOST_FROM_DECK,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: {
        targetCard,
        boostedCard: { instanceId: boostedCard.instanceId },
        cardId: targetCard.cardId,
        cardName: targetCard.card.fullName,
        cardImageUrl: targetCard.card.imageUrl,
        cardImageUrls: targetCard.card.imageUrls,
      },
      timestamp: new Date(),
    });

    await this.emitStateToAllPlayers(roomId);

    return { targetCard, boostedCard };
  }

  /**
   * Boost a card from hand (hidden from opponent)
   */
  static async boostFromHand(
    roomId: string,
    userId: string,
    cardInstanceId: string,
    targetInstanceId: string
  ): Promise<{ targetCard: CardInGame; boostedCard: CardInGame }> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    // Find the target card on board
    const targetCard = state.board.find((c) => c.instanceId === targetInstanceId);
    if (!targetCard) {
      throw new Error('TARGET_CARD_NOT_ON_BOARD');
    }

    // Find and remove card from hand
    const cardIndex = state.hand.findIndex((c) => c.instanceId === cardInstanceId);
    if (cardIndex === -1) {
      throw new Error('CARD_NOT_IN_HAND');
    }

    const boostedCard = state.hand.splice(cardIndex, 1)[0];
    boostedCard.isRevealed = false; // Hidden from opponent
    boostedCard.isTapped = false;
    boostedCard.markers = [];

    // Initialize stackedCards array if needed
    if (!targetCard.stackedCards) {
      targetCard.stackedCards = [];
    }
    targetCard.stackedCards.push(boostedCard);

    await this.savePlayerState(roomId, playerNumber, gameState);

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.BOOST_FROM_HAND, {
      cardId: targetCard.cardId,
      cardName: targetCard.card.fullName,
      cardImageUrl: targetCard.card.imageUrl,
      cardImageUrls: targetCard.card.imageUrls,
    });

    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.BOOST_FROM_HAND,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: {
        targetCard,
        boostedCard: { instanceId: boostedCard.instanceId },
        cardId: targetCard.cardId,
        cardName: targetCard.card.fullName,
        cardImageUrl: targetCard.card.imageUrl,
        cardImageUrls: targetCard.card.imageUrls,
      },
      timestamp: new Date(),
    });

    await this.emitStateToAllPlayers(roomId);

    return { targetCard, boostedCard };
  }

  /**
   * Boost a card from discard pile (card is revealed since discard is visible)
   */
  static async boostFromDiscard(
    roomId: string,
    userId: string,
    cardInstanceId: string,
    targetInstanceId: string
  ): Promise<{ targetCard: CardInGame; boostedCard: CardInGame }> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    // Find the target card on board
    const targetCard = state.board.find((c) => c.instanceId === targetInstanceId);
    if (!targetCard) {
      throw new Error('TARGET_CARD_NOT_ON_BOARD');
    }

    // Find and remove card from discard
    const cardIndex = state.discard.findIndex((c) => c.instanceId === cardInstanceId);
    if (cardIndex === -1) {
      throw new Error('CARD_NOT_IN_DISCARD');
    }

    const boostedCard = state.discard.splice(cardIndex, 1)[0];
    boostedCard.isRevealed = true; // Revealed since discard is visible
    boostedCard.isTapped = false;
    boostedCard.markers = [];

    // Initialize stackedCards array if needed
    if (!targetCard.stackedCards) {
      targetCard.stackedCards = [];
    }
    targetCard.stackedCards.push(boostedCard);

    await this.savePlayerState(roomId, playerNumber, gameState);

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.BOOST_FROM_DISCARD, {
      cardId: targetCard.cardId,
      cardName: targetCard.card.fullName,
      cardImageUrl: targetCard.card.imageUrl,
      cardImageUrls: targetCard.card.imageUrls,
    });

    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.BOOST_FROM_DISCARD,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: {
        targetCard,
        boostedCard,
        cardId: targetCard.cardId,
        cardName: targetCard.card.fullName,
        cardImageUrl: targetCard.card.imageUrl,
        cardImageUrls: targetCard.card.imageUrls,
      },
      timestamp: new Date(),
    });

    await this.emitStateToAllPlayers(roomId);

    return { targetCard, boostedCard };
  }

  /**
   * Boost a card from the board (another card on the board)
   */
  static async boostFromBoard(
    roomId: string,
    userId: string,
    cardInstanceId: string,
    targetInstanceId: string
  ): Promise<{ targetCard: CardInGame; boostedCard: CardInGame }> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    // Ensure we're not boosting a card with itself
    if (cardInstanceId === targetInstanceId) {
      throw new Error('CANNOT_BOOST_CARD_WITH_ITSELF');
    }

    // Find the target card on board (the one being boosted)
    const targetCard = state.board.find((c) => c.instanceId === targetInstanceId);
    if (!targetCard) {
      throw new Error('TARGET_CARD_NOT_ON_BOARD');
    }

    // Find and remove the boost card from board
    const cardIndex = state.board.findIndex((c) => c.instanceId === cardInstanceId);
    if (cardIndex === -1) {
      throw new Error('CARD_NOT_ON_BOARD');
    }

    const boostedCard = state.board.splice(cardIndex, 1)[0];

    // Transfer any stacked cards from the boosted card to be also stacked under target
    const boostedCardStackedCards = boostedCard.stackedCards || [];

    // Reset the boosted card state
    boostedCard.isRevealed = true; // Revealed since board is visible
    boostedCard.isTapped = false;
    boostedCard.markers = [];
    boostedCard.stackedCards = [];

    // Initialize stackedCards array if needed
    if (!targetCard.stackedCards) {
      targetCard.stackedCards = [];
    }
    // Add the boosted card and its previously stacked cards
    targetCard.stackedCards.push(boostedCard, ...boostedCardStackedCards);

    await this.savePlayerState(roomId, playerNumber, gameState);

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.BOOST_FROM_BOARD, {
      cardId: targetCard.cardId,
      cardName: targetCard.card.fullName,
      cardImageUrl: targetCard.card.imageUrl,
      cardImageUrls: targetCard.card.imageUrls,
      boostedCardId: boostedCard.cardId,
      boostedCardName: boostedCard.card.fullName,
      boostedCardImageUrl: boostedCard.card.imageUrl,
      boostedCardImageUrls: boostedCard.card.imageUrls,
    });

    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.BOOST_FROM_BOARD,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: {
        targetCard,
        boostedCard,
        cardId: targetCard.cardId,
        cardName: targetCard.card.fullName,
        cardImageUrl: targetCard.card.imageUrl,
        cardImageUrls: targetCard.card.imageUrls,
        boostedCardId: boostedCard.cardId,
        boostedCardName: boostedCard.card.fullName,
        boostedCardImageUrl: boostedCard.card.imageUrl,
        boostedCardImageUrls: boostedCard.card.imageUrls,
      },
      timestamp: new Date(),
    });

    await this.emitStateToAllPlayers(roomId);

    return { targetCard, boostedCard };
  }

  /**
   * Reveal a stacked card (make it visible to everyone)
   */
  static async revealStackedCard(
    roomId: string,
    userId: string,
    parentInstanceId: string,
    stackedInstanceId: string
  ): Promise<CardInGame> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    // Find the parent card on board
    const parentCard = state.board.find((c) => c.instanceId === parentInstanceId);
    if (!parentCard) {
      throw new Error('PARENT_CARD_NOT_ON_BOARD');
    }

    if (!parentCard.stackedCards || parentCard.stackedCards.length === 0) {
      throw new Error('NO_STACKED_CARDS');
    }

    // Find the stacked card
    const stackedCard = parentCard.stackedCards.find((c) => c.instanceId === stackedInstanceId);
    if (!stackedCard) {
      throw new Error('STACKED_CARD_NOT_FOUND');
    }

    stackedCard.isRevealed = true;

    await this.savePlayerState(roomId, playerNumber, gameState);

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.REVEAL_STACKED_CARD, {
      parentCardName: parentCard.card.fullName,
      cardName: stackedCard.card.fullName,
      cardImageUrl: stackedCard.card.imageUrl,
      cardImageUrls: stackedCard.card.imageUrls,
    });

    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.REVEAL_STACKED_CARD,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: { parentCard, stackedCard },
      timestamp: new Date(),
    });

    // Emit card revealed event to show toast and add to revealed section
    DuelSocketService.emitCardRevealed(
      roomId,
      playerNumber,
      {
        instanceId: stackedCard.instanceId,
        cardId: stackedCard.cardId,
        name: stackedCard.card.fullName || stackedCard.card.name,
        imageUrl: stackedCard.card.imageUrl,
        imageUrls: stackedCard.card.imageUrls,
        cardNames: stackedCard.card.cardNames,
        cardType: stackedCard.card.type,
      },
      'Boost'
    );

    await this.emitStateToAllPlayers(roomId);

    return stackedCard;
  }

  /**
   * Alter: Play a card from hand on top of a card on the board
   * The card on the board becomes a stacked card under the new card
   */
  static async alterFromHand(
    roomId: string,
    userId: string,
    handCardInstanceId: string,
    targetBoardInstanceId: string
  ): Promise<{ newTopCard: CardInGame; stackedCard: CardInGame }> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    // Find the card in hand
    const handCardIndex = state.hand.findIndex((c) => c.instanceId === handCardInstanceId);
    if (handCardIndex === -1) {
      throw new Error('CARD_NOT_IN_HAND');
    }

    // Find the target card on board
    const boardCardIndex = state.board.findIndex((c) => c.instanceId === targetBoardInstanceId);
    if (boardCardIndex === -1) {
      throw new Error('TARGET_CARD_NOT_ON_BOARD');
    }

    // Remove the card from hand
    const handCard = state.hand.splice(handCardIndex, 1)[0];

    // Get the target card from board
    const targetCard = state.board[boardCardIndex];

    // The new card (from hand) takes the position on the board
    // The old card (target) becomes a stacked card under the new card
    // Transfer any existing stacked cards to the new card
    const existingStackedCards = targetCard.stackedCards || [];

    // Save target card state to transfer to new card
    const inheritedTapped = targetCard.isTapped;
    const inheritedMarkers = targetCard.markers || [];

    // Reset target card state (it becomes a stacked card)
    targetCard.isTapped = false;
    targetCard.markers = [];
    targetCard.isRevealed = true; // The altered card is visible
    targetCard.stackedCards = []; // Clear its stacked cards (they will be transferred)

    // Set up the new card on board - inherit tapped state and markers from altered card
    handCard.isTapped = inheritedTapped;
    handCard.markers = inheritedMarkers;
    handCard.stackedCards = [targetCard, ...existingStackedCards]; // Old card + its previously stacked cards

    // Replace the target card with the new card on the board
    state.board[boardCardIndex] = handCard;

    await this.savePlayerState(roomId, playerNumber, gameState);

    await this.recordAction(roomId, userId, gameState.currentTurn, DuelActionType.ALTER_FROM_HAND, {
      newCardId: handCard.cardId,
      newCardName: handCard.card.fullName || handCard.card.name,
      newCardImageUrl: handCard.card.imageUrl,
      newCardImageUrls: handCard.card.imageUrls,
      alteredCardId: targetCard.cardId,
      alteredCardName: targetCard.card.fullName || targetCard.card.name,
      alteredCardImageUrl: targetCard.card.imageUrl,
      alteredCardImageUrls: targetCard.card.imageUrls,
    });

    DuelSocketService.emitActionPerformed(roomId, {
      type: DuelActionType.ALTER_FROM_HAND,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: {
        newTopCard: handCard,
        stackedCard: targetCard,
        newCardId: handCard.cardId,
        newCardName: handCard.card.fullName || handCard.card.name,
        newCardImageUrl: handCard.card.imageUrl,
        newCardImageUrls: handCard.card.imageUrls,
        alteredCardId: targetCard.cardId,
        alteredCardName: targetCard.card.fullName || targetCard.card.name,
        alteredCardImageUrl: targetCard.card.imageUrl,
        alteredCardImageUrls: targetCard.card.imageUrls,
      },
      timestamp: new Date(),
    });

    await this.emitStateToAllPlayers(roomId);

    return { newTopCard: handCard, stackedCard: targetCard };
  }

  /**
   * Move a stacked card to another zone
   */
  static async moveStackedCard(
    roomId: string,
    userId: string,
    parentInstanceId: string,
    stackedInstanceId: string,
    destination: 'hand' | 'discard' | 'deck' | 'board' | 'ink',
    deckPosition?: 'top' | 'bottom' | 'shuffle'
  ): Promise<CardInGame> {
    const { gameState, playerNumber } = await this.getGameStateForPlayer(roomId, userId);
    const state = this.getPlayerState(gameState, playerNumber);

    // Find the parent card on board
    const parentCard = state.board.find((c) => c.instanceId === parentInstanceId);
    if (!parentCard) {
      throw new Error('PARENT_CARD_NOT_ON_BOARD');
    }

    if (!parentCard.stackedCards || parentCard.stackedCards.length === 0) {
      throw new Error('NO_STACKED_CARDS');
    }

    // Find and remove the stacked card
    const stackedIndex = parentCard.stackedCards.findIndex((c) => c.instanceId === stackedInstanceId);
    if (stackedIndex === -1) {
      throw new Error('STACKED_CARD_NOT_FOUND');
    }

    const stackedCard = parentCard.stackedCards.splice(stackedIndex, 1)[0];
    stackedCard.isTapped = false;
    stackedCard.markers = [];

    // Determine action type based on destination
    let actionType: DuelActionType;

    switch (destination) {
      case 'hand':
        // Clear isRevealed on all hand cards when a new card enters (opponent loses track of positions)
        state.hand.forEach(c => c.isRevealed = false);
        stackedCard.isRevealed = false;
        state.hand.push(stackedCard);
        actionType = DuelActionType.MOVE_STACKED_TO_HAND;
        break;
      case 'discard':
        stackedCard.isRevealed = false;
        state.discard.push(stackedCard);
        actionType = DuelActionType.MOVE_STACKED_TO_DISCARD;
        break;
      case 'deck':
        stackedCard.isRevealed = false;
        if (deckPosition === 'top') {
          stackedCard.isSeen = true;
          stackedCard.isSeenBottom = false;
          state.deck.unshift(stackedCard);
        } else if (deckPosition === 'bottom') {
          stackedCard.isSeen = false;
          stackedCard.isSeenBottom = true;
          state.deck.push(stackedCard);
        } else {
          stackedCard.isSeen = false;
          stackedCard.isSeenBottom = false;
          state.deck.push(stackedCard);
          // Reset all seen flags when shuffling
          state.deck = shuffleArray(state.deck.map((c) => ({ ...c, isSeen: false, isSeenBottom: false })));
        }
        actionType = DuelActionType.MOVE_STACKED_TO_DECK;
        break;
      case 'board':
        stackedCard.isRevealed = false;
        stackedCard.stackedCards = [];
        // ACTION cards go to discard instead of board
        if (stackedCard.card.type === CardType.ACTION) {
          state.discard.push(stackedCard);
          // Set active action card (replaces any existing one)
          gameState.activeActionCard = {
            card: stackedCard,
            ownerPlayerNumber: playerNumber,
            playedAtTurn: gameState.currentTurn,
          };
        } else {
          state.board.push(stackedCard);
        }
        actionType = DuelActionType.MOVE_STACKED_TO_BOARD;
        break;
      case 'ink':
        state.inkZone.push(stackedCard);
        actionType = DuelActionType.MOVE_STACKED_TO_INK;
        break;
      default:
        throw new Error('INVALID_DESTINATION');
    }

    // Check if card went to discard (for ACTION cards played to board)
    const goesToDiscard = destination === 'board' && stackedCard.card.type === CardType.ACTION;

    await this.savePlayerState(roomId, playerNumber, gameState);

    await this.recordAction(roomId, userId, gameState.currentTurn, actionType, {
      parentCardName: parentCard.card.fullName,
      cardName: stackedCard.card.fullName,
      cardImageUrl: stackedCard.card.imageUrl,
      cardImageUrls: stackedCard.card.imageUrls,
      destination,
      deckPosition,
      goesToDiscard,
    });

    DuelSocketService.emitActionPerformed(roomId, {
      type: actionType,
      playerId: userId,
      playerNumber,
      turn: gameState.currentTurn,
      data: { parentCard, stackedCard, destination, deckPosition, goesToDiscard },
      timestamp: new Date(),
    });

    await this.emitStateToAllPlayers(roomId);

    return stackedCard;
  }
}
