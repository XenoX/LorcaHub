import { Server, Socket } from 'socket.io';
import { DuelRoomService } from '../services/duel/DuelRoomService';
import { DuelGameService } from '../services/duel/DuelGameService';
import { DuelSocketService } from '../services/duel/DuelSocketService';
import { prisma } from './database';

export interface AuthenticatedSocket extends Socket {
  userId?: string;
  userRole?: string;
  duelRooms?: Map<string, { role: 'host' | 'guest' | 'spectator'; playerNumber?: 1 | 2 }>;
}

/**
 * Setup Socket.io handlers for duel system
 */
export function setupDuelSocketHandlers(io: Server) {
  io.on('connection', (socket: AuthenticatedSocket) => {
    // Initialize duelRooms map for tracking
    socket.duelRooms = new Map();

    // Handle duel room join
    socket.on('duel:join-room', async (roomCode: string) => {
      try {
        if (!socket.userId) {
          socket.emit('error', { message: 'AUTHENTICATION_REQUIRED' });
          return;
        }

        const room = await DuelRoomService.getRoomByCode(roomCode);

        if (!room) {
          socket.emit('error', { message: 'ROOM_NOT_FOUND' });
          return;
        }

        const userId = socket.userId;
        const isHost = room.host.id === userId;
        const isGuest = room.guest?.id === userId;

        // Check authorization BEFORE joining socket rooms
        const canJoinAsPlayer = isHost || isGuest;
        const canJoinAsSpectator = room.allowSpectators;
        const canViewAsPotentialGuest = !room.guest && room.status === 'WAITING';

        if (!canJoinAsPlayer && !canJoinAsSpectator && !canViewAsPotentialGuest) {
          socket.emit('error', { message: 'NOT_AUTHORIZED' });
          return;
        }

        // Now safe to join socket rooms
        socket.join(`duel:${room.id}`);

        if (canJoinAsPlayer) {
          // Join players room
          socket.join(`duel:${room.id}:players`);

          const playerNumber = isHost ? 1 : 2;

          // Track this room for disconnect handling
          socket.duelRooms?.set(room.id, { role: isHost ? 'host' : 'guest', playerNumber });

          // Emit player joined
          DuelSocketService.emitPlayerJoined(
            room.id,
            {
              id: userId,
              username: isHost ? room.host.username : room.guest!.username,
              discordUsername: isHost ? room.host.discordUsername : room.guest!.discordUsername,
              avatar: isHost ? room.host.avatar : room.guest!.avatar
            },
            isHost ? 'host' : 'guest'
          );

          // Emit connection status
          DuelSocketService.emitPlayerConnectionStatus(room.id, userId, playerNumber, true);
        } else if (canJoinAsSpectator) {
          // Join as spectator
          socket.join(`duel:${room.id}:spectators`);
          await DuelRoomService.joinAsSpectator(room.id, userId);

          // Track this room for disconnect handling
          socket.duelRooms?.set(room.id, { role: 'spectator' });

          const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { id: true, username: true, discordUsername: true },
          });

          if (user) {
            DuelSocketService.emitSpectatorJoined(room.id, user);
          }
        }
        // else: canViewAsPotentialGuest - just joined main room, can join via API

        // Determine role for potential guests who haven't joined yet
        const role = isHost ? 'host' : isGuest ? 'guest' : (room.allowSpectators ? 'spectator' : 'pending');

        // Send existing playmats to the newly joined user
        const playmats = DuelSocketService.getPlaymats(room.id);

        socket.emit('duel:joined', {
          roomId: room.id,
          roomCode: room.code,
          role,
          playmats,
        });
      } catch (error) {
        console.error('Error joining duel room:', error);
        socket.emit('error', { message: 'JOIN_FAILED' });
      }
    });

    // Handle duel room join by ID
    socket.on('duel:join-room-by-id', async (roomId: string) => {
      try {
        if (!socket.userId) {
          socket.emit('error', { message: 'AUTHENTICATION_REQUIRED' });
          return;
        }

        const room = await DuelRoomService.getRoomById(roomId);

        if (!room) {
          socket.emit('error', { message: 'ROOM_NOT_FOUND' });
          return;
        }

        const userId = socket.userId;
        const isHost = room.host.id === userId;
        const isGuest = room.guest?.id === userId;

        // Check authorization BEFORE joining socket rooms
        const canJoinAsPlayer = isHost || isGuest;
        const canJoinAsSpectator = room.allowSpectators;
        const canViewAsPotentialGuest = !room.guest && room.status === 'WAITING';

        if (!canJoinAsPlayer && !canJoinAsSpectator && !canViewAsPotentialGuest) {
          socket.emit('error', { message: 'NOT_AUTHORIZED' });
          return;
        }

        // Now safe to join socket rooms
        socket.join(`duel:${room.id}`);

        if (canJoinAsPlayer) {
          // Join players room
          socket.join(`duel:${room.id}:players`);

          const playerNumber = isHost ? 1 : 2;

          // Track this room for disconnect handling
          socket.duelRooms?.set(room.id, { role: isHost ? 'host' : 'guest', playerNumber });

          // Emit connection status
          DuelSocketService.emitPlayerConnectionStatus(room.id, userId, playerNumber, true);
        } else if (canJoinAsSpectator) {
          // Join as spectator
          socket.join(`duel:${room.id}:spectators`);
          await DuelRoomService.joinAsSpectator(room.id, userId);

          // Track this room for disconnect handling
          socket.duelRooms?.set(room.id, { role: 'spectator' });

          const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { id: true, username: true, discordUsername: true },
          });

          if (user) {
            DuelSocketService.emitSpectatorJoined(room.id, user);
          }
        }
        // else: canViewAsPotentialGuest - just joined main room, can join via API

        // Determine role for potential guests who haven't joined yet
        const role = isHost ? 'host' : isGuest ? 'guest' : (room.allowSpectators ? 'spectator' : 'pending');

        // Send existing playmats to the newly joined user
        const playmats = DuelSocketService.getPlaymats(room.id);

        socket.emit('duel:joined', {
          roomId: room.id,
          roomCode: room.code,
          role,
          playmats,
        });
      } catch (error) {
        console.error('Error joining duel room:', error);
        socket.emit('error', { message: 'JOIN_FAILED' });
      }
    });

    // Handle duel room leave
    socket.on('duel:leave-room', async (roomId: string) => {
      try {
        if (!socket.userId) return;

        const role = await DuelRoomService.getUserRole(roomId, socket.userId);
        const roomInfo = socket.duelRooms?.get(roomId);

        socket.leave(`duel:${roomId}`);
        socket.leave(`duel:${roomId}:players`);
        socket.leave(`duel:${roomId}:spectators`);

        // Remove from tracking
        socket.duelRooms?.delete(roomId);

        if (role === 'spectator') {
          await DuelRoomService.leaveAsSpectator(roomId, socket.userId);
          DuelSocketService.emitSpectatorLeft(roomId, socket.userId);
        } else if (role === 'host' || role === 'guest') {
          DuelSocketService.emitPlayerLeft(roomId, socket.userId, role);
          // Emit disconnection status
          if (roomInfo?.playerNumber) {
            DuelSocketService.emitPlayerConnectionStatus(roomId, socket.userId, roomInfo.playerNumber, false);
          }
        }
      } catch (error) {
        console.error('Error leaving duel room:', error);
      }
    });

    // Handle game actions via socket (alternative to REST)
    socket.on('duel:action', async (data: { roomId: string; action: string; payload?: any }) => {
      try {
        if (!socket.userId) {
          socket.emit('error', { message: 'AUTHENTICATION_REQUIRED' });
          return;
        }

        const { roomId, action, payload } = data;

        switch (action) {
          case 'draw':
            await DuelGameService.drawCard(roomId, socket.userId);
            break;

          case 'play':
            await DuelGameService.playCard(roomId, socket.userId, payload.instanceId);
            break;

          case 'ink':
            if (payload.source === 'hand') {
              await DuelGameService.inkCardFromHand(
                roomId,
                socket.userId,
                payload.instanceId,
                payload.reveal ?? true
              );
            } else if (payload.source === 'deck') {
              await DuelGameService.inkCardFromDeck(roomId, socket.userId);
            } else if (payload.source === 'board') {
              await DuelGameService.inkCardFromBoard(roomId, socket.userId, payload.instanceId);
            }
            break;

          case 'tap':
            await DuelGameService.tapCard(roomId, socket.userId, payload.instanceId, payload.tap);
            break;

          case 'discard':
            await DuelGameService.discardCard(roomId, socket.userId, payload.instanceId);
            break;

          case 'hand-to-deck':
            await DuelGameService.moveFromHandToDeck(roomId, socket.userId, payload.instanceId, payload.position);
            break;

          case 'move-to-discard':
            await DuelGameService.moveToDiscard(roomId, socket.userId, payload.instanceId);
            break;

          case 'return-to-hand':
            await DuelGameService.returnToHand(roomId, socket.userId, payload.instanceId);
            break;

          case 'move-to-deck':
            await DuelGameService.moveToDeck(roomId, socket.userId, payload.instanceId, payload.position);
            break;

          case 'discard-to-hand':
            await DuelGameService.moveFromDiscardToHand(roomId, socket.userId, payload.instanceId);
            break;

          case 'discard-to-ink':
            await DuelGameService.moveFromDiscardToInk(roomId, socket.userId, payload.instanceId);
            break;

          case 'discard-to-deck':
            await DuelGameService.moveFromDiscardToDeck(roomId, socket.userId, payload.instanceId, payload.position);
            break;

          case 'discard-to-board':
            await DuelGameService.moveFromDiscardToBoard(roomId, socket.userId, payload.instanceId);
            break;

          case 'ink-to-hand':
            await DuelGameService.moveFromInkToHand(roomId, socket.userId, payload.instanceId);
            break;

          case 'ink-to-discard':
            await DuelGameService.moveFromInkToDiscard(roomId, socket.userId, payload.instanceId);
            break;

          case 'ink-to-board':
            await DuelGameService.moveFromInkToBoard(roomId, socket.userId, payload.instanceId);
            break;

          case 'ink-to-deck':
            await DuelGameService.moveFromInkToDeck(roomId, socket.userId, payload.instanceId, payload.position);
            break;

          case 'add-marker':
            await DuelGameService.addMarker(roomId, socket.userId, payload.instanceId, {
              type: payload.type,
              value: payload.value,
            });
            break;

          case 'remove-marker':
            await DuelGameService.removeMarker(
              roomId,
              socket.userId,
              payload.instanceId,
              payload.markerId
            );
            break;

          case 'modify-damage':
            await DuelGameService.modifyDamage(
              roomId,
              socket.userId,
              payload.instanceId,
              payload.newDamageValue
            );
            break;

          case 'move-to-location':
            await DuelGameService.moveToLocation(
              roomId,
              socket.userId,
              payload.cardInstanceId,
              payload.locationInstanceId
            );
            break;

          case 'leave-location':
            await DuelGameService.leaveLocation(
              roomId,
              socket.userId,
              payload.cardInstanceId
            );
            break;

          case 'scry':
            await DuelGameService.startScry(roomId, socket.userId, payload.count);
            break;

          case 'scry-complete':
            await DuelGameService.completeScry(roomId, socket.userId, payload);
            break;

          case 'reveal-top':
            await DuelGameService.revealTopCard(roomId, socket.userId);
            break;

          case 'shuffle':
            await DuelGameService.shuffleDeck(roomId, socket.userId);
            break;

          case 'reveal-ink':
            await DuelGameService.revealInkCards(roomId, socket.userId);
            break;

          case 'next-turn':
            await DuelGameService.nextTurn(roomId, socket.userId);
            break;

          case 'update-lore':
            await DuelGameService.updateLore(roomId, socket.userId, payload.delta);
            break;

          case 'surrender':
            await DuelGameService.surrender(roomId, socket.userId);
            break;

          case 'declare-victory':
            await DuelGameService.declareVictory(roomId, socket.userId);
            break;

          case 'victory-response':
            await DuelGameService.respondToVictoryClaim(roomId, socket.userId, payload.confirm);
            break;

          case 'boost-from-deck':
            await DuelGameService.boostFromDeck(roomId, socket.userId, payload.targetInstanceId);
            break;

          case 'boost-from-hand':
            await DuelGameService.boostFromHand(
              roomId,
              socket.userId,
              payload.cardInstanceId,
              payload.targetInstanceId
            );
            break;

          case 'boost-from-discard':
            await DuelGameService.boostFromDiscard(
              roomId,
              socket.userId,
              payload.cardInstanceId,
              payload.targetInstanceId
            );
            break;

          case 'boost-from-board':
            await DuelGameService.boostFromBoard(
              roomId,
              socket.userId,
              payload.cardInstanceId,
              payload.targetInstanceId
            );
            break;

          case 'reveal-stacked':
            await DuelGameService.revealStackedCard(
              roomId,
              socket.userId,
              payload.parentInstanceId,
              payload.stackedInstanceId
            );
            break;

          case 'move-stacked':
            await DuelGameService.moveStackedCard(
              roomId,
              socket.userId,
              payload.parentInstanceId,
              payload.stackedInstanceId,
              payload.destination,
              payload.deckPosition
            );
            break;

          case 'alter-from-hand':
            await DuelGameService.alterFromHand(
              roomId,
              socket.userId,
              payload.handCardInstanceId,
              payload.targetBoardInstanceId
            );
            break;

          case 'dismiss-action-card':
            await DuelGameService.dismissActionCard(roomId, socket.userId);
            break;

          default:
            socket.emit('error', { message: 'UNKNOWN_ACTION' });
        }
      } catch (error: any) {
        console.error('Error processing duel action:', error);
        socket.emit('error', { message: error.message || 'ACTION_FAILED' });
      }
    });

    // Handle playmat update
    socket.on('duel:update-playmat', async (data: { roomId: string; playmatUrl: string | null }) => {
      try {
        if (!socket.userId) {
          socket.emit('error', { message: 'AUTHENTICATION_REQUIRED' });
          return;
        }

        const { roomId, playmatUrl } = data;
        const room = await DuelRoomService.getRoomById(roomId);

        if (!room) {
          socket.emit('error', { message: 'ROOM_NOT_FOUND' });
          return;
        }

        const isHost = room.host.id === socket.userId;
        const isGuest = room.guest?.id === socket.userId;

        if (!isHost && !isGuest) {
          socket.emit('error', { message: 'NOT_A_PLAYER' });
          return;
        }

        const playerNumber = isHost ? 1 : 2;

        // Store and broadcast the playmat
        DuelSocketService.setPlaymat(roomId, playerNumber, playmatUrl);
        DuelSocketService.emitPlaymatUpdated(roomId, playerNumber, playmatUrl);
      } catch (error: any) {
        console.error('Error updating playmat:', error);
        socket.emit('error', { message: error.message || 'PLAYMAT_UPDATE_FAILED' });
      }
    });

    // Handle disconnect - cleanup duel rooms
    socket.on('disconnect', async () => {
      if (!socket.userId) return;

      // Handle disconnection for all rooms this socket was in
      for (const [roomId, info] of socket.duelRooms?.entries() || []) {
        if (info.role === 'spectator') {
          // Spectator disconnected - remove from room and notify
          try {
            await DuelRoomService.leaveAsSpectator(roomId, socket.userId);
            DuelSocketService.emitSpectatorLeft(roomId, socket.userId);
          } catch (error) {
            console.error('Error removing spectator on disconnect:', error);
          }
        } else if (info.playerNumber) {
          // Player disconnected - just emit status, don't leave game
          DuelSocketService.emitPlayerConnectionStatus(roomId, socket.userId, info.playerNumber, false);
        }
      }

      // Note: We don't automatically leave the game on disconnect for players
      // The player can reconnect within a time window
      // Room cleanup is handled by a separate cron job
    });
  });
}
