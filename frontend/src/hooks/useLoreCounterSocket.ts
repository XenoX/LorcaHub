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
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [reconnectAttempt, setReconnectAttempt] = useState(0);
  const socketRef = useRef<Socket | null>(null);

  // Use refs for callbacks to avoid recreating socket on callback changes
  const onRoomNotFoundRef = useRef(onRoomNotFound);
  const onRoomClosedRef = useRef(onRoomClosed);
  const onTossRef = useRef(onToss);
  const tokenRef = useRef(token);

  // Store last role and display name for reconnection
  const lastRoleRef = useRef<Role | null>(null);
  const lastDisplayNameRef = useRef<string | null>(null);
  const [pendingRejoin, setPendingRejoin] = useState(false);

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

    // Clear reconnection data when roomId changes (new room)
    lastRoleRef.current = null;
    lastDisplayNameRef.current = null;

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
      setIsReconnecting(false);
      setReconnectAttempt(0);

      // Flag for rejoin if we had a previous role (reconnection scenario)
      if (lastRoleRef.current && lastDisplayNameRef.current) {
        console.log('[LoreCounter] Will attempt to rejoin room with role:', lastRoleRef.current);
        setPendingRejoin(true);
      }
    });

    newSocket.on('disconnect', (reason) => {
      console.log('[LoreCounter] Disconnected from socket, reason:', reason);
      setIsConnected(false);
      // Only start reconnecting if we had a role (we were in a room) and not a client-initiated disconnect
      if (lastRoleRef.current && reason !== 'io client disconnect') {
        setIsReconnecting(true);
        setReconnectAttempt(0);

        // If server disconnected us, Socket.IO won't auto-reconnect, so we force it
        if (reason === 'io server disconnect') {
          console.log('[LoreCounter] Server disconnected us, forcing reconnection...');
          newSocket.connect();
        }
      }
    });

    newSocket.on('connect_error', (err) => {
      console.error('[LoreCounter] Connection error:', err);
    });

    // Reconnection events
    newSocket.io.on('reconnect_attempt', (attempt) => {
      console.log(`[LoreCounter] Reconnection attempt ${attempt}/5`);
      setReconnectAttempt(attempt);
      setIsReconnecting(true);
    });

    newSocket.io.on('reconnect', () => {
      console.log('[LoreCounter] Reconnected successfully');
      setIsReconnecting(false);
      setReconnectAttempt(0);
    });

    newSocket.io.on('reconnect_failed', () => {
      console.log('[LoreCounter] All reconnection attempts failed');
      setIsReconnecting(false);
      setReconnectAttempt(0);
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

    newSocket.on('loreCounter:participantReconnected', ({ oldSocketId, newSocketId, displayName }: { oldSocketId: string; newSocketId: string; role: Role; displayName: string }) => {
      console.log(`[LoreCounter] Participant ${displayName} reconnected (${oldSocketId} -> ${newSocketId})`);
      setParticipants((prev) => prev.map((p) =>
        p.socketId === oldSocketId
          ? { ...p, socketId: newSocketId }
          : p
      ));
    });

    newSocket.on('loreCounter:participantDisconnected', ({ displayName }: { socketId: string; displayName: string }) => {
      console.log(`[LoreCounter] Participant ${displayName} disconnected (waiting for reconnect)`);
      // Optionally mark participant as disconnected in UI
    });

    newSocket.on('loreCounter:roomClosed', () => {
      setError('ROOM_CLOSED');
      setMyRole(null);
      setSharedState(null);
      // Clear reconnection data - room no longer exists
      lastRoleRef.current = null;
      lastDisplayNameRef.current = null;
      onRoomClosedRef.current?.();
    });

    newSocket.on('loreCounter:kicked', () => {
      console.log('[LoreCounter] Kicked from room by administrator');
      setError('KICKED');
      setMyRole(null);
      setSharedState(null);
      // Clear reconnection data - we were kicked
      lastRoleRef.current = null;
      lastDisplayNameRef.current = null;
      setIsReconnecting(false);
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

  // Handle pending rejoin after reconnection
  useEffect(() => {
    if (!pendingRejoin || !isConnected || !socketRef.current || !roomId) return;
    if (!lastRoleRef.current || !lastDisplayNameRef.current) {
      setPendingRejoin(false);
      return;
    }

    // Creator should rejoin as spectator (same permissions, but 'creator' role can't be joined)
    const role = lastRoleRef.current === 'creator' ? 'spectator' : lastRoleRef.current;
    const displayName = lastDisplayNameRef.current;
    console.log('[LoreCounter] Attempting to rejoin room with role:', role, '(was:', lastRoleRef.current, ')');

    socketRef.current.emit(
      'loreCounter:join',
      { roomId, role, displayName },
      (response: JoinRoomResponse) => {
        setPendingRejoin(false);
        if (response.success && response.state && response.participants) {
          setSharedState(response.state);
          setParticipants(response.participants);
          setMyRole(response.myRole || role);
          setCreatorSocketId(response.creatorSocketId || null);
          if (response.availableRoles) {
            setAvailableRoles(response.availableRoles);
          }
          console.log('[LoreCounter] Successfully rejoined room with role:', response.myRole || role);
        } else {
          console.error('[LoreCounter] Failed to rejoin room:', response.error);
          lastRoleRef.current = null;
          lastDisplayNameRef.current = null;
          if (response.error === 'ROOM_NOT_FOUND') {
            onRoomNotFoundRef.current?.();
          }
        }
      }
    );
  }, [pendingRejoin, isConnected, roomId]);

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
            // Store for reconnection
            lastRoleRef.current = 'creator';
            lastDisplayNameRef.current = displayName;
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
            // Store for reconnection
            lastRoleRef.current = response.myRole || role;
            lastDisplayNameRef.current = displayName;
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
    // Clear reconnection data
    lastRoleRef.current = null;
    lastDisplayNameRef.current = null;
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

  // Kick a participant (creator only)
  const kickParticipant = useCallback((targetSocketId: string): Promise<boolean> => {
    return new Promise((resolve) => {
      if (!socketRef.current || !roomId) {
        resolve(false);
        return;
      }
      socketRef.current.emit(
        'loreCounter:kickParticipant',
        { roomId, targetSocketId },
        (response: { success: boolean; error?: string }) => {
          if (!response.success) {
            console.error('[LoreCounter] Kick failed:', response.error);
          }
          resolve(response.success);
        }
      );
    });
  }, [roomId]);

  // Emit toss result to all participants
  const emitToss = useCallback((winner: 1 | 2) => {
    if (!socketRef.current || !roomId) return;
    socketRef.current.emit('loreCounter:toss', { roomId, winner });
  }, [roomId]);

  // Force reconnect
  const reconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.connect();
    }
  }, []);

  // Disconnect and clear reconnection data (for switching to a new room)
  const disconnectAndClear = useCallback(() => {
    lastRoleRef.current = null;
    lastDisplayNameRef.current = null;
    setMyRole(null);
    setSharedState(null);
    setParticipants([]);
    setIsReconnecting(false);
    setReconnectAttempt(0);
    setError(null);
    if (socketRef.current) {
      socketRef.current.disconnect();
    }
  }, []);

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
    isReconnecting,
    reconnectAttempt,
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
    kickParticipant,
    emitToss,
    reconnect,
    disconnectAndClear,
    canInteractWithPlayer,
    canModifyPlayerName,
    canControlTimer,
    canModifyColors,
    canResetScores,
    isCreator,
  };
}
