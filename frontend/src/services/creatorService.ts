import { api } from './api';
import type {
  CreatorProfile,
  CreateCreatorData,
  UpdateCreatorData,
  CreatorsFilters,
  CreatorsResponse,
} from '../types/creator.types';

export const creatorService = {
  async getCreators(filters: CreatorsFilters): Promise<CreatorsResponse> {
    const response = await api.get<CreatorsResponse>('/creators', { params: filters });
    return response.data;
  },

  async getCreatorById(id: string): Promise<CreatorProfile> {
    const response = await api.get<CreatorProfile>(`/creators/${id}`);
    return response.data;
  },

  async getMyCreatorProfile(): Promise<CreatorProfile> {
    const response = await api.get<CreatorProfile>('/creators/me');
    return response.data;
  },

  async createCreatorProfile(data: CreateCreatorData): Promise<CreatorProfile> {
    const response = await api.post<CreatorProfile>('/creators', data);
    return response.data;
  },

  async updateCreatorProfile(data: UpdateCreatorData): Promise<CreatorProfile> {
    const response = await api.put<CreatorProfile>('/creators/me', data);
    return response.data;
  },

  async deleteCreatorProfile(): Promise<void> {
    await api.delete('/creators/me');
  },

  async uploadLogo(blob: Blob): Promise<CreatorProfile> {
    const formData = new FormData();
    formData.append('logo', blob, 'logo.webp');
    const response = await api.post<CreatorProfile>('/creators/me/logo', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  async deleteLogo(): Promise<CreatorProfile> {
    const response = await api.delete<CreatorProfile>('/creators/me/logo');
    return response.data;
  },

  async followCreator(creatorId: string): Promise<void> {
    await api.post(`/creators/${creatorId}/follow`);
  },

  async unfollowCreator(creatorId: string): Promise<void> {
    await api.delete(`/creators/${creatorId}/follow`);
  },

  async getFollowingDecks(params: {
    format?: string;
    colors?: string[];
    archetypes?: string[];
    offset?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: string;
    cardSearch?: string;
    language?: string;
    kind?: 'DECK' | 'LIST';
  }): Promise<{ decks: any[]; total: number; hasMore: boolean }> {
    const response = await api.get('/creators/following/decks', { params });
    return response.data;
  },
};
