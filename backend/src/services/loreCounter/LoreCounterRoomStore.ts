/**
 * Redis-based store for Lore Counter shared sessions
 * Supports PM2 cluster mode by sharing state across processes
 */

import { redisClient } from '../../config/redis';

export type LorcanaColor = 'Amber' | 'Amethyst' | 'Emerald' | 'Ruby' | 'Sapphire' | 'Steel';

export type Role = 'creator' | 'player1' | 'player2' | 'spectator';

export interface Participant {
  socketId: string;
  role: Role;
  displayName: string;
  userId?: string;
  joinedAt: Date;
}

export interface LoreCounterState {
  player1: {
    name: string;
    score: number;
    color: LorcanaColor;
  };
  player2: {
    name: string;
    score: number;
    color: LorcanaColor;
  };
  timerDuration: number;
  timerSeconds: number;
  timerRunning: boolean;
  timerStartedAt: number | null;
}

export interface LoreCounterRoom {
  id: string;
  createdAt: Date;
  lastActivityAt: Date;
  creatorSocketId: string;
  state: LoreCounterState;
  participants: Map<string, Participant>;
}

// Serialized version for Redis storage
interface SerializedRoom {
  id: string;
  createdAt: string;
  lastActivityAt: string;
  creatorSocketId: string;
  state: LoreCounterState;
  participants: Record<string, Omit<Participant, 'joinedAt'> & { joinedAt: string }>;
}

const DEFAULT_STATE: LoreCounterState = {
  player1: {
    name: 'Player 1',
    score: 0,
    color: 'Amber',
  },
  player2: {
    name: 'Player 2',
    score: 0,
    color: 'Amethyst',
  },
  timerDuration: 3000, // 50 minutes in seconds
  timerSeconds: 3000,
  timerRunning: false,
  timerStartedAt: null,
};

// Redis key prefix and TTL
const REDIS_KEY_PREFIX = 'lore-counter:room:';
const ROOM_TTL = 24 * 60 * 60; // 24 hours in seconds

class LoreCounterRoomStore {
  private getKey(roomId: string): string {
    return `${REDIS_KEY_PREFIX}${roomId}`;
  }

  private serializeRoom(room: LoreCounterRoom): string {
    const serialized: SerializedRoom = {
      id: room.id,
      createdAt: room.createdAt.toISOString(),
      lastActivityAt: room.lastActivityAt.toISOString(),
      creatorSocketId: room.creatorSocketId,
      state: room.state,
      participants: {},
    };

    for (const [socketId, participant] of room.participants.entries()) {
      serialized.participants[socketId] = {
        ...participant,
        joinedAt: participant.joinedAt.toISOString(),
      };
    }

    return JSON.stringify(serialized);
  }

  private deserializeRoom(json: string): LoreCounterRoom {
    const serialized: SerializedRoom = JSON.parse(json);

    const participants = new Map<string, Participant>();
    for (const [socketId, participant] of Object.entries(serialized.participants)) {
      participants.set(socketId, {
        ...participant,
        joinedAt: new Date(participant.joinedAt),
      });
    }

    return {
      id: serialized.id,
      createdAt: new Date(serialized.createdAt),
      lastActivityAt: new Date(serialized.lastActivityAt),
      creatorSocketId: serialized.creatorSocketId,
      state: serialized.state,
      participants,
    };
  }

  /**
   * Create a new room
   */
  async createRoom(
    roomId: string,
    creatorSocketId: string,
    creatorName: string,
    userId?: string
  ): Promise<LoreCounterRoom> {
    const room: LoreCounterRoom = {
      id: roomId,
      createdAt: new Date(),
      lastActivityAt: new Date(),
      creatorSocketId,
      state: {
        ...DEFAULT_STATE,
        player1: { ...DEFAULT_STATE.player1 },
        player2: { ...DEFAULT_STATE.player2 },
      },
      participants: new Map(),
    };

    // Add creator as first participant
    room.participants.set(creatorSocketId, {
      socketId: creatorSocketId,
      role: 'creator',
      displayName: creatorName,
      userId,
      joinedAt: new Date(),
    });

    await redisClient.setEx(this.getKey(roomId), ROOM_TTL, this.serializeRoom(room));
    return room;
  }

