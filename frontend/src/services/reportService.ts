import { api } from './api';

export type ReportableType = 'DECK' | 'TEAM' | 'TOURNAMENT' | 'CREATOR';

export interface CreateReportRequest {
  reason?: string;
}

export interface CreateReportResponse {
  message: string;
  report: {
    id: string;
    reporterId: string;
    reportableType: ReportableType;
    reportableId: string;
    reason?: string;
    status: string;
    createdAt: string;
  };
}

export interface ReportLimitResponse {
  count: number;
  limit: number;
  remaining: number;
}

export const reportService = {
  /**
   * Report a deck
   */
  async reportDeck(deckId: string, data: CreateReportRequest): Promise<CreateReportResponse> {
    const response = await api.post<CreateReportResponse>(`/reports/deck/${deckId}`, data);
    return response.data;
  },

  /**
   * Report a team
   */
  async reportTeam(teamId: string, data: CreateReportRequest): Promise<CreateReportResponse> {
    const response = await api.post<CreateReportResponse>(`/reports/team/${teamId}`, data);
    return response.data;
  },

  /**
   * Report a tournament
   */
  async reportTournament(tournamentId: string, data: CreateReportRequest): Promise<CreateReportResponse> {
    const response = await api.post<CreateReportResponse>(`/reports/tournament/${tournamentId}`, data);
    return response.data;
  },

  /**
   * Report a creator
   */
  async reportCreator(creatorId: string, data: CreateReportRequest): Promise<CreateReportResponse> {
    const response = await api.post<CreateReportResponse>(`/reports/creator/${creatorId}`, data);
    return response.data;
  },

  /**
   * Get report limit for the current user
   */
  async getReportLimit(): Promise<ReportLimitResponse> {
    const response = await api.get<ReportLimitResponse>('/reports/limit');
    return response.data;
  },
};
