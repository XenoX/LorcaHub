export enum TournamentStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  ONGOING = 'ONGOING',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export enum TournamentPlayType {
  REMOTE = 'REMOTE',
  PHYSICAL = 'PHYSICAL',
}

export enum TournamentFormat {
  CORE = 'CORE',
  INFINITY = 'INFINITY',
  UNRESTRICTED = 'UNRESTRICTED',
}

export enum MatchFormat {
  BO1 = 'BO1',
  BO3 = 'BO3',
  BO5 = 'BO5',
}

export enum ParticipantRole {
  PLAYER = 'PLAYER',
  STREAMER = 'STREAMER',
}

export enum TournamentRole {
  ADMIN = 'ADMIN',
  HEAD_JUDGE = 'HEAD_JUDGE',
  JUDGE = 'JUDGE',
}

export interface TournamentStaff {
  id: string;
  tournamentId: string;
  userId: string;
  roles: TournamentRole[];
  createdAt: Date;
  user: {
    id: string;
    username: string | null;
    discordUsername?: string | null;
    avatar: string | null;
  };
}

export enum ParticipantStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  WITHDRAWN = 'WITHDRAWN',
  WAITLISTED = 'WAITLISTED',
}

export interface TournamentDeck {
  id: string;
  name: string;
  format: TournamentFormat;
  colors: string[];
  isValid: boolean;
}

export interface TournamentParticipant {
  id: string;
  tournamentId: string;
  userId: string | null; // Null for manual participants
  role: ParticipantRole;
  status: ParticipantStatus;
  approvalOrder?: number;
  tournamentDeckId?: string;
  hasDeck?: boolean; // Set by the admin participants endpoint, even when the deck itself is hidden
  colors?: string[]; // Couleurs du deck (sans deck complet) - Ex: ["Amber", "Steel"]
  streamUrl?: string;
  notes?: string;
  staffNotes?: string;
  // Manual participant fields
  isManual?: boolean; // True for manually added participants without account
  pseudo?: string; // Display name for manual participants
  checkedIn?: boolean;
  checkedInAt?: Date;
  checkedInById?: string;
  isDropped?: boolean;
  droppedAfterRound?: number | null;
  createdAt: Date;
  updatedAt: Date;
  user?: {
    id: string;
    username: string | null;
    discordUsername?: string | null;
    avatar: string | null;
    email?: string;
  } | null; // Optional for manual participants
  tournamentDeck?: TournamentDeck;
}

