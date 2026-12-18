import { api } from './api';
import type {
  Tournament,
  CreateTournamentData,
  UpdateTournamentData,
  TournamentFilters,
  TournamentsResponse,
  RegisterParticipantData,
  AddManualParticipantData,
  TournamentParticipant,
  TournamentRound,
  TournamentMatch,
  TournamentStanding,
  TeamStanding,
  TournamentActionHistory,
  ReportResultData,
  OverrideResultData,
  EditMatchData,
  TournamentMatchIncident,
  CreateIncidentData,
  MyTournamentWithRoles,
  ChatMessage,
  TournamentStaff,
} from '../types/tournament.types';
import { TournamentRole } from '../types/tournament.types';

export const tournamentService = {
  /**
   * Get tournaments list with filters
   */
  async getTournaments(filters: TournamentFilters): Promise<TournamentsResponse> {
    const response = await api.get<TournamentsResponse>('/tournaments', { params: filters });
    return response.data;
  },

  /**
   * Get tournament by ID
   */
  async getTournamentById(id: string): Promise<Tournament> {
    const response = await api.get<Tournament>(`/tournaments/${id}`);
    return response.data;
  },

  /**
   * Get tournament status only (lightweight for polling)
   */
  async getTournamentStatus(id: string): Promise<{ status: string }> {
    const response = await api.get<{ status: string }>(`/tournaments/${id}/status`);
    return response.data;
  },

  /**
   * Create a new tournament
   */
  async createTournament(data: CreateTournamentData): Promise<Tournament> {
    const response = await api.post<Tournament>('/tournaments', data);
    return response.data;
  },

  /**
   * Update tournament (creator/TO only)
   */
  async updateTournament(id: string, data: UpdateTournamentData): Promise<Tournament> {
    const response = await api.patch<Tournament>(`/tournaments/${id}`, data);
    return response.data;
  },

  /**
   * Delete tournament (creator only)
   */
  async deleteTournament(id: string): Promise<{ success: boolean }> {
    const response = await api.delete<{ success: boolean }>(`/tournaments/${id}`);
    return response.data;
  },

  /**
   * Upload tournament banner (creator/TO/admin only)
   */
  async uploadBanner(tournamentId: string, bannerBlob: Blob): Promise<Tournament> {
    const formData = new FormData();
    formData.append('banner', bannerBlob, 'banner.webp');
    const response = await api.post<Tournament>(`/tournaments/${tournamentId}/banner`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  /**
   * Delete tournament banner (creator/TO/admin only)
   */
  async deleteBanner(tournamentId: string): Promise<Tournament> {
    const response = await api.delete<Tournament>(`/tournaments/${tournamentId}/banner`);
    return response.data;
  },

  /**
   * Register for tournament
   */
  async registerForTournament(id: string, data: RegisterParticipantData): Promise<TournamentParticipant> {
    const response = await api.post<TournamentParticipant>(`/tournaments/${id}/register`, data);
    return response.data;
  },

  /**
   * Withdraw from tournament
   */
  async withdrawFromTournament(id: string): Promise<{ success: boolean }> {
    const response = await api.post<{ success: boolean }>(`/tournaments/${id}/withdraw`);
    return response.data;
  },

  /**
   * Check-in to tournament (player self check-in with optional deck)
   */
  async checkIn(id: string, deckId?: string): Promise<TournamentParticipant> {
    const response = await api.post<TournamentParticipant>(`/tournaments/${id}/checkin`, { deckId });
    return response.data;
  },

  /**
   * Admin manual check-in for a participant (only if no deck required)
   */
  async adminCheckIn(tournamentId: string, participantId: string): Promise<TournamentParticipant> {
    const response = await api.post<TournamentParticipant>(
      `/tournaments/${tournamentId}/participants/${participantId}/manual-checkin`
    );
    return response.data;
  },

  /**
   * Admin cancel check-in for a participant
   */
  async cancelCheckIn(tournamentId: string, participantId: string): Promise<TournamentParticipant> {
    const response = await api.post<TournamentParticipant>(
      `/tournaments/${tournamentId}/participants/${participantId}/cancel-checkin`
    );
    return response.data;
  },

  /**
   * Update staff notes for a participant
   */
  async updateStaffNotes(tournamentId: string, participantId: string, staffNotes: string | null): Promise<TournamentParticipant> {
    const response = await api.patch<TournamentParticipant>(
      `/tournaments/${tournamentId}/participants/${participantId}/staff-notes`,
      { staffNotes }
    );
    return response.data;
  },

  /**
   * Player update deck during check-in phase
   * deckId can be null to remove the deck (only allowed before check-in period)
   */
  async updateCheckInDeck(tournamentId: string, deckId: string | null): Promise<TournamentParticipant> {
    const response = await api.patch<TournamentParticipant>(
      `/tournaments/${tournamentId}/checkin-deck`,
      { deckId }
    );
    return response.data;
  },

  /**
   * Player update colors (for tournaments with requireColors)
   */
  async updateParticipantColors(tournamentId: string, colors: string[]): Promise<TournamentParticipant> {
    const response = await api.patch<TournamentParticipant>(
      `/tournaments/${tournamentId}/participant-colors`,
      { colors }
    );
    return response.data;
  },

  /**
   * Get non-checked-in players (for tournaments with deck required and check-in enabled)
   */
  async getNonCheckedInPlayers(id: string): Promise<{ id: string; username: string }[]> {
    const response = await api.get<{ id: string; username: string }[]>(`/tournaments/${id}/non-checked-in-players`);
    return response.data;
  },

  /**
   * Start tournament (creator/TO only)
   */
  async startTournament(id: string): Promise<Tournament & { excludedPlayers?: string[] }> {
    const response = await api.post<Tournament & { excludedPlayers?: string[] }>(`/tournaments/${id}/start`);
    return response.data;
  },

  /**
   * Cancel tournament start (revert to PUBLISHED)
   */
  async cancelTournamentStart(id: string): Promise<Tournament> {
    const response = await api.post<Tournament>(`/tournaments/${id}/cancel-start`);
    return response.data;
  },

  /**
   * Start Top Cut phase for Hybrid tournament (creator/TO only)
   */
  async startTopCut(id: string): Promise<{ qualifiedPlayerIds: string[] }> {
    const response = await api.post<{ qualifiedPlayerIds: string[] }>(`/tournaments/${id}/start-top-cut`);
    return response.data;
  },

  async cancelTopCut(id: string): Promise<{ success: boolean; deletedRounds: number }> {
    const response = await api.post<{ success: boolean; deletedRounds: number }>(`/tournaments/${id}/cancel-top-cut`);
    return response.data;
  },

  /**
   * Cancel tournament (creator only)
   */
  async cancelTournament(id: string): Promise<Tournament> {
    const response = await api.post<Tournament>(`/tournaments/${id}/cancel`);
    return response.data;
  },

  /**
   * Get tournament participants (creator/TO/Head Judge only)
   */
  async getParticipants(id: string): Promise<TournamentParticipant[]> {
    const response = await api.get<TournamentParticipant[]>(`/tournaments/${id}/participants`);
    return response.data;
  },

  /**
   * Check if pseudos match existing users (creator/TO only)
   * Returns matches for each pseudo that has a potential user match
   */
  async checkPseudos(
    tournamentId: string,
    pseudos: string[]
  ): Promise<import('../types/tournament.types').PseudoCheckResult[]> {
    const response = await api.post<import('../types/tournament.types').PseudoCheckResult[]>(
      `/tournaments/${tournamentId}/check-pseudos`,
      { pseudos }
    );
    return response.data;
  },

  /**
   * Add manual participants (creator/TO only, when requireDeckRegistration=false)
   * For participants without Discord/LorcaHub accounts
   * Can also link existing users by providing userId
   */
  async addManualParticipants(
    tournamentId: string,
    participants: AddManualParticipantData[]
  ): Promise<TournamentParticipant[]> {
    const response = await api.post<TournamentParticipant[]>(
      `/tournaments/${tournamentId}/manual-participants`,
      { participants }
    );
    return response.data;
  },

  /**
   * Approve participant (creator/TO only)
   */
  async approveParticipant(tournamentId: string, participantId: string, overwriteStreamUrl?: boolean): Promise<TournamentParticipant> {
    const response = await api.post<TournamentParticipant>(
      `/tournaments/${tournamentId}/participants/${participantId}/approve`,
      { overwriteStreamUrl }
    );
    return response.data;
  },

  /**
   * Reject participant (creator/TO only)
   */
  async rejectParticipant(tournamentId: string, participantId: string): Promise<TournamentParticipant> {
    const response = await api.post<TournamentParticipant>(
      `/tournaments/${tournamentId}/participants/${participantId}/reject`
    );
    return response.data;
  },

  /**
   * Waitlist participant (creator/TO/ADMIN only, PUBLISHED tournaments only)
   */
  async waitlistParticipant(tournamentId: string, participantId: string): Promise<TournamentParticipant> {
    const response = await api.post<TournamentParticipant>(
      `/tournaments/${tournamentId}/participants/${participantId}/waitlist`
    );
    return response.data;
  },

  /**
   * Remove participant (creator/TO only)
   */
  async removeParticipant(tournamentId: string, participantId: string): Promise<{ success: boolean }> {
    const response = await api.delete<{ success: boolean }>(
      `/tournaments/${tournamentId}/participants/${participantId}`
    );
    return response.data;
  },

  // ============================================
  // TOURNAMENT MATCH SYSTEM
  // ============================================

  /**
   * Generate next round (creator/TO only)
   */
  async generateRound(tournamentId: string): Promise<TournamentRound> {
    const response = await api.post<TournamentRound>(`/tournaments/${tournamentId}/rounds`);
    return response.data;
  },

  /**
   * Complete a tournament (creator/TO only)
   */
  async completeTournament(tournamentId: string): Promise<{ success: boolean }> {
    const response = await api.post<{ success: boolean }>(`/tournaments/${tournamentId}/complete`);
    return response.data;
  },

  /**
   * Get all rounds for a tournament
   */
  async getRounds(tournamentId: string): Promise<TournamentRound[]> {
    const response = await api.get<TournamentRound[]>(`/tournaments/${tournamentId}/rounds`);
    return response.data;
  },

  /**
   * Get round with matches
   */
  async getRoundWithMatches(tournamentId: string, roundId: string): Promise<TournamentRound> {
    const response = await api.get<TournamentRound>(`/tournaments/${tournamentId}/rounds/${roundId}`);
    return response.data;
  },

  /**
   * Publish round (make matches visible to players)
   */
  async publishRound(tournamentId: string, roundId: string): Promise<TournamentRound> {
    const response = await api.post<TournamentRound>(
      `/tournaments/${tournamentId}/rounds/${roundId}/publish`
    );
    return response.data;
  },

  /**
   * Start round timer (separate from publishing)
   */
  async startRoundTimer(tournamentId: string, roundId: string): Promise<{ success: boolean; startedAt: string }> {
    const response = await api.post<{ success: boolean; startedAt: string }>(
      `/tournaments/${tournamentId}/rounds/${roundId}/start-timer`
    );
    return response.data;
  },

  /**
   * Delete round (only unpublished rounds)
   */
  async deleteRound(tournamentId: string, roundId: string): Promise<void> {
    await api.delete(`/tournaments/${tournamentId}/rounds/${roundId}`);
  },

  /**
   * Get matches for a tournament (optionally filtered by round)
   */
  async getMatches(tournamentId: string, roundId?: string): Promise<TournamentMatch[]> {
    const response = await api.get<TournamentMatch[]>(`/tournaments/${tournamentId}/matches`, {
      params: roundId ? { roundId } : undefined,
    });
    return response.data;
  },

  /**
   * Edit match before publication (creator/TO only)
   */
  async editMatch(tournamentId: string, matchId: string, data: EditMatchData): Promise<TournamentMatch> {
    const response = await api.patch<TournamentMatch>(
      `/tournaments/${tournamentId}/matches/${matchId}`,
      data
    );
    return response.data;
  },

  /**
   * Report match result (both players, creator, TO, judges)
   */
  async reportResult(tournamentId: string, matchId: string, data: ReportResultData): Promise<{ success: boolean }> {
    const response = await api.post<{ success: boolean }>(
      `/tournaments/${tournamentId}/matches/${matchId}/result`,
      data
    );
    return response.data;
  },

  /**
   * Override match result (creator/TO/judges only)
   */
  async overrideResult(
    tournamentId: string,
    matchId: string,
    data: OverrideResultData
  ): Promise<{ success: boolean }> {
    const response = await api.post<{ success: boolean }>(
      `/tournaments/${tournamentId}/matches/${matchId}/override`,
      data
    );
    return response.data;
  },

  /**
   * Get tournament standings
   */
  async getStandings(tournamentId: string): Promise<TournamentStanding[]> {
    const response = await api.get<TournamentStanding[]>(`/tournaments/${tournamentId}/standings`);
    return response.data;
  },

  /**
   * Force recalculate standings (TO, creator, head judge, admin only)
   */
  async recalculateStandings(tournamentId: string): Promise<{ success: boolean }> {
    const response = await api.post<{ success: boolean }>(`/tournaments/${tournamentId}/standings/recalculate`);
    return response.data;
  },

  /**
   * Get team standings (inter-team tournaments only)
   */
  async getTeamStandings(tournamentId: string): Promise<TeamStanding[]> {
    const response = await api.get<TeamStanding[]>(`/tournaments/${tournamentId}/team-standings`);
    return response.data;
  },

  /**
   * Drop player from tournament (creator/TO only, or player themselves)
   */
  async dropPlayer(tournamentId: string, participantId: string): Promise<{ success: boolean }> {
    const response = await api.post<{ success: boolean }>(
      `/tournaments/${tournamentId}/players/${participantId}/drop`
    );
    return response.data;
  },

  /**
   * Cancel a player's drop (only during the same round, Swiss only)
   */
  async undropPlayer(tournamentId: string, participantId: string): Promise<{ success: boolean }> {
    const response = await api.post<{ success: boolean }>(
      `/tournaments/${tournamentId}/players/${participantId}/undrop`
    );
    return response.data;
  },

  /**
   * Get tournament action history
   */
  async getHistory(tournamentId: string): Promise<TournamentActionHistory[]> {
    const response = await api.get<TournamentActionHistory[]>(`/tournaments/${tournamentId}/history`);
    return response.data;
  },

  // ============================================
  // MATCH INCIDENTS
  // ============================================

  /**
   * Create incident for a match (player only)
   */
  async createMatchIncident(
    tournamentId: string,
    matchId: string,
    data: CreateIncidentData
  ): Promise<TournamentMatchIncident> {
    const response = await api.post<TournamentMatchIncident>(
      `/tournaments/${tournamentId}/matches/${matchId}/incidents`,
      data
    );
    return response.data;
  },

  /**
   * Get incidents for a match (admin/judge only)
   */
  async getMatchIncidents(tournamentId: string, matchId: string): Promise<TournamentMatchIncident[]> {
    const response = await api.get<TournamentMatchIncident[]>(
      `/tournaments/${tournamentId}/matches/${matchId}/incidents`
    );
    return response.data;
  },

  /**
   * Resolve all incidents for a match (admin/judge only)
   */
  async resolveMatchIncidents(tournamentId: string, matchId: string): Promise<{ success: boolean }> {
    const response = await api.post<{ success: boolean }>(
      `/tournaments/${tournamentId}/matches/${matchId}/incidents/resolve`
    );
    return response.data;
  },

  /**
   * Get all unresolved incidents for a tournament (admin/judge only)
   */
  async getTournamentIncidents(tournamentId: string): Promise<TournamentMatchIncident[]> {
    const response = await api.get<TournamentMatchIncident[]>(`/tournaments/${tournamentId}/incidents`);
    return response.data;
  },

  /**
   * Get match IDs with unresolved incidents for current player
   */
  async getMyMatchIncidents(tournamentId: string): Promise<string[]> {
    const response = await api.get<string[]>(`/tournaments/${tournamentId}/my-incidents`);
    return response.data;
  },

  /**
   * Get tournament broadcast message (lightweight endpoint for polling)
   */
  async getBroadcastMessage(tournamentId: string): Promise<string | null> {
    const response = await api.get<{ broadcastMessage: string | null }>(`/tournaments/${tournamentId}/broadcast`);
    return response.data.broadcastMessage;
  },

  /**
   * Update tournament broadcast message (creator, TO, admin only)
   */
  async updateBroadcastMessage(tournamentId: string, broadcastMessage: string | null): Promise<void> {
    await api.put(`/tournaments/${tournamentId}/broadcast`, { broadcastMessage });
  },

  /**
   * Get user's tournaments with their roles
   */
  async getMyTournaments(): Promise<MyTournamentWithRoles[]> {
    const response = await api.get<MyTournamentWithRoles[]>('/tournaments/my');
    return response.data;
  },

  /**
   * Update match lore counter for current player
   */
  async updateMatchLore(tournamentId: string, matchId: string, loreValue: number): Promise<void> {
    await api.patch(`/tournaments/${tournamentId}/matches/${matchId}/lore`, { loreValue });
  },

  /**
   * Add time extension to a match (judges/TO/creator only)
   */
  async addTimeExtension(
    tournamentId: string,
    matchId: string,
    minutes: number
  ): Promise<{ success: boolean; totalExtensionMinutes: number }> {
    const response = await api.post<{ success: boolean; totalExtensionMinutes: number }>(
      `/tournaments/${tournamentId}/matches/${matchId}/time-extension`,
      { minutes }
    );
    return response.data;
  },

  /**
   * Adjust round timer (add or remove minutes globally)
   */
  async adjustRoundTimer(
    tournamentId: string,
    roundId: string,
    minutes: number
  ): Promise<{ success: boolean; totalAdjustmentMinutes: number }> {
    const response = await api.post<{ success: boolean; totalAdjustmentMinutes: number }>(
      `/tournaments/${tournamentId}/rounds/${roundId}/timer-adjustment`,
      { minutes }
    );
    return response.data;
  },

  /**
   * Get chat messages for a match
   */
  async getChatMessages(
    tournamentId: string,
    matchId: string,
    limit?: number,
    before?: string
  ): Promise<ChatMessage[]> {
    const params = new URLSearchParams();
    if (limit) params.append('limit', limit.toString());
    if (before) params.append('before', before);

    const response = await api.get<ChatMessage[]>(
      `/tournaments/${tournamentId}/matches/${matchId}/chat?${params.toString()}`
    );
    return response.data;
  },

  /**
   * Send a chat message
   */
  async sendChatMessage(
    tournamentId: string,
    matchId: string,
    content: string
  ): Promise<ChatMessage> {
    const response = await api.post<ChatMessage>(
      `/tournaments/${tournamentId}/matches/${matchId}/chat`,
      { content }
    );
    return response.data;
  },

  // ============ Staff Management ============

  /**
   * Get tournament staff
   */
  async getStaff(tournamentId: string): Promise<TournamentStaff[]> {
    const response = await api.get<TournamentStaff[]>(`/tournaments/${tournamentId}/staff`);
    return response.data;
  },

  /**
   * Add staff member to tournament
   */
  async addStaff(
    tournamentId: string,
    userId: string,
    roles: TournamentRole[]
  ): Promise<TournamentStaff> {
    const response = await api.post<TournamentStaff>(
      `/tournaments/${tournamentId}/staff`,
      { userId, roles }
    );
    return response.data;
  },

  /**
   * Update staff member roles
   */
  async updateStaffRoles(
    tournamentId: string,
    staffId: string,
    roles: TournamentRole[]
  ): Promise<TournamentStaff> {
    const response = await api.patch<TournamentStaff>(
      `/tournaments/${tournamentId}/staff/${staffId}`,
      { roles }
    );
    return response.data;
  },

  /**
   * Remove staff member from tournament
   */
  async removeStaff(
    tournamentId: string,
    staffId: string
  ): Promise<{ success: boolean }> {
    const response = await api.delete<{ success: boolean }>(
      `/tournaments/${tournamentId}/staff/${staffId}`
    );
    return response.data;
  },
};
