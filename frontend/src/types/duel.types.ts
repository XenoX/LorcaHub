import { DeckFormat } from './deck.types';
import { CardType } from './card.types';

// ============================================
// ROOM TYPES
// ============================================

export type DuelRoomStatus =
  | 'WAITING'
  | 'DECK_SELECTION'
  | 'TOSS'
  | 'STARTING_HANDS'
  | 'MULLIGAN'
  | 'IN_PROGRESS'
  | 'BETWEEN_GAMES'
  | 'COMPLETED'
  | 'ABANDONED';

export type MatchFormat = 'BO1' | 'BO3' | 'BO5';

export interface TossResult {
  method: 'random' | 'manual';
  firstPlayer: 1 | 2;
}

export type PlayerRole = 'host' | 'guest' | 'spectator';

export interface DuelRoomPlayer {
  id: string;
  username: string | null;
  discordUsername: string | null;
  avatar: string | null;
  team?: { id: string; name: string; logoUrl: string | null } | null;
}

/** Get display name for a player (username or discordUsername fallback) */
export function getPlayerDisplayName(
  player: DuelRoomPlayer | { username?: string | null; discordUsername?: string | null } | null | undefined,
  fallback = 'Unknown',
  deletedUserText = '[Deleted user]'
): string {
  if (!player) return fallback;
  // If player exists but has no username or discordUsername, they're deleted
  if (!player.username && !player.discordUsername) return deletedUserText;
  return player.username || player.discordUsername || fallback;
}

/** Check if a player is a deleted user */
export function isDeletedUser(player: DuelRoomPlayer | { username?: string | null; discordUsername?: string | null } | null | undefined): boolean {
  if (!player) return false;
  return !player.username && !player.discordUsername;
}

export interface DeckInfo {
  id: string;
  name: string;
  colors: string[];
}

export interface DuelRoom {
  id: string;
  code: string;
  status: DuelRoomStatus;
  format: DeckFormat;
  matchFormat: MatchFormat;
  allowSpectators: boolean;
  spectatorCanSeeHands: boolean;
  trainingMode: boolean;
  revealedHands: boolean;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  host: DuelRoomPlayer;
  guest: DuelRoomPlayer | null;
  winner: { id: string; username: string | null } | null;
  hostDeckId: string | null;
  guestDeckId: string | null;
  hostDeck?: DeckInfo | null;
  guestDeck?: DeckInfo | null;
  previousHostDeckId?: string | null;
  previousGuestDeckId?: string | null;
  firstPlayer?: 1 | 2 | null;
  spectatorCount: number;
  spectators?: { id: string; username: string | null; discordUsername: string | null }[];
  // Match scoring fields (BO3/BO5)
  player1Wins: number;
  player2Wins: number;
  draws: number;
  currentGameNumber: number;
  matchId: string | null;
  // Game results for BO3/BO5
  gameResults?: DuelGameResult[];
  // Tracking session IDs (null means tracking disabled)
  hostTrackingSessionId?: string | null;
  guestTrackingSessionId?: string | null;
}

export interface DuelGameResult {
  gameNumber: number;
  winnerId: string | null;
  firstPlayer: number;
  reason: string;
  completedAt: string;
}

export interface CreateRoomDto {
  format: DeckFormat;
  matchFormat?: MatchFormat;
  allowSpectators: boolean;
  spectatorCanSeeHands: boolean;
  trainingMode?: boolean;
  revealedHands?: boolean;
}

// ============================================
// GAME STATE TYPES
// ============================================

export type GamePhase = 'starting' | 'mulligan' | 'playing';

export interface CardMarker {
  id: string;
  type: 'damage' | 'color' | 'location';
  value: number | string;
  locationInstanceId?: string; // ID of the location the card is at (for location markers)
}

