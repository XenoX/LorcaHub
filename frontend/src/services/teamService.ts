import { api } from './api';
import type {
  Team,
  CreateTeamData,
  UpdateTeamData,
  TeamsFilters,
  TeamsResponse,
  TeamApplication,
  TeamMember,
  TeamInvite,
  UserTeamsResponse,
} from '../types/team.types';
import { TeamMemberRole } from '../types/team.types';

export const teamService = {
  /**
   * Get teams list with filters
   */
  async getTeams(filters: TeamsFilters): Promise<TeamsResponse> {
    const response = await api.get<TeamsResponse>('/teams', { params: filters });
    return response.data;
  },

  /**
   * Get team by ID
   */
  async getTeamById(id: string): Promise<Team> {
    const response = await api.get<Team>(`/teams/${id}`);
    return response.data;
  },

  /**
   * Create a new team
   */
  async createTeam(data: CreateTeamData): Promise<Team> {
    const response = await api.post<Team>('/teams', data);
    return response.data;
  },

  /**
   * Update team (creator only)
   */
  async updateTeam(id: string, data: UpdateTeamData): Promise<Team> {
    const response = await api.patch<Team>(`/teams/${id}`, data);
    return response.data;
  },

  /**
   * Delete team (creator only)
   */
  async deleteTeam(id: string): Promise<{ success: boolean }> {
    const response = await api.delete<{ success: boolean }>(`/teams/${id}`);
    return response.data;
  },

  /**
   * Apply to join a team
   */
  async applyToTeam(id: string, message?: string): Promise<TeamApplication> {
    const response = await api.post<TeamApplication>(`/teams/${id}/apply`, { message });
    return response.data;
  },

  /**
   * Get team applications (creator only)
   */
  async getTeamApplications(id: string): Promise<TeamApplication[]> {
    const response = await api.get<TeamApplication[]>(`/teams/${id}/applications`);
    return response.data;
  },

  /**
   * Accept application (creator only)
   */
  async acceptApplication(teamId: string, applicationId: string): Promise<{ application: TeamApplication; member: TeamMember }> {
    const response = await api.post<{ application: TeamApplication; member: TeamMember }>(
      `/teams/${teamId}/applications/${applicationId}/accept`
    );
    return response.data;
  },

  /**
   * Reject application (creator only)
   */
  async rejectApplication(teamId: string, applicationId: string): Promise<TeamApplication> {
    const response = await api.post<TeamApplication>(`/teams/${teamId}/applications/${applicationId}/reject`);
    return response.data;
  },

  /**
   * Remove member from team (MODERATOR+)
   */
  async removeMember(teamId: string, memberId: string): Promise<{ success: boolean }> {
    const response = await api.delete<{ success: boolean }>(`/teams/${teamId}/members/${memberId}`);
    return response.data;
  },

  /**
   * Assign role to team member (ADMINISTRATOR+)
   */
  async assignMemberRole(teamId: string, memberId: string, role: TeamMemberRole): Promise<TeamMember> {
    const response = await api.patch<TeamMember>(`/teams/${teamId}/members/${memberId}/role`, { role });
    return response.data;
  },

  /**
   * Leave team (regular members only)
   */
  async leaveTeam(id: string): Promise<{ success: boolean }> {
    const response = await api.post<{ success: boolean }>(`/teams/${id}/leave`);
    return response.data;
  },

  /**
   * Get existing invite for a team (creator only)
   */
  async getTeamInvite(id: string): Promise<TeamInvite | null> {
    try {
      const response = await api.get<TeamInvite>(`/teams/${id}/invites`);
      return response.data;
    } catch (error: any) {
      if (error.response?.status === 404) {
        return null;
      }
      throw error;
    }
  },

  /**
   * Create invite link (creator only)
   */
  async createInvite(id: string, expiresAt?: Date): Promise<TeamInvite> {
    const response = await api.post<TeamInvite>(`/teams/${id}/invites`, {
      expiresAt: expiresAt?.toISOString(),
    });
    return response.data;
  },

  /**
   * Get invite information (without joining)
   */
  async getInviteInfo(code: string): Promise<{
    team: Team;
    inviteCreator: {
      id: string;
      username: string | null;
      discordUsername: string | null;
      avatar: string | null;
    };
    isAlreadyMember: boolean;
  }> {
    const response = await api.get(`/teams/invites/${code}`);
    return response.data;
  },

  /**
   * Join team via invite code
   */
  async joinViaInvite(code: string): Promise<TeamMember> {
    const response = await api.post<TeamMember>(`/teams/invites/${code}/join`);
    return response.data;
  },

  /**
   * Get user's teams (created and member of)
   */
  async getUserTeams(): Promise<UserTeamsResponse> {
    const response = await api.get<UserTeamsResponse>('/teams/user/me');
    return response.data;
  },

  /**
   * Get user's teams by user ID (public)
   */
  async getUserTeamsByUserId(userId: string): Promise<UserTeamsResponse> {
    const response = await api.get<UserTeamsResponse>(`/teams/user/${userId}`);
    return response.data;
  },

  /**
   * Upload team logo (creator only)
   */
  async uploadTeamLogo(teamId: string, blob: Blob): Promise<Team> {
    const formData = new FormData();
    formData.append('logo', blob, 'logo.webp');
    const response = await api.post<Team>(`/teams/${teamId}/logo`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  /**
   * Delete team logo (creator only)
   */
  async deleteTeamLogo(teamId: string): Promise<Team> {
    const response = await api.delete<Team>(`/teams/${teamId}/logo`);
    return response.data;
  },
};
