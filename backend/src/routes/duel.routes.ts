import express from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { DuelRoomService } from '../services/duel/DuelRoomService';
import { DuelGameService } from '../services/duel/DuelGameService';
import { DuelChatService } from '../services/duel/DuelChatService';
import { DuelSocketService } from '../services/duel/DuelSocketService';
import { DuelTrackingService } from '../services/deckPlay/DuelTrackingService';
import { DeckFormat, MatchFormat } from '@prisma/client';
import { prisma } from '../config/database';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// ============================================
// USER'S ROOMS (must be before /:roomId routes)
// ============================================

/**
 * GET /api/duels/my/active
 * Get user's active rooms
 */
router.get('/my/active', async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.id;
    const rooms = await DuelRoomService.getUserActiveRooms(userId);
    res.json(rooms);
  } catch (error: any) {
    console.error('Error getting active rooms:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/duels/my/history
 * Get user's completed rooms
 */
router.get('/my/history', async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.id;
    const limit = parseInt(req.query.limit as string) || 20;
    const rooms = await DuelRoomService.getUserRoomHistory(userId, limit);
    res.json(rooms);
  } catch (error: any) {
    console.error('Error getting room history:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// ROOM MANAGEMENT
// ============================================

/**
 * POST /api/duels
 * Create a new duel room
 */
router.post('/', async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.id;
    const { format, matchFormat, allowSpectators, spectatorCanSeeHands, trainingMode, revealedHands } = req.body;

    if (!format || !Object.values(DeckFormat).includes(format)) {
      return res.status(400).json({ error: 'INVALID_FORMAT' });
    }

    if (matchFormat && !Object.values(MatchFormat).includes(matchFormat)) {
      return res.status(400).json({ error: 'INVALID_MATCH_FORMAT' });
    }

    const room = await DuelRoomService.createRoom(userId, {
      format,
      matchFormat: matchFormat || MatchFormat.BO1,
      allowSpectators: allowSpectators ?? false,
      spectatorCanSeeHands: spectatorCanSeeHands ?? false,
      trainingMode: trainingMode ?? false,
      revealedHands: revealedHands ?? false,
    });

    res.status(201).json(room);
  } catch (error: any) {
    console.error('Error creating duel room:', error);
    res.status(500).json({ error: error.message || 'INTERNAL_ERROR' });
  }
});

/**
 * GET /api/duels/by-code/:code
 * Get room by join code
 */
router.get('/by-code/:code', async (req: AuthRequest, res) => {
  try {
    const { code } = req.params;
    const room = await DuelRoomService.getRoomByCode(code);

    if (!room) {
      return res.status(404).json({ error: 'ROOM_NOT_FOUND' });
    }

    res.json(room);
  } catch (error: any) {
    console.error('Error getting room by code:', error);
    res.status(500).json({ error: error.message || 'INTERNAL_ERROR' });
  }
});

/**
 * GET /api/duels/:roomId
 * Get room by ID
 */
router.get('/:roomId', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const room = await DuelRoomService.getRoomById(roomId);

    if (!room) {
      return res.status(404).json({ error: 'ROOM_NOT_FOUND' });
    }

    res.json(room);
  } catch (error: any) {
    console.error('Error getting room:', error);
    res.status(500).json({ error: error.message || 'INTERNAL_ERROR' });
  }
});

/**
 * POST /api/duels/:roomId/join
 * Join room as guest player
 */
router.post('/:roomId/join', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user!.id;

    const room = await DuelRoomService.joinRoom(roomId, userId);
    res.json(room);
  } catch (error: any) {
    console.error('Error joining room:', error);
    const status = error.message === 'ROOM_NOT_FOUND' ? 404 : 400;
    res.status(status).json({ error: error.message });
  }
});

/**
 * POST /api/duels/join-by-code/:code
 * Join room by code as guest player
 */
router.post('/join-by-code/:code', async (req: AuthRequest, res) => {
  try {
    const { code } = req.params;
    const userId = req.user!.id;

    const room = await DuelRoomService.joinRoom(code, userId);
    res.json(room);
  } catch (error: any) {
    console.error('Error joining room by code:', error);
    const status = error.message === 'ROOM_NOT_FOUND' ? 404 : 400;
    res.status(status).json({ error: error.message });
  }
});

/**
 * DELETE /api/duels/:roomId
 * Close/abandon room (host only)
 */
router.delete('/:roomId', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user!.id;

    await DuelRoomService.closeRoom(roomId, userId);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error closing room:', error);
    const status = error.message === 'NOT_AUTHORIZED' ? 403 : 400;
    res.status(status).json({ error: error.message });
  }
});

/**
 * PATCH /api/duels/:roomId/options
 * Update room options (host only)
 */
