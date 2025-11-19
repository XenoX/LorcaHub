import { api } from './api';
import type {
  SessionWithMatches,
  DeckPlayMatch,
  SessionStats,
  DeckDiff,
  CreateSessionRequest,
  UpdateSessionRequest,
  CreateMatchRequest,
  UpdateMatchRequest,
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
};
