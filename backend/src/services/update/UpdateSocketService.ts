import { getUpdatesNamespace } from '../../config/updatesSocket';

/**
 * Service for broadcasting app update notifications to all connected clients
 */
export class UpdateSocketService {
  /**
   * Get the number of connected clients on the updates namespace
   */
  static getConnectedClientsCount(): number {
    const updatesNamespace = getUpdatesNamespace();
    if (!updatesNamespace) {
      return 0;
    }
    return updatesNamespace.sockets.size;
  }

  /**
   * Broadcast an app update notification to all connected clients (authenticated or not)
   */
  static emitAppUpdate() {
    const updatesNamespace = getUpdatesNamespace();
    if (!updatesNamespace) {
      console.error('[UpdateSocketService] Updates namespace not initialized');
      return;
    }
    const connectedSockets = updatesNamespace.sockets.size;
    console.log(`[UpdateSocketService] Broadcasting app:update-available to ${connectedSockets} connected clients`);
    updatesNamespace.emit('app:update-available', {
      timestamp: new Date().toISOString(),
    });
  }
}