  /**
   * Get a room by ID
   */
  async getRoom(roomId: string): Promise<LoreCounterRoom | undefined> {
    const json = await redisClient.get(this.getKey(roomId));
    if (!json) return undefined;
    return this.deserializeRoom(json);
  }

  /**
   * Save a room (internal helper)
   */
  private async saveRoom(room: LoreCounterRoom): Promise<void> {
    await redisClient.setEx(this.getKey(room.id), ROOM_TTL, this.serializeRoom(room));
  }

  /**
   * Delete a room
   */
  async deleteRoom(roomId: string): Promise<void> {
    await redisClient.del(this.getKey(roomId));
  }

  /**
   * Check if a role is available in a room
   */
  async isRoleAvailable(roomId: string, role: Role): Promise<boolean> {
    const room = await this.getRoom(roomId);
    if (!room) return false;

    // Spectator role is always available (multiple spectators allowed)
    if (role === 'spectator') return true;

    // Creator role is never available for joining
    if (role === 'creator') return false;

    // Check if player1 or player2 is already taken
    for (const participant of room.participants.values()) {
      if (participant.role === role) {
        return false;
      }
    }

    return true;
  }

  /**
   * Get available roles in a room
   */
  async getAvailableRoles(roomId: string): Promise<{ player1: boolean; player2: boolean; spectator: boolean }> {
    return {
      player1: await this.isRoleAvailable(roomId, 'player1'),
      player2: await this.isRoleAvailable(roomId, 'player2'),
      spectator: true, // Always available
    };
  }

  /**
   * Join a room with a specific role
   */
  async joinRoom(
    roomId: string,
    socketId: string,
    role: Role,
    displayName: string,
    userId?: string
  ): Promise<Participant | null> {
    const room = await this.getRoom(roomId);
    if (!room) return null;

    if (!(await this.isRoleAvailable(roomId, role))) {
      return null;
    }

    const participant: Participant = {
      socketId,
      role,
      displayName,
      userId,
      joinedAt: new Date(),
    };

    room.participants.set(socketId, participant);
    room.lastActivityAt = new Date();

    await this.saveRoom(room);
    return participant;
  }

  /**
   * Leave a room
   * @returns true if the room was deleted (empty), false otherwise
   */
  async leaveRoom(roomId: string, socketId: string): Promise<boolean> {
    const room = await this.getRoom(roomId);
    if (!room) return false;

    room.participants.delete(socketId);
    room.lastActivityAt = new Date();

    // Delete room if empty
    if (room.participants.size === 0) {
      await this.deleteRoom(roomId);
      return true;
    }

    await this.saveRoom(room);
    return false;
  }

  /**
   * Get participant by socket ID
   */
  async getParticipantBySocket(roomId: string, socketId: string): Promise<Participant | undefined> {
    const room = await this.getRoom(roomId);
    if (!room) return undefined;
    return room.participants.get(socketId);
  }

  /**
   * Reconnect a participant with a new socket ID
   * Returns the old socket ID if found, null otherwise
   */
  async reconnectParticipant(roomId: string, oldSocketId: string, newSocketId: string): Promise<string | null> {
    const room = await this.getRoom(roomId);
    if (!room) return null;

    const participant = room.participants.get(oldSocketId);
    if (!participant) return null;

    // Update socket ID
    participant.socketId = newSocketId;
    room.participants.delete(oldSocketId);
    room.participants.set(newSocketId, participant);
    room.lastActivityAt = new Date();

    // Update creator socket ID if this was the creator
    if (room.creatorSocketId === oldSocketId) {
      room.creatorSocketId = newSocketId;
    }

    await this.saveRoom(room);
    return oldSocketId;
  }

  /**
   * Find participant by display name in a room
   */
  async getParticipantByDisplayName(roomId: string, displayName: string): Promise<Participant | undefined> {
    const room = await this.getRoom(roomId);
    if (!room) return undefined;

    for (const participant of room.participants.values()) {
      if (participant.displayName === displayName) {
        return participant;
      }
    }
    return undefined;
  }

