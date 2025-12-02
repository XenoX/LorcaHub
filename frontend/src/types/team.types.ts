export enum TeamMemberRole {
  CREATOR = 'CREATOR',
  MEMBER = 'MEMBER',
}

export enum TeamApplicationStatus {
  PENDING = 'PENDING',
  ACCEPTED = 'ACCEPTED',
  REJECTED = 'REJECTED',
}

export interface TeamMember {
  id: string;
  teamId: string;
  userId: string;
  role: TeamMemberRole;
  joinedAt: Date;
  user: {
    id: string;
    username: string | null;
    discordUsername: string | null;
    avatar: string | null;
  };
}

export interface TeamApplication {
  id: string;
  teamId: string;
  userId: string;
  message?: string;
  status: TeamApplicationStatus;
  rejectedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  user: {
    id: string;
    username: string | null;
    discordUsername: string | null;
    avatar: string | null;
  };
}

export interface TeamInvite {
  id: string;
  teamId: string;
  code: string;
  creatorId: string;
  expiresAt?: Date;
  createdAt: Date;
}

export interface Team {
  id: string;
  name: string;
  tag: string;
  tagNumber: number;
  shortDescription?: string;
  description?: string;
  logoUrl?: string;
  location?: string;
  locationLat?: number;
  locationLng?: number;
  isRecruiting: boolean;
  creatorId: string;
  creator: {
    id: string;
    username: string | null;
    discordUsername: string | null;
    avatar: string | null;
  };
  members?: TeamMember[];
  applications?: TeamApplication[];
  _count?: {
    members: number;
    applications: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateTeamData {
  name: string;
  tag: string; // 4 characters max
  shortDescription?: string;
  description?: string;
  location?: string;
  locationLat?: number;
  locationLng?: number;
  isRecruiting?: boolean;
}

export interface UpdateTeamData {
  name?: string;
  tag?: string;
  shortDescription?: string;
  description?: string;
  location?: string;
  locationLat?: number;
  locationLng?: number;
  isRecruiting?: boolean;
}

export interface TeamsFilters {
  query?: string;
  isRecruiting?: boolean;
  location?: string;
  // Bounding box filter (viewport from Google Places)
  neLat?: number; // Northeast latitude
  neLng?: number; // Northeast longitude
  swLat?: number; // Southwest latitude
  swLng?: number; // Southwest longitude
  limit?: number;
  offset?: number;
}

export interface TeamsResponse {
  teams: Team[];
  total: number;
  limit: number;
  offset: number;
}

export interface UserTeamsResponse {
  createdTeam: Team | null;
  memberTeams: Team[];
}
