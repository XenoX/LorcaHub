import type { Card } from './card.types';

export enum DeckFormat {
  INFINITY = 'INFINITY',
  CORE = 'CORE',
}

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
  format: DeckFormat;
  colors: string[];
  archetypes: string[];
  isValid: boolean;
  isPublic: boolean;
  sharedWithTeam: boolean;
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
}

export interface UpdateDeckRequest {
  name?: string;
  description?: string;
  youtubeUrl?: string;
  colors?: string[];
  archetypes?: string[];
  isPublic?: boolean;
  sharedWithTeam?: boolean;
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
