import { io, Socket } from 'socket.io-client';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

class SocketService {
  private socket: Socket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  /**
   * Initialize socket connection with authentication token
   */
  connect(token: string): Socket {
    if (this.socket?.connected) {
      return this.socket;
    }

    this.socket = io(API_URL, {
      auth: {
        token,
      },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: this.maxReconnectAttempts,
    });

    this.setupEventListeners();

    return this.socket;
  }

  /**
   * Setup connection event listeners
   */
  private setupEventListeners() {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      this.reconnectAttempts = 0;
    });

    this.socket.on('disconnect', () => {
      // Socket disconnected
    });

    this.socket.on('connect_error', () => {
      this.reconnectAttempts++;
    });

    this.socket.on('error', () => {
      // Socket error
    });
  }

  /**
   * Disconnect socket
   */
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  /**
   * Get current socket instance
   */
  getSocket(): Socket | null {
    return this.socket;
  }

  /**
   * Check if socket is connected
   */
  isConnected(): boolean {
    return this.socket?.connected ?? false;
  }

  /**
   * Join a tournament room
   */
  joinTournament(tournamentId: string) {
    if (!this.socket) {
      return;
    }

    this.socket.emit('tournament:join', tournamentId);
  }

  /**
   * Leave a tournament room
   */
  leaveTournament(tournamentId: string) {
    if (!this.socket) {
      return;
    }

    this.socket.emit('tournament:leave', tournamentId);
  }

  /**
   * Subscribe to tournament events
   */
  onTournamentEvent<T = any>(event: string, callback: (data: T) => void) {
    if (!this.socket) {
      return;
    }

    this.socket.on(event, callback);
  }

  /**
   * Unsubscribe from tournament events
   */
  offTournamentEvent(event: string, callback?: (...args: any[]) => void) {
    if (!this.socket) {
      return;
    }

    if (callback) {
      this.socket.off(event, callback);
    } else {
      this.socket.off(event);
    }
  }
}

// Export singleton instance
export const socketService = new SocketService();
