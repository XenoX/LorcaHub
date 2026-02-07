import { api } from './api';
import {
  DuelRoom,
  CreateRoomDto,
  DuelGameState,
  SpectatorGameState,
  DuelHistoryEntry,
  DuelChatMessage,
  ChatMessagesResponse,
  MulliganDecision,
  ScryDestinations,
  SelectDeckResponse,
  StartingHandResponse,
  DrawCardResponse,
  PlayCardResponse,
  InkCardResponse,
  ScryResponse,
  NextTurnResponse,
  LoreResponse,
  MarkerResponse,
  DuelRoomPlayer,
} from '../types/duel.types';

const BASE_URL = '/duels';

// ============================================
// ROOM MANAGEMENT
// ============================================

/**
 * Create a new duel room
 */
export async function createRoom(data: CreateRoomDto): Promise<DuelRoom> {
  const response = await api.post<DuelRoom>(BASE_URL, data);
  return response.data;
}

/**
 * Get room by code
 */
export async function getRoomByCode(code: string): Promise<DuelRoom> {
  const response = await api.get<DuelRoom>(`${BASE_URL}/by-code/${code}`);
  return response.data;
}

/**
 * Get room by ID
 */
export async function getRoomById(roomId: string): Promise<DuelRoom> {
  const response = await api.get<DuelRoom>(`${BASE_URL}/${roomId}`);
  return response.data;
}

/**
 * Join room as guest
 */
export async function joinRoom(roomId: string): Promise<DuelRoom> {
  const response = await api.post<DuelRoom>(`${BASE_URL}/${roomId}/join`);
  return response.data;
}

/**
 * Join room by code
 */
export async function joinRoomByCode(code: string): Promise<DuelRoom> {
  const response = await api.post<DuelRoom>(`${BASE_URL}/join-by-code/${code}`);
  return response.data;
}

/**
 * Close/abandon room (host only)
 */
export async function closeRoom(roomId: string): Promise<void> {
  await api.delete(`${BASE_URL}/${roomId}`);
}

/**
 * Leave room
 */
export async function leaveRoom(roomId: string): Promise<void> {
  await api.post(`${BASE_URL}/${roomId}/leave`);
}

/**
 * Update room options (host only)
 */
export async function updateRoomOptions(
  roomId: string,
  options: {
    format?: string;
    matchFormat?: string;
    allowSpectators?: boolean;
    spectatorCanSeeHands?: boolean;
    trainingMode?: boolean;
    revealedHands?: boolean;
  }
): Promise<DuelRoom> {
  const response = await api.patch<DuelRoom>(`${BASE_URL}/${roomId}/options`, options);
  return response.data;
}

// ============================================
// SPECTATORS
// ============================================

/**
 * Join as spectator
 */
export async function joinAsSpectator(roomId: string): Promise<void> {
  await api.post(`${BASE_URL}/${roomId}/spectate`);
}

/**
 * Leave as spectator
 */
export async function leaveAsSpectator(roomId: string): Promise<void> {
  await api.delete(`${BASE_URL}/${roomId}/spectate`);
}

/**
 * Get spectators list
 */
export async function getSpectators(roomId: string): Promise<DuelRoomPlayer[]> {
  const response = await api.get<DuelRoomPlayer[]>(`${BASE_URL}/${roomId}/spectators`);
  return response.data;
}

/**
 * Kick a user from the room (host only)
 */
export async function kickUser(roomId: string, userId: string): Promise<{ role: 'guest' | 'spectator' }> {
  const response = await api.post<{ role: 'guest' | 'spectator' }>(`${BASE_URL}/${roomId}/kick/${userId}`);
  return response.data;
}

// ============================================
// DECK SELECTION & READY
// ============================================

/**
 * Select deck for the duel
 * @param trackingSessionId - Optional session ID for deck play tracking (null = don't track)
 */
