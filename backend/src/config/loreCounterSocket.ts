import { Server } from 'socket.io';
import { AuthenticatedSocket } from './socket';
import {
  loreCounterRoomStore,
  Role,
  LorcanaColor,
  Participant,
  LoreCounterState,
} from '../services/loreCounter/LoreCounterRoomStore';

interface CreateRoomData {
  roomId: string;
  displayName: string;
  initialState?: Partial<LoreCounterState>;
}

interface JoinRoomData {
  roomId: string;
  role: Role;
  displayName: string;
}

interface UpdateScoreData {
  roomId: string;
  player: 1 | 2;
  delta: number;
}

interface UpdatePlayerNameData {
  roomId: string;
  player: 1 | 2;
  name: string;
}

interface UpdatePlayerColorData {
  roomId: string;
  player: 1 | 2;
  color: LorcanaColor;
}

interface UpdateTimerData {
  roomId: string;
  timerSeconds: number;
  timerRunning: boolean;
}

interface UpdateTimerDurationData {
  roomId: string;
  duration: number;
}

interface RoomIdData {
  roomId: string;
}

interface CreateRoomResponse {
  success: boolean;
  state?: LoreCounterState;
  participants?: Participant[];
  error?: string;
}

interface JoinRoomResponse {
  success: boolean;
  state?: LoreCounterState;
  participants?: Participant[];
  availableRoles?: { player1: boolean; player2: boolean; spectator: boolean };
  myRole?: Role;
  creatorSocketId?: string;
  error?: string;
}

interface CheckRoomResponse {
  exists: boolean;
  availableRoles?: { player1: boolean; player2: boolean; spectator: boolean };
}

/**
 * Check if a participant can modify a player's score
 */
function canModifyScore(participant: Participant, player: 1 | 2): boolean {
  // Creator and spectator can modify both
  if (participant.role === 'creator' || participant.role === 'spectator') {
    return true;
  }
  // Players can only modify their own score
  if (participant.role === 'player1' && player === 1) return true;
  if (participant.role === 'player2' && player === 2) return true;
  return false;
}

/**
 * Check if a participant can modify a player's name
 */
function canModifyName(participant: Participant, player: 1 | 2): boolean {
  // Creator can modify both
  if (participant.role === 'creator') return true;
  // Players can only modify their own name
  if (participant.role === 'player1' && player === 1) return true;
  if (participant.role === 'player2' && player === 2) return true;
  return false;
}

/**
 * Check if a participant is the creator
 */
function isCreator(participant: Participant): boolean {
  return participant.role === 'creator';
}

/**
 * Setup Lore Counter Socket.io handlers
 */
