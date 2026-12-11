import type { Card } from './card.types';

export enum DeckFormat {
  INFINITY = 'INFINITY',
  CORE = 'CORE',
}

/** DECK = playable deck (format rules, reserve, tournaments). LIST = free card list. */
export type DeckKind = 'DECK' | 'LIST';

/** Deck list filter: a stored format, or COCONUT for decks with a Coconut card chosen (Format Coconut). */
export type DeckListFormat = DeckFormat | 'COCONUT';

export const DECK_ARCHETYPES = [
  'Aggro',
  'Control',
  'Midrange',
  'Combo',
  'Budget',
  'Fun',
  'Multiplayer',
  'Competitive',
] as const;

export type DeckArchetype = typeof DECK_ARCHETYPES[number];

export interface DeckCard {
  id: string;
  deckId: string;
  cardId: string;
  quantity: number;
  isSideboard: boolean;
  position?: number | null;
  card: Card;
}

export interface Deck {
  id: string;
  userId: string;
  name: string;
  description?: string | null;
  youtubeUrl?: string | null;
  /** Missing on old payloads: treat as DECK */
  kind?: DeckKind;
  format: DeckFormat;
  colors: string[];
  archetypes: string[];
  isValid: boolean;
  isPublic: boolean;
  sharedWithTeam: boolean;
  /** Key card chosen by the creator (null = automatic choice) */
  keyCardId?: string | null;
  /** Coconut card chosen for Format Coconut (see constants/coconut.ts) */
  coconutKey?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface DeckWithCards extends Deck {
  deckCards: DeckCard[];
  user?: {
    id: string;
    username: string | null;
    discordUsername?: string | null;
    avatar?: string | null;
  };
  _count?: {
    likes: number;
  };
  likes?: Array<{ id: string }>;
  collectionPercentage?: number;
  canViewSessions?: boolean;
  sessionsShareToken?: string | null;
  // Session and match counts (only if canViewSessions)
  sessionCount?: number;
  matchCount?: number;
}

/**
 * Lightweight deck summary for list views (no full card data)
 * Stats are pre-calculated server-side
 */
export interface DeckKeyCard {
  id: string;
  imageUrl: string;
  imageUrls?: Record<string, string>;
}

export interface DeckSummary {
  id: string;
  name: string;
  colors: string[];
  youtubeUrl: string | null;
  isPublic: boolean;
  sharedWithTeam?: boolean;
  updatedAt: Date;
  kind?: DeckKind;
  format: DeckFormat;
  user: {
    id: string;
    username: string | null;
    discordUsername: string | null;
    avatar: string | null;
  };
  _count: {
    likes: number;
  };
  likes?: Array<{ id: string }>;
  // Pre-calculated stats
  totalCards: number;
  nonInkableCount: number;
  isValidCore: boolean;
  isValidInfinity: boolean;
  /** Coconut card chosen for Format Coconut, and whether the deck is legal with it */
  coconutKey?: string | null;
  isValidCoconut?: boolean;
  collectionPercentage?: number;
  totalPrice?: number;
  /** Card shown as background in deck lists (creator's choice, or the most played card) */
  keyCard?: DeckKeyCard | null;
  // Session and match counts (for myDecks and teamDecks tabs)
  sessionCount?: number;
  matchCount?: number;
  // Creator badge
  isCreator?: boolean;
  /** Folders holding this deck, in the scope of the list (personal for "My decks", team for team lists) */
  folderIds?: string[];
}

export interface DeckFolder {
  id: string;
  name: string;
  order: number;
  deckCount: number;
}

/** Personal folders, or the folders of one team */
export type DeckFolderScope = { type: 'user' } | { type: 'team'; teamId: string };

export interface TeamDecksResponse {
  decks: DeckSummary[];
  total: number;
  page: number;
  limit: number;
}

export interface TeamDecksSummaryResponse {
  decks: DeckSummary[];
  total: number;
  hasMore: boolean;
}

export interface CreateDeckRequest {
  name: string;
  description?: string;
  youtubeUrl?: string;
  format: DeckFormat;
  colors?: string[];
  archetypes?: string[];
  isPublic?: boolean;
  sharedWithTeam?: boolean;
  kind?: DeckKind;
}

export interface UpdateDeckRequest {
  name?: string;
  description?: string;
  youtubeUrl?: string;
  colors?: string[];
  archetypes?: string[];
  isPublic?: boolean;
  sharedWithTeam?: boolean;
  /** Turn a deck into a list or back (the reserve is merged into a list) */
  kind?: DeckKind;
}

export interface AddCardToDeckRequest {
  cardId: string;
  quantity?: number;
  isSideboard?: boolean;
}

export interface DeckValidationResult {
  isValid: boolean;
  errors: string[];
}

export interface DeckStats {
  totalCards: number;
  characters: number;
  actions: number;
  items: number;
  locations: number;
  inkableCards: number;
  averageCost: number;
}

export interface DeckCardCollectionInfo {
  cardId: string;
  quantityInDeck: number;
  quantityOwned: number;
  foilQuantityOwned: number;
}

export interface DeckCollectionStats {
  cards: DeckCardCollectionInfo[];
  totalOwned: number;
  totalRequired: number;
  percentage: number;
}