export async function selectDeck(
  roomId: string,
  deckId: string,
  trackingSessionId?: string | null
): Promise<SelectDeckResponse> {
  const response = await api.post<SelectDeckResponse>(`${BASE_URL}/${roomId}/deck`, {
    deckId,
    trackingSessionId,
  });
  return response.data;
}

/**
 * Mark player as ready
 */
export async function setReady(roomId: string): Promise<{ gameStarted: boolean }> {
  const response = await api.post<{ gameStarted: boolean }>(`${BASE_URL}/${roomId}/ready`);
  return response.data;
}

/**
 * Cancel player ready status
 */
export async function cancelReady(roomId: string): Promise<void> {
  await api.delete(`${BASE_URL}/${roomId}/ready`);
}

/**
 * Process toss decision (host only)
 */
export async function processToss(
  roomId: string,
  method: 'random' | 'manual',
  firstPlayer?: 1 | 2
): Promise<{ firstPlayer: 1 | 2 }> {
  const response = await api.post<{ firstPlayer: 1 | 2 }>(`${BASE_URL}/${roomId}/toss`, {
    method,
    firstPlayer,
  });
  return response.data;
}

/**
 * Go back to deck selection from TOSS phase (host only)
 */
export async function backToDeckSelection(roomId: string): Promise<void> {
  await api.post(`${BASE_URL}/${roomId}/back-to-deck-selection`);
}

// ============================================
// GAME STATE
// ============================================

/**
 * Get current game state
 */
export async function getGameState(
  roomId: string
): Promise<DuelGameState | SpectatorGameState> {
  const response = await api.get<DuelGameState | SpectatorGameState>(
    `${BASE_URL}/${roomId}/state`
  );
  return response.data;
}

/**
 * Get action history
 */
export async function getHistory(
  roomId: string,
  limit?: number
): Promise<DuelHistoryEntry[]> {
  const response = await api.get<DuelHistoryEntry[]>(`${BASE_URL}/${roomId}/history`, {
    params: { limit },
  });
  return response.data;
}

// ============================================
// GAME ACTIONS
// ============================================

/**
 * Draw starting hand
 */
export async function drawStartingHand(
  roomId: string,
  mode: 'classic' | 'manual',
  selectedCardIds?: string[]
): Promise<StartingHandResponse> {
  const response = await api.post<StartingHandResponse>(`${BASE_URL}/${roomId}/starting-hand`, {
    mode,
    selectedCardIds,
  });
  return response.data;
}

/**
 * Process mulligan
 */
export async function processMulligan(
  roomId: string,
  decision: MulliganDecision
): Promise<StartingHandResponse> {
  const response = await api.post<StartingHandResponse>(`${BASE_URL}/${roomId}/mulligan`, decision);
  return response.data;
}

export interface FinishMulliganResponse {
  bothReady: boolean;
}

/**
 * Finish mulligan phase for this player
 * Returns { bothReady: boolean } - game starts when both are ready
 * @param roomId - The room ID
 * @param mulliganCount - Optional number of cards that were mulliganed (for spectator display)
 */
export async function finishMulligan(roomId: string, mulliganCount?: number): Promise<FinishMulliganResponse> {
  const response = await api.post<FinishMulliganResponse>(`${BASE_URL}/${roomId}/finish-mulligan`, { mulliganCount });
  return response.data;
}

/**
 * Draw a card
 */
export async function drawCard(roomId: string): Promise<DrawCardResponse> {
  const response = await api.post<DrawCardResponse>(`${BASE_URL}/${roomId}/draw`);
  return response.data;
}

/**
 * Play a card from hand
 */
export async function playCard(roomId: string, instanceId: string): Promise<PlayCardResponse> {
  const response = await api.post<PlayCardResponse>(`${BASE_URL}/${roomId}/play`, { instanceId });
  return response.data;
}

/**
 * Ink a card
 */