export interface Tournament {
  id: string;
  name: string;
  startDate: Date;
  endDate?: Date;
  playType: TournamentPlayType;
  location?: string;
  description?: string;
  maxPlayers: number;
  entryFee?: number;
  format: TournamentFormat;
  proxiesAllowed: boolean;
  allowedProxySets?: string[];
  streamUrl?: string;
  isPublic: boolean;
  status: TournamentStatus;
  organizedBy?: string;
  timezone: string;
  imageUrl?: string | null;
  numberOfRounds?: number | null;
  currentRound?: number | null;
  matchFormat: MatchFormat;
  roundDurationMinutes?: number | null;
  requireDeckRegistration: boolean;
  requireColors: boolean;
  publicColors: boolean;
  requireDecklistExternal: boolean;
  requireApproval: boolean;
  publicDecklists: boolean;
  publicStandings: boolean;
  liveStandings: boolean;
  structure: TournamentStructure;
  topCutSize?: number | null;
  topCutMatchFormat?: MatchFormat | null;
  topCutRoundDurationMinutes?: number | null;
  eliminationStartRound?: number | null;
  thirdPlaceMatch: boolean;
  isInterTeam: boolean;
  broadcastMessage?: string | null;
  checkInEnabled?: boolean;
  checkInStartMinutes?: number;
  checkInEndMinutes?: number;
  creatorId: string;
  creator: {
    id: string;
    username: string | null;
    discordUsername?: string | null;
    avatar: string | null;
  };
  staff?: TournamentStaff[];
  participants?: TournamentParticipant[];
  approvedPlayers?: number;
  userParticipation?: TournamentParticipant;
  _count?: {
    participants: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateTournamentData {
  name: string;
  startDate: string;
  endDate?: string;
  playType: TournamentPlayType;
  location?: string;
  description?: string;
  maxPlayers: number;
  entryFee?: number;
  format: TournamentFormat;
  proxiesAllowed?: boolean;
  allowedProxySets?: string[];
  streamUrl?: string;
  isPublic?: boolean;
  organizedBy?: string;
  timezone: string;
  imageUrl?: string | null;
  numberOfRounds?: number;
  matchFormat?: MatchFormat;
  roundDurationMinutes?: number;
  requireDeckRegistration?: boolean;
  requireColors?: boolean;
  publicColors?: boolean;
  requireDecklistExternal?: boolean;
  requireApproval?: boolean;
  publicDecklists?: boolean;
  allowLateRegistration?: boolean;
  structure?: TournamentStructure;
  topCutSize?: number;
  topCutMatchFormat?: MatchFormat;
  topCutRoundDurationMinutes?: number;
  thirdPlaceMatch?: boolean;
  isInterTeam?: boolean;
  checkInEnabled?: boolean;
  checkInStartMinutes?: number;
  checkInEndMinutes?: number;
}

export interface UpdateTournamentData {
  name?: string;
  startDate?: string;
  endDate?: string | null;
  playType?: TournamentPlayType;
  location?: string | null;
  description?: string | null;
  maxPlayers?: number;
  entryFee?: number;
  format?: TournamentFormat;
  proxiesAllowed?: boolean;
  allowedProxySets?: string[];
  streamUrl?: string | null;
  isPublic?: boolean;
  organizedBy?: string | null;
  timezone?: string;
  imageUrl?: string | null;
  status?: TournamentStatus;
  numberOfRounds?: number | null;
  matchFormat?: MatchFormat;
  roundDurationMinutes?: number | null;
  structure?: TournamentStructure;
  topCutSize?: number | null;
  topCutMatchFormat?: MatchFormat | null;
  topCutRoundDurationMinutes?: number | null;
  thirdPlaceMatch?: boolean;
  isInterTeam?: boolean;
  checkInEnabled?: boolean;
  checkInStartMinutes?: number;
  checkInEndMinutes?: number;
  publicDecklists?: boolean;
  publicStandings?: boolean;
  liveStandings?: boolean;
  requireDeckRegistration?: boolean;
  requireColors?: boolean;
  publicColors?: boolean;
  requireDecklistExternal?: boolean;
  requireApproval?: boolean;
}

export interface RegisterParticipantData {
  role: ParticipantRole;
  deckId?: string;
  colors?: string[]; // Couleurs du deck (sans deck complet) - Ex: ["Amber", "Steel"]
  streamUrl?: string;
  notes?: string;
}

export interface AddManualParticipantData {
  pseudo: string;
  colors?: string[];
  userId?: string; // Link to existing user instead of creating manual participant
}

export interface PseudoCheckResult {
  pseudo: string;
  matchedUser: {
    id: string;
    displayName: string;
    username: string | null;
    discordUsername: string | null;
    avatar: string | null;
  } | null;
  alreadyInTournament: boolean;
}

export interface TournamentFilters {
  query?: string;
  format?: TournamentFormat;
  playType?: TournamentPlayType;
  status?: TournamentStatus;
  location?: string;
  proxiesAllowed?: boolean;
  limit?: number;
  offset?: number;
}

export interface TournamentsResponse {
  tournaments: Tournament[];
  total: number;
}

// ============================================
// TOURNAMENT MATCH SYSTEM TYPES
// ============================================

export enum TournamentStructure {
  SWISS = 'SWISS',
  SINGLE_ELIMINATION = 'SINGLE_ELIMINATION',
  HYBRID = 'HYBRID',
}

export enum RoundType {
  SWISS = 'SWISS',
  ELIMINATION = 'ELIMINATION',
}

export type EliminationRound =
  | 'FINALS'
  | 'SEMIFINALS'
  | 'QUARTERFINALS'
  | 'ROUND_OF_16'
  | 'ROUND_OF_32'
  | 'ROUND_OF_64'
  | 'THIRD_PLACE'
  | string;

export enum TournamentMatchStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
}

export enum MatchResultType {
  // Best of 1
  WIN_1_0 = 'WIN_1_0',
  // Best of 3 - Résultats complets
  WIN_2_0 = 'WIN_2_0',
  WIN_2_1 = 'WIN_2_1',
  // Best of 3 - Résultats incomplets (timer expiré)
  WIN_1_0_INCOMPLETE = 'WIN_1_0_INCOMPLETE',
  WIN_1_1_INCOMPLETE = 'WIN_1_1_INCOMPLETE', // 1-1-0 incomplet
  WIN_1_1_DRAW = 'WIN_1_1_DRAW',
  // Best of 5 - Résultats complets
  WIN_3_0 = 'WIN_3_0',
  WIN_3_1 = 'WIN_3_1',
  WIN_3_2 = 'WIN_3_2',
  // Best of 5 - Résultats incomplets (timer expiré)
  WIN_1_0_INCOMPLETE_BO5 = 'WIN_1_0_INCOMPLETE_BO5',
  WIN_2_0_INCOMPLETE = 'WIN_2_0_INCOMPLETE',
  WIN_2_1_INCOMPLETE = 'WIN_2_1_INCOMPLETE',
  WIN_2_2_DRAW = 'WIN_2_2_DRAW',
  // Autres
  DRAW = 'DRAW',
  BYE = 'BYE',
  WIN_BY_FORFEIT = 'WIN_BY_FORFEIT',
}

export enum TournamentActionType {
  TOURNAMENT_CREATED = 'TOURNAMENT_CREATED',
  TOURNAMENT_UPDATED = 'TOURNAMENT_UPDATED',
  TOURNAMENT_PUBLISHED = 'TOURNAMENT_PUBLISHED',
  TOURNAMENT_STARTED = 'TOURNAMENT_STARTED',
  TOURNAMENT_START_CANCELLED = 'TOURNAMENT_START_CANCELLED',
  ROUND_GENERATED = 'ROUND_GENERATED',
  ROUND_PUBLISHED = 'ROUND_PUBLISHED',
  ROUND_DELETED = 'ROUND_DELETED',
  TIMER_STARTED = 'TIMER_STARTED',
  MATCH_EDITED = 'MATCH_EDITED',
  RESULT_REPORTED = 'RESULT_REPORTED',
  RESULT_OVERRIDDEN = 'RESULT_OVERRIDDEN',
  PLAYER_DROPPED = 'PLAYER_DROPPED',
  PLAYER_UNDROPPED = 'PLAYER_UNDROPPED',
  TOURNAMENT_COMPLETED = 'TOURNAMENT_COMPLETED',
  TOURNAMENT_CANCELLED = 'TOURNAMENT_CANCELLED',
  TIME_EXTENSION_ADDED = 'TIME_EXTENSION_ADDED',
}

export interface User {
  id: string;
  username: string | null;
  discordUsername?: string | null;
  avatar: string | null;
}

// Match player can be a regular user or a manual participant
export interface MatchPlayer extends User {
  isManual?: boolean;
  participantId?: string;
}

export interface TournamentMatch {
  id: string;
  roundId: string;
  tournamentId: string;
  tableNumber: number | null;
  player1Id: string | null;
  player2Id: string | null;
  isBye: boolean;
  status: TournamentMatchStatus;
  winnerId: string | null;
  resultType: MatchResultType | null;
  reportedById: string | null;
  reportedAt: Date | null;
  canBeOverridden: boolean;
  player1Lore: number;
  player2Lore: number;
  bracketPosition: number | null;
  nextMatchId: string | null;
  isThirdPlaceMatch: boolean;
  // Time extension fields
  timeExtensionMinutes: number | null;
  timeExtensionGrantedAt: Date | null;
  timeExtensionGrantedById: string | null;
  createdAt: Date;
  updatedAt: Date;
  player1?: MatchPlayer | null;
  player2?: MatchPlayer | null;
  winner?: MatchPlayer | null;
  reportedBy?: User | null;
  round?: TournamentRound;
}

export interface TournamentRound {
  id: string;
  tournamentId: string;
  roundNumber: number;
  roundType: RoundType;
  eliminationRound: EliminationRound | null;
  isPublished: boolean;
  createdAt: Date;
  publishedAt: Date | null;
  startedAt: Date | null;
  timerAdjustmentMinutes: number;
  matches?: TournamentMatch[];
  tournament?: Tournament;
}

export interface TournamentStanding {
  id: string;
  tournamentId: string;
  participantId: string;
  matchPoints: number;
  matchWins: number;
  matchLosses: number;
  matchDraws: number;
  gameWins: number;
  gameLosses: number;
  omwPercent: number;
  gwPercent: number;
  ogwPercent: number;
  isDropped: boolean;
  droppedAfterRound: number | null;
  finalPlacement: number | null;
  eliminationWins: number;
  eliminationLosses: number;
  createdAt: Date;
  updatedAt: Date;
  participant?: TournamentParticipant;
}

export interface TeamStanding {
  teamId: string;
  teamName: string;
  teamTag: string;
  teamTagNumber: number;
  teamLogoUrl: string | null;
  memberCount: number;
  averagePlacement: number;
  averageMatchPoints: number;
  averageOmwPercent: number;
  averageGwPercent: number;
  averageOgwPercent: number;
  bestPlacement: number;
  members: Array<{
    rank: number;
    odcId: string | null;
    odcUsername: string | null;
    userId: string;
    username: string | null;
    discordUsername: string | null;
    avatar: string | null;
    matchPoints: number;
    matchWins: number;
    matchLosses: number;
    matchDraws: number;
    finalPlacement: number | null;
    deckColors: string[] | null;
  }>;
}

export interface TournamentActionHistory {
  id: string;
  tournamentId: string;
  userId: string | null;
  actionType: TournamentActionType;
  actionData: any;
  createdAt: Date;
  user?: User | null;
}

export interface ReportResultData {
  resultType: MatchResultType;
  winnerId?: string | null;
}

export interface OverrideResultData {
  resultType: MatchResultType;
  winnerId: string | null;
  reason?: string;
}

export interface EditMatchData {
  player1Id?: string;
  player2Id?: string | null; // null for BYE
  tableNumber?: number;
}

// ============================================
// TOURNAMENT MATCH INCIDENTS
// ============================================

export interface TournamentMatchIncident {
  id: string;
  matchId: string;
  reportedById: string;
  message: string;
  resolved: boolean;
  resolvedAt: Date | null;
  resolvedById: string | null;
  createdAt: Date;
  reportedBy: User;
  resolvedBy?: User | null;
  match?: TournamentMatch;
}

export interface CreateIncidentData {
  message: string;
}

// ============================================
// MATCH CHAT TYPES
// ============================================

export interface ChatMessage {
  id: string;
  content: string;
  createdAt: string;
  sender: {
    id: string;
    username: string | null;
    discordUsername: string | null;
    avatar: string | null;
  };
}

// ============================================
// MY TOURNAMENTS PAGE TYPES
// ============================================

export type UserTournamentRole = 'creator' | 'admin' | 'headJudge' | 'judge' | 'participant';

export interface MyTournamentWithRoles {
  id: string;
  name: string;
  startDate: Date;
  endDate?: Date;
  playType: TournamentPlayType;
  location?: string;
  description?: string;
  maxPlayers: number;
  entryFee?: number;
  format: TournamentFormat;
  status: TournamentStatus;
  isPublic: boolean;
  imageUrl?: string | null;
  structure: TournamentStructure;
  timezone: string;
  organizedBy?: string | null;
  creator: {
    id: string;
    username: string | null;
    discordUsername?: string | null;
    avatar: string | null;
  };
  approvedPlayers: number;
  userRoles: UserTournamentRole[];
  participantRole: ParticipantRole | null;
  participantStatus: ParticipantStatus | null;
}

export interface MyTournamentsFilters {
  role?: UserTournamentRole | 'all';
  status?: TournamentStatus | 'all';
  format?: TournamentFormat | 'all';
}