export interface CardInGame {
  instanceId: string;
  cardId: string;
  deckCardId: string;
  card: {
    id: string;
    globalId: number;
    type: CardType;
    cost: number;
    inkwell: boolean;
    colors: string[];
    imageUrl: string;
    imageUrls?: Record<string, string>; // Localized image URLs by language code (en, fr, de, it)
    name: string;
    fullName: string;
    cardNames?: Record<string, string>; // Localized card names by language code (en, fr, de, it)
    lore?: number | null;
    strength?: number | null;
    willpower?: number | null;
  };
  isSeen?: boolean;
  isSeenBottom?: boolean;
  isTapped?: boolean;
  isRevealed?: boolean;
  markers?: CardMarker[];
  stackedCards?: CardInGame[]; // Cards stacked under this card (boost)
  locationColor?: string; // Hex color assigned to Location cards (e.g., "#FF5733")
}

// Hidden stacked card (for opponent view)
export interface HiddenStackedCard {
  instanceId: string;
  hidden: true;
  isRevealed: false;
}

export interface HiddenCard {
  hidden: true;
  instanceId?: string;
}

export interface ScryState {
  isActive: boolean;
  count: number;
  revealed?: boolean; // If true, opponent and spectators can see the scry
  viewedCards: CardInGame[];
  toHand: CardInGame[];
  toTop: CardInGame[];
  toBottom: CardInGame[];
  toInk: CardInGame[];
  toDiscard: CardInGame[];
}

export interface ActiveActionCard {
  card: CardInGame;
  ownerPlayerNumber: 1 | 2;
  playedAtTurn: number;
}

export interface PlayerState {
  deck: CardInGame[];
  hand: CardInGame[];
  board: CardInGame[];
  inkZone: CardInGame[];
  discard: CardInGame[];
  lore: number;
  scryState: ScryState | null;
}

export interface OpponentState {
  deck: HiddenCard[];
  hand: (HiddenCard | CardInGame)[]; // Mixed array: HiddenCard for hidden cards, CardInGame for revealed cards
  board: CardInGame[];
  inkZone: (CardInGame | { instanceId: string; card?: undefined })[];
  discard: CardInGame[];
  lore: number;
  deckCount: number;
  handCount: number;
}

export interface DuelGameState {
  myState: PlayerState;
  opponentState: OpponentState;
  currentTurn: number;
  activePlayer: 1 | 2;
  phase: GamePhase;
  victoryClaimBy: 1 | 2 | null;
  drawClaimBy: 1 | 2 | null;
  myPlayerNumber: 1 | 2;
  activeActionCard: ActiveActionCard | null;
}

export interface SpectatorGameState {
  player1State: PlayerState | OpponentState;
  player2State: PlayerState | OpponentState;
  currentTurn: number;
  activePlayer: 1 | 2;
  phase: GamePhase;
  victoryClaimBy: 1 | 2 | null;
  drawClaimBy: 1 | 2 | null;
  isSpectator: true;
  activeActionCard: ActiveActionCard | null;
}

// ============================================
// ACTION TYPES
// ============================================