export async function inkCard(
  roomId: string,
  source: 'hand' | 'deck' | 'board',
  instanceId?: string,
  reveal?: boolean
): Promise<InkCardResponse> {
  const response = await api.post<InkCardResponse>(`${BASE_URL}/${roomId}/ink`, {
    source,
    instanceId,
    reveal,
  });
  return response.data;
}

/**
 * Tap or untap a card
 */
export async function tapCard(
  roomId: string,
  instanceId: string,
  tap: boolean
): Promise<void> {
  await api.post(`${BASE_URL}/${roomId}/tap`, { instanceId, tap });
}

/**
 * Discard a card from hand
 */
export async function discardCard(
  roomId: string,
  instanceId: string
): Promise<{ card: import('../types/duel.types').CardInGame }> {
  const response = await api.post<{ card: import('../types/duel.types').CardInGame }>(
    `${BASE_URL}/${roomId}/discard`,
    { instanceId }
  );
  return response.data;
}

/**
 * Move card from hand to deck
 */
export async function moveFromHandToDeck(
  roomId: string,
  instanceId: string,
  position: 'top' | 'bottom' | 'shuffle'
): Promise<{ card: import('../types/duel.types').CardInGame }> {
  const response = await api.post<{ card: import('../types/duel.types').CardInGame }>(
    `${BASE_URL}/${roomId}/hand-to-deck`,
    { instanceId, position }
  );
  return response.data;
}

/**
 * Move card from board to discard
 */
export async function moveToDiscard(
  roomId: string,
  instanceId: string
): Promise<{ card: import('../types/duel.types').CardInGame }> {
  const response = await api.post<{ card: import('../types/duel.types').CardInGame }>(
    `${BASE_URL}/${roomId}/move-to-discard`,
    { instanceId }
  );
  return response.data;
}

/**
 * Return card from board to hand
 */
export async function returnToHand(
  roomId: string,
  instanceId: string
): Promise<{ card: import('../types/duel.types').CardInGame }> {
  const response = await api.post<{ card: import('../types/duel.types').CardInGame }>(
    `${BASE_URL}/${roomId}/return-to-hand`,
    { instanceId }
  );
  return response.data;
}

/**
 * Move card from board to deck
 */
export async function moveToDeck(
  roomId: string,
  instanceId: string,
  position: 'top' | 'bottom' | 'shuffle'
): Promise<{ card: import('../types/duel.types').CardInGame }> {
  const response = await api.post<{ card: import('../types/duel.types').CardInGame }>(
    `${BASE_URL}/${roomId}/move-to-deck`,
    { instanceId, position }
  );
  return response.data;
}

// ============================================
// MOVE FROM DISCARD
// ============================================

/**
 * Move card from discard to hand
 */
export async function moveFromDiscardToHand(
  roomId: string,
  instanceId: string
): Promise<{ card: import('../types/duel.types').CardInGame }> {
  const response = await api.post<{ card: import('../types/duel.types').CardInGame }>(
    `${BASE_URL}/${roomId}/discard-to-hand`,
    { instanceId }
  );
  return response.data;
}

/**
 * Move card from discard to ink zone
 */
export async function moveFromDiscardToInk(
  roomId: string,
  instanceId: string
): Promise<{ card: import('../types/duel.types').CardInGame }> {
  const response = await api.post<{ card: import('../types/duel.types').CardInGame }>(
    `${BASE_URL}/${roomId}/discard-to-ink`,
    { instanceId }
  );
  return response.data;
}

/**
 * Move card from discard to deck
 */
export async function moveFromDiscardToDeck(
  roomId: string,
  instanceId: string,
  position: 'top' | 'bottom' | 'shuffle'
): Promise<{ card: import('../types/duel.types').CardInGame }> {
  const response = await api.post<{ card: import('../types/duel.types').CardInGame }>(
    `${BASE_URL}/${roomId}/discard-to-deck`,
    { instanceId, position }
  );
  return response.data;
}