export function setupLoreCounterSocketHandlers(io: Server) {
  // Use a namespace for lore counter to separate from main socket
  const loreCounterNamespace = io.of('/lore-counter');

  // No authentication required for lore counter namespace
  loreCounterNamespace.on('connection', (socket: AuthenticatedSocket) => {
    console.log(`[LoreCounter] Socket connected: ${socket.id}`);

    /**
     * Check if a room exists and get available roles
     */
    socket.on('loreCounter:check', (data: RoomIdData, callback: (response: CheckRoomResponse) => void) => {
      const room = loreCounterRoomStore.getRoom(data.roomId);

      if (!room) {
        callback({ exists: false });
        return;
      }

      callback({
        exists: true,
        availableRoles: loreCounterRoomStore.getAvailableRoles(data.roomId),
      });
    });

    /**
     * Create a new room
     */
    socket.on('loreCounter:create', (data: CreateRoomData, callback: (response: CreateRoomResponse) => void) => {
      try {
        // Check if room already exists
        if (loreCounterRoomStore.getRoom(data.roomId)) {
          callback({ success: false, error: 'ROOM_ALREADY_EXISTS' });
          return;
        }

        const room = loreCounterRoomStore.createRoom(
          data.roomId,
          socket.id,
          data.displayName,
          socket.userId
        );

        // Apply initial state if provided
        if (data.initialState) {
          if (data.initialState.player1) {
            if (data.initialState.player1.name) {
              room.state.player1.name = data.initialState.player1.name;
            }
            if (data.initialState.player1.color) {
              room.state.player1.color = data.initialState.player1.color;
            }
          }
          if (data.initialState.player2) {
            if (data.initialState.player2.name) {
              room.state.player2.name = data.initialState.player2.name;
            }
            if (data.initialState.player2.color) {
              room.state.player2.color = data.initialState.player2.color;
            }
          }
          if (data.initialState.timerDuration) {
            room.state.timerDuration = data.initialState.timerDuration;
            room.state.timerSeconds = data.initialState.timerDuration;
          }
        }

        // Join the socket room
        socket.join(`loreCounter:${data.roomId}`);

        const serialized = loreCounterRoomStore.serializeRoom(room);
        callback({
          success: true,
          state: serialized.state,
          participants: serialized.participants,
        });

        console.log(`[LoreCounter] Room created: ${data.roomId} by ${data.displayName}`);
      } catch (error) {
        console.error('[LoreCounter] Error creating room:', error);
        callback({ success: false, error: 'CREATE_FAILED' });
      }
    });

    /**
     * Join an existing room
     */
    socket.on('loreCounter:join', (data: JoinRoomData, callback: (response: JoinRoomResponse) => void) => {
      try {
        const room = loreCounterRoomStore.getRoom(data.roomId);

        if (!room) {
          callback({ success: false, error: 'ROOM_NOT_FOUND' });
          return;
        }

        // Check if role is available
        if (!loreCounterRoomStore.isRoleAvailable(data.roomId, data.role)) {
          callback({
            success: false,
            error: 'ROLE_UNAVAILABLE',
            availableRoles: loreCounterRoomStore.getAvailableRoles(data.roomId),
          });
          return;
        }

        const participant = loreCounterRoomStore.joinRoom(
          data.roomId,
          socket.id,
          data.role,
          data.displayName,
          socket.userId
        );

        if (!participant) {
          callback({ success: false, error: 'JOIN_FAILED' });
          return;
        }

        // Update player name when joining as player1 or player2
        if (data.role === 'player1' || data.role === 'player2') {
          const playerNum = data.role === 'player1' ? 1 : 2;
          loreCounterRoomStore.updatePlayerName(data.roomId, playerNum, data.displayName);

          // Broadcast the name update to others in the room
          socket.to(`loreCounter:${data.roomId}`).emit('loreCounter:playerNameUpdated', {
            player: playerNum,
            name: data.displayName,
          });
        }

        // Join the socket room
        socket.join(`loreCounter:${data.roomId}`);

        // Notify others in the room
        socket.to(`loreCounter:${data.roomId}`).emit('loreCounter:participantJoined', participant);

        const serialized = loreCounterRoomStore.serializeRoom(room);
        callback({
          success: true,
          state: serialized.state,
          participants: serialized.participants,
          myRole: data.role,
          creatorSocketId: room.creatorSocketId,
        });

        console.log(`[LoreCounter] ${data.displayName} joined room ${data.roomId} as ${data.role}`);
      } catch (error) {
        console.error('[LoreCounter] Error joining room:', error);
        callback({ success: false, error: 'JOIN_FAILED' });
      }
    });

    /**
     * Leave a room
     */
    socket.on('loreCounter:leave', (data: RoomIdData) => {
      handleLeaveRoom(socket, io, data.roomId);
    });

    /**
     * Update score
     */
    socket.on('loreCounter:updateScore', (data: UpdateScoreData) => {
      const room = loreCounterRoomStore.getRoom(data.roomId);
      const participant = loreCounterRoomStore.getParticipantBySocket(data.roomId, socket.id);

      if (!room || !participant) return;

      // Permission check
      if (!canModifyScore(participant, data.player)) {
        console.log(`[LoreCounter] Permission denied for score update by ${participant.displayName}`);
        return;
      }

      const playerKey = data.player === 1 ? 'player1' : 'player2';
      const newScore = Math.max(0, room.state[playerKey].score + data.delta);
      loreCounterRoomStore.updateScore(data.roomId, data.player, newScore);

      // Broadcast to all in room (including sender for confirmation)
      loreCounterNamespace.to(`loreCounter:${data.roomId}`).emit('loreCounter:scoreUpdated', {
        player: data.player,
        score: newScore,
        updatedBy: participant.displayName,
      });
    });

    /**
     * Update player name
     */
    socket.on('loreCounter:updatePlayerName', (data: UpdatePlayerNameData) => {
      const participant = loreCounterRoomStore.getParticipantBySocket(data.roomId, socket.id);

      if (!participant) return;

      // Permission check
      if (!canModifyName(participant, data.player)) {
        console.log(`[LoreCounter] Permission denied for name update by ${participant.displayName}`);
        return;
      }

      loreCounterRoomStore.updatePlayerName(data.roomId, data.player, data.name);

      loreCounterNamespace.to(`loreCounter:${data.roomId}`).emit('loreCounter:playerNameUpdated', {
        player: data.player,
        name: data.name,
      });
    });

    /**
     * Update player color (creator only)
     */
    socket.on('loreCounter:updatePlayerColor', (data: UpdatePlayerColorData) => {
      const participant = loreCounterRoomStore.getParticipantBySocket(data.roomId, socket.id);

      if (!participant || !isCreator(participant)) {
        console.log(`[LoreCounter] Permission denied for color update`);
        return;
      }

      loreCounterRoomStore.updatePlayerColor(data.roomId, data.player, data.color);

      loreCounterNamespace.to(`loreCounter:${data.roomId}`).emit('loreCounter:playerColorUpdated', {
        player: data.player,
        color: data.color,
      });
    });

    /**
     * Update timer state (creator and spectator)
     */
    socket.on('loreCounter:updateTimer', (data: UpdateTimerData) => {
      const participant = loreCounterRoomStore.getParticipantBySocket(data.roomId, socket.id);

      if (!participant || (participant.role !== 'creator' && participant.role !== 'spectator')) {
        console.log(`[LoreCounter] Permission denied for timer update`);
        return;
      }

      const timerStartedAt = data.timerRunning ? Date.now() : null;
      loreCounterRoomStore.updateTimer(data.roomId, data.timerSeconds, data.timerRunning, timerStartedAt);

      loreCounterNamespace.to(`loreCounter:${data.roomId}`).emit('loreCounter:timerUpdated', {
        timerSeconds: data.timerSeconds,
        timerRunning: data.timerRunning,
        timerStartedAt,
      });
    });

    /**
     * Update timer duration (creator and spectator)
     */
    socket.on('loreCounter:updateTimerDuration', (data: UpdateTimerDurationData) => {
      const participant = loreCounterRoomStore.getParticipantBySocket(data.roomId, socket.id);

      if (!participant || (participant.role !== 'creator' && participant.role !== 'spectator')) {
        console.log(`[LoreCounter] Permission denied for timer duration update`);
        return;
      }

      loreCounterRoomStore.updateTimerDuration(data.roomId, data.duration);

      loreCounterNamespace.to(`loreCounter:${data.roomId}`).emit('loreCounter:timerDurationUpdated', {
        duration: data.duration,
      });
    });

    /**
     * Reset scores (creator only)
     */
    socket.on('loreCounter:resetScores', (data: RoomIdData) => {
      const participant = loreCounterRoomStore.getParticipantBySocket(data.roomId, socket.id);

      if (!participant || !isCreator(participant)) {
        console.log(`[LoreCounter] Permission denied for scores reset`);
        return;
      }

      loreCounterRoomStore.resetScores(data.roomId);

      loreCounterNamespace.to(`loreCounter:${data.roomId}`).emit('loreCounter:scoresReset', {
        resetBy: participant.displayName,
      });
    });

    /**
     * Toss (broadcast to all participants)
     */
    socket.on('loreCounter:toss', (data: { roomId: string; winner: 1 | 2 }) => {
      const room = loreCounterRoomStore.getRoom(data.roomId);
      const participant = loreCounterRoomStore.getParticipantBySocket(data.roomId, socket.id);

      if (!room || !participant) return;

      // Broadcast toss to all in room (including sender)
      loreCounterNamespace.to(`loreCounter:${data.roomId}`).emit('loreCounter:toss', {
        winner: data.winner,
        initiatedBy: participant.displayName,
      });

      console.log(`[LoreCounter] Toss in room ${data.roomId}: Player ${data.winner} wins (initiated by ${participant.displayName})`);
    });

    /**
     * Close room (creator only)
     */
    socket.on('loreCounter:closeRoom', (data: RoomIdData) => {
      const room = loreCounterRoomStore.getRoom(data.roomId);
      const participant = loreCounterRoomStore.getParticipantBySocket(data.roomId, socket.id);

      if (!room || !participant || !isCreator(participant)) {
        console.log(`[LoreCounter] Permission denied for room close`);
        return;
      }

      // Notify all participants
      loreCounterNamespace.to(`loreCounter:${data.roomId}`).emit('loreCounter:roomClosed', {
        closedBy: participant.displayName,
      });

      // Remove all sockets from the room
      loreCounterNamespace.in(`loreCounter:${data.roomId}`).socketsLeave(`loreCounter:${data.roomId}`);

      // Delete the room
      loreCounterRoomStore.deleteRoom(data.roomId);

      console.log(`[LoreCounter] Room ${data.roomId} closed by creator`);
    });

    /**
     * Handle disconnect
     */
    socket.on('disconnect', () => {
      console.log(`[LoreCounter] Socket disconnected: ${socket.id}`);

      // Find all rooms this socket was in and leave them
      const roomIds = loreCounterRoomStore.findRoomsBySocket(socket.id);

      for (const roomId of roomIds) {
        handleLeaveRoom(socket, io, roomId);
      }
    });
  });

  // Cleanup inactive rooms every hour
  setInterval(() => {
    const cleaned = loreCounterRoomStore.cleanupInactiveRooms();
    if (cleaned > 0) {
      console.log(`[LoreCounter] Cleaned up ${cleaned} inactive rooms`);
    }
  }, 60 * 60 * 1000);

  console.log('[LoreCounter] Socket handlers initialized');
}

/**
 * Handle leaving a room
 */
function handleLeaveRoom(socket: AuthenticatedSocket, io: Server, roomId: string) {
  const participant = loreCounterRoomStore.getParticipantBySocket(roomId, socket.id);

  if (!participant) return;

  const roomDeleted = loreCounterRoomStore.leaveRoom(roomId, socket.id);
  socket.leave(`loreCounter:${roomId}`);

  if (roomDeleted) {
    // Room was deleted (empty)
    console.log(`[LoreCounter] Room ${roomId} deleted (empty)`);
  } else {
    // Notify remaining participants
    io.of('/lore-counter').to(`loreCounter:${roomId}`).emit('loreCounter:participantLeft', {
      socketId: socket.id,
      role: participant.role,
      displayName: participant.displayName,
    });

    console.log(`[LoreCounter] ${participant.displayName} left room ${roomId}`);
  }
}
