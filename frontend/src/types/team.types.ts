export enum TeamMemberRole {
  CREATOR = 'CREATOR',
  ADMINISTRATOR = 'ADMINISTRATOR',
  MODERATOR = 'MODERATOR',
  RECRUITER = 'RECRUITER',
  MEMBER = 'MEMBER',
}

// Role hierarchy - higher number = higher permission level
export const ROLE_HIERARCHY: Record<TeamMemberRole, number> = {
  [TeamMemberRole.MEMBER]: 0,
  [TeamMemberRole.RECRUITER]: 1,
  [TeamMemberRole.MODERATOR]: 2,
  [TeamMemberRole.ADMINISTRATOR]: 3,
  [TeamMemberRole.CREATOR]: 4,
};

// Check if user's role is at least the minimum required role
export const hasMinimumRole = (userRole: TeamMemberRole | undefined, minRole: TeamMemberRole): boolean => {
  if (!userRole) return false;
  return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[minRole];
};

// Check if actor can manage target member (for role assignment/removal)
export const canManageMember = (actorRole: TeamMemberRole, targetRole: TeamMemberRole): boolean => {
  return ROLE_HIERARCHY[actorRole] > ROLE_HIERARCHY[targetRole];
};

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
    isPublicCollection?: boolean;
    isPublicWishlist?: boolean;
    isPublicForTrade?: boolean;
  };
}

export interface TeamApplicationQuestion {
  id: string;
  teamId: string;
  text: string;
  isRequired: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface TeamApplicationAnswer {
  id: string;
  applicationId: string;
  questionId: string;
  answer: string;
  question?: TeamApplicationQuestion;
  createdAt: Date;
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
  answers?: TeamApplicationAnswer[];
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
  /** Current user's role in this team (only in GET /teams/user/me) */
  myRole?: TeamMemberRole;
  name: string;
  tag: string;
  tagNumber: number;
  shortDescription?: string;
  description?: string;
  logoUrl?: string;
  location?: string;
  locationLat?: number;
  locationLng?: number;
  countryCode?: string;
  isRecruiting: boolean;
  isPrivate: boolean;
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
  countryCode?: string;
  isRecruiting?: boolean;
  isPrivate?: boolean;
}

export interface UpdateTeamData {
  name?: string;
  tag?: string;
  shortDescription?: string;
  description?: string;
  location?: string;
  locationLat?: number;
  locationLng?: number;
  countryCode?: string;
  isRecruiting?: boolean;
  isPrivate?: boolean;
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

export interface PrivateTeamPlaceholder {
  isPrivate: true;
}

export type PublicUserTeamEntry = Team | PrivateTeamPlaceholder;

export interface UserTeamsResponse {
  createdTeam: Team | null;
  memberTeams: Team[];
}

export interface PublicUserTeamsResponse {
  createdTeam: PublicUserTeamEntry | null;
  memberTeams: PublicUserTeamEntry[];
}

// Application Questions
export interface CreateQuestionData {
  text: string;
  isRequired?: boolean;
}

export interface UpdateQuestionData {
  text?: string;
  isRequired?: boolean;
}

export interface ReorderQuestionsData {
  questions: Array<{ id: string; order: number }>;
}

export interface ApplyToTeamData {
  message?: string;
  answers?: Array<{ questionId: string; answer: string }>;
}