/**
 * Move card from discard to board
 */
export async function moveFromDiscardToBoard(
  roomId: string,
  instanceId: string
): Promise<{ card: import('../types/duel.types').CardInGame }> {
  const response = await api.post<{ card: import('../types/duel.types').CardInGame }>(
    `${BASE_URL}/${roomId}/discard-to-board`,
    { instanceId }
  );
  return response.data;
}

// ============================================
// MOVE FROM INK
// ============================================

/**
 * Move card from ink to hand
 */
export async function moveFromInkToHand(
  roomId: string,
  instanceId: string
): Promise<{ card: import('../types/duel.types').CardInGame }> {
  const response = await api.post<{ card: import('../types/duel.types').CardInGame }>(
    `${BASE_URL}/${roomId}/ink-to-hand`,
    { instanceId }
  );
  return response.data;
}

/**
 * Move card from ink to discard
 */
export async function moveFromInkToDiscard(
  roomId: string,
  instanceId: string
): Promise<{ card: import('../types/duel.types').CardInGame }> {
  const response = await api.post<{ card: import('../types/duel.types').CardInGame }>(
    `${BASE_URL}/${roomId}/ink-to-discard`,
    { instanceId }
  );
  return response.data;
}

/**
 * Move card from ink to board
 */
export async function moveFromInkToBoard(
  roomId: string,
  instanceId: string
): Promise<{ card: import('../types/duel.types').CardInGame }> {
  const response = await api.post<{ card: import('../types/duel.types').CardInGame }>(
    `${BASE_URL}/${roomId}/ink-to-board`,
    { instanceId }
  );
  return response.data;
}

/**
 * Move card from ink to deck
 */
export async function moveFromInkToDeck(
  roomId: string,
  instanceId: string,
  position: 'top' | 'bottom' | 'shuffle'
): Promise<{ card: import('../types/duel.types').CardInGame }> {
  const response = await api.post<{ card: import('../types/duel.types').CardInGame }>(
    `${BASE_URL}/${roomId}/ink-to-deck`,
    { instanceId, position }
  );
  return response.data;
}

/**
 * Add marker to a card
 */
export async function addMarker(
  roomId: string,
  instanceId: string,
  type: 'damage' | 'color',
  value: number | string
): Promise<MarkerResponse> {
  const response = await api.post<MarkerResponse>(`${BASE_URL}/${roomId}/marker`, {
    instanceId,
    type,
    value,
  });
  return response.data;
}

/**
 * Remove marker from a card
 */
export async function removeMarker(
  roomId: string,
  instanceId: string,
  markerId: string
): Promise<void> {
  await api.delete(`${BASE_URL}/${roomId}/marker`, {
    data: { instanceId, markerId },
  });
}

/**
 * Modify damage on a card (replaces all damage markers with new value)
 */
export async function modifyDamage(
  roomId: string,
  instanceId: string,
  newDamageValue: number
): Promise<void> {
  await api.post(`${BASE_URL}/${roomId}/modify-damage`, {
    instanceId,
    newDamageValue,
  });
}

/**
 * Move a character to a location
 */
export async function moveToLocation(
  roomId: string,
  cardInstanceId: string,
  locationInstanceId: string
): Promise<void> {
  await api.post(`${BASE_URL}/${roomId}/move-to-location`, {
    cardInstanceId,
    locationInstanceId,
  });
}

/**
 * Leave a location
 */
export async function leaveLocation(
  roomId: string,
  cardInstanceId: string
): Promise<void> {
  await api.post(`${BASE_URL}/${roomId}/leave-location`, {
    cardInstanceId,
  });
}

/**
 * Start scry (look at top X cards)
 */
export async function startScry(roomId: string, count: number): Promise<ScryResponse> {
  const response = await api.post<ScryResponse>(`${BASE_URL}/${roomId}/scry`, { count });
  return response.data;
}

