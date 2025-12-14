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

// Store pending disconnections for grace period (socketId -> timeout)
const pendingDisconnections = new Map<string, { timeout: NodeJS.Timeout; roomId: string; participant: Participant }>();

// Grace period before removing participant (30 seconds)
const DISCONNECT_GRACE_PERIOD = 30000;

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
    socket.on('loreCounter:check', async (data: RoomIdData, callback: (response: CheckRoomResponse) => void) => {
      const room = await loreCounterRoomStore.getRoom(data.roomId);

      if (!room) {
        callback({ exists: false });
        return;
      }

      callback({
        exists: true,
        availableRoles: await loreCounterRoomStore.getAvailableRoles(data.roomId),
      });
    });

    /**
     * Create a new room
     */
    socket.on('loreCounter:create', async (data: CreateRoomData, callback: (response: CreateRoomResponse) => void) => {
      try {
        // Check if room already exists
        if (await loreCounterRoomStore.getRoom(data.roomId)) {
          callback({ success: false, error: 'ROOM_ALREADY_EXISTS' });
          return;
        }

        const room = await loreCounterRoomStore.createRoom(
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

        const serialized = loreCounterRoomStore.serializeRoomForClient(room);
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
     * Join an existing room (or reconnect)
     */
    socket.on('loreCounter:join', async (data: JoinRoomData, callback: (response: JoinRoomResponse) => void) => {
      try {
        const room = await loreCounterRoomStore.getRoom(data.roomId);

        if (!room) {
          callback({ success: false, error: 'ROOM_NOT_FOUND' });
          return;
        }

        // Check if this is a reconnection (same displayName with pending disconnection)
        const existingParticipant = await loreCounterRoomStore.getParticipantByDisplayName(data.roomId, data.displayName);
        if (existingParticipant) {
          const pending = pendingDisconnections.get(existingParticipant.socketId);
          if (pending && pending.roomId === data.roomId) {
            // Cancel the pending disconnection timeout
            clearTimeout(pending.timeout);
            pendingDisconnections.delete(existingParticipant.socketId);

            // Reconnect with new socket ID
            const oldSocketId = await loreCounterRoomStore.reconnectParticipant(data.roomId, existingParticipant.socketId, socket.id);

            if (oldSocketId) {
              // Join the socket room
              socket.join(`loreCounter:${data.roomId}`);

              // Notify others that participant reconnected
              socket.to(`loreCounter:${data.roomId}`).emit('loreCounter:participantReconnected', {
                oldSocketId,
                newSocketId: socket.id,
                role: existingParticipant.role,
                displayName: existingParticipant.displayName,
              });

              // Get fresh room data after reconnection
              const updatedRoom = await loreCounterRoomStore.getRoom(data.roomId);
              if (updatedRoom) {
                const serialized = loreCounterRoomStore.serializeRoomForClient(updatedRoom);
                callback({
                  success: true,
                  state: serialized.state,
                  participants: serialized.participants,
                  myRole: existingParticipant.role,
                  creatorSocketId: updatedRoom.creatorSocketId,
                });
              }

              console.log(`[LoreCounter] ${data.displayName} reconnected to room ${data.roomId} as ${existingParticipant.role}`);
              return;
            }
          }
        }

        // Check if role is available
        if (!(await loreCounterRoomStore.isRoleAvailable(data.roomId, data.role))) {
          callback({
            success: false,
            error: 'ROLE_UNAVAILABLE',
            availableRoles: await loreCounterRoomStore.getAvailableRoles(data.roomId),
          });
          return;
        }

        const participant = await loreCounterRoomStore.joinRoom(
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
          await loreCounterRoomStore.updatePlayerName(data.roomId, playerNum, data.displayName);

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

        // Get fresh room data after join
        const updatedRoom = await loreCounterRoomStore.getRoom(data.roomId);
        if (updatedRoom) {
          const serialized = loreCounterRoomStore.serializeRoomForClient(updatedRoom);
          callback({
            success: true,
            state: serialized.state,
            participants: serialized.participants,
            myRole: data.role,
            creatorSocketId: updatedRoom.creatorSocketId,
          });
        }

        console.log(`[LoreCounter] ${data.displayName} joined room ${data.roomId} as ${data.role}`);
      } catch (error) {
        console.error('[LoreCounter] Error joining room:', error);
        callback({ success: false, error: 'JOIN_FAILED' });
      }
    });

    /**
     * Leave a room
     */
    socket.on('loreCounter:leave', async (data: RoomIdData) => {
      await handleLeaveRoom(socket, io, data.roomId);
    });

    /**
     * Update score
     */
    socket.on('loreCounter:updateScore', async (data: UpdateScoreData) => {
      const room = await loreCounterRoomStore.getRoom(data.roomId);
      const participant = await loreCounterRoomStore.getParticipantBySocket(data.roomId, socket.id);

      if (!room || !participant) return;

      // Permission check
      if (!canModifyScore(participant, data.player)) {
        console.log(`[LoreCounter] Permission denied for score update by ${participant.displayName}`);
        return;
      }

      const playerKey = data.player === 1 ? 'player1' : 'player2';
      const newScore = Math.max(0, room.state[playerKey].score + data.delta);
      await loreCounterRoomStore.updateScore(data.roomId, data.player, newScore);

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
    socket.on('loreCounter:updatePlayerName', async (data: UpdatePlayerNameData) => {
      const participant = await loreCounterRoomStore.getParticipantBySocket(data.roomId, socket.id);

      if (!participant) return;

      // Permission check
      if (!canModifyName(participant, data.player)) {
        console.log(`[LoreCounter] Permission denied for name update by ${participant.displayName}`);
        return;
      }

      await loreCounterRoomStore.updatePlayerName(data.roomId, data.player, data.name);

      loreCounterNamespace.to(`loreCounter:${data.roomId}`).emit('loreCounter:playerNameUpdated', {
        player: data.player,
        name: data.name,
      });
    });

    /**
     * Update player color (creator only)
     */
    socket.on('loreCounter:updatePlayerColor', async (data: UpdatePlayerColorData) => {
      const participant = await loreCounterRoomStore.getParticipantBySocket(data.roomId, socket.id);

      if (!participant || !isCreator(participant)) {
        console.log(`[LoreCounter] Permission denied for color update`);
        return;
      }

      await loreCounterRoomStore.updatePlayerColor(data.roomId, data.player, data.color);

      loreCounterNamespace.to(`loreCounter:${data.roomId}`).emit('loreCounter:playerColorUpdated', {
        player: data.player,
        color: data.color,
      });
    });

    /**
     * Update timer state (creator and spectator)
     */
    socket.on('loreCounter:updateTimer', async (data: UpdateTimerData) => {
      const participant = await loreCounterRoomStore.getParticipantBySocket(data.roomId, socket.id);

      if (!participant || (participant.role !== 'creator' && participant.role !== 'spectator')) {
        console.log(`[LoreCounter] Permission denied for timer update`);
        return;
      }

      const timerStartedAt = data.timerRunning ? Date.now() : null;
      await loreCounterRoomStore.updateTimer(data.roomId, data.timerSeconds, data.timerRunning, timerStartedAt);

      loreCounterNamespace.to(`loreCounter:${data.roomId}`).emit('loreCounter:timerUpdated', {
        timerSeconds: data.timerSeconds,
        timerRunning: data.timerRunning,
        timerStartedAt,
      });
    });

    /**
     * Update timer duration (creator and spectator)
     */
    socket.on('loreCounter:updateTimerDuration', async (data: UpdateTimerDurationData) => {
      const participant = await loreCounterRoomStore.getParticipantBySocket(data.roomId, socket.id);

      if (!participant || (participant.role !== 'creator' && participant.role !== 'spectator')) {
        console.log(`[LoreCounter] Permission denied for timer duration update`);
        return;
      }

      await loreCounterRoomStore.updateTimerDuration(data.roomId, data.duration);

      loreCounterNamespace.to(`loreCounter:${data.roomId}`).emit('loreCounter:timerDurationUpdated', {
        duration: data.duration,
      });
    });

    /**
     * Reset scores (creator only)
     */
    socket.on('loreCounter:resetScores', async (data: RoomIdData) => {
      const participant = await loreCounterRoomStore.getParticipantBySocket(data.roomId, socket.id);

      if (!participant || !isCreator(participant)) {
        console.log(`[LoreCounter] Permission denied for scores reset`);
        return;
      }

      await loreCounterRoomStore.resetScores(data.roomId);

      loreCounterNamespace.to(`loreCounter:${data.roomId}`).emit('loreCounter:scoresReset', {
        resetBy: participant.displayName,
      });
    });

    /**
     * Kick a participant (creator only)
     */
    socket.on('loreCounter:kickParticipant', async (data: { roomId: string; targetSocketId: string }, callback?: (response: { success: boolean; error?: string }) => void) => {
      const room = await loreCounterRoomStore.getRoom(data.roomId);
      const participant = await loreCounterRoomStore.getParticipantBySocket(data.roomId, socket.id);

      if (!room || !participant) {
        callback?.({ success: false, error: 'ROOM_NOT_FOUND' });
        return;
      }

      // Only creator can kick
      if (!isCreator(participant)) {
        console.log(`[LoreCounter] Permission denied for kick by ${participant.displayName}`);
        callback?.({ success: false, error: 'PERMISSION_DENIED' });
        return;
      }

      // Cannot kick yourself
      if (data.targetSocketId === socket.id) {
        callback?.({ success: false, error: 'CANNOT_KICK_SELF' });
        return;
      }

      const targetParticipant = await loreCounterRoomStore.getParticipantBySocket(data.roomId, data.targetSocketId);
      if (!targetParticipant) {
        callback?.({ success: false, error: 'PARTICIPANT_NOT_FOUND' });
        return;
      }

      // Remove participant from room store
      await loreCounterRoomStore.leaveRoom(data.roomId, data.targetSocketId);

      // Cancel any pending disconnection timeout
      const pending = pendingDisconnections.get(data.targetSocketId);
      if (pending) {
        clearTimeout(pending.timeout);
        pendingDisconnections.delete(data.targetSocketId);
      }

      // Notify the kicked user
      loreCounterNamespace.to(data.targetSocketId).emit('loreCounter:kicked', {
        reason: 'Kicked by host',
      });

      // Force the socket to leave the room
      const kickedSocket = loreCounterNamespace.sockets.get(data.targetSocketId);
      if (kickedSocket) {
        kickedSocket.leave(`loreCounter:${data.roomId}`);
      }

      // Notify remaining participants
      loreCounterNamespace.to(`loreCounter:${data.roomId}`).emit('loreCounter:participantLeft', {
        socketId: data.targetSocketId,
        role: targetParticipant.role,
        displayName: targetParticipant.displayName,
      });

      console.log(`[LoreCounter] ${participant.displayName} kicked ${targetParticipant.displayName} from room ${data.roomId}`);
      callback?.({ success: true });
    });

    /**
     * Toss (broadcast to all participants)
     */
    socket.on('loreCounter:toss', async (data: { roomId: string; winner: 1 | 2 }) => {
      const room = await loreCounterRoomStore.getRoom(data.roomId);
      const participant = await loreCounterRoomStore.getParticipantBySocket(data.roomId, socket.id);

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
    socket.on('loreCounter:closeRoom', async (data: RoomIdData) => {
      const room = await loreCounterRoomStore.getRoom(data.roomId);
      const participant = await loreCounterRoomStore.getParticipantBySocket(data.roomId, socket.id);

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
      await loreCounterRoomStore.deleteRoom(data.roomId);

      console.log(`[LoreCounter] Room ${data.roomId} closed by creator`);
    });

    /**
     * Handle disconnect - with grace period for reconnection
     */
    socket.on('disconnect', async () => {
      console.log(`[LoreCounter] Socket disconnected: ${socket.id}`);

      // Find all rooms this socket was in
      const roomIds = await loreCounterRoomStore.findRoomsBySocket(socket.id);

      for (const roomId of roomIds) {
        const participant = await loreCounterRoomStore.getParticipantBySocket(roomId, socket.id);
        if (!participant) continue;

        console.log(`[LoreCounter] ${participant.displayName} disconnected from room ${roomId}, starting grace period (${DISCONNECT_GRACE_PERIOD / 1000}s)`);

        // Notify others that participant is disconnected (but not left yet)
        io.of('/lore-counter').to(`loreCounter:${roomId}`).emit('loreCounter:participantDisconnected', {
          socketId: socket.id,
          role: participant.role,
          displayName: participant.displayName,
        });

        // Set timeout to remove participant after grace period
        const timeout = setTimeout(async () => {
          console.log(`[LoreCounter] Grace period expired for ${participant.displayName} in room ${roomId}`);
          pendingDisconnections.delete(socket.id);
          await handleLeaveRoom(socket, io, roomId);
        }, DISCONNECT_GRACE_PERIOD);

        pendingDisconnections.set(socket.id, { timeout, roomId, participant });
      }
    });
  });

  // Cleanup inactive rooms every hour (now handled by Redis TTL, but keep for logging)
  setInterval(async () => {
    const cleaned = await loreCounterRoomStore.cleanupInactiveRooms();
    if (cleaned > 0) {
      console.log(`[LoreCounter] Cleaned up ${cleaned} inactive rooms`);
    }
  }, 60 * 60 * 1000);

  console.log('[LoreCounter] Socket handlers initialized');
}

/**
 * Handle leaving a room
 */
async function handleLeaveRoom(socket: AuthenticatedSocket, io: Server, roomId: string) {
  const participant = await loreCounterRoomStore.getParticipantBySocket(roomId, socket.id);

  if (!participant) return;

  const roomDeleted = await loreCounterRoomStore.leaveRoom(roomId, socket.id);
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
