import { useEffect, useState, useCallback, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from '../contexts/AuthContext';
import type {
  DuelGameState,
  SpectatorGameState,
  DuelAction,
  DuelChatMessage,
  DuelRoomPlayer,
  PlayerRole,
  DuelRoomStatus,
  GamePhase,
  TossResult,
  CardInGame,
} from '../types/duel.types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export interface DuelSocketEvents {
  onPlayerJoined?: (player: DuelRoomPlayer, role: 'host' | 'guest') => void;
  onPlayerLeft?: (playerId: string, role: 'host' | 'guest') => void;
  onDeckSelected?: (data: { playerId: string; playerNumber: 1 | 2; deck: { id: string; name: string; colors: string[] } }) => void;
  onPlayerReady?: (data: { playerId: string; playerNumber: 1 | 2; mulliganCount?: number }) => void;
  onPlayerUnready?: (data: { playerId: string; playerNumber: 1 | 2 }) => void;
  onTossResult?: (result: TossResult) => void;
  onRoomStatusChanged?: (status: DuelRoomStatus) => void;
  onGameStarted?: (data: { phase: GamePhase; currentTurn: number; activePlayer: 1 | 2 }) => void;
  onStateSync?: (state: DuelGameState | SpectatorGameState) => void;
  onActionPerformed?: (action: DuelAction) => void;
  onPrivateAction?: (action: DuelAction) => void;
  onOpponentAction?: (data: { type: string; playerNumber: 1 | 2; summary: string; toInk?: number; toHand?: number; toTop?: number; toBottom?: number; toDiscard?: number; shuffled?: number; scryCount?: number }) => void;
  onTurnChanged?: (data: { turn: number; activePlayer: 1 | 2 }) => void;
  onLoreUpdated?: (data: { playerNumber: 1 | 2; lore: number; delta: number }) => void;
  onCardRevealed?: (data: { playerNumber: 1 | 2; card: { instanceId: string; cardId: string; name: string; imageUrl: string; imageUrls?: Record<string, string>; cardNames?: Record<string, string>; cardType?: string }; context: string; handIndex?: number }) => void;
  onHandCardsChosen?: (data: { chooserPlayerNumber: 1 | 2; targetPlayerNumber: 1 | 2; cardIndices: number[]; cardInstanceIds: string[] }) => void;
  onBoardCardsChosen?: (data: { chooserPlayerNumber: 1 | 2; targetPlayerNumber: 1 | 2; cardInstanceIds: string[] }) => void;
  onFullHandRevealed?: (data: { playerNumber: 1 | 2; cards: { instanceId: string; cardId: string; name: string; imageUrl: string; imageUrls?: Record<string, string>; cardNames?: Record<string, string>; cardType?: string }[] }) => void;
  onInkCardsRevealed?: (data: { playerNumber: 1 | 2; cards: { instanceId: string; cardId: string; name: string; imageUrl?: string; isTapped: boolean }[] }) => void;
  onRevealedScryState?: (data: { playerNumber: 1 | 2; scryState: import('../types/duel.types').ScryState }) => void;
  onScryHidden?: (data: { playerNumber: 1 | 2 }) => void;
  onVictoryClaimed?: (data: { claimedBy: 1 | 2 }) => void;
  onVictoryResponse?: (data: { confirmed: boolean }) => void;
  onGameCompleted?: (data: { winnerId: string | null; reason: 'surrender' | 'victory_confirmed' | 'timeout' | 'draw' }) => void;
  onDrawClaimed?: (data: { claimedBy: 1 | 2 }) => void;
  onDrawResponse?: (data: { confirmed: boolean }) => void;
  onGameResult?: (data: { gameWinnerId: string | null; reason: 'surrender' | 'victory_confirmed' | 'draw'; matchScore: { player1Wins: number; player2Wins: number; draws: number }; matchComplete: boolean; matchWinnerId: string | null }) => void;
  onNextGameReady?: (data: { gameNumber: number }) => void;
  onDeckChanged?: (data: { playerNumber: 1 | 2; playerId: string; deck: { id: string; name: string; colors: string[] } }) => void;
  onChatMessage?: (message: DuelChatMessage) => void;
  onSpectatorJoined?: (data: { spectator: { id: string; username: string | null; discordUsername: string | null } }) => void;
  onSpectatorLeft?: (data: { spectatorId: string }) => void;
  onSpectatorsKicked?: () => void;
  onUserKicked?: (data: { userId: string; role: 'guest' | 'spectator' }) => void;
  onDecksReset?: () => void;
  onPlayerConnectionStatus?: (data: { playerId: string; playerNumber: 1 | 2; isConnected: boolean }) => void;
  onRoomClosed?: (data: { roomId: string }) => void;
  onRematchCreated?: (data: { newRoomId: string; initiatorId: string; initiatorName: string }) => void;
  onRoomOptionsChanged?: (data: { format: string; matchFormat: string; allowSpectators: boolean; spectatorCanSeeHands: boolean; trainingMode: boolean; revealedHands: boolean; decksReset?: boolean }) => void;
  onPlaymatUpdated?: (data: { playerNumber: 1 | 2; playmatUrl: string | null }) => void;
  onSearchDeckCards?: (data: { deck: CardInGame[] }) => void;
  onActionCardActive?: (data: { card: CardInGame; ownerPlayerNumber: 1 | 2; playedAtTurn: number }) => void;
  onActionCardDismissed?: (data: { dismissedBy: 1 | 2 }) => void;
  onError?: (error: { code?: string; message: string }) => void;
}