/**
 * Complete scry with destinations
 */
export async function completeScry(
  roomId: string,
  destinations: ScryDestinations
): Promise<void> {
  await api.post(`${BASE_URL}/${roomId}/scry/complete`, destinations);
}

/**
 * Cancel scry - cards stay on top of deck in the same order
 */
export async function cancelScry(roomId: string): Promise<void> {
  await api.post(`${BASE_URL}/${roomId}/scry/cancel`);
}

/**
 * Dig deeper in scry - add one more card from deck to the active scry
 */
export async function digDeeperScry(
  roomId: string
): Promise<{ card: import('../types/duel.types').CardInGame | null; newCount: number }> {
  const response = await api.post<{ card: import('../types/duel.types').CardInGame | null; newCount: number }>(
    `${BASE_URL}/${roomId}/scry/dig-deeper`
  );
  return response.data;
}

/**
 * Reveal a specific card from an active scry to opponent/spectators
 */
export async function revealScryCard(roomId: string, cardInstanceId: string): Promise<void> {
  await api.post(`${BASE_URL}/${roomId}/scry/reveal-card`, { cardInstanceId });
}

/**
 * Reveal entire scry to opponent and spectators
 */
export async function revealScry(roomId: string, scryState: import('../types/duel.types').ScryState): Promise<void> {
  await api.post(`${BASE_URL}/${roomId}/scry/reveal`, { scryState });
}

/**
 * Hide scry from opponent and spectators
 */
export async function hideScry(roomId: string): Promise<void> {
  await api.post(`${BASE_URL}/${roomId}/scry/hide`);
}

/**
 * Sync scry state (for revealed mode real-time updates)
 */
export async function syncScryState(roomId: string, scryState: import('../types/duel.types').ScryState): Promise<void> {
  await api.post(`${BASE_URL}/${roomId}/scry/sync-state`, { scryState });
}

/**
 * Reveal top card of deck
 */
export async function revealTopCard(
  roomId: string
): Promise<{ card: import('../types/duel.types').CardInGame | null }> {
  const response = await api.post<{ card: import('../types/duel.types').CardInGame | null }>(
    `${BASE_URL}/${roomId}/reveal-top`
  );
  return response.data;
}

/**
 * Reveal a card from hand to opponent
 */
export async function revealHandCard(
  roomId: string,
  instanceId: string
): Promise<{ card: import('../types/duel.types').CardInGame | null }> {
  const response = await api.post<{ card: import('../types/duel.types').CardInGame | null }>(
    `${BASE_URL}/${roomId}/reveal-hand-card`,
    { instanceId }
  );
  return response.data;
}

/**
 * Reveal entire hand to opponent
 */
export async function revealFullHand(roomId: string): Promise<void> {
  await api.post(`${BASE_URL}/${roomId}/reveal-full-hand`);
}

/**
 * Choose cards from opponent's hand (by index)
 */
export async function chooseOpponentHandCards(
  roomId: string,
  cardIndices: number[]
): Promise<void> {
  await api.post(`${BASE_URL}/${roomId}/choose-opponent-hand`, { cardIndices });
}

/**
 * Choose cards from opponent's board (by instance ID)
 */
export async function chooseOpponentBoardCards(
  roomId: string,
  cardInstanceIds: string[]
): Promise<void> {
  await api.post(`${BASE_URL}/${roomId}/choose-opponent-board`, { cardInstanceIds });
}

/**
 * Choose cards from own board (by instance ID) - for self-targeting
 */
export async function chooseOwnBoardCards(
  roomId: string,
  cardInstanceIds: string[]
): Promise<void> {
  await api.post(`${BASE_URL}/${roomId}/choose-own-board`, { cardInstanceIds });
}

/**
 * Shuffle deck
 */
export async function shuffleDeck(roomId: string): Promise<void> {
  await api.post(`${BASE_URL}/${roomId}/shuffle`);
}

