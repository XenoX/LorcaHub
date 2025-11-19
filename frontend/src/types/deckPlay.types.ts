import type { Card } from './card.types';

// Enums
export enum DeckPlayMatchResult {
  WIN = 'WIN',
  LOSS = 'LOSS',
  DRAW = 'DRAW',
}

export enum MatchFormat {
  BO1 = 'BO1',
  BO3 = 'BO3',
  BO5 = 'BO5',
}

// Deck Snapshot
export interface DeckSnapshot {
  deckCards: Array<{
    cardId: string;
    quantity: number;
    isSideboard: boolean;
  }>;
  colors: string[];
  format: string;
  name: string;
}

// Session
export interface DeckPlaySession {
  id: string;
  deckId: string;
  name: string;
  description?: string | null;
  deckSnapshot: DeckSnapshot;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface SessionWithMatches extends DeckPlaySession {
  matches: DeckPlayMatch[];
  _count?: {
    matches: number;
  };
}

// Match
export interface DeckPlayMatch {
  id: string;
  sessionId: string;
  opponentName?: string | null;
  opponentColors: string[];
  opponentArchetypes: string[];
  result: DeckPlayMatchResult;
  format: MatchFormat;
  score?: string | null;
  notes?: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}

// Stats
export interface MatchupStats {
  wins: number;
  losses: number;
  draws: number;
  total: number;
  winRate: number;
}

export interface SessionStats {
  totalMatches: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
  matchupsByColors: Record<string, MatchupStats>;
  matchupsByArchetype: Record<string, MatchupStats>;
  byFormat: {
    BO1: { wins: number; losses: number; draws: number };
    BO3: { wins: number; losses: number; draws: number };
    BO5: { wins: number; losses: number; draws: number };
  };
}

// Deck Diff
export interface DeckDiffCard {
  cardId: string;
  quantity: number;
  card?: Card;
}

export interface DeckDiff {
  added: DeckDiffCard[];
  removed: DeckDiffCard[];
  modified: Array<DeckDiffCard & { oldQuantity: number; newQuantity: number }>;
}

// API Request/Response types
export interface CreateSessionRequest {
  name: string;
  description?: string;
}

export interface UpdateSessionRequest {
  name?: string;
  description?: string;
}

export interface CreateMatchRequest {
  opponentName?: string;
  opponentColors: string[];
  opponentArchetypes: string[];
  result: DeckPlayMatchResult;
  format: MatchFormat;
  score?: string;
  notes?: string;
}

export interface UpdateMatchRequest {
  opponentName?: string;
  opponentColors?: string[];
  opponentArchetypes?: string[];
  result?: DeckPlayMatchResult;
  format?: MatchFormat;
  score?: string;
  notes?: string;
}

export interface GetGlobalStatsRequest {
  sessionIds?: string[];
}
