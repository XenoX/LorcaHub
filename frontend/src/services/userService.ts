import { api } from './api';

export interface PublicUserProfile {
  id: string;
  displayName: string;
  avatar: string | null;
  isPublicCollection: boolean;
}

class UserService {
  async getPublicProfile(userId: string): Promise<PublicUserProfile> {
    const response = await api.get<PublicUserProfile>(`/users/${userId}/public-profile`);
    return response.data;
  }
}

export const userService = new UserService();