/**
 * Start searching deck (notification only)
 */
export async function startSearchDeck(roomId: string): Promise<void> {
  await api.post(`${BASE_URL}/${roomId}/start-search-deck`);
}

export type SearchDeckAction = 'hand' | 'hand-revealed' | 'board' | 'ink' | 'ink-hidden' | 'discard';

/**
 * Search deck and perform an action on a card
 */
export async function searchDeckAction(
  roomId: string,
  action: SearchDeckAction,
  cardId: string
): Promise<{ card: import('../types/duel.types').CardInGame }> {
  const response = await api.post<{ card: import('../types/duel.types').CardInGame }>(
    `${BASE_URL}/${roomId}/search-deck`,
    { action, cardId }
  );
  return response.data;
}

/**
 * Reveal ink cards to opponent
 */
export async function revealInkCards(roomId: string): Promise<void> {
  await api.post(`${BASE_URL}/${roomId}/reveal-ink`);
}

/**
 * Go to next turn
 */
export async function nextTurn(roomId: string): Promise<NextTurnResponse> {
  const response = await api.post<NextTurnResponse>(`${BASE_URL}/${roomId}/next-turn`);
  return response.data;
}

/**
 * Update lore counter
 */
export async function updateLore(roomId: string, delta: number): Promise<LoreResponse> {
  const response = await api.post<LoreResponse>(`${BASE_URL}/${roomId}/lore`, { delta });
  return response.data;
}

// ============================================
// GAME END
// ============================================

/**
 * Surrender the game
 */
export async function surrender(roomId: string): Promise<void> {
  await api.post(`${BASE_URL}/${roomId}/surrender`);
}

/**
 * Declare victory
 */
export async function declareVictory(roomId: string): Promise<void> {
  await api.post(`${BASE_URL}/${roomId}/declare-victory`);
}

/**
 * Respond to victory claim
 */
export async function respondToVictoryClaim(
  roomId: string,
  confirm: boolean
): Promise<void> {
  await api.post(`${BASE_URL}/${roomId}/victory-response`, { confirm });
}

/**
 * Declare draw (requires opponent confirmation)
 */
export async function declareDraw(roomId: string): Promise<void> {
  await api.post(`${BASE_URL}/${roomId}/declare-draw`);
}

/**
 * Respond to draw claim
 */
export async function respondToDrawClaim(
  roomId: string,
  confirm: boolean
): Promise<void> {
  await api.post(`${BASE_URL}/${roomId}/draw-response`, { confirm });
}

/**
 * Prepare next game in match (BO3/BO5)
 */
export async function prepareNextGame(roomId: string): Promise<DuelRoom> {
  const response = await api.post<DuelRoom>(`${BASE_URL}/${roomId}/next-game`);
  return response.data;
}

/**
 * Create a rematch with the same options
 */
export async function createRematch(roomId: string): Promise<DuelRoom> {
  const response = await api.post<DuelRoom>(`${BASE_URL}/${roomId}/rematch`);
  return response.data;
}

// ============================================
// BOOST (STACKED CARDS)
// ============================================

/**
 * Boost from deck (blind - don't see the card)
 */
export async function boostFromDeck(
  roomId: string,
  targetInstanceId: string
): Promise<void> {
  await api.post(`${BASE_URL}/${roomId}/boost-from-deck`, { targetInstanceId });
}

/**
 * Boost from hand (card hidden from opponent)
 */
export async function boostFromHand(
  roomId: string,
  cardInstanceId: string,
  targetInstanceId: string
): Promise<void> {
  await api.post(`${BASE_URL}/${roomId}/boost-from-hand`, {
    cardInstanceId,
    targetInstanceId,
  });
}

/**
 * Boost from discard (card is revealed since discard is visible)
 */