router.patch('/:roomId/options', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user!.id;
    const { format, matchFormat, allowSpectators, spectatorCanSeeHands, trainingMode, revealedHands } = req.body;

    // Validate format if provided
    if (format && !Object.values(DeckFormat).includes(format)) {
      return res.status(400).json({ error: 'INVALID_FORMAT' });
    }

    // Validate matchFormat if provided
    if (matchFormat && !Object.values(MatchFormat).includes(matchFormat)) {
      return res.status(400).json({ error: 'INVALID_MATCH_FORMAT' });
    }

    const { room: updatedRoom, decksReset } = await DuelRoomService.updateRoomOptions(roomId, userId, {
      format,
      matchFormat,
      allowSpectators,
      spectatorCanSeeHands,
      trainingMode,
      revealedHands,
    });

    // Emit WebSocket event to notify other players
    DuelSocketService.emitRoomOptionsChanged(roomId, {
      format: updatedRoom.format,
      matchFormat: updatedRoom.matchFormat,
      allowSpectators: updatedRoom.allowSpectators,
      spectatorCanSeeHands: updatedRoom.spectatorCanSeeHands,
      trainingMode: updatedRoom.trainingMode,
      revealedHands: updatedRoom.revealedHands,
      decksReset,
    });

    // Re-emit game state to all players so spectators get updated hand visibility
    if (updatedRoom.status === 'IN_PROGRESS' || updatedRoom.status === 'STARTING_HANDS' || updatedRoom.status === 'MULLIGAN') {
      await DuelGameService.emitStateToAllPlayers(roomId);
    }

    res.json(updatedRoom);
  } catch (error: any) {
    console.error('Error updating room options:', error);
    const status = error.message === 'NOT_HOST' ? 403 : error.message === 'ROOM_NOT_FOUND' ? 404 : 400;
    res.status(status).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/leave
 * Leave room (guest or surrender)
 */
router.post('/:roomId/leave', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user!.id;

    await DuelRoomService.leaveRoom(roomId, userId);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error leaving room:', error);
    res.status(400).json({ error: error.message });
  }
});

// ============================================
// SPECTATORS
// ============================================

/**
 * POST /api/duels/:roomId/spectate
 * Join as spectator
 */
