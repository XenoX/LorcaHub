import type { Card } from './card.types';

export enum DeckFormat {
  INFINITY = 'INFINITY',
  CORE = 'CORE',
}

export interface DeckCard {
  id: string;
  deckId: string;
  cardId: string;
  quantity: number;
  card: Card;
}

export interface Deck {
  id: string;
  userId: string;
  name: string;
  format: DeckFormat;
  colors: string[];
  isValid: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface DeckWithCards extends Deck {
  deckCards: DeckCard[];
  user?: {
    id: string;
    username: string | null;
  };
}

export interface CreateDeckRequest {
  name: string;
  format: DeckFormat;
  colors?: string[];
}

export interface UpdateDeckRequest {
  name?: string;
  colors?: string[];
}

export interface AddCardToDeckRequest {
  cardId: string;
  quantity?: number;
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