export async function boostFromDiscard(
  roomId: string,
  cardInstanceId: string,
  targetInstanceId: string
): Promise<void> {
  await api.post(`${BASE_URL}/${roomId}/boost-from-discard`, {
    cardInstanceId,
    targetInstanceId,
  });
}

/**
 * Boost from board (another card on the board)
 */
export async function boostFromBoard(
  roomId: string,
  cardInstanceId: string,
  targetInstanceId: string
): Promise<void> {
  await api.post(`${BASE_URL}/${roomId}/boost-from-board`, {
    cardInstanceId,
    targetInstanceId,
  });
}

/**
 * Reveal a stacked card
 */
export async function revealStackedCard(
  roomId: string,
  parentInstanceId: string,
  stackedInstanceId: string
): Promise<void> {
  await api.post(`${BASE_URL}/${roomId}/reveal-stacked`, {
    parentInstanceId,
    stackedInstanceId,
  });
}

/**
 * Move a stacked card to another zone
 */
export async function moveStackedCard(
  roomId: string,
  parentInstanceId: string,
  stackedInstanceId: string,
  destination: 'hand' | 'discard' | 'deck' | 'board' | 'ink',
  deckPosition?: 'top' | 'bottom' | 'shuffle'
): Promise<void> {
  await api.post(`${BASE_URL}/${roomId}/move-stacked`, {
    parentInstanceId,
    stackedInstanceId,
    destination,
    deckPosition,
  });
}

/**
 * Alter: Play a card from hand on top of a card on the board
 */
export async function alterFromHand(
  roomId: string,
  handCardInstanceId: string,
  targetBoardInstanceId: string
): Promise<void> {
  await api.post(`${BASE_URL}/${roomId}/alter-from-hand`, {
    handCardInstanceId,
    targetBoardInstanceId,
  });
}

// ============================================
// CHAT
// ============================================

/**
 * Send chat message
 */
export async function sendChatMessage(
  roomId: string,
  content: string
): Promise<DuelChatMessage> {
  const response = await api.post<DuelChatMessage>(`${BASE_URL}/${roomId}/chat`, { content });
  return response.data;
}

/**
 * Get chat messages
 */
export async function getChatMessages(
  roomId: string,
  cursor?: string,
  limit?: number
): Promise<ChatMessagesResponse> {
  const response = await api.get<ChatMessagesResponse>(`${BASE_URL}/${roomId}/chat`, {
    params: { cursor, limit },
  });
  return response.data;
}

// ============================================
// DECK PLAY TRACKING
// ============================================

export interface DuelTrackingInfo {
  sessionId: string | null;
  matchId: string | null;
}

/**
 * Get tracking info for the current player
 */
export async function getTrackingInfo(roomId: string): Promise<DuelTrackingInfo> {
  const response = await api.get<DuelTrackingInfo>(`${BASE_URL}/${roomId}/tracking`);
  return response.data;
}

/**
 * Update tracking session ID for the current player
 */
export async function updateTrackingSession(
  roomId: string,
  trackingSessionId: string | null
): Promise<void> {
  await api.patch(`${BASE_URL}/${roomId}/tracking/session`, { trackingSessionId });
}

/**
 * Update notes for a game in the tracking system
 */
export async function updateTrackingNotes(
  roomId: string,
  gameNumber: number,
  notes: string
): Promise<void> {
  await api.patch(`${BASE_URL}/${roomId}/tracking/notes`, { gameNumber, notes });
}

// ============================================
// USER'S ROOMS
// ============================================

/**
 * Get user's active rooms
 */
export async function getMyActiveRooms(): Promise<DuelRoom[]> {
  const response = await api.get<DuelRoom[]>(`${BASE_URL}/my/active`);
  return response.data;
}

/**
 * Get user's room history
 */
export async function getMyRoomHistory(limit?: number): Promise<DuelRoom[]> {
  const response = await api.get<DuelRoom[]>(`${BASE_URL}/my/history`, {
    params: { limit },
  });
  return response.data;
}