interface UseDuelSocketOptions {
  roomId?: string;
  roomCode?: string;
  events?: DuelSocketEvents;
}

export function useDuelSocket({ roomId, roomCode, events }: UseDuelSocketOptions) {
  const { token } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [myRole, setMyRole] = useState<PlayerRole | null>(null);
  const [currentRoomId, setCurrentRoomId] = useState<string | null>(null);
  const [currentRoomCode, setCurrentRoomCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [playmats, setPlaymats] = useState<{ player1?: string; player2?: string }>({});
  const socketRef = useRef<Socket | null>(null);

  // Refs for callbacks
  const eventsRef = useRef(events);
  const tokenRef = useRef(token);

  // Keep refs up to date
  useEffect(() => {
    eventsRef.current = events;
    tokenRef.current = token;
  }, [events, token]);

  // Connect to socket
  useEffect(() => {
    if (!roomId && !roomCode) return;

    const newSocket = io(API_URL, {
      auth: tokenRef.current ? { token: tokenRef.current } : undefined,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 10,
    });

    socketRef.current = newSocket;

    newSocket.on('connect', () => {
      setIsConnected(true);

      // Auto-join room on connect/reconnect
      if (roomCode) {
        newSocket.emit('duel:join-room', roomCode);
      } else if (roomId) {
        newSocket.emit('duel:join-room-by-id', roomId);
      }
    });

    newSocket.on('disconnect', () => {
      setIsConnected(false);
    });

    newSocket.on('connect_error', () => {
      setError('CONNECTION_ERROR');
    });

    // Room events
    newSocket.on('duel:joined', (data: { roomId: string; roomCode: string; role: PlayerRole; playmats?: { player1?: string; player2?: string } }) => {
      setCurrentRoomId(data.roomId);
      setCurrentRoomCode(data.roomCode);
      setMyRole(data.role);
      setError(null);
      if (data.playmats) {
        setPlaymats(data.playmats);
      }
    });

    newSocket.on('duel:player-joined', (data: { player: DuelRoomPlayer; role: 'host' | 'guest' }) => {
      eventsRef.current?.onPlayerJoined?.(data.player, data.role);
    });

    newSocket.on('duel:player-left', (data: { playerId: string; role: 'host' | 'guest' }) => {
      eventsRef.current?.onPlayerLeft?.(data.playerId, data.role);
    });

    newSocket.on('duel:deck-selected', (data: { playerId: string; playerNumber: 1 | 2; deck: { id: string; name: string; colors: string[] } }) => {
      eventsRef.current?.onDeckSelected?.(data);
    });

    newSocket.on('duel:player-ready', (data: { playerId: string; playerNumber: 1 | 2; mulliganCount?: number }) => {
      eventsRef.current?.onPlayerReady?.(data);
    });

    newSocket.on('duel:player-unready', (data: { playerId: string; playerNumber: 1 | 2 }) => {
      eventsRef.current?.onPlayerUnready?.(data);
    });

    newSocket.on('duel:toss-result', (data: TossResult) => {
      eventsRef.current?.onTossResult?.(data);
    });

    newSocket.on('duel:room-status-changed', (data: { status: DuelRoomStatus }) => {
      eventsRef.current?.onRoomStatusChanged?.(data.status);
    });

    newSocket.on('duel:playmat-updated', (data: { playerNumber: 1 | 2; playmatUrl: string | null }) => {
      setPlaymats(prev => ({
        ...prev,
        [data.playerNumber === 1 ? 'player1' : 'player2']: data.playmatUrl || undefined,
      }));
      eventsRef.current?.onPlaymatUpdated?.(data);
    });

    // Game events
    newSocket.on('duel:game-started', (data: { phase: GamePhase; currentTurn: number; activePlayer: 1 | 2 }) => {
      eventsRef.current?.onGameStarted?.(data);
    });

    newSocket.on('duel:state-sync', (state: DuelGameState | SpectatorGameState) => {
      eventsRef.current?.onStateSync?.(state);
    });

    newSocket.on('duel:action-performed', (action: DuelAction) => {
      eventsRef.current?.onActionPerformed?.(action);
    });

    newSocket.on('duel:private-action', (action: DuelAction) => {
      eventsRef.current?.onPrivateAction?.(action);
    });

    newSocket.on('duel:opponent-action', (data: { type: string; playerNumber: 1 | 2; summary: string; toInk?: number; toHand?: number; toTop?: number; toBottom?: number; toDiscard?: number; shuffled?: number; scryCount?: number }) => {
      eventsRef.current?.onOpponentAction?.(data);
    });

    newSocket.on('duel:turn-changed', (data: { turn: number; activePlayer: 1 | 2 }) => {
      eventsRef.current?.onTurnChanged?.(data);
    });

    newSocket.on('duel:lore-updated', (data: { playerNumber: 1 | 2; lore: number; delta: number }) => {
      eventsRef.current?.onLoreUpdated?.(data);
    });

    newSocket.on('duel:card-revealed', (data: { playerNumber: 1 | 2; card: { instanceId: string; cardId: string; name: string; imageUrl: string; imageUrls?: Record<string, string>; cardNames?: Record<string, string>; cardType?: string }; context: string; handIndex?: number }) => {
      eventsRef.current?.onCardRevealed?.(data);
    });

    newSocket.on('duel:hand-cards-chosen', (data: { chooserPlayerNumber: 1 | 2; targetPlayerNumber: 1 | 2; cardIndices: number[]; cardInstanceIds: string[] }) => {
      eventsRef.current?.onHandCardsChosen?.(data);
    });

    newSocket.on('duel:board-cards-chosen', (data: { chooserPlayerNumber: 1 | 2; targetPlayerNumber: 1 | 2; cardInstanceIds: string[] }) => {
      eventsRef.current?.onBoardCardsChosen?.(data);
    });

    newSocket.on('duel:full-hand-revealed', (data: { playerNumber: 1 | 2; cards: { instanceId: string; cardId: string; name: string; imageUrl: string; imageUrls?: Record<string, string>; cardNames?: Record<string, string>; cardType?: string }[] }) => {
      eventsRef.current?.onFullHandRevealed?.(data);
    });

    newSocket.on('duel:ink-cards-revealed', (data: { playerNumber: 1 | 2; cards: { instanceId: string; cardId: string; name: string; imageUrl?: string; isTapped: boolean }[] }) => {
      eventsRef.current?.onInkCardsRevealed?.(data);
    });

    // Scry reveal events
    newSocket.on('duel:revealed-scry-state', (data: { playerNumber: 1 | 2; scryState: import('../types/duel.types').ScryState }) => {
      eventsRef.current?.onRevealedScryState?.(data);
    });

    newSocket.on('duel:scry-hidden', (data: { playerNumber: 1 | 2 }) => {
      eventsRef.current?.onScryHidden?.(data);
    });

    // Victory events
    newSocket.on('duel:victory-claimed', (data: { claimedBy: 1 | 2 }) => {
      eventsRef.current?.onVictoryClaimed?.(data);
    });

    newSocket.on('duel:victory-response', (data: { confirmed: boolean }) => {
      eventsRef.current?.onVictoryResponse?.(data);
    });

    newSocket.on('duel:game-completed', (data: { winnerId: string | null; reason: 'surrender' | 'victory_confirmed' | 'timeout' | 'draw' }) => {
      eventsRef.current?.onGameCompleted?.(data);
    });

    // Draw events
    newSocket.on('duel:draw-claimed', (data: { claimedBy: 1 | 2 }) => {
      eventsRef.current?.onDrawClaimed?.(data);
    });

    newSocket.on('duel:draw-response', (data: { confirmed: boolean }) => {
      eventsRef.current?.onDrawResponse?.(data);
    });

    // Multi-game match events
    newSocket.on('duel:game-result', (data: { gameWinnerId: string | null; reason: 'surrender' | 'victory_confirmed' | 'draw'; matchScore: { player1Wins: number; player2Wins: number; draws: number }; matchComplete: boolean; matchWinnerId: string | null }) => {
      eventsRef.current?.onGameResult?.(data);
    });

    newSocket.on('duel:next-game-ready', (data: { gameNumber: number }) => {
      eventsRef.current?.onNextGameReady?.(data);
    });

    newSocket.on('duel:deck-changed', (data: { playerNumber: 1 | 2; playerId: string; deck: { id: string; name: string; colors: string[] } }) => {
      eventsRef.current?.onDeckChanged?.(data);
    });

    // Chat events
    newSocket.on('duel:chat-message', (message: DuelChatMessage) => {
      eventsRef.current?.onChatMessage?.(message);
    });

    // Spectator events
    newSocket.on('duel:spectator-joined', (data: { spectator: { id: string; username: string | null; discordUsername: string | null } }) => {
      eventsRef.current?.onSpectatorJoined?.(data);
    });

    newSocket.on('duel:spectator-left', (data: { spectatorId: string }) => {
      eventsRef.current?.onSpectatorLeft?.(data);
    });

    newSocket.on('duel:spectators-kicked', () => {
      eventsRef.current?.onSpectatorsKicked?.();
    });

    newSocket.on('duel:user-kicked', (data: { userId: string; role: 'guest' | 'spectator' }) => {
      eventsRef.current?.onUserKicked?.(data);
    });

    newSocket.on('duel:decks-reset', () => {
      eventsRef.current?.onDecksReset?.();
    });

    newSocket.on('duel:player-connection-status', (data: { playerId: string; playerNumber: 1 | 2; isConnected: boolean }) => {
      eventsRef.current?.onPlayerConnectionStatus?.(data);
    });

    newSocket.on('duel:room-closed', (data: { roomId: string }) => {
      eventsRef.current?.onRoomClosed?.(data);
    });

    newSocket.on('duel:rematch-created', (data: { newRoomId: string; initiatorId: string; initiatorName: string }) => {
      eventsRef.current?.onRematchCreated?.(data);
    });

    newSocket.on('duel:room-options-changed', (data: { format: string; matchFormat: string; allowSpectators: boolean; spectatorCanSeeHands: boolean; trainingMode: boolean; revealedHands: boolean; decksReset?: boolean }) => {
      eventsRef.current?.onRoomOptionsChanged?.(data);
    });

    // Search deck cards event
    newSocket.on('duel:search-deck-cards', (data: { deck: CardInGame[] }) => {
      eventsRef.current?.onSearchDeckCards?.(data);
    });

    // Action card events
    newSocket.on('duel:action-card-active', (data: { card: CardInGame; ownerPlayerNumber: 1 | 2; playedAtTurn: number }) => {
      eventsRef.current?.onActionCardActive?.(data);
    });

    newSocket.on('duel:action-card-dismissed', (data: { dismissedBy: 1 | 2 }) => {
      eventsRef.current?.onActionCardDismissed?.(data);
    });

    // Error events
    newSocket.on('error', (error: { message: string }) => {
      setError(error.message);
      eventsRef.current?.onError?.(error);
    });

    newSocket.on('duel:error', (error: { code: string; message: string }) => {
      setError(error.message);
      eventsRef.current?.onError?.(error);
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
      socketRef.current = null;
    };
  }, [roomId, roomCode]);

  // Leave room
  const leaveRoom = useCallback(() => {
    if (!socketRef.current || !currentRoomId) return;
    socketRef.current.emit('duel:leave-room', currentRoomId);
    setMyRole(null);
    setCurrentRoomId(null);
    setCurrentRoomCode(null);
  }, [currentRoomId]);

  // Game actions via socket
  const sendAction = useCallback((action: string, payload?: Record<string, unknown>) => {
    if (!socketRef.current || !currentRoomId) return;
    socketRef.current.emit('duel:action', {
      roomId: currentRoomId,
      action,
      payload,
    });
  }, [currentRoomId]);

  // Specific game actions
  const draw = useCallback(() => sendAction('draw'), [sendAction]);

  const play = useCallback((instanceId: string) => sendAction('play', { instanceId }), [sendAction]);

  const ink = useCallback((source: 'hand' | 'deck' | 'board', instanceId?: string, reveal?: boolean) => {
    sendAction('ink', { source, instanceId, reveal });
  }, [sendAction]);

  const tap = useCallback((instanceId: string, shouldTap: boolean) => {
    sendAction('tap', { instanceId, tap: shouldTap });
  }, [sendAction]);

  const discard = useCallback((instanceId: string) => {
    sendAction('discard', { instanceId });
  }, [sendAction]);

  const moveToDiscard = useCallback((instanceId: string) => {
    sendAction('move-to-discard', { instanceId });
  }, [sendAction]);

  const addMarker = useCallback((instanceId: string, type: 'damage' | 'color', value: number | string) => {
    sendAction('add-marker', { instanceId, type, value });
  }, [sendAction]);

  const removeMarker = useCallback((instanceId: string, markerId: string) => {
    sendAction('remove-marker', { instanceId, markerId });
  }, [sendAction]);

  const modifyDamage = useCallback((instanceId: string, newDamageValue: number) => {
    sendAction('modify-damage', { instanceId, newDamageValue });
  }, [sendAction]);

  const moveToLocation = useCallback((cardInstanceId: string, locationInstanceId: string) => {
    sendAction('move-to-location', { cardInstanceId, locationInstanceId });
  }, [sendAction]);

  const leaveLocation = useCallback((cardInstanceId: string) => {
    sendAction('leave-location', { cardInstanceId });
  }, [sendAction]);

  const scry = useCallback((count: number) => {
    sendAction('scry', { count });
  }, [sendAction]);

  const completeScry = useCallback((destinations: { toHand: string[]; toTop: string[]; toBottom: string[]; toInk: string[]; toDiscard: string[] }) => {
    sendAction('scry-complete', destinations);
  }, [sendAction]);

  const revealTop = useCallback(() => sendAction('reveal-top'), [sendAction]);

  const shuffle = useCallback(() => sendAction('shuffle'), [sendAction]);

  const nextTurn = useCallback(() => sendAction('next-turn'), [sendAction]);

  const updateLore = useCallback((delta: number) => {
    sendAction('update-lore', { delta });
  }, [sendAction]);

  const surrender = useCallback(() => sendAction('surrender'), [sendAction]);

  const declareVictory = useCallback(() => sendAction('declare-victory'), [sendAction]);

  const respondToVictory = useCallback((confirm: boolean) => {
    sendAction('victory-response', { confirm });
  }, [sendAction]);

  const declareDraw = useCallback(() => sendAction('declare-draw'), [sendAction]);

  const respondToDraw = useCallback((confirm: boolean) => {
    sendAction('draw-response', { confirm });
  }, [sendAction]);

  const dismissActionCard = useCallback(() => sendAction('dismiss-action-card'), [sendAction]);

  // Playmat update
  const updatePlaymat = useCallback((playmatUrl: string | null) => {
    if (socketRef.current && currentRoomId) {
      socketRef.current.emit('duel:update-playmat', { roomId: currentRoomId, playmatUrl });
    }
  }, [currentRoomId]);

  // Reconnect
  const reconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.connect();
    }
  }, []);

  return {
    socket,
    isConnected,
    myRole,
    currentRoomId,
    currentRoomCode,
    error,
    playmats,
    leaveRoom,
    reconnect,
    updatePlaymat,
    actions: {
      draw,
      play,
      ink,
      tap,
      discard,
      moveToDiscard,
      addMarker,
      removeMarker,
      modifyDamage,
      moveToLocation,
      leaveLocation,
      scry,
      completeScry,
      revealTop,
      shuffle,
      nextTurn,
      updateLore,
      surrender,
      declareVictory,
      respondToVictory,
      declareDraw,
      respondToDraw,
      dismissActionCard,
    },
  };
}
