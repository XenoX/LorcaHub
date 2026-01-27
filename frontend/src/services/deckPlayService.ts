import { api } from './api';
import type {
  SessionWithMatches,
  DeckPlayMatch,
  DeckPlayGame,
  SessionStats,
  DeckDiff,
  CreateSessionRequest,
  UpdateSessionRequest,
  CreateMatchRequest,
  UpdateMatchRequest,
  CreateGameRequest,
  UpdateGameRequest,
  GetGlobalStatsRequest,
} from '../types/deckPlay.types';

export const deckPlayService = {
  // ============================================
  // SESSION METHODS
  // ============================================

  /**
   * Get all sessions for a deck
   */
  async getSessions(deckId: string): Promise<SessionWithMatches[]> {
    const response = await api.get<SessionWithMatches[]>(`/decks/${deckId}/sessions`);
    return response.data;
  },

  /**
   * Get a single session by ID
   */
  async getSession(sessionId: string): Promise<SessionWithMatches> {
    const response = await api.get<SessionWithMatches>(`/sessions/${sessionId}`);
    return response.data;
  },

  /**
   * Create a new session
   */
  async createSession(deckId: string, data: CreateSessionRequest): Promise<SessionWithMatches> {
    const response = await api.post<SessionWithMatches>(`/decks/${deckId}/sessions`, data);
    return response.data;
  },

  /**
   * Get or create a duel session for today
   * Creates "LorcaHub Duel DD/MM/YY" session if it doesn't exist
   */
  async getOrCreateDuelSession(deckId: string): Promise<{ id: string; name: string; isNew: boolean }> {
    const response = await api.post<{ id: string; name: string; isNew: boolean }>(
      `/decks/${deckId}/sessions/duel-auto`
    );
    return response.data;
  },

  /**
   * Update a session
   */
  async updateSession(sessionId: string, data: UpdateSessionRequest): Promise<SessionWithMatches> {
    const response = await api.patch<SessionWithMatches>(`/sessions/${sessionId}`, data);
    return response.data;
  },

  /**
   * Delete a session
   */
  async deleteSession(sessionId: string): Promise<void> {
    await api.delete(`/sessions/${sessionId}`);
  },

  /**
   * Get deck diff between current and previous session
   */
  async getDeckDiff(sessionId: string): Promise<DeckDiff | null> {
    const response = await api.get<DeckDiff | null>(`/sessions/${sessionId}/diff`);
    return response.data;
  },

  // ============================================
  // MATCH METHODS
  // ============================================

  /**
   * Create a new match in a session
   */
  async createMatch(sessionId: string, data: CreateMatchRequest): Promise<DeckPlayMatch> {
    const response = await api.post<DeckPlayMatch>(`/sessions/${sessionId}/matches`, data);
    return response.data;
  },

  /**
   * Update a match
   */
  async updateMatch(matchId: string, data: UpdateMatchRequest): Promise<DeckPlayMatch> {
    const response = await api.patch<DeckPlayMatch>(`/matches/${matchId}`, data);
    return response.data;
  },

  /**
   * Delete a match
   */
  async deleteMatch(matchId: string): Promise<void> {
    await api.delete(`/matches/${matchId}`);
  },

  // ============================================
  // GAME METHODS
  // ============================================

  /**
   * Add a game to a match
   */
  async createGame(matchId: string, data: CreateGameRequest): Promise<DeckPlayGame> {
    const response = await api.post<DeckPlayGame>(`/matches/${matchId}/games`, data);
    return response.data;
  },

  /**
   * Update a game
   */
  async updateGame(gameId: string, data: UpdateGameRequest): Promise<DeckPlayGame> {
    const response = await api.patch<DeckPlayGame>(`/games/${gameId}`, data);
    return response.data;
  },

  /**
   * Delete a game
   */
  async deleteGame(gameId: string): Promise<void> {
    await api.delete(`/games/${gameId}`);
  },

  // ============================================
  // STATS METHODS
  // ============================================

  /**
   * Get stats for a single session
   */
  async getSessionStats(sessionId: string): Promise<SessionStats> {
    const response = await api.get<SessionStats>(`/sessions/${sessionId}/stats`);
    return response.data;
  },

  /**
   * Get global stats across multiple sessions
   */
  async getGlobalStats(deckId: string, data?: GetGlobalStatsRequest): Promise<SessionStats> {
    const response = await api.post<SessionStats>(`/decks/${deckId}/stats/global`, data || {});
    return response.data;
  },

  // ============================================
  // PUBLIC SHARING METHODS
  // ============================================

  /**
   * Generate or get existing share token for sessions
   */
  async generateShareToken(deckId: string): Promise<string> {
    const response = await api.post<{ token: string }>(`/decks/${deckId}/sessions/share`);
    return response.data.token;
  },

  /**
   * Revoke share token for sessions
   */
  async revokeShareToken(deckId: string): Promise<void> {
    await api.delete(`/decks/${deckId}/sessions/share`);
  },

  /**
   * Get deck by share token (public)
   */
  async getSharedDeck(shareToken: string): Promise<any> {
    const response = await api.get(`/decks/shared/${shareToken}`);
    return response.data;
  },

  /**
   * Get all sessions by share token (public)
   */
  async getSharedSessions(shareToken: string): Promise<SessionWithMatches[]> {
    const response = await api.get<SessionWithMatches[]>(`/decks/shared/${shareToken}/sessions`);
    return response.data;
  },

  /**
   * Get a single session by share token (public)
   */
  async getSharedSession(shareToken: string, sessionId: string): Promise<SessionWithMatches> {
    const response = await api.get<SessionWithMatches>(`/decks/shared/${shareToken}/sessions/${sessionId}`);
    return response.data;
  },

  /**
   * Get session stats by share token (public)
   */
  async getSharedSessionStats(shareToken: string, sessionId: string): Promise<SessionStats> {
    const response = await api.get<SessionStats>(`/decks/shared/${shareToken}/sessions/${sessionId}/stats`);
    return response.data;
  },

  /**
   * Get global stats by share token (public)
   */
  async getSharedGlobalStats(shareToken: string): Promise<SessionStats> {
    const response = await api.get<SessionStats>(`/decks/shared/${shareToken}/stats/global`);
    return response.data;
  },

  /**
   * Get deck diff for a session by share token (public)
   */
  async getSharedDeckDiff(shareToken: string, sessionId: string): Promise<DeckDiff | null> {
    const response = await api.get<DeckDiff | null>(`/decks/shared/${shareToken}/sessions/${sessionId}/diff`);
    return response.data;
  },
};
