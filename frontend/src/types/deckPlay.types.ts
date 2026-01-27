import type { Card } from './card.types';

// Enums
export enum DeckPlayGameResult {
  WIN = 'WIN',
  LOSS = 'LOSS',
  DRAW = 'DRAW',
}

export enum MatchFormat {
  BO1 = 'BO1',
  BO3 = 'BO3',
  BO5 = 'BO5',
}

// Game
export interface DeckPlayGame {
  id: string;
  matchId: string;
  gameNumber: number;
  result: DeckPlayGameResult;
  wentFirst?: boolean | null;
  notes?: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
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

// Match
export interface DeckPlayMatch {
  id: string;
  sessionId: string;
  opponentName?: string | null;
  opponentColors: string[];
  opponentArchetypes: string[];
  format: MatchFormat;
  games: DeckPlayGame[];
  createdBy?: {
    id: string;
    username: string | null;
    discordUsername: string | null;
  } | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface SessionWithMatches extends DeckPlaySession {
  matches: DeckPlayMatch[];
  _count?: {
    matches: number;
  };
}

// Stats
export interface MatchupStats {
  // Match stats
  wins: number;
  losses: number;
  draws: number;
  total: number;
  winRate: number;
  // Game stats
  gameWins: number;
  gameLosses: number;
  gameDraws: number;
  totalGames: number;
  gameWinRate: number;
  // Turn order stats for games
  wentFirstWins: number;
  wentFirstLosses: number;
  wentFirstTotal: number;
  wentFirstWinRate: number;
  wentSecondWins: number;
  wentSecondLosses: number;
  wentSecondTotal: number;
  wentSecondWinRate: number;
}

export interface TurnOrderStats {
  wins: number;
  losses: number;
  draws: number;
  total: number;
  winRate: number;
}

export interface SessionStats {
  // Match stats
  totalMatches: number;
  matchWins: number;
  matchLosses: number;
  matchDraws: number;
  matchWinRate: number;
  // Game stats
  totalGames: number;
  gameWins: number;
  gameLosses: number;
  gameDraws: number;
  gameWinRate: number;
  // Matchups
  matchupsByColors: Record<string, MatchupStats>;
  matchupsByArchetype: Record<string, MatchupStats>;
  byFormat: {
    BO1: {
      wins: number;
      losses: number;
      draws: number;
      wentFirstWins: number;
      wentFirstLosses: number;
      wentFirstTotal: number;
      wentFirstWinRate: number;
      wentSecondWins: number;
      wentSecondLosses: number;
      wentSecondTotal: number;
      wentSecondWinRate: number;
    };
    BO3: {
      wins: number;
      losses: number;
      draws: number;
      wentFirstWins: number;
      wentFirstLosses: number;
      wentFirstTotal: number;
      wentFirstWinRate: number;
      wentSecondWins: number;
      wentSecondLosses: number;
      wentSecondTotal: number;
      wentSecondWinRate: number;
    };
    BO5: {
      wins: number;
      losses: number;
      draws: number;
      wentFirstWins: number;
      wentFirstLosses: number;
      wentFirstTotal: number;
      wentFirstWinRate: number;
      wentSecondWins: number;
      wentSecondLosses: number;
      wentSecondTotal: number;
      wentSecondWinRate: number;
    };
  };
  // Turn order stats
  byTurnOrder: {
    first: TurnOrderStats;
    second: TurnOrderStats;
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
  isInitialDeck?: boolean;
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
  format: MatchFormat;
  games?: Array<{
    result: DeckPlayGameResult;
    wentFirst?: boolean;
    notes?: string;
  }>;
}

export interface UpdateMatchRequest {
  opponentName?: string;
  opponentColors?: string[];
  opponentArchetypes?: string[];
  format?: MatchFormat;
}

export interface CreateGameRequest {
  result: DeckPlayGameResult;
  wentFirst?: boolean;
  notes?: string;
}

export interface UpdateGameRequest {
  result?: DeckPlayGameResult;
  wentFirst?: boolean | null;
  notes?: string;
}

export interface GetGlobalStatsRequest {
  sessionIds?: string[];
}

// Helper to calculate match result from games
export function calculateMatchResult(games: DeckPlayGame[]): DeckPlayGameResult | null {
  if (games.length === 0) return null;

  const wins = games.filter(g => g.result === DeckPlayGameResult.WIN).length;
  const losses = games.filter(g => g.result === DeckPlayGameResult.LOSS).length;

  if (wins > losses) return DeckPlayGameResult.WIN;
  if (losses > wins) return DeckPlayGameResult.LOSS;
  return DeckPlayGameResult.DRAW;
}