router.post('/:roomId/spectate', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user!.id;

    await DuelRoomService.joinAsSpectator(roomId, userId);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error joining as spectator:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * DELETE /api/duels/:roomId/spectate
 * Leave as spectator
 */
router.delete('/:roomId/spectate', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user!.id;

    await DuelRoomService.leaveAsSpectator(roomId, userId);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error leaving as spectator:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/duels/:roomId/spectators
 * Get list of spectators
 */
router.get('/:roomId/spectators', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const spectators = await DuelRoomService.getSpectators(roomId);
    res.json(spectators);
  } catch (error: any) {
    console.error('Error getting spectators:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/kick/:userId
 * Kick a user from the room (host only)
 */
router.post('/:roomId/kick/:userId', async (req: AuthRequest, res) => {
  try {
    const { roomId, userId: targetUserId } = req.params;
    const hostId = req.user!.id;

    const result = await DuelRoomService.kickUser(roomId, hostId, targetUserId);
    res.json(result);
  } catch (error: any) {
    console.error('Error kicking user:', error);
    res.status(400).json({ error: error.message });
  }
});

// ============================================
// DECK SELECTION & READY
// ============================================

/**
 * POST /api/duels/:roomId/deck
 * Select deck for the duel
 * Body: { deckId: string, trackingSessionId?: string | null }
 */
router.post('/:roomId/deck', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { deckId, trackingSessionId } = req.body;
    const userId = req.user!.id;

    if (!deckId) {
      return res.status(400).json({ error: 'DECK_ID_REQUIRED' });
    }

    const result = await DuelGameService.selectDeck(roomId, userId, deckId, trackingSessionId);
    res.json(result);
  } catch (error: any) {
    console.error('Error selecting deck:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/ready
 * Mark player as ready
 */
router.post('/:roomId/ready', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user!.id;

    const bothReady = await DuelGameService.setPlayerReady(roomId, userId);
    // bothReady means we're going to TOSS phase, not starting the game directly
    res.json({ bothReady, tossPhase: bothReady });
  } catch (error: any) {
    console.error('Error setting ready:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * DELETE /api/duels/:roomId/ready
 * Cancel player ready status
 */
router.delete('/:roomId/ready', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user!.id;

    await DuelGameService.cancelPlayerReady(roomId, userId);
    res.json({ success: true });
  } catch (error: any) {
    console.error('Error canceling ready:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/toss
 * Process toss decision (host only)
 */
router.post('/:roomId/toss', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { method, firstPlayer } = req.body;
    const userId = req.user!.id;

    if (!method || !['random', 'manual'].includes(method)) {
      return res.status(400).json({ error: 'INVALID_TOSS_METHOD' });
    }

    if (method === 'manual' && ![1, 2].includes(firstPlayer)) {
      return res.status(400).json({ error: 'INVALID_FIRST_PLAYER' });
    }

    const result = await DuelGameService.processToss(roomId, userId, {
      method,
      firstPlayer,
    });

    res.json(result);
  } catch (error: any) {
    console.error('Error processing toss:', error);
    const status = error.message === 'ONLY_HOST_CAN_TOSS' ? 403 : 400;
    res.status(status).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/back-to-deck-selection
 * Go back to deck selection from TOSS phase (host only)
 */
router.post('/:roomId/back-to-deck-selection', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user!.id;

    await DuelGameService.backToDeckSelection(roomId, userId);

    res.json({ success: true });
  } catch (error: any) {
    console.error('Error going back to deck selection:', error);
    const status = error.message === 'ONLY_HOST_CAN_GO_BACK' ? 403 : 400;
    res.status(status).json({ error: error.message });
  }
});

// ============================================
// GAME STATE
// ============================================

/**
 * GET /api/duels/:roomId/state
 * Get current game state (filtered by user role)
 */
router.get('/:roomId/state', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user!.id;

    const state = await DuelGameService.getVisibleState(roomId, userId);
    res.json(state);
  } catch (error: any) {
    console.error('Error getting game state:', error);
    const status = error.message === 'NOT_AUTHORIZED' ? 403 : 400;
    res.status(status).json({ error: error.message });
  }
});

/**
 * GET /api/duels/:roomId/history
 * Get action history
 */
router.get('/:roomId/history', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user!.id;
    const limit = parseInt(req.query.limit as string) || 100;

    const history = await DuelGameService.getHistory(roomId, userId, limit);
    res.json(history);
  } catch (error: any) {
    console.error('Error getting history:', error);
    res.status(400).json({ error: error.message });
  }
});

// ============================================
// GAME ACTIONS
// ============================================

/**
 * POST /api/duels/:roomId/starting-hand
 * Draw starting hand
 */
router.post('/:roomId/starting-hand', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { mode, selectedCardIds } = req.body;
    const userId = req.user!.id;

    if (!mode || !['classic', 'manual'].includes(mode)) {
      return res.status(400).json({ error: 'INVALID_MODE' });
    }

    const hand = await DuelGameService.drawStartingHand(roomId, userId, mode, selectedCardIds);
    res.json({ hand });
  } catch (error: any) {
    console.error('Error drawing starting hand:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/mulligan
 * Process mulligan decision
 */
router.post('/:roomId/mulligan', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { type, cardInstanceIds } = req.body;
    const userId = req.user!.id;

    const hand = await DuelGameService.processMulligan(roomId, userId, {
      type,
      cardInstanceIds,
    });
    res.json({ hand });
  } catch (error: any) {
    console.error('Error processing mulligan:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/finish-mulligan
 * Finish mulligan phase for this player
 * Returns { bothReady: boolean } - game starts when both are ready
 */
router.post('/:roomId/finish-mulligan', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { mulliganCount } = req.body;
    const userId = req.user!.id;

    const result = await DuelGameService.finishMulligan(roomId, userId, mulliganCount);
    res.json(result);
  } catch (error: any) {
    console.error('Error finishing mulligan:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/draw
 * Draw a card
 */
router.post('/:roomId/draw', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user!.id;

    const card = await DuelGameService.drawCard(roomId, userId);
    res.json({ card });
  } catch (error: any) {
    console.error('Error drawing card:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/play
 * Play a card from hand
 */
router.post('/:roomId/play', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { instanceId } = req.body;
    const userId = req.user!.id;

    const result = await DuelGameService.playCard(roomId, userId, instanceId);
    res.json(result);
  } catch (error: any) {
    console.error('Error playing card:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/ink
 * Ink a card
 */
router.post('/:roomId/ink', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { instanceId, source, reveal } = req.body;
    const userId = req.user!.id;

    let card;
    if (source === 'hand') {
      card = await DuelGameService.inkCardFromHand(roomId, userId, instanceId, reveal ?? true);
    } else if (source === 'deck') {
      await DuelGameService.inkCardFromDeck(roomId, userId);
      card = null;
    } else if (source === 'board') {
      card = await DuelGameService.inkCardFromBoard(roomId, userId, instanceId);
    } else {
      return res.status(400).json({ error: 'INVALID_SOURCE' });
    }

    res.json({ card });
  } catch (error: any) {
    console.error('Error inking card:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/tap
 * Tap or untap a card
 */
router.post('/:roomId/tap', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { instanceId, tap } = req.body;
    const userId = req.user!.id;

    await DuelGameService.tapCard(roomId, userId, instanceId, tap);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error tapping card:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/discard
 * Discard a card from hand
 */
router.post('/:roomId/discard', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { instanceId } = req.body;
    const userId = req.user!.id;

    const card = await DuelGameService.discardCard(roomId, userId, instanceId);
    res.json({ card });
  } catch (error: any) {
    console.error('Error discarding card:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/hand-to-deck
 * Move card from hand to deck
 */
router.post('/:roomId/hand-to-deck', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { instanceId, position } = req.body;
    const userId = req.user!.id;

    const card = await DuelGameService.moveFromHandToDeck(roomId, userId, instanceId, position);
    res.json({ card });
  } catch (error: any) {
    console.error('Error moving from hand to deck:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/move-to-discard
 * Move card from board to discard
 */
router.post('/:roomId/move-to-discard', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { instanceId } = req.body;
    const userId = req.user!.id;

    const card = await DuelGameService.moveToDiscard(roomId, userId, instanceId);
    res.json({ card });
  } catch (error: any) {
    console.error('Error moving to discard:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/return-to-hand
 * Return card from board to hand
 */
router.post('/:roomId/return-to-hand', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { instanceId } = req.body;
    const userId = req.user!.id;

    const card = await DuelGameService.returnToHand(roomId, userId, instanceId);
    res.json({ card });
  } catch (error: any) {
    console.error('Error returning to hand:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/move-to-deck
 * Move card from board to deck
 */
router.post('/:roomId/move-to-deck', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { instanceId, position } = req.body;
    const userId = req.user!.id;

    const card = await DuelGameService.moveToDeck(roomId, userId, instanceId, position);
    res.json({ card });
  } catch (error: any) {
    console.error('Error moving to deck:', error);
    res.status(400).json({ error: error.message });
  }
});

// ============================================
// MOVE FROM DISCARD
// ============================================

/**
 * POST /api/duels/:roomId/discard-to-hand
 * Move card from discard to hand
 */
router.post('/:roomId/discard-to-hand', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { instanceId } = req.body;
    const userId = req.user!.id;

    const card = await DuelGameService.moveFromDiscardToHand(roomId, userId, instanceId);
    res.json({ card });
  } catch (error: any) {
    console.error('Error moving from discard to hand:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/discard-to-ink
 * Move card from discard to ink zone
 */
router.post('/:roomId/discard-to-ink', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { instanceId } = req.body;
    const userId = req.user!.id;

    const card = await DuelGameService.moveFromDiscardToInk(roomId, userId, instanceId);
    res.json({ card });
  } catch (error: any) {
    console.error('Error moving from discard to ink:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/discard-to-deck
 * Move card from discard to deck
 */
router.post('/:roomId/discard-to-deck', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { instanceId, position } = req.body;
    const userId = req.user!.id;

    const card = await DuelGameService.moveFromDiscardToDeck(roomId, userId, instanceId, position);
    res.json({ card });
  } catch (error: any) {
    console.error('Error moving from discard to deck:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/discard-to-board
 * Move card from discard to board
 */
router.post('/:roomId/discard-to-board', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { instanceId } = req.body;
    const userId = req.user!.id;

    const result = await DuelGameService.moveFromDiscardToBoard(roomId, userId, instanceId);
    res.json(result);
  } catch (error: any) {
    console.error('Error moving from discard to board:', error);
    res.status(400).json({ error: error.message });
  }
});

// ============================================
// MOVE FROM INK
// ============================================

/**
 * POST /api/duels/:roomId/ink-to-hand
 * Move card from ink to hand
 */
router.post('/:roomId/ink-to-hand', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { instanceId } = req.body;
    const userId = req.user!.id;

    const card = await DuelGameService.moveFromInkToHand(roomId, userId, instanceId);
    res.json({ card });
  } catch (error: any) {
    console.error('Error moving from ink to hand:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/ink-to-discard
 * Move card from ink to discard
 */
router.post('/:roomId/ink-to-discard', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { instanceId } = req.body;
    const userId = req.user!.id;

    const card = await DuelGameService.moveFromInkToDiscard(roomId, userId, instanceId);
    res.json({ card });
  } catch (error: any) {
    console.error('Error moving from ink to discard:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/ink-to-board
 * Move card from ink to board (ACTION cards go to discard)
 */
router.post('/:roomId/ink-to-board', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { instanceId } = req.body;
    const userId = req.user!.id;

    const result = await DuelGameService.moveFromInkToBoard(roomId, userId, instanceId);
    res.json(result);
  } catch (error: any) {
    console.error('Error moving from ink to board:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/ink-to-deck
 * Move card from ink to deck
 */
router.post('/:roomId/ink-to-deck', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { instanceId, position } = req.body;
    const userId = req.user!.id;

    const card = await DuelGameService.moveFromInkToDeck(roomId, userId, instanceId, position);
    res.json({ card });
  } catch (error: any) {
    console.error('Error moving from ink to deck:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/marker
 * Add marker to a card
 */
router.post('/:roomId/marker', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { instanceId, type, value } = req.body;
    const userId = req.user!.id;

    const marker = await DuelGameService.addMarker(roomId, userId, instanceId, { type, value });
    res.json({ marker });
  } catch (error: any) {
    console.error('Error adding marker:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * DELETE /api/duels/:roomId/marker
 * Remove marker from a card
 */
router.delete('/:roomId/marker', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { instanceId, markerId } = req.body;
    const userId = req.user!.id;

    await DuelGameService.removeMarker(roomId, userId, instanceId, markerId);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error removing marker:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/modify-damage
 * Modify total damage on a card (replaces all damage markers with new value)
 */
router.post('/:roomId/modify-damage', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { instanceId, newDamageValue } = req.body;
    const userId = req.user!.id;

    await DuelGameService.modifyDamage(roomId, userId, instanceId, newDamageValue);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error modifying damage:', error);
    res.status(400).json({ error: error.message });
  }
});

// ============================================
// LOCATION (MOVE CHARACTER TO LOCATION)
// ============================================

/**
 * POST /api/duels/:roomId/move-to-location
 * Move a character to a location
 */
router.post('/:roomId/move-to-location', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { cardInstanceId, locationInstanceId } = req.body;
    const userId = req.user!.id;

    if (!cardInstanceId || !locationInstanceId) {
      return res.status(400).json({ error: 'CARD_AND_LOCATION_INSTANCE_IDS_REQUIRED' });
    }

    await DuelGameService.moveToLocation(roomId, userId, cardInstanceId, locationInstanceId);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error moving to location:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/leave-location
 * Leave a location
 */
router.post('/:roomId/leave-location', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { cardInstanceId } = req.body;
    const userId = req.user!.id;

    if (!cardInstanceId) {
      return res.status(400).json({ error: 'CARD_INSTANCE_ID_REQUIRED' });
    }

    await DuelGameService.leaveLocation(roomId, userId, cardInstanceId);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error leaving location:', error);
    res.status(400).json({ error: error.message });
  }
});

// ============================================
// BOOST (STACKED CARDS)
// ============================================

/**
 * POST /api/duels/:roomId/boost-from-deck
 * Boost from deck (blind - don't see the card)
 */
router.post('/:roomId/boost-from-deck', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { targetInstanceId } = req.body;
    const userId = req.user!.id;

    if (!targetInstanceId) {
      return res.status(400).json({ error: 'TARGET_INSTANCE_ID_REQUIRED' });
    }

    await DuelGameService.boostFromDeck(roomId, userId, targetInstanceId);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error boosting from deck:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/boost-from-hand
 * Boost from hand (card hidden from opponent)
 */
router.post('/:roomId/boost-from-hand', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { cardInstanceId, targetInstanceId } = req.body;
    const userId = req.user!.id;

    if (!cardInstanceId || !targetInstanceId) {
      return res.status(400).json({ error: 'CARD_AND_TARGET_INSTANCE_IDS_REQUIRED' });
    }

    await DuelGameService.boostFromHand(roomId, userId, cardInstanceId, targetInstanceId);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error boosting from hand:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/boost-from-discard
 * Boost from discard (card is revealed since discard is visible)
 */
router.post('/:roomId/boost-from-discard', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { cardInstanceId, targetInstanceId } = req.body;
    const userId = req.user!.id;

    if (!cardInstanceId || !targetInstanceId) {
      return res.status(400).json({ error: 'CARD_AND_TARGET_INSTANCE_IDS_REQUIRED' });
    }

    await DuelGameService.boostFromDiscard(roomId, userId, cardInstanceId, targetInstanceId);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error boosting from discard:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/boost-from-board
 * Boost from board (another card on the board)
 */
router.post('/:roomId/boost-from-board', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { cardInstanceId, targetInstanceId } = req.body;
    const userId = req.user!.id;

    if (!cardInstanceId || !targetInstanceId) {
      return res.status(400).json({ error: 'CARD_AND_TARGET_INSTANCE_IDS_REQUIRED' });
    }

    await DuelGameService.boostFromBoard(roomId, userId, cardInstanceId, targetInstanceId);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error boosting from board:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/reveal-stacked
 * Reveal a stacked card
 */
router.post('/:roomId/reveal-stacked', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { parentInstanceId, stackedInstanceId } = req.body;
    const userId = req.user!.id;

    if (!parentInstanceId || !stackedInstanceId) {
      return res.status(400).json({ error: 'PARENT_AND_STACKED_INSTANCE_IDS_REQUIRED' });
    }

    await DuelGameService.revealStackedCard(roomId, userId, parentInstanceId, stackedInstanceId);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error revealing stacked card:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/move-stacked
 * Move a stacked card to another zone
 */
router.post('/:roomId/move-stacked', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { parentInstanceId, stackedInstanceId, destination, deckPosition } = req.body;
    const userId = req.user!.id;

    if (!parentInstanceId || !stackedInstanceId || !destination) {
      return res.status(400).json({ error: 'PARENT_STACKED_AND_DESTINATION_REQUIRED' });
    }

    const validDestinations = ['hand', 'discard', 'deck', 'board', 'ink'];
    if (!validDestinations.includes(destination)) {
      return res.status(400).json({ error: 'INVALID_DESTINATION' });
    }

    await DuelGameService.moveStackedCard(
      roomId,
      userId,
      parentInstanceId,
      stackedInstanceId,
      destination,
      deckPosition
    );
    res.status(204).send();
  } catch (error: any) {
    console.error('Error moving stacked card:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/alter-from-hand
 * Alter: Play a card from hand on top of a card on the board
 */
router.post('/:roomId/alter-from-hand', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { handCardInstanceId, targetBoardInstanceId } = req.body;
    const userId = req.user!.id;

    if (!handCardInstanceId || !targetBoardInstanceId) {
      return res.status(400).json({ error: 'HAND_CARD_AND_TARGET_BOARD_INSTANCE_IDS_REQUIRED' });
    }

    await DuelGameService.alterFromHand(roomId, userId, handCardInstanceId, targetBoardInstanceId);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error altering from hand:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/scry
 * Start looking at top X cards
 */
router.post('/:roomId/scry', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { count } = req.body;
    const userId = req.user!.id;

    const cards = await DuelGameService.startScry(roomId, userId, count);
    res.json({ cards });
  } catch (error: any) {
    console.error('Error starting scry:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/scry/complete
 * Complete scry with destinations
 */
router.post('/:roomId/scry/complete', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { toHand, toTop, toBottom, toInk, toDiscard, remainingCardsAction, shuffledCount } = req.body;
    const userId = req.user!.id;

    // Helper to extract instanceId and revealed flag from either string or object
    const extractDestinations = (arr: (string | { instanceId: string; revealed?: boolean })[]): { instanceId: string; revealed?: boolean }[] => {
      if (!arr) return [];
      return arr.map(item => typeof item === 'string' ? { instanceId: item } : item);
    };

    await DuelGameService.completeScry(roomId, userId, {
      toHand: extractDestinations(toHand),
      toTop: extractDestinations(toTop),
      toBottom: extractDestinations(toBottom),
      toInk: extractDestinations(toInk),
      toDiscard: extractDestinations(toDiscard),
      remainingCardsAction,
      shuffledCount,
    });
    res.status(204).send();
  } catch (error: any) {
    console.error('Error completing scry:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/scry/cancel
 * Cancel scry - cards stay on top of deck in the same order
 */
router.post('/:roomId/scry/cancel', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user!.id;

    await DuelGameService.cancelScry(roomId, userId);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error canceling scry:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/scry/dig-deeper
 * Add one more card to the active scry
 */
router.post('/:roomId/scry/dig-deeper', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user!.id;

    const result = await DuelGameService.digDeeperScry(roomId, userId);
    res.json(result);
  } catch (error: any) {
    console.error('Error digging deeper in scry:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/scry/reveal-card
 * Reveal a specific card from an active scry
 */
router.post('/:roomId/scry/reveal-card', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { cardInstanceId } = req.body;
    const userId = req.user!.id;

    await DuelGameService.revealScryCard(roomId, userId, cardInstanceId);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error revealing scry card:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/scry/reveal
 * Reveal entire scry to opponent and spectators
 */
router.post('/:roomId/scry/reveal', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { scryState } = req.body; // Current local scry state
    const userId = req.user!.id;

    await DuelGameService.revealScry(roomId, userId, scryState);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error revealing scry:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/scry/hide
 * Hide scry from opponent and spectators
 */
router.post('/:roomId/scry/hide', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user!.id;

    await DuelGameService.hideScry(roomId, userId);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error hiding scry:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/scry/sync-state
 * Sync scry state (for revealed mode real-time updates)
 */
router.post('/:roomId/scry/sync-state', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { scryState } = req.body;
    const userId = req.user!.id;

    await DuelGameService.syncRevealedScryState(roomId, userId, scryState);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error syncing scry state:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/reveal-top
 * Reveal top card of deck
 */
router.post('/:roomId/reveal-top', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user!.id;

    const card = await DuelGameService.revealTopCard(roomId, userId);
    res.json({ card });
  } catch (error: any) {
    console.error('Error revealing top card:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/reveal-hand-card
 * Reveal a card from hand to opponent
 */
router.post('/:roomId/reveal-hand-card', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { instanceId } = req.body;
    const userId = req.user!.id;

    const card = await DuelGameService.revealHandCard(roomId, userId, instanceId);
    res.json({ card });
  } catch (error: any) {
    console.error('Error revealing hand card:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/reveal-full-hand
 * Reveal entire hand to opponent
 */
router.post('/:roomId/reveal-full-hand', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user!.id;

    await DuelGameService.revealFullHand(roomId, userId);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error revealing full hand:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/choose-opponent-hand
 * Choose cards from opponent's hand (by index)
 */
router.post('/:roomId/choose-opponent-hand', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { cardIndices } = req.body;
    const userId = req.user!.id;

    if (!Array.isArray(cardIndices) || cardIndices.length === 0) {
      return res.status(400).json({ error: 'CARD_INDICES_REQUIRED' });
    }

    await DuelGameService.chooseOpponentHandCards(roomId, userId, cardIndices);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error choosing opponent hand cards:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/choose-opponent-board
 * Choose cards from opponent's board (by instanceId)
 */
router.post('/:roomId/choose-opponent-board', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { cardInstanceIds } = req.body;
    const userId = req.user!.id;

    if (!Array.isArray(cardInstanceIds) || cardInstanceIds.length === 0) {
      return res.status(400).json({ error: 'CARD_INSTANCE_IDS_REQUIRED' });
    }

    await DuelGameService.chooseOpponentBoardCards(roomId, userId, cardInstanceIds);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error choosing opponent board cards:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/choose-own-board
 * Choose cards from own board (by instanceId) - for self-targeting
 */
router.post('/:roomId/choose-own-board', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { cardInstanceIds } = req.body;
    const userId = req.user!.id;

    if (!Array.isArray(cardInstanceIds) || cardInstanceIds.length === 0) {
      return res.status(400).json({ error: 'CARD_INSTANCE_IDS_REQUIRED' });
    }

    await DuelGameService.chooseOwnBoardCards(roomId, userId, cardInstanceIds);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error choosing own board cards:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/shuffle
 * Shuffle deck
 */
router.post('/:roomId/shuffle', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user!.id;

    await DuelGameService.shuffleDeck(roomId, userId);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error shuffling deck:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/start-search-deck
 * Notify that player started searching their deck
 */
router.post('/:roomId/start-search-deck', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user!.id;

    await DuelGameService.startSearchDeck(roomId, userId);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error starting search deck:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/search-deck
 * Search deck and perform an action on a card
 * Body: { action: 'hand' | 'hand-revealed' | 'board' | 'ink' | 'discard', cardId: string }
 */
router.post('/:roomId/search-deck', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { action, cardId } = req.body;
    const userId = req.user!.id;

    if (!action || !['hand', 'hand-revealed', 'board', 'ink', 'ink-hidden', 'discard'].includes(action)) {
      return res.status(400).json({ error: 'INVALID_ACTION' });
    }

    if (!cardId) {
      return res.status(400).json({ error: 'CARD_ID_REQUIRED' });
    }

    const result = await DuelGameService.searchDeckAction(roomId, userId, action, cardId);
    res.json(result);
  } catch (error: any) {
    console.error('Error searching deck:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/reveal-ink
 * Reveal ink cards to opponent
 */
router.post('/:roomId/reveal-ink', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user!.id;

    await DuelGameService.revealInkCards(roomId, userId);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error revealing ink cards:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/next-turn
 * Go to next turn
 */
router.post('/:roomId/next-turn', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user!.id;

    const result = await DuelGameService.nextTurn(roomId, userId);
    res.json(result);
  } catch (error: any) {
    console.error('Error going to next turn:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/lore
 * Update lore counter
 */
router.post('/:roomId/lore', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { delta } = req.body;
    const userId = req.user!.id;

    const newLore = await DuelGameService.updateLore(roomId, userId, delta);
    res.json({ lore: newLore });
  } catch (error: any) {
    console.error('Error updating lore:', error);
    res.status(400).json({ error: error.message });
  }
});

// ============================================
// GAME END
// ============================================

/**
 * POST /api/duels/:roomId/surrender
 * Surrender the game
 */
router.post('/:roomId/surrender', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user!.id;

    await DuelGameService.surrender(roomId, userId);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error surrendering:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/declare-victory
 * Declare victory (requires opponent confirmation)
 */
router.post('/:roomId/declare-victory', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user!.id;

    await DuelGameService.declareVictory(roomId, userId);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error declaring victory:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/victory-response
 * Respond to victory claim
 */
router.post('/:roomId/victory-response', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { confirm } = req.body;
    const userId = req.user!.id;

    await DuelGameService.respondToVictoryClaim(roomId, userId, confirm);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error responding to victory:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/declare-draw
 * Declare draw (requires opponent confirmation)
 */
router.post('/:roomId/declare-draw', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user!.id;

    await DuelGameService.declareDraw(roomId, userId);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error declaring draw:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/draw-response
 * Respond to draw claim
 */
router.post('/:roomId/draw-response', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { confirm } = req.body;
    const userId = req.user!.id;

    await DuelGameService.respondToDrawClaim(roomId, userId, confirm);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error responding to draw:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * PATCH /api/duels/:roomId/tracking/session
 * Update tracking session ID for the current player
 * Body: { trackingSessionId: string | null }
 */
router.patch('/:roomId/tracking/session', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { trackingSessionId } = req.body;
    const userId = req.user!.id;

    // Get room to determine player number
    const room = await prisma.duelRoom.findUnique({
      where: { id: roomId },
      include: { gameState: true },
    });

    if (!room) {
      return res.status(404).json({ error: 'Room not found' });
    }

    if (!room.gameState) {
      return res.status(400).json({ error: 'Game state not found' });
    }

    const isHost = room.hostId === userId;
    const isGuest = room.guestId === userId;

    if (!isHost && !isGuest) {
      return res.status(403).json({ error: 'Not a player in this room' });
    }

    // Update tracking session ID for the appropriate player
    // Also reset the match ID when disabling tracking to avoid partial match data
    await prisma.duelGameState.update({
      where: { roomId },
      data: isHost
        ? {
            player1TrackingSessionId: trackingSessionId,
            ...(trackingSessionId === null && { player1TrackingMatchId: null }),
          }
        : {
            player2TrackingSessionId: trackingSessionId,
            ...(trackingSessionId === null && { player2TrackingMatchId: null }),
          },
    });

    res.status(204).send();
  } catch (error: any) {
    console.error('Error updating tracking session:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * PATCH /api/duels/:roomId/tracking/notes
 * Update notes for a game in the tracking system
 * Body: { gameNumber: number, notes: string }
 */
router.patch('/:roomId/tracking/notes', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { gameNumber, notes } = req.body;
    const userId = req.user!.id;

    if (typeof gameNumber !== 'number' || gameNumber < 1) {
      return res.status(400).json({ error: 'INVALID_GAME_NUMBER' });
    }

    if (typeof notes !== 'string') {
      return res.status(400).json({ error: 'INVALID_NOTES' });
    }

    if (notes.length > 500) {
      return res.status(400).json({ error: 'NOTES_TOO_LONG' });
    }

    await DuelTrackingService.updateGameNotes(roomId, userId, gameNumber, notes);
    res.status(204).send();
  } catch (error: any) {
    console.error('Error updating tracking notes:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/duels/:roomId/tracking
 * Get tracking info for the current player
 */
router.get('/:roomId/tracking', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user!.id;

    const info = await DuelTrackingService.getPlayerTrackingInfo(roomId, userId);
    res.json(info || { sessionId: null, matchId: null });
  } catch (error: any) {
    console.error('Error getting tracking info:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/next-game
 * Prepare next game in match (BO3/BO5)
 */
router.post('/:roomId/next-game', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;

    const room = await DuelRoomService.prepareNextGame(roomId);
    res.json(room);
  } catch (error: any) {
    console.error('Error preparing next game:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/duels/:roomId/rematch
 * Create a rematch with the same options
 */
router.post('/:roomId/rematch', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user!.id;

    const { newRoom, opponentId } = await DuelRoomService.createRematch(roomId, userId);

    // Emit rematch created event to the original room
    DuelSocketService.emitRematchCreated(roomId, {
      newRoomId: newRoom.id,
      initiatorId: userId,
      initiatorName: req.user!.username || 'Unknown',
    });

    res.json(newRoom);
  } catch (error: any) {
    console.error('Error creating rematch:', error);
    const status = error.message === 'NOT_A_PLAYER' ? 403 : 400;
    res.status(status).json({ error: error.message });
  }
});

// ============================================
// CHAT
// ============================================

/**
 * POST /api/duels/:roomId/chat
 * Send chat message
 */
router.post('/:roomId/chat', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { content } = req.body;
    const userId = req.user!.id;

    const message = await DuelChatService.sendMessage(roomId, userId, content);
    res.status(201).json(message);
  } catch (error: any) {
    console.error('Error sending chat message:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/duels/:roomId/chat
 * Get chat messages
 */
router.get('/:roomId/chat', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user!.id;
    const cursor = req.query.cursor as string | undefined;
    const limit = parseInt(req.query.limit as string) || 50;

    const result = await DuelChatService.getMessages(roomId, userId, cursor, limit);
    res.json(result);
  } catch (error: any) {
    console.error('Error getting chat messages:', error);
    res.status(400).json({ error: error.message });
  }
});

export default router;
