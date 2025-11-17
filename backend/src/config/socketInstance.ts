import { Server } from 'socket.io';

/**
 * Socket.io instance singleton
 * Used to avoid circular dependencies
 */
let ioInstance: Server | null = null;

export function setSocketInstance(io: Server) {
  ioInstance = io;
}

export function getSocketInstance(): Server {
  if (!ioInstance) {
    throw new Error('Socket.io instance not initialized. Call setSocketInstance first.');
  }
  return ioInstance;
}