  /**
   * Update score for a player
   */
  async updateScore(roomId: string, player: 1 | 2, score: number): Promise<void> {
    const room = await this.getRoom(roomId);
    if (!room) return;

    const playerKey = player === 1 ? 'player1' : 'player2';
    room.state[playerKey].score = Math.max(0, score);
    room.lastActivityAt = new Date();

    await this.saveRoom(room);
  }

  /**
   * Update player name
   */
  async updatePlayerName(roomId: string, player: 1 | 2, name: string): Promise<void> {
    const room = await this.getRoom(roomId);
    if (!room) return;

    const playerKey = player === 1 ? 'player1' : 'player2';
    room.state[playerKey].name = name;
    room.lastActivityAt = new Date();

    await this.saveRoom(room);
  }

  /**
   * Update player color (creator only)
   */
  async updatePlayerColor(roomId: string, player: 1 | 2, color: LorcanaColor): Promise<void> {
    const room = await this.getRoom(roomId);
    if (!room) return;

    const playerKey = player === 1 ? 'player1' : 'player2';
    room.state[playerKey].color = color;
    room.lastActivityAt = new Date();

    await this.saveRoom(room);
  }

  /**
   * Update timer state
   */
  async updateTimer(
    roomId: string,
    timerSeconds: number,
    timerRunning: boolean,
    timerStartedAt: number | null
  ): Promise<void> {
    const room = await this.getRoom(roomId);
    if (!room) return;

    room.state.timerSeconds = timerSeconds;
    room.state.timerRunning = timerRunning;
    room.state.timerStartedAt = timerStartedAt;
    room.lastActivityAt = new Date();

    await this.saveRoom(room);
  }

  /**
   * Update timer duration (for settings)
   */
  async updateTimerDuration(roomId: string, duration: number): Promise<void> {
    const room = await this.getRoom(roomId);
    if (!room) return;

    room.state.timerDuration = duration;
    room.lastActivityAt = new Date();

    await this.saveRoom(room);
  }

  /**
   * Reset scores to 0
   */
  async resetScores(roomId: string): Promise<void> {
    const room = await this.getRoom(roomId);
    if (!room) return;

    room.state.player1.score = 0;
    room.state.player2.score = 0;
    room.lastActivityAt = new Date();

    await this.saveRoom(room);
  }

  /**
   * Find all rooms a socket is in
   * Note: This is less efficient with Redis but rarely called
   */
  async findRoomsBySocket(socketId: string): Promise<string[]> {
    const roomIds: string[] = [];
    const keys = await redisClient.keys(`${REDIS_KEY_PREFIX}*`);

    for (const key of keys) {
      const json = await redisClient.get(key);
      if (json) {
        const room = this.deserializeRoom(json);
        if (room.participants.has(socketId)) {
          roomIds.push(room.id);
        }
      }
    }

    return roomIds;
  }

  /**
   * Serialize room for client (converts Map to array)
   */
  serializeRoomForClient(room: LoreCounterRoom): {
    id: string;
    state: LoreCounterState;
    participants: Participant[];
    creatorSocketId: string;
  } {
    return {
      id: room.id,
      state: room.state,
      participants: Array.from(room.participants.values()),
      creatorSocketId: room.creatorSocketId,
    };
  }

  /**
   * Cleanup inactive rooms - now handled by Redis TTL
   * This method is kept for backward compatibility but does nothing
   */
  async cleanupInactiveRooms(_maxAgeMs: number = 24 * 60 * 60 * 1000): Promise<number> {
    // Redis TTL handles expiration automatically
    return 0;
  }

  /**
   * Get stats for monitoring
   */
  async getStats(): Promise<{ totalRooms: number; totalParticipants: number }> {
    const keys = await redisClient.keys(`${REDIS_KEY_PREFIX}*`);
    let totalParticipants = 0;

    for (const key of keys) {
      const json = await redisClient.get(key);
      if (json) {
        const room = this.deserializeRoom(json);
        totalParticipants += room.participants.size;
      }
    }

    return {
      totalRooms: keys.length,
      totalParticipants,
    };
  }
}

// Export singleton instance
export const loreCounterRoomStore = new LoreCounterRoomStore();
