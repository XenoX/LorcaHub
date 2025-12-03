import { useEffect, useState, useCallback, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from '../contexts/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export type LorcanaColor = 'Amber' | 'Amethyst' | 'Emerald' | 'Ruby' | 'Sapphire' | 'Steel';
export type Role = 'creator' | 'player1' | 'player2' | 'spectator';

export interface Participant {
  socketId: string;
  role: Role;
  displayName: string;
  userId?: string;
  joinedAt: Date;
}

export interface SharedState {
  player1: { name: string; score: number; color: LorcanaColor };
  player2: { name: string; score: number; color: LorcanaColor };
  timerDuration: number;
  timerSeconds: number;
  timerRunning: boolean;
  timerStartedAt: number | null;
}

interface UseLoreCounterSocketOptions {
  roomId: string | undefined;
  onRoomNotFound?: () => void;
  onRoomClosed?: () => void;
  onToss?: (winner: 1 | 2) => void;
}

interface CheckRoomResponse {
  exists: boolean;
  availableRoles?: { player1: boolean; player2: boolean; spectator: boolean };
}

interface CreateRoomResponse {
  success: boolean;
  state?: SharedState;
  participants?: Participant[];
  error?: string;
}

interface JoinRoomResponse {
  success: boolean;
  state?: SharedState;
  participants?: Participant[];
  availableRoles?: { player1: boolean; player2: boolean; spectator: boolean };
  myRole?: Role;
  creatorSocketId?: string;
  error?: string;
}

export function useLoreCounterSocket({ roomId, onRoomNotFound, onRoomClosed, onToss }: UseLoreCounterSocketOptions) {
  const { token } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [myRole, setMyRole] = useState<Role | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [sharedState, setSharedState] = useState<SharedState | null>(null);
  const [availableRoles, setAvailableRoles] = useState<{ player1: boolean; player2: boolean; spectator: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creatorSocketId, setCreatorSocketId] = useState<string | null>(null);
  const socketRef = useRef<Socket | null>(null);

  // Use refs for callbacks to avoid recreating socket on callback changes
  const onRoomNotFoundRef = useRef(onRoomNotFound);
  const onRoomClosedRef = useRef(onRoomClosed);
  const onTossRef = useRef(onToss);
  const tokenRef = useRef(token);

  // Keep refs up to date
  useEffect(() => {
    onRoomNotFoundRef.current = onRoomNotFound;
    onRoomClosedRef.current = onRoomClosed;
    onTossRef.current = onToss;
    tokenRef.current = token;
  }, [onRoomNotFound, onRoomClosed, onToss, token]);

  // Connect to socket when roomId is present
  useEffect(() => {
    if (!roomId) return;

    // Use namespace for lore counter
    const newSocket = io(`${API_URL}/lore-counter`, {
      auth: tokenRef.current ? { token: tokenRef.current } : undefined,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
    });

    socketRef.current = newSocket;

    newSocket.on('connect', () => {
      console.log('[LoreCounter] Connected to socket');
      setIsConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log('[LoreCounter] Disconnected from socket');
      setIsConnected(false);
    });

    newSocket.on('connect_error', (err) => {
      console.error('[LoreCounter] Connection error:', err);
      setError('CONNECTION_ERROR');
    });

    // Event listeners for state updates
    newSocket.on('loreCounter:scoreUpdated', ({ player, score }: { player: 1 | 2; score: number }) => {
      setSharedState((prev) => {
        if (!prev) return null;
        const playerKey = player === 1 ? 'player1' : 'player2';
        return {
          ...prev,
          [playerKey]: { ...prev[playerKey], score },
        };
      });
    });

    newSocket.on('loreCounter:playerNameUpdated', ({ player, name }: { player: 1 | 2; name: string }) => {
      setSharedState((prev) => {
        if (!prev) return null;
        const playerKey = player === 1 ? 'player1' : 'player2';
        return {
          ...prev,
          [playerKey]: { ...prev[playerKey], name },
        };
      });
    });

    newSocket.on('loreCounter:playerColorUpdated', ({ player, color }: { player: 1 | 2; color: LorcanaColor }) => {
      setSharedState((prev) => {
        if (!prev) return null;
        const playerKey = player === 1 ? 'player1' : 'player2';
        return {
          ...prev,
          [playerKey]: { ...prev[playerKey], color },
        };
      });
    });

    newSocket.on('loreCounter:timerUpdated', ({ timerSeconds, timerRunning, timerStartedAt }: { timerSeconds: number; timerRunning: boolean; timerStartedAt: number | null }) => {
      setSharedState((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          timerSeconds,
          timerRunning,
          timerStartedAt,
        };
      });
    });

    newSocket.on('loreCounter:timerDurationUpdated', ({ duration }: { duration: number }) => {
      setSharedState((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          timerDuration: duration,
        };
      });
    });

    newSocket.on('loreCounter:scoresReset', () => {
      setSharedState((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          player1: { ...prev.player1, score: 0 },
          player2: { ...prev.player2, score: 0 },
        };
      });
    });

    newSocket.on('loreCounter:participantJoined', (participant: Participant) => {
      setParticipants((prev) => [...prev, participant]);
      // Update available roles
      if (participant.role === 'player1') {
        setAvailableRoles((prev) => prev ? { ...prev, player1: false } : null);
      } else if (participant.role === 'player2') {
        setAvailableRoles((prev) => prev ? { ...prev, player2: false } : null);
      }
    });

    newSocket.on('loreCounter:participantLeft', ({ socketId, role }: { socketId: string; role: Role; displayName: string }) => {
      setParticipants((prev) => prev.filter((p) => p.socketId !== socketId));
      // Update available roles
      if (role === 'player1') {
        setAvailableRoles((prev) => prev ? { ...prev, player1: true } : null);
      } else if (role === 'player2') {
        setAvailableRoles((prev) => prev ? { ...prev, player2: true } : null);
      }
    });

    newSocket.on('loreCounter:roomClosed', () => {
      setError('ROOM_CLOSED');
      setMyRole(null);
      setSharedState(null);
      onRoomClosedRef.current?.();
    });

    newSocket.on('loreCounter:toss', ({ winner }: { winner: 1 | 2 }) => {
      onTossRef.current?.(winner);
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
      socketRef.current = null;
    };
  }, [roomId]); // Only depend on roomId - refs handle the rest

  // Check if room exists
  const checkRoom = useCallback((): Promise<CheckRoomResponse> => {
    return new Promise((resolve) => {
      if (!socketRef.current || !roomId) {
        resolve({ exists: false });
        return;
      }

      socketRef.current.emit('loreCounter:check', { roomId }, (response: CheckRoomResponse) => {
        if (response.exists && response.availableRoles) {
          setAvailableRoles(response.availableRoles);
        }
        resolve(response);
      });
    });
  }, [roomId]);

  // Create a new room
  const createRoom = useCallback((displayName: string, initialState?: Partial<SharedState>): Promise<boolean> => {
    return new Promise((resolve) => {
      if (!socketRef.current || !roomId) {
        resolve(false);
        return;
      }

      socketRef.current.emit(
        'loreCounter:create',
        { roomId, displayName, initialState },
        (response: CreateRoomResponse) => {
          if (response.success && response.state && response.participants) {
            setSharedState(response.state);
            setParticipants(response.participants);
            setMyRole('creator');
            setCreatorSocketId(socketRef.current?.id || null);
            setAvailableRoles({ player1: true, player2: true, spectator: true });
          } else {
            setError(response.error || 'CREATE_FAILED');
          }
          resolve(response.success);
        }
      );
    });
  }, [roomId]);

  // Join an existing room
  const joinRoom = useCallback((role: Role, displayName: string): Promise<boolean> => {
    return new Promise((resolve) => {
      if (!socketRef.current || !roomId) {
        resolve(false);
        return;
      }

      socketRef.current.emit(
        'loreCounter:join',
        { roomId, role, displayName },
        (response: JoinRoomResponse) => {
          if (response.success && response.state && response.participants) {
            setSharedState(response.state);
            setParticipants(response.participants);
            setMyRole(response.myRole || role);
            setCreatorSocketId(response.creatorSocketId || null);
            if (response.availableRoles) {
              setAvailableRoles(response.availableRoles);
            }
          } else {
            setError(response.error || 'JOIN_FAILED');
            if (response.error === 'ROOM_NOT_FOUND') {
              onRoomNotFoundRef.current?.();
            }
          }
          resolve(response.success);
        }
      );
    });
  }, [roomId]);

  // Leave room
  const leaveRoom = useCallback(() => {
    if (!socketRef.current || !roomId) return;
    socketRef.current.emit('loreCounter:leave', { roomId });
    setMyRole(null);
    setSharedState(null);
    setParticipants([]);
  }, [roomId]);

  // Update score
  const updateScore = useCallback((player: 1 | 2, delta: number) => {
    if (!socketRef.current || !roomId) return;
    socketRef.current.emit('loreCounter:updateScore', { roomId, player, delta });
  }, [roomId]);

  // Update player name
  const updatePlayerName = useCallback((player: 1 | 2, name: string) => {
    if (!socketRef.current || !roomId) return;
    socketRef.current.emit('loreCounter:updatePlayerName', { roomId, player, name });
  }, [roomId]);

  // Update player color (creator only)
  const updatePlayerColor = useCallback((player: 1 | 2, color: LorcanaColor) => {
    if (!socketRef.current || !roomId) return;
    socketRef.current.emit('loreCounter:updatePlayerColor', { roomId, player, color });
  }, [roomId]);

  // Update timer (creator only)
  const updateTimer = useCallback((timerSeconds: number, timerRunning: boolean) => {
    if (!socketRef.current || !roomId) return;
    socketRef.current.emit('loreCounter:updateTimer', { roomId, timerSeconds, timerRunning });
  }, [roomId]);

  // Update timer duration (creator only)
  const updateTimerDuration = useCallback((duration: number) => {
    if (!socketRef.current || !roomId) return;
    socketRef.current.emit('loreCounter:updateTimerDuration', { roomId, duration });
  }, [roomId]);

  // Reset scores (creator only)
  const resetScores = useCallback(() => {
    if (!socketRef.current || !roomId) return;
    socketRef.current.emit('loreCounter:resetScores', { roomId });
  }, [roomId]);

  // Close room (creator only)
  const closeRoom = useCallback(() => {
    if (!socketRef.current || !roomId) return;
    socketRef.current.emit('loreCounter:closeRoom', { roomId });
    setMyRole(null);
    setSharedState(null);
  }, [roomId]);

  // Emit toss result to all participants
  const emitToss = useCallback((winner: 1 | 2) => {
    if (!socketRef.current || !roomId) return;
    socketRef.current.emit('loreCounter:toss', { roomId, winner });
  }, [roomId]);

  // Permission helpers
  const canInteractWithPlayer = useCallback((player: 1 | 2): boolean => {
    if (!myRole) return false;
    if (myRole === 'creator' || myRole === 'spectator') return true;
    if (myRole === 'player1' && player === 1) return true;
    if (myRole === 'player2' && player === 2) return true;
    return false;
  }, [myRole]);

  const canModifyPlayerName = useCallback((player: 1 | 2): boolean => {
    if (!myRole) return false;
    if (myRole === 'creator') return true;
    if (myRole === 'player1' && player === 1) return true;
    if (myRole === 'player2' && player === 2) return true;
    return false;
  }, [myRole]);

  const canControlTimer = useCallback((): boolean => {
    return myRole === 'creator' || myRole === 'spectator';
  }, [myRole]);

  const canModifyColors = useCallback((): boolean => {
    return myRole === 'creator';
  }, [myRole]);

  const canResetScores = useCallback((): boolean => {
    return myRole === 'creator';
  }, [myRole]);

  const isCreator = useCallback((): boolean => {
    return myRole === 'creator';
  }, [myRole]);

  return {
    socket,
    isConnected,
    myRole,
    participants,
    sharedState,
    availableRoles,
    error,
    creatorSocketId,
    checkRoom,
    createRoom,
    joinRoom,
    leaveRoom,
    updateScore,
    updatePlayerName,
    updatePlayerColor,
    updateTimer,
    updateTimerDuration,
    resetScores,
    closeRoom,
    emitToss,
    canInteractWithPlayer,
    canModifyPlayerName,
    canControlTimer,
    canModifyColors,
    canResetScores,
    isCreator,
  };
}
