import { Card } from './card.types';

/**
 * Marker on a card (damage, color indicator, location association)
 */
export interface CardMarker {
  id: string;
  type: 'damage' | 'color' | 'location';
  value: number | string;
  locationInstanceId?: string;
}

/**
 * State for browsing/searching the deck
 */
export interface SearchDeckState {
  isActive: boolean;
  cards: CardInGame[];
}

/**
 * Active action card being displayed
 */
export interface ActiveActionCard {
  card: CardInGame;
  playedAtTurn: number;
}

/**
 * Represents a card instance in the game simulator
 * Each physical card in the deck gets a unique instance
 */
export interface CardInGame {
  /** Unique ID for this card instance in the game */
  instanceId: string;
  /** Reference to the DeckCard ID */
  deckCardId: string;
  /** Reference to the card.id */
  cardId?: string;
  /** Full card data */
  card: Card;
  /** Whether this card was seen (placed on top of deck manually) */
  isSeen?: boolean;
  /** Whether this card was placed at the bottom of deck manually */
  isSeenBottom?: boolean;
  /** Whether this card is tapped (rotated 90°) */
  isTapped?: boolean;
  /** Whether the card is revealed (face up) */
  isRevealed?: boolean;
  /** Markers on the card (damage, color, location) */
  markers?: CardMarker[];
  /** Cards stacked/boosted onto this card */
  stackedCards?: CardInGame[];
  /** Color assigned when this is a LOCATION card */
  locationColor?: string;
}

/**
 * Game phases
 */
export type GamePhase = 'starting' | 'mulligan' | 'playing';

/**
 * Action types that can be performed in the game
 */
export type GameActionType =
  | 'draw'
  | 'discard'
  | 'mulligan_keep'
  | 'mulligan_partial'
  | 'mulligan_all'
  | 'mulligan_iterative'
  | 'shuffle'
  | 'return_to_deck_top'
  | 'return_to_deck_bottom'
  | 'return_to_deck_random'
  | 'return_to_hand'
  | 'next_turn'
  | 'play_card'
  | 'play_action_card'
  | 'ink_card'
  | 'return_from_board'
  | 'return_from_ink'
  | 'scry_start'
  | 'scry_complete'
  | 'tap_card'
  | 'untap_card'
  | 'add_marker'
  | 'remove_marker'
  | 'modify_damage'
  | 'boost_card'
  | 'unstack_card'
  | 'move_to_location'
  | 'leave_location'
  | 'search_deck_start'
  | 'search_deck_action'
  | 'alter'
  | 'reveal_top_card'
  | 'ink_from_deck'
  | 'move_discard_to_board'
  | 'move_discard_to_ink'
  | 'move_discard_to_deck'
  | 'dig_deeper_scry';

/**
 * Represents a single action in the game history
 */
export interface GameAction {
  /** Type of action */
  type: GameActionType;
  /** When the action occurred */
  timestamp: Date;
  /** Turn number when action occurred */
  turn: number;
  /** Translation key in t.simulator */
  translationKey: string;
  /** Optional parameters for translation placeholders */
  params?: {
    count?: number;
    cardName?: string; // Nom de la carte dans la langue actuelle
    position?: 'top' | 'bottom' | 'random';
  };
}

/**
 * Scry destination zones
 */
export type ScryDestination = 'viewed' | 'hand' | 'top' | 'bottom' | 'ink' | 'discard';

/**
 * State for the "scry" mechanic (look at top X cards)
 */
export interface ScryState {
  /** Whether scry is currently active */
  isActive: boolean;
  /** Cards that haven't been sorted yet */
  viewedCards: CardInGame[];
  /** Cards to be added to hand */
  toHand: CardInGame[];
  /** Cards to be placed on top of deck (ordered) */
  toTop: CardInGame[];
  /** Cards to be placed on bottom of deck (ordered) */
  toBottom: CardInGame[];
  /** Cards to be added to ink zone */
  toInk: CardInGame[];
  /** Cards to be discarded */
  toDiscard: CardInGame[];
}

/**
 * Complete state of the game simulator
 */
export interface GameSimulatorState {
  /** Cards remaining in the deck (order matters) */
  deck: CardInGame[];
  /** Cards in player's hand */
  hand: CardInGame[];
  /** Cards in the discard pile */
  discard: CardInGame[];
  /** Cards on the board (played CHARACTER, ITEM, LOCATION) */
  board: CardInGame[];
  /** Cards in the ink zone (used for ink) */
  inkZone: CardInGame[];
  /** Current turn number */
  turnCounter: number;
  /** History of all actions */
  history: GameAction[];
  /** Current game phase */
  phase: GamePhase;
  /** Scry state (null when not active) */
  scryState: ScryState | null;
  /** Lore counter */
  lore: number;
  /** Search deck state (null when not active) */
  searchDeckState: SearchDeckState | null;
  /** Active action card being displayed */
  activeActionCard: ActiveActionCard | null;
}

/**
 * Mulligan decision options
 */
export type MulliganDecision = 'keep' | 'partial' | 'all';

/**
 * Where to place a card when returning to deck
 */
export type DeckPosition = 'top' | 'bottom' | 'random';

/**
 * Card probability info for display
 */
export interface CardProbability {
  /** Unique card (by globalId) */
  card: Card;
  /** How many copies are in the deck */
  count: number;
  /** Probability of drawing this card (0-100) */
  probability: number;
  /** If this card is at the top of the deck, the turn number when it will be drawn (1, 2, 3...) */
  nextDrawPosition?: number;
  /** How many copies are at the bottom of the deck (isSeenBottom: true) */
  bottomCount?: number;
}

/**
 * Drag & Drop zone identifiers
 */
export type DragDropZone =
  | 'hand'
  | 'board'
  | 'inkZone'
  | 'discard'
  | 'deck_top'
  | 'deck_middle'
  | 'deck_bottom'
  | 'scry_viewed'
  | 'scry_hand'
  | 'scry_top'
  | 'scry_bottom'
  | 'scry_ink'
  | 'scry_discard';
