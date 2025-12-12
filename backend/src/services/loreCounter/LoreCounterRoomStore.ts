/**
 * In-memory store for Lore Counter shared sessions
 * No database persistence - rooms are ephemeral
 */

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

class LoreCounterRoomStore {
  private rooms: Map<string, LoreCounterRoom> = new Map();

  /**
   * Create a new room
   */
  createRoom(
    roomId: string,
    creatorSocketId: string,
    creatorName: string,
    userId?: string
  ): LoreCounterRoom {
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

    this.rooms.set(roomId, room);
    return room;
  }

  /**
   * Get a room by ID
   */
  getRoom(roomId: string): LoreCounterRoom | undefined {
    return this.rooms.get(roomId);
  }

  /**
   * Delete a room
   */
  deleteRoom(roomId: string): void {
    this.rooms.delete(roomId);
  }

  /**
   * Check if a role is available in a room
   */
  isRoleAvailable(roomId: string, role: Role): boolean {
    const room = this.rooms.get(roomId);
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
  getAvailableRoles(roomId: string): { player1: boolean; player2: boolean; spectator: boolean } {
    return {
      player1: this.isRoleAvailable(roomId, 'player1'),
      player2: this.isRoleAvailable(roomId, 'player2'),
      spectator: true, // Always available
    };
  }

  /**
   * Join a room with a specific role
   */
  joinRoom(
    roomId: string,
    socketId: string,
    role: Role,
    displayName: string,
    userId?: string
  ): Participant | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;

    if (!this.isRoleAvailable(roomId, role)) {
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

    return participant;
  }

  /**
   * Leave a room
   * @returns true if the room was deleted (empty), false otherwise
   */
  leaveRoom(roomId: string, socketId: string): boolean {
    const room = this.rooms.get(roomId);
    if (!room) return false;

    room.participants.delete(socketId);
    room.lastActivityAt = new Date();

    // Delete room if empty
    if (room.participants.size === 0) {
      this.rooms.delete(roomId);
      return true;
    }

    return false;
  }

  /**
   * Get participant by socket ID
   */
  getParticipantBySocket(roomId: string, socketId: string): Participant | undefined {
    const room = this.rooms.get(roomId);
    if (!room) return undefined;
    return room.participants.get(socketId);
  }

  /**
   * Reconnect a participant with a new socket ID
   * Returns the old socket ID if found, null otherwise
   */
  reconnectParticipant(roomId: string, oldSocketId: string, newSocketId: string): string | null {
    const room = this.rooms.get(roomId);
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

    return oldSocketId;
  }

  /**
   * Find participant by display name in a room
   */
  getParticipantByDisplayName(roomId: string, displayName: string): Participant | undefined {
    const room = this.rooms.get(roomId);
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
  updateScore(roomId: string, player: 1 | 2, score: number): void {
    const room = this.rooms.get(roomId);
    if (!room) return;

    const playerKey = player === 1 ? 'player1' : 'player2';
    room.state[playerKey].score = Math.max(0, score);
    room.lastActivityAt = new Date();
  }

  /**
   * Update player name
   */
  updatePlayerName(roomId: string, player: 1 | 2, name: string): void {
    const room = this.rooms.get(roomId);
    if (!room) return;

    const playerKey = player === 1 ? 'player1' : 'player2';
    room.state[playerKey].name = name;
    room.lastActivityAt = new Date();
  }

  /**
   * Update player color (creator only)
   */
  updatePlayerColor(roomId: string, player: 1 | 2, color: LorcanaColor): void {
    const room = this.rooms.get(roomId);
    if (!room) return;

    const playerKey = player === 1 ? 'player1' : 'player2';
    room.state[playerKey].color = color;
    room.lastActivityAt = new Date();
  }

  /**
   * Update timer state
   */
  updateTimer(
    roomId: string,
    timerSeconds: number,
    timerRunning: boolean,
    timerStartedAt: number | null
  ): void {
    const room = this.rooms.get(roomId);
    if (!room) return;

    room.state.timerSeconds = timerSeconds;
    room.state.timerRunning = timerRunning;
    room.state.timerStartedAt = timerStartedAt;
    room.lastActivityAt = new Date();
  }

  /**
   * Update timer duration (for settings)
   */
  updateTimerDuration(roomId: string, duration: number): void {
    const room = this.rooms.get(roomId);
    if (!room) return;

    room.state.timerDuration = duration;
    room.lastActivityAt = new Date();
  }

  /**
   * Reset scores to 0
   */
  resetScores(roomId: string): void {
    const room = this.rooms.get(roomId);
    if (!room) return;

    room.state.player1.score = 0;
    room.state.player2.score = 0;
    room.lastActivityAt = new Date();
  }

  /**
   * Find all rooms a socket is in
   */
  findRoomsBySocket(socketId: string): string[] {
    const roomIds: string[] = [];
    for (const [roomId, room] of this.rooms.entries()) {
      if (room.participants.has(socketId)) {
        roomIds.push(roomId);
      }
    }
    return roomIds;
  }

  /**
   * Serialize room for client (converts Map to array)
   */
  serializeRoom(room: LoreCounterRoom): {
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
   * Cleanup inactive rooms (older than maxAgeMs)
   */
  cleanupInactiveRooms(maxAgeMs: number = 24 * 60 * 60 * 1000): number {
    const now = Date.now();
    let cleaned = 0;

    for (const [roomId, room] of this.rooms.entries()) {
      if (now - room.lastActivityAt.getTime() > maxAgeMs) {
        this.rooms.delete(roomId);
        cleaned++;
      }
    }

    return cleaned;
  }

  /**
   * Get stats for monitoring
   */
  getStats(): { totalRooms: number; totalParticipants: number } {
    let totalParticipants = 0;
    for (const room of this.rooms.values()) {
      totalParticipants += room.participants.size;
    }
    return {
      totalRooms: this.rooms.size,
      totalParticipants,
    };
  }
}

// Export singleton instance
export const loreCounterRoomStore = new LoreCounterRoomStore();