export type DuelActionType =
  // Game flow
  | 'JOIN_ROOM'
  | 'SELECT_DECK'
  | 'READY'
  | 'DRAW_STARTING_HAND'
  | 'MULLIGAN'
  | 'NEXT_TURN'
  // Card movements
  | 'DRAW_CARD'
  | 'PLAY_CARD'
  | 'DISCARD_CARD'
  | 'MOVE_FROM_HAND_TO_DECK'
  | 'INK_CARD_FROM_HAND'
  | 'INK_CARD_FROM_DECK'
  | 'INK_CARD_FROM_BOARD'
  | 'MOVE_TO_BOARD'
  | 'MOVE_TO_HAND'
  | 'MOVE_TO_DECK'
  | 'MOVE_TO_DISCARD'
  // Move from discard
  | 'MOVE_FROM_DISCARD_TO_HAND'
  | 'MOVE_FROM_DISCARD_TO_INK'
  | 'MOVE_FROM_DISCARD_TO_DECK'
  | 'MOVE_FROM_DISCARD_TO_BOARD'
  // Move from ink
  | 'MOVE_FROM_INK_TO_HAND'
  | 'MOVE_FROM_INK_TO_DISCARD'
  | 'MOVE_FROM_INK_TO_BOARD'
  | 'MOVE_FROM_INK_TO_DECK'
  // Card states
  | 'TAP_CARD'
  | 'UNTAP_CARD'
  | 'ADD_MARKER'
  | 'REMOVE_MARKER'
  | 'MODIFY_DAMAGE'
  // Advanced
  | 'SCRY_START'
  | 'SCRY_COMPLETE'
  | 'SCRY_DIG_DEEPER'
  | 'REVEAL_TOP_CARD'
  | 'REVEAL_HAND_CARD'
  | 'REVEAL_INK_CARDS'
  | 'REVEAL_FULL_HAND'
  | 'SHUFFLE_DECK'
  // Lore
  | 'UPDATE_LORE'
  // End game
  | 'SURRENDER'
  | 'DECLARE_VICTORY'
  | 'CONFIRM_VICTORY'
  | 'REJECT_VICTORY'
  | 'DECLARE_DRAW'
  | 'CONFIRM_DRAW'
  | 'REJECT_DRAW'
  // Boost (stacked cards under a card)
  | 'BOOST_FROM_DECK'
  | 'BOOST_FROM_HAND'
  | 'BOOST_FROM_DISCARD'
  | 'BOOST_FROM_BOARD'
  | 'REVEAL_STACKED_CARD'
  | 'MOVE_STACKED_TO_HAND'
  | 'MOVE_STACKED_TO_DISCARD'
  | 'MOVE_STACKED_TO_DECK'
  | 'MOVE_STACKED_TO_BOARD'
  | 'MOVE_STACKED_TO_INK'
  // Alter (play a card on top of another)
  | 'ALTER_FROM_HAND'
  // Location (move characters to/from locations)
  | 'MOVE_TO_LOCATION'
  | 'LEAVE_LOCATION'
  // Search deck
  | 'SEARCH_DECK_START'
  | 'SEARCH_DECK_TO_HAND'
  | 'SEARCH_DECK_TO_HAND_REVEALED'
  | 'SEARCH_DECK_TO_BOARD'
  | 'SEARCH_DECK_TO_INK'
  | 'SEARCH_DECK_TO_INK_HIDDEN'
  | 'SEARCH_DECK_TO_DISCARD'
  // Targeting
  | 'CHOOSE_OPPONENT_BOARD_CARDS'
  | 'CHOOSE_OWN_BOARD_CARDS';

export interface DuelAction {
  type: DuelActionType;
  playerId: string;
  playerNumber: 1 | 2;
  turn: number;
  data: Record<string, unknown>;
  timestamp: string;
}

export interface DuelHistoryEntry {
  id: string;
  roomId: string;
  playerId: string;
  turn: number;
  actionType: DuelActionType;
  actionData: Record<string, unknown>;
  timestamp: string;
  player: {
    id: string;
    username: string | null;
    discordUsername?: string | null;
  };
}

// ============================================
// CHAT TYPES
// ============================================

export interface DuelChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string | null;
  content: string;
  createdAt: string;
}

export interface ChatMessagesResponse {
  messages: DuelChatMessage[];
  nextCursor: string | null;
  hasMore: boolean;
}

// ============================================
// MULLIGAN TYPES
// ============================================

export type MulliganType = 'keep_all' | 'mulligan_all' | 'mulligan_partial';

export interface MulliganDecision {
  type: MulliganType;
  cardInstanceIds?: string[];
}

// ============================================
// SCRY TYPES
// ============================================

export interface ScryCardDestination {
  instanceId: string;
  revealed?: boolean;
}

