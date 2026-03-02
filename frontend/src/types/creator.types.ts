export interface CreatorProfile {
  id: string;
  userId: string;
  creatorName: string;
  description?: string | null;
  youtubeUrl?: string | null;
  twitchUrl?: string | null;
  instagramUrl?: string | null;
  logoUrl?: string | null;
  languages: string[];
  isActive: boolean;
  user: {
    id: string;
    username: string | null;
    discordUsername: string | null;
    avatar: string | null;
  };
  _count: {
    followers: number;
  };
  isFollowing?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCreatorData {
  creatorName: string;
  description?: string;
  youtubeUrl?: string;
  twitchUrl?: string;
  instagramUrl?: string;
  languages: string[];
}

export interface UpdateCreatorData {
  creatorName?: string;
  description?: string | null;
  youtubeUrl?: string | null;
  twitchUrl?: string | null;
  instagramUrl?: string | null;
  languages?: string[];
}

export interface CreatorsFilters {
  query?: string;
  languages?: string[];
  sortBy?: 'followers' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

export interface CreatorsResponse {
  creators: CreatorProfile[];
  total: number;
  hasMore: boolean;
}
