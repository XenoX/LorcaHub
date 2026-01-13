import { Server, Namespace } from 'socket.io';

let updatesNamespace: Namespace | null = null;

/**
 * Setup the /updates namespace for broadcasting app updates to ALL users (no auth required)
 */
export function setupUpdatesSocketHandlers(io: Server) {
  updatesNamespace = io.of('/updates');

  // No authentication middleware - this namespace is public

  updatesNamespace.on('connection', (socket) => {
    socket.on('disconnect', () => {
      // Connection cleanup handled by Socket.IO
    });
  });

  console.log('[Updates] Namespace /updates initialized (public, no auth)');
}

/**
 * Get the updates namespace instance
 */
export function getUpdatesNamespace(): Namespace | null {
  return updatesNamespace;
}