export interface ScryDestinations {
  toHand: (string | ScryCardDestination)[];
  toTop: (string | ScryCardDestination)[];
  toBottom: (string | ScryCardDestination)[];
  toInk: (string | ScryCardDestination)[];
  toDiscard: (string | ScryCardDestination)[];
  remainingCardsAction?: 'top' | 'bottom' | 'shuffle';
  shuffledCount?: number;
}

// ============================================
// SOCKET EVENT TYPES
// ============================================

export interface DuelSocketEvents {
  // Room events
  'duel:joined': { roomId: string; roomCode: string; role: PlayerRole };
  'duel:player-joined': { player: DuelRoomPlayer; role: 'host' | 'guest' };
  'duel:player-left': { playerId: string; role: 'host' | 'guest' };
  'duel:deck-selected': {
    playerId: string;
    playerNumber: 1 | 2;
    deck: { id: string; name: string; colors: string[] };
  };
  'duel:player-ready': { playerId: string; playerNumber: 1 | 2 };
  'duel:toss-result': TossResult;
  'duel:room-status-changed': { status: DuelRoomStatus };

  // Game events
  'duel:game-started': { phase: GamePhase; currentTurn: number; activePlayer: 1 | 2 };
  'duel:state-sync': DuelGameState | SpectatorGameState;
  'duel:action-performed': DuelAction;
  'duel:private-action': DuelAction;
  'duel:opponent-action': { type: string; playerNumber: 1 | 2; summary: string; toInk?: number; scryCount?: number };
  'duel:turn-changed': { turn: number; activePlayer: 1 | 2 };
  'duel:lore-updated': { playerNumber: 1 | 2; lore: number; delta: number };
  'duel:card-revealed': {
    playerNumber: 1 | 2;
    card: { instanceId: string; cardId: string; name: string; imageUrl: string; imageUrls?: Record<string, string>; cardType?: string };
    context: string;
  };

  // Victory events
  'duel:victory-claimed': { claimedBy: 1 | 2 };
  'duel:victory-response': { confirmed: boolean };
  'duel:game-completed': {
    winnerId: string | null;
    reason: 'surrender' | 'victory_confirmed' | 'timeout' | 'draw';
  };

  // Draw events
  'duel:draw-claimed': { claimedBy: 1 | 2 };
  'duel:draw-response': { confirmed: boolean };

  // Multi-game match events (BO3/BO5)
  'duel:game-result': {
    gameWinnerId: string | null;
    reason: 'surrender' | 'victory_confirmed' | 'draw';
    matchScore: { player1Wins: number; player2Wins: number; draws: number };
    matchComplete: boolean;
    matchWinnerId: string | null;
  };
  'duel:next-game-ready': { gameNumber: number };
  'duel:deck-changed': {
    playerNumber: 1 | 2;
    playerId: string;
    deck: { id: string; name: string; colors: string[] };
  };

  // Chat events
  'duel:chat-message': DuelChatMessage;

  // Spectator events
  'duel:spectator-joined': { spectator: { id: string; username: string | null } };
  'duel:spectator-left': { spectatorId: string };

  // Error
  'duel:error': { code: string; message: string };
  error: { message: string };
}

// ============================================
// API RESPONSE TYPES
// ============================================

export interface SelectDeckResponse {
  playerNumber: 1 | 2;
  deckInfo: {
    id: string;
    name: string;
    colors: string[];
  };
}

export interface StartingHandResponse {
  hand: CardInGame[];
}

export interface DrawCardResponse {
  card: CardInGame | null;
}

export interface PlayCardResponse {
  card: CardInGame;
  goesToDiscard: boolean;
}

export interface InkCardResponse {
  card: CardInGame | null;
}

export interface ScryResponse {
  cards: CardInGame[];
}

export interface NextTurnResponse {
  turn: number;
  activePlayer: 1 | 2;
}

export interface LoreResponse {
  lore: number;
}

export interface MarkerResponse {
  marker: CardMarker;
}
