import { useState, useCallback, useEffect, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import type {
  DuelRoom,
  DuelGameState,
  SpectatorGameState,
  CardInGame,
  ScryState,
  DuelHistoryEntry,
  DuelChatMessage,
  MulliganDecision,
  ScryDestinations,
} from '../types/duel.types';
import * as duelService from '../services/duelService';

interface UseDuelGameOptions {
  roomId?: string;
  roomCode?: string;
  onError?: (error: string) => void;
}

interface LocalScryState extends ScryState {
  viewedCards: CardInGame[];
  toHand: CardInGame[];
  toTop: CardInGame[];
  toBottom: CardInGame[];
  toInk: CardInGame[];
  toDiscard: CardInGame[];
}

export function useDuelGame({ roomId: initialRoomId, roomCode, onError }: UseDuelGameOptions) {
  useAuth();

  // Room state
  const [room, setRoom] = useState<DuelRoom | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Stabilize onError callback to avoid infinite loops
  const onErrorRef = useCallback((error: string) => {
    onError?.(error);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Use provided roomId or get it from loaded room
  const roomId = initialRoomId || room?.id || '';

  // Game state
  const [gameState, setGameState] = useState<DuelGameState | SpectatorGameState | null>(null);
  const [history, setHistory] = useState<DuelHistoryEntry[]>([]);
  const [chatMessages, setChatMessages] = useState<DuelChatMessage[]>([]);

  // Local UI state
  const [localScryState, setLocalScryState] = useState<LocalScryState | null>(null);
  const [selectedCards, setSelectedCards] = useState<string[]>([]);

  // Derived state
  const isSpectator = useMemo(() => {
    if (!gameState) return false;
    return 'isSpectator' in gameState && gameState.isSpectator;
  }, [gameState]);

  const myPlayerNumber = useMemo(() => {
    if (!gameState || isSpectator) return null;
    return (gameState as DuelGameState).myPlayerNumber;
  }, [gameState, isSpectator]);

  const isMyTurn = useMemo(() => {
    if (!gameState || isSpectator || !myPlayerNumber) return false;
    return gameState.activePlayer === myPlayerNumber;
  }, [gameState, isSpectator, myPlayerNumber]);

  const myState = useMemo(() => {
    if (!gameState || isSpectator) return null;
    return (gameState as DuelGameState).myState;
  }, [gameState, isSpectator]);

  const opponentState = useMemo(() => {
    if (!gameState || isSpectator) return null;
    return (gameState as DuelGameState).opponentState;
  }, [gameState, isSpectator]);

  // Fetch room and game state
  const fetchRoom = useCallback(async () => {
    try {
      let roomData: DuelRoom;
      if (roomId) {
        roomData = await duelService.getRoomById(roomId);
      } else if (roomCode) {
        roomData = await duelService.getRoomByCode(roomCode);
      } else {
        throw new Error('No room ID or code provided');
      }
      setRoom(roomData);
      return roomData;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch room';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, roomCode, onErrorRef]);

  const fetchGameState = useCallback(async () => {
    if (!roomId) return null;
    try {
      const state = await duelService.getGameState(roomId);
      setGameState(state);
      return state;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch game state';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, onErrorRef]);

  const fetchHistory = useCallback(async (limit?: number) => {
    if (!roomId) return [];
    try {
      const historyData = await duelService.getHistory(roomId, limit);
      setHistory(historyData);
      return historyData;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch history';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, onErrorRef]);

  const fetchChatMessages = useCallback(async () => {
    if (!roomId) return { messages: [], hasMore: false, nextCursor: null };
    try {
      const response = await duelService.getChatMessages(roomId);
      setChatMessages(response.messages);
      return response;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch chat messages';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, onErrorRef]);

  // Initialize - only run once when roomCode changes
  useEffect(() => {
    // Don't initialize if we have neither roomId nor roomCode
    if (!initialRoomId && !roomCode) {
      setIsLoading(false);
      return;
    }

    let mounted = true;

    const initialize = async () => {
      setIsLoading(true);
      try {
        // Fetch room first
        let roomData: DuelRoom;
        if (initialRoomId) {
          roomData = await duelService.getRoomById(initialRoomId);
        } else if (roomCode) {
          roomData = await duelService.getRoomByCode(roomCode);
        } else {
          throw new Error('No room ID or code provided');
        }

        if (!mounted) return;
        setRoom(roomData);

        // If game is in progress, fetch game state
        if (roomData.status === 'IN_PROGRESS' || roomData.status === 'STARTING_HANDS' || roomData.status === 'MULLIGAN') {
          const state = await duelService.getGameState(roomData.id);
          if (!mounted) return;
          setGameState(state);
        }

        // Fetch history and chat
        const [historyData] = await Promise.all([
          duelService.getHistory(roomData.id, 50),
          duelService.getChatMessages(roomData.id).then(res => {
            if (mounted) setChatMessages(res.messages);
          }),
        ]);
        if (mounted) setHistory(historyData);
      } catch (err: unknown) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to initialize';
        onErrorRef(errorMessage);
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    };

    initialize();

    return () => {
      mounted = false;
    };
  }, [initialRoomId, roomCode, onErrorRef]);

  // Update state from socket events
  const updateStateFromSync = useCallback((state: DuelGameState | SpectatorGameState) => {
    setGameState(state);
    // Sync localScryState with backend state - if backend says no scry active, reset local state
    if ('myState' in state && !state.myState.scryState?.isActive) {
      setLocalScryState(null);
    }
  }, []);

  const updateRoomStatus = useCallback((status: DuelRoom['status']) => {
    setRoom((prev) => prev ? { ...prev, status } : null);
  }, []);

  const addSpectator = useCallback((spectator: { id: string; username: string | null; discordUsername: string | null }) => {
    setRoom((prev) => prev ? {
      ...prev,
      spectators: [...(prev.spectators || []), spectator],
      spectatorCount: (prev.spectatorCount || 0) + 1,
    } : null);
  }, []);

  const removeSpectator = useCallback((spectatorId: string) => {
    setRoom((prev) => prev ? {
      ...prev,
      spectators: (prev.spectators || []).filter(s => s.id !== spectatorId),
      spectatorCount: Math.max(0, (prev.spectatorCount || 0) - 1),
    } : null);
  }, []);

  const addHistoryEntry = useCallback((entry: DuelHistoryEntry) => {
    setHistory((prev) => [entry, ...prev]);
  }, []);

  const clearHistoryCardInfo = useCallback((actionTypes: string[]) => {
    setHistory((prev) => prev.map(entry => {
      if (actionTypes.includes(entry.actionType)) {
        return {
          ...entry,
          actionData: {
            ...entry.actionData,
            cardId: undefined,
            cardName: undefined,
            imageUrl: undefined,
            imageUrls: undefined,
          },
        };
      }
      return entry;
    }));
  }, []);

  const clearHandRevealedFlags = useCallback(() => {
    setGameState((prev) => {
      if (!prev) return prev;

      if ('myState' in prev && 'opponentState' in prev) {
        // Player view - only clear my hand (opponent hand is HiddenCard[])
        const clearedHand = prev.myState.hand.map(card =>
          card.isRevealed ? { ...card, isRevealed: false } : card
        );
        return {
          ...prev,
          myState: {
            ...prev.myState,
            hand: clearedHand,
          },
        };
      } else if ('player1State' in prev && 'player2State' in prev) {
        // Spectator view - clear both players' hands if they have CardInGame[] (not HiddenCard[])
        const clearHand = (state: typeof prev.player1State) => {
          // Check if hand contains CardInGame (has 'card' property) vs HiddenCard
          if (state.hand.length > 0 && 'card' in state.hand[0]) {
            return {
              ...state,
              hand: (state.hand as CardInGame[]).map(card =>
                card.isRevealed ? { ...card, isRevealed: false } : card
              ),
            };
          }
          return state;
        };
        return {
          ...prev,
          player1State: clearHand(prev.player1State),
          player2State: clearHand(prev.player2State),
        } as SpectatorGameState;
      }
      return prev;
    });
  }, []);

  const addChatMessage = useCallback((message: DuelChatMessage) => {
    setChatMessages((prev) => [...prev, message]);
  }, []);

  // Game actions
  const selectDeck = useCallback(async (deckId: string) => {
    try {
      const result = await duelService.selectDeck(roomId, deckId);
      return result;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to select deck';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, onErrorRef]);

  const setReady = useCallback(async () => {
    try {
      const result = await duelService.setReady(roomId);
      return result;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to set ready';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, onErrorRef]);

  const drawStartingHand = useCallback(async (mode: 'classic' | 'manual', selectedCardIds?: string[]) => {
    if (!roomId) {
      throw new Error('Room not loaded yet');
    }
    try {
      const result = await duelService.drawStartingHand(roomId, mode, selectedCardIds);
      // Refresh game state
      await fetchGameState();
      return result;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to draw starting hand';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  const processMulligan = useCallback(async (decision: MulliganDecision) => {
    try {
      const result = await duelService.processMulligan(roomId, decision);
      await fetchGameState();
      return result;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to process mulligan';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  const finishMulligan = useCallback(async (mulliganCount?: number): Promise<{ bothReady: boolean }> => {
    try {
      const result = await duelService.finishMulligan(roomId, mulliganCount);
      await fetchGameState();
      return result;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to finish mulligan';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  const drawCard = useCallback(async () => {
    try {
      const result = await duelService.drawCard(roomId);
      await fetchGameState();
      return result;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to draw card';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  const playCard = useCallback(async (instanceId: string) => {
    try {
      const result = await duelService.playCard(roomId, instanceId);
      await fetchGameState();
      return result;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to play card';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  const inkCard = useCallback(async (source: 'hand' | 'deck' | 'board', instanceId?: string, reveal?: boolean) => {
    try {
      const result = await duelService.inkCard(roomId, source, instanceId, reveal);
      await fetchGameState();
      return result;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to ink card';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  const tapCard = useCallback(async (instanceId: string, tap: boolean) => {
    try {
      await duelService.tapCard(roomId, instanceId, tap);
      await fetchGameState();
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to tap card';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  const discardCard = useCallback(async (instanceId: string) => {
    try {
      const result = await duelService.discardCard(roomId, instanceId);
      await fetchGameState();
      return result;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to discard card';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  const moveFromHandToDeck = useCallback(async (instanceId: string, position: 'top' | 'bottom' | 'shuffle') => {
    try {
      const result = await duelService.moveFromHandToDeck(roomId, instanceId, position);
      await fetchGameState();
      return result;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to move card to deck';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  const moveToDiscard = useCallback(async (instanceId: string) => {
    try {
      const result = await duelService.moveToDiscard(roomId, instanceId);
      await fetchGameState();
      return result;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to move card to discard';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  const returnToHand = useCallback(async (instanceId: string) => {
    try {
      const result = await duelService.returnToHand(roomId, instanceId);
      await fetchGameState();
      return result;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to return card to hand';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  const moveToDeck = useCallback(async (instanceId: string, position: 'top' | 'bottom' | 'shuffle') => {
    try {
      const result = await duelService.moveToDeck(roomId, instanceId, position);
      await fetchGameState();
      return result;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to move card to deck';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  // Move from discard actions
  const moveFromDiscardToHand = useCallback(async (instanceId: string) => {
    try {
      const result = await duelService.moveFromDiscardToHand(roomId, instanceId);
      await fetchGameState();
      return result;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to move card from discard to hand';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  const moveFromDiscardToInk = useCallback(async (instanceId: string) => {
    try {
      const result = await duelService.moveFromDiscardToInk(roomId, instanceId);
      await fetchGameState();
      return result;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to move card from discard to ink';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  const moveFromDiscardToDeck = useCallback(async (instanceId: string, position: 'top' | 'bottom' | 'shuffle') => {
    try {
      const result = await duelService.moveFromDiscardToDeck(roomId, instanceId, position);
      await fetchGameState();
      return result;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to move card from discard to deck';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  const moveFromDiscardToBoard = useCallback(async (instanceId: string) => {
    try {
      const result = await duelService.moveFromDiscardToBoard(roomId, instanceId);
      await fetchGameState();
      return result;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to move card from discard to board';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  // Move from ink actions
  const moveFromInkToHand = useCallback(async (instanceId: string) => {
    try {
      const result = await duelService.moveFromInkToHand(roomId, instanceId);
      await fetchGameState();
      return result;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to move card from ink to hand';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  const moveFromInkToDiscard = useCallback(async (instanceId: string) => {
    try {
      const result = await duelService.moveFromInkToDiscard(roomId, instanceId);
      await fetchGameState();
      return result;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to move card from ink to discard';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  const moveFromInkToBoard = useCallback(async (instanceId: string) => {
    try {
      const result = await duelService.moveFromInkToBoard(roomId, instanceId);
      await fetchGameState();
      return result;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to move card from ink to board';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  const moveFromInkToDeck = useCallback(async (instanceId: string, position: 'top' | 'bottom' | 'shuffle') => {
    try {
      const result = await duelService.moveFromInkToDeck(roomId, instanceId, position);
      await fetchGameState();
      return result;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to move card from ink to deck';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  const addMarker = useCallback(async (instanceId: string, type: 'damage' | 'color', value: number | string) => {
    try {
      const result = await duelService.addMarker(roomId, instanceId, type, value);
      await fetchGameState();
      return result;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to add marker';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  const removeMarker = useCallback(async (instanceId: string, markerId: string) => {
    try {
      await duelService.removeMarker(roomId, instanceId, markerId);
      await fetchGameState();
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to remove marker';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  const modifyDamage = useCallback(async (instanceId: string, newDamageValue: number) => {
    try {
      await duelService.modifyDamage(roomId, instanceId, newDamageValue);
      await fetchGameState();
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to modify damage';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  // Location actions
  const moveToLocation = useCallback(async (cardInstanceId: string, locationInstanceId: string) => {
    try {
      await duelService.moveToLocation(roomId, cardInstanceId, locationInstanceId);
      await fetchGameState();
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to move to location';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  const leaveLocation = useCallback(async (cardInstanceId: string) => {
    try {
      await duelService.leaveLocation(roomId, cardInstanceId);
      await fetchGameState();
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to leave location';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  // Scry actions
  const startScry = useCallback(async (count: number) => {
    try {
      const result = await duelService.startScry(roomId, count);
      // Initialize local scry state
      setLocalScryState({
        isActive: true,
        count,
        viewedCards: result.cards,
        toHand: [],
        toTop: [],
        toBottom: [],
        toInk: [],
        toDiscard: [],
      });
      return result;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to start scry';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, onErrorRef]);

  const moveScryCard = useCallback((card: CardInGame, destination: 'viewed' | 'hand' | 'top' | 'bottom' | 'ink' | 'discard', revealed?: boolean) => {
    setLocalScryState((prev) => {
      if (!prev) return null;

      // Apply revealed flag to card if specified
      const cardToMove = revealed ? { ...card, isRevealed: true } : card;

      // Remove card from all zones
      const newState = {
        ...prev,
        viewedCards: prev.viewedCards.filter((c) => c.instanceId !== card.instanceId),
        toHand: prev.toHand.filter((c) => c.instanceId !== card.instanceId),
        toTop: prev.toTop.filter((c) => c.instanceId !== card.instanceId),
        toBottom: prev.toBottom.filter((c) => c.instanceId !== card.instanceId),
        toInk: prev.toInk.filter((c) => c.instanceId !== card.instanceId),
        toDiscard: prev.toDiscard.filter((c) => c.instanceId !== card.instanceId),
      };

      // Add to destination
      switch (destination) {
        case 'viewed':
          newState.viewedCards = [...newState.viewedCards, cardToMove];
          break;
        case 'hand':
          newState.toHand = [...newState.toHand, cardToMove];
          break;
        case 'top':
          newState.toTop = [...newState.toTop, cardToMove];
          break;
        case 'bottom':
          newState.toBottom = [...newState.toBottom, cardToMove];
          break;
        case 'ink':
          newState.toInk = [...newState.toInk, cardToMove];
          break;
        case 'discard':
          newState.toDiscard = [...newState.toDiscard, cardToMove];
          break;
      }

      // Sync state - backend decides who receives based on revealed flag and spectatorCanSeeHands
      duelService.syncScryState(roomId, newState).catch(() => {
        // Ignore errors - best effort sync
      });

      return newState;
    });
  }, [roomId]);

  const reorderScryZone = useCallback((zone: 'top' | 'bottom', cards: CardInGame[]) => {
    setLocalScryState((prev) => {
      if (!prev) return null;
      const newState = {
        ...prev,
        [zone === 'top' ? 'toTop' : 'toBottom']: cards,
      };

      // Sync state - backend decides who receives based on revealed flag and spectatorCanSeeHands
      duelService.syncScryState(roomId, newState).catch(() => {
        // Ignore errors - best effort sync
      });

      return newState;
    });
  }, [roomId]);

  const completeScry = useCallback(async (remainingCardsAction?: 'top' | 'bottom' | 'shuffle') => {
    if (!localScryState) return;

    // Handle remaining cards in viewedCards based on the action
    let finalState = localScryState;
    let shuffledCount = 0;
    if (localScryState.viewedCards.length > 0 && remainingCardsAction) {
      finalState = { ...localScryState };
      const remainingCards = localScryState.viewedCards;
      finalState.viewedCards = [];

      switch (remainingCardsAction) {
        case 'top':
          finalState.toTop = [...finalState.toTop, ...remainingCards];
          break;
        case 'bottom':
          finalState.toBottom = [...finalState.toBottom, ...remainingCards];
          break;
        case 'shuffle':
          // For shuffle, we put them in toTop and the backend will shuffle
          finalState.toTop = [...finalState.toTop, ...remainingCards];
          shuffledCount = remainingCards.length;
          break;
      }
    }

    const destinations: ScryDestinations = {
      toHand: finalState.toHand.map((c) => ({ instanceId: c.instanceId, revealed: c.isRevealed })),
      toTop: finalState.toTop.map((c) => ({ instanceId: c.instanceId, revealed: c.isRevealed })),
      toBottom: finalState.toBottom.map((c) => ({ instanceId: c.instanceId, revealed: c.isRevealed })),
      toInk: finalState.toInk.map((c) => ({ instanceId: c.instanceId, revealed: c.isRevealed })),
      toDiscard: finalState.toDiscard.map((c) => ({ instanceId: c.instanceId, revealed: c.isRevealed })),
      remainingCardsAction: remainingCardsAction,
      shuffledCount: shuffledCount > 0 ? shuffledCount : undefined,
    };

    try {
      await duelService.completeScry(roomId, destinations);
      setLocalScryState(null);
      await fetchGameState();
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to complete scry';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, localScryState, fetchGameState, onErrorRef]);

  const cancelScry = useCallback(async () => {
    try {
      await duelService.cancelScry(roomId);
      setLocalScryState(null);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to cancel scry';
      onErrorRef(errorMessage);
      // Clear local state anyway to allow retry
      setLocalScryState(null);
    }
  }, [roomId, onErrorRef]);

  const revealScryCard = useCallback(async (cardInstanceId: string) => {
    try {
      await duelService.revealScryCard(roomId, cardInstanceId);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to reveal scry card';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, onErrorRef]);

  const revealScry = useCallback(async () => {
    if (!localScryState) return;
    try {
      // Send current local scry state so spectators see correct card positions
      await duelService.revealScry(roomId, localScryState);
      // Update local scry state to mark as revealed
      setLocalScryState(prev => prev ? { ...prev, revealed: true } : null);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to reveal scry';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, localScryState, onErrorRef]);

  const hideScry = useCallback(async () => {
    try {
      await duelService.hideScry(roomId);
      // Update local scry state to mark as hidden
      setLocalScryState(prev => prev ? { ...prev, revealed: false } : null);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to hide scry';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, onErrorRef]);

  const toggleScryRevealed = useCallback(async () => {
    if (localScryState?.revealed) {
      await hideScry();
    } else {
      await revealScry();
    }
  }, [localScryState?.revealed, hideScry, revealScry]);

  const revealTopCard = useCallback(async () => {
    try {
      const result = await duelService.revealTopCard(roomId);
      return result;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to reveal top card';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, onErrorRef]);

  const revealHandCard = useCallback(async (instanceId: string) => {
    try {
      const result = await duelService.revealHandCard(roomId, instanceId);
      return result;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to reveal hand card';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, onErrorRef]);

  const revealFullHand = useCallback(async () => {
    try {
      await duelService.revealFullHand(roomId);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to reveal full hand';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, onErrorRef]);

  const chooseOpponentHandCards = useCallback(async (cardIndices: number[]) => {
    if (!roomId) {
      onErrorRef('Room not loaded');
      return;
    }
    try {
      await duelService.chooseOpponentHandCards(roomId, cardIndices);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to choose opponent hand cards';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, onErrorRef]);

  const chooseOpponentBoardCards = useCallback(async (cardInstanceIds: string[]) => {
    if (!roomId) {
      onErrorRef('Room not loaded');
      return;
    }
    try {
      await duelService.chooseOpponentBoardCards(roomId, cardInstanceIds);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to choose opponent board cards';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, onErrorRef]);

  const chooseOwnBoardCards = useCallback(async (cardInstanceIds: string[]) => {
    if (!roomId) {
      onErrorRef('Room not loaded');
      return;
    }
    try {
      await duelService.chooseOwnBoardCards(roomId, cardInstanceIds);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to choose own board cards';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, onErrorRef]);

  const shuffleDeck = useCallback(async () => {
    try {
      await duelService.shuffleDeck(roomId);
      await fetchGameState();
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to shuffle deck';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  const startSearchDeck = useCallback(async () => {
    try {
      await duelService.startSearchDeck(roomId);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to start search deck';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, onErrorRef]);

  const searchDeckAction = useCallback(async (
    action: duelService.SearchDeckAction,
    cardId: string
  ) => {
    try {
      const result = await duelService.searchDeckAction(roomId, action, cardId);
      await fetchGameState();
      return result;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to search deck';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  const revealInkCards = useCallback(async () => {
    try {
      await duelService.revealInkCards(roomId);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to reveal ink cards';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, onErrorRef]);

  const nextTurn = useCallback(async () => {
    try {
      const result = await duelService.nextTurn(roomId);
      await fetchGameState();
      return result;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to go to next turn';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  const updateLore = useCallback(async (delta: number) => {
    try {
      const result = await duelService.updateLore(roomId, delta);
      await fetchGameState();
      return result;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update lore';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  // End game actions
  const surrender = useCallback(async () => {
    try {
      await duelService.surrender(roomId);
      await fetchRoom();
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to surrender';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchRoom, onErrorRef]);

  const declareVictory = useCallback(async () => {
    try {
      await duelService.declareVictory(roomId);
      await fetchGameState();
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to declare victory';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  const respondToVictoryClaim = useCallback(async (confirm: boolean) => {
    try {
      await duelService.respondToVictoryClaim(roomId, confirm);
      await Promise.all([fetchRoom(), fetchGameState()]);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to respond to victory claim';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchRoom, fetchGameState, onErrorRef]);

  const declareDraw = useCallback(async () => {
    try {
      await duelService.declareDraw(roomId);
      await fetchGameState();
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to declare draw';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  const respondToDrawClaim = useCallback(async (confirm: boolean) => {
    try {
      await duelService.respondToDrawClaim(roomId, confirm);
      await Promise.all([fetchRoom(), fetchGameState()]);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to respond to draw claim';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchRoom, fetchGameState, onErrorRef]);

  // Boost (stacked cards) actions
  const boostFromDeck = useCallback(async (targetInstanceId: string) => {
    try {
      await duelService.boostFromDeck(roomId, targetInstanceId);
      await fetchGameState();
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to boost from deck';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  const boostFromHand = useCallback(async (cardInstanceId: string, targetInstanceId: string) => {
    try {
      await duelService.boostFromHand(roomId, cardInstanceId, targetInstanceId);
      await fetchGameState();
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to boost from hand';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  const boostFromDiscard = useCallback(async (cardInstanceId: string, targetInstanceId: string) => {
    try {
      await duelService.boostFromDiscard(roomId, cardInstanceId, targetInstanceId);
      await fetchGameState();
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to boost from discard';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  const boostFromBoard = useCallback(async (cardInstanceId: string, targetInstanceId: string) => {
    try {
      await duelService.boostFromBoard(roomId, cardInstanceId, targetInstanceId);
      await fetchGameState();
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to boost from board';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  const revealStackedCard = useCallback(async (parentInstanceId: string, stackedInstanceId: string) => {
    try {
      await duelService.revealStackedCard(roomId, parentInstanceId, stackedInstanceId);
      await fetchGameState();
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to reveal stacked card';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  const moveStackedCard = useCallback(async (
    parentInstanceId: string,
    stackedInstanceId: string,
    destination: 'hand' | 'discard' | 'deck' | 'board' | 'ink',
    deckPosition?: 'top' | 'bottom' | 'shuffle'
  ) => {
    try {
      await duelService.moveStackedCard(roomId, parentInstanceId, stackedInstanceId, destination, deckPosition);
      await fetchGameState();
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to move stacked card';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  const alterFromHand = useCallback(async (handCardInstanceId: string, targetBoardInstanceId: string) => {
    try {
      await duelService.alterFromHand(roomId, handCardInstanceId, targetBoardInstanceId);
      await fetchGameState();
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to alter from hand';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, fetchGameState, onErrorRef]);

  // Chat
  const sendChatMessage = useCallback(async (content: string) => {
    try {
      const message = await duelService.sendChatMessage(roomId, content);
      addChatMessage(message);
      return message;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to send message';
      onErrorRef(errorMessage);
      throw err;
    }
  }, [roomId, addChatMessage, onErrorRef]);

  // Card selection helpers
  const toggleCardSelection = useCallback((instanceId: string) => {
    setSelectedCards((prev) => {
      if (prev.includes(instanceId)) {
        return prev.filter((id) => id !== instanceId);
      }
      return [...prev, instanceId];
    });
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedCards([]);
  }, []);

  return {
    // State
    room,
    gameState,
    history,
    chatMessages,
    isLoading,
    isSpectator,
    myPlayerNumber,
    isMyTurn,
    myState,
    opponentState,
    localScryState,
    selectedCards,

    // Fetchers
    fetchRoom,
    fetchGameState,
    fetchHistory,
    fetchChatMessages,

    // State updaters (for socket events)
    updateStateFromSync,
    updateRoomStatus,
    addSpectator,
    removeSpectator,
    addHistoryEntry,
    clearHistoryCardInfo,
    clearHandRevealedFlags,
    addChatMessage,

    // Room/Game setup actions
    selectDeck,
    setReady,
    drawStartingHand,
    processMulligan,
    finishMulligan,

    // Game actions
    drawCard,
    playCard,
    inkCard,
    tapCard,
    discardCard,
    moveFromHandToDeck,
    moveToDiscard,
    returnToHand,
    moveToDeck,
    addMarker,
    removeMarker,
    modifyDamage,

    // Location actions
    moveToLocation,
    leaveLocation,

    // Move from discard actions
    moveFromDiscardToHand,
    moveFromDiscardToInk,
    moveFromDiscardToDeck,
    moveFromDiscardToBoard,

    // Move from ink actions
    moveFromInkToHand,
    moveFromInkToDiscard,
    moveFromInkToBoard,
    moveFromInkToDeck,

    // Scry actions
    startScry,
    moveScryCard,
    reorderScryZone,
    completeScry,
    cancelScry,
    revealScryCard,
    revealScry,
    hideScry,
    toggleScryRevealed,

    // Other actions
    revealTopCard,
    revealHandCard,
    revealFullHand,
    chooseOpponentHandCards,
    chooseOpponentBoardCards,
    chooseOwnBoardCards,
    shuffleDeck,
    startSearchDeck,
    searchDeckAction,
    revealInkCards,
    nextTurn,
    updateLore,

    // End game actions
    surrender,
    declareVictory,
    respondToVictoryClaim,
    declareDraw,
    respondToDrawClaim,

    // Boost (stacked cards) actions
    boostFromDeck,
    boostFromHand,
    boostFromDiscard,
    boostFromBoard,
    revealStackedCard,
    moveStackedCard,

    // Alter (play card on top of another)
    alterFromHand,

    // Chat
    sendChatMessage,

    // Selection helpers
    toggleCardSelection,
    clearSelection,
  };
}
