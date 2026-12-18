import { prisma } from '../../config/database';
import { TournamentFormat, TournamentPlayType, TournamentStatus, ParticipantRole, ParticipantStatus, UserRole, TournamentActionType, TournamentRole } from '@prisma/client';
import { sanitizeTeamDescription } from '../../utils/sanitizeHtml';
import { getDefaultTournamentBanner } from '../../utils/tournamentBanner';
import { getDeckVisibility, sanitizeParticipantDeck } from '../../utils/tournamentDeckVisibility';
import { Decimal } from '@prisma/client/runtime/library';
import { TournamentHistoryService } from './TournamentHistoryService';
import { TournamentSocketService } from './TournamentSocketService';
import { TournamentDeckPlayService } from './TournamentDeckPlayService';
import { DeckValidator } from '../deck/DeckValidator';
import { SwissPairingService } from './SwissPairingService';

interface CreateTournamentData {
  name: string;
  startDate: string;
  endDate?: string;
  playType: 'REMOTE' | 'PHYSICAL';
  location?: string;
  description?: string;
  maxPlayers: number;
  entryFee?: number;
  format: 'CORE' | 'INFINITY' | 'UNRESTRICTED';
  proxiesAllowed?: boolean;
  allowedProxySets?: string[];
  streamUrl?: string;
  isPublic?: boolean;
  organizedBy?: string;
  timezone: string;
  imageUrl?: string | null;
  structure?: 'SWISS' | 'SINGLE_ELIMINATION' | 'HYBRID';
  numberOfRounds?: number;
  matchFormat?: 'BO1' | 'BO3' | 'BO5';
  roundDurationMinutes?: number;
  requireDeckRegistration?: boolean;
  requireColors?: boolean;
  publicColors?: boolean;
  requireDecklistExternal?: boolean;
  topCutSize?: number;
  topCutMatchFormat?: 'BO1' | 'BO3' | 'BO5';
  topCutRoundDurationMinutes?: number;
  thirdPlaceMatch?: boolean;
  isInterTeam?: boolean;
  checkInEnabled?: boolean;
  checkInStartMinutes?: number;
  checkInEndMinutes?: number;
  requireApproval?: boolean;
  publicDecklists?: boolean;
}

interface UpdateTournamentData {
  name?: string;
  startDate?: string;
  endDate?: string | null;
  playType?: 'REMOTE' | 'PHYSICAL';
  location?: string | null;
  description?: string | null;
  maxPlayers?: number;
  entryFee?: number;
  format?: 'CORE' | 'INFINITY' | 'UNRESTRICTED';
  proxiesAllowed?: boolean;
  allowedProxySets?: string[];
  streamUrl?: string | null;
  isPublic?: boolean;
  publicDecklists?: boolean;
  publicStandings?: boolean;
  liveStandings?: boolean;
  organizedBy?: string | null;
  timezone?: string;
  imageUrl?: string | null;
  status?: 'DRAFT' | 'PUBLISHED' | 'ONGOING' | 'COMPLETED' | 'CANCELLED';
  structure?: 'SWISS' | 'SINGLE_ELIMINATION' | 'HYBRID';
  numberOfRounds?: number | null;
  matchFormat?: 'BO1' | 'BO3' | 'BO5';
  roundDurationMinutes?: number | null;
  requireDeckRegistration?: boolean;
  requireColors?: boolean;
  publicColors?: boolean;
  requireDecklistExternal?: boolean;
  topCutSize?: number | null;
  topCutMatchFormat?: 'BO1' | 'BO3' | 'BO5' | null;
  topCutRoundDurationMinutes?: number | null;
  thirdPlaceMatch?: boolean;
  isInterTeam?: boolean;
  checkInEnabled?: boolean;
  checkInStartMinutes?: number;
  checkInEndMinutes?: number;
}

interface TournamentFilters {
  query?: string;
  format?: 'CORE' | 'INFINITY' | 'UNRESTRICTED';
  playType?: 'REMOTE' | 'PHYSICAL';
  status?: string;
  location?: string;
  proxiesAllowed?: boolean;
  limit?: number;
  offset?: number;
  userId?: string;
}

interface RegisterParticipantData {
  role: 'PLAYER' | 'STREAMER';
  deckId?: string; // ID of user's deck to create tournament deck snapshot from
  colors?: string[]; // Couleurs du deck (sans deck complet) - Ex: ["Amber", "Steel"]
  streamUrl?: string;
  notes?: string;
}

export class TournamentService {
  /**
   * Check if user has permission to manage tournament (creator, staff ADMIN, or LH ADMIN)
   * Head Judge and Judge do NOT have management permissions (only rounds/results)
   */
  private static async canManageTournament(tournamentId: string, userId: string): Promise<boolean> {
    const [tournament, user] = await Promise.all([
      prisma.tournament.findUnique({
        where: { id: tournamentId },
        select: {
          creatorId: true,
          staff: {
            where: { userId, roles: { has: TournamentRole.ADMIN } },
          },
        },
      }),
      prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      }),
    ]);

    if (!tournament) return false;

    // LH ADMIN users can manage any tournament
    if (user?.role === UserRole.ADMIN) return true;

    // Creator can manage
    if (tournament.creatorId === userId) return true;

    // Staff with ADMIN role can manage
    return tournament.staff.length > 0;
  }

  /**
   * Check if user is creator or LH ADMIN
   */
  private static async isCreator(tournamentId: string, userId: string): Promise<boolean> {
    const [tournament, user] = await Promise.all([
      prisma.tournament.findUnique({
        where: { id: tournamentId },
        select: { creatorId: true },
      }),
      prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      }),
    ]);

    // LH ADMIN users have creator permissions
    if (user?.role === UserRole.ADMIN) return true;

    return tournament?.creatorId === userId;
  }

  /**
   * Check if user is a HEAD_JUDGE for the tournament
   */
  private static async isHeadJudge(tournamentId: string, userId: string): Promise<boolean> {
    const staffEntry = await prisma.tournamentStaff.findFirst({
      where: {
        tournamentId,
        userId,
        roles: { has: TournamentRole.HEAD_JUDGE },
      },
    });
    return !!staffEntry;
  }

  /**
   * Check if user is a JUDGE (any level) for the tournament
   */
  private static async isJudge(tournamentId: string, userId: string): Promise<boolean> {
    const staffEntry = await prisma.tournamentStaff.findFirst({
      where: {
        tournamentId,
        userId,
        OR: [
          { roles: { has: TournamentRole.HEAD_JUDGE } },
          { roles: { has: TournamentRole.JUDGE } },
        ],
      },
    });
    return !!staffEntry;
  }

  /**
   * Get approved player count for a tournament
   */
  private static async getApprovedPlayerCount(tournamentId: string): Promise<number> {
    return await prisma.tournamentParticipant.count({
      where: {
        tournamentId,
        role: ParticipantRole.PLAYER,
        status: ParticipantStatus.APPROVED,
      },
    });
  }

  /**
   * Get tournaments list with filters
   */
  static async getTournaments(filters: TournamentFilters) {
    const baseFilters: any = {};

    if (filters.query) {
      baseFilters.name = {
        contains: filters.query,
        mode: 'insensitive',
      };
    }

    if (filters.format) {
      baseFilters.format = filters.format;
    }

    if (filters.playType) {
      baseFilters.playType = filters.playType;
    }

    if (filters.status) {
      baseFilters.status = filters.status;
    }

    if (filters.proxiesAllowed !== undefined) {
      baseFilters.proxiesAllowed = filters.proxiesAllowed;
    }

    if (filters.location) {
      baseFilters.location = {
        contains: filters.location,
        mode: 'insensitive',
      };
    }

    // Build visibility filter
    const where: any = {
      ...baseFilters,
      OR: [
        // Public tournaments that are published, ongoing, or completed
        {
          isPublic: true,
          status: {
            in: [TournamentStatus.PUBLISHED, TournamentStatus.ONGOING, TournamentStatus.COMPLETED],
          },
        },
      ],
    };

    // If user is authenticated, also show their own tournaments (regardless of status/visibility)
    // and tournaments where they are registered as a participant or staff member
    if (filters.userId) {
      where.OR.push({
        creatorId: filters.userId,
      });
      where.OR.push({
        staff: {
          some: {
            userId: filters.userId,
          },
        },
      });
      where.OR.push({
        participants: {
          some: {
            userId: filters.userId,
          },
        },
      });
    }

    const [tournaments, total] = await Promise.all([
      prisma.tournament.findMany({
        where,
        include: {
          creator: {
            select: {
              id: true,
              username: true,
              discordUsername: true,
              avatar: true,
            },
          },
          _count: {
            select: {
              participants: {
                where: {
                  role: ParticipantRole.PLAYER,
                  status: ParticipantStatus.APPROVED,
                },
              },
            },
          },
        },
        orderBy: { startDate: 'asc' },
        take: filters.limit || 20,
        skip: filters.offset || 0,
      }),
      prisma.tournament.count({ where }),
    ]);

    return {
      tournaments: tournaments.map((t) => ({
        ...t,
        entryFee: t.entryFee ? parseFloat(t.entryFee.toString()) : null,
        approvedPlayers: t._count.participants,
      })),
      total,
    };
  }

  /**
   * Get user's tournaments with their roles
   * Returns all tournaments where user is creator, staff member, or participant
   */
  static async getMyTournaments(userId: string) {
    const tournaments = await prisma.tournament.findMany({
      where: {
        OR: [
          { creatorId: userId },
          {
            staff: {
              some: {
                userId: userId,
              },
            },
          },
          {
            participants: {
              some: {
                userId: userId,
              },
            },
          },
        ],
      },
      include: {
        creator: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
        staff: {
          where: {
            userId: userId,
          },
          select: {
            roles: true,
          },
        },
        participants: {
          where: {
            userId: userId,
          },
          select: {
            role: true,
            status: true,
          },
        },
        _count: {
          select: {
            participants: {
              where: {
                status: ParticipantStatus.APPROVED,
              },
            },
          },
        },
      },
      orderBy: {
        startDate: 'desc',
      },
    });

    // Enrich each tournament with user roles
    const enrichedTournaments = tournaments.map((tournament) => {
      const userRoles: string[] = [];

      if (tournament.creatorId === userId) {
        userRoles.push('creator');
      }

      // Add staff roles
      const staffEntry = tournament.staff[0];
      if (staffEntry) {
        if (staffEntry.roles.includes(TournamentRole.ADMIN)) {
          userRoles.push('admin');
        }
        if (staffEntry.roles.includes(TournamentRole.HEAD_JUDGE)) {
          userRoles.push('headJudge');
        }
        if (staffEntry.roles.includes(TournamentRole.JUDGE)) {
          userRoles.push('judge');
        }
      }

      const participation = tournament.participants[0];
      if (participation) {
        userRoles.push('participant');
      }

      return {
        id: tournament.id,
        name: tournament.name,
        startDate: tournament.startDate,
        endDate: tournament.endDate,
        playType: tournament.playType,
        location: tournament.location,
        description: tournament.description,
        maxPlayers: tournament.maxPlayers,
        entryFee: tournament.entryFee ? parseFloat(tournament.entryFee.toString()) : null,
        format: tournament.format,
        status: tournament.status,
        isPublic: tournament.isPublic,
        imageUrl: tournament.imageUrl,
        structure: tournament.structure,
        timezone: tournament.timezone,
        organizedBy: tournament.organizedBy,
        creator: tournament.creator,
        approvedPlayers: tournament._count.participants,
        userRoles,
        participantRole: participation?.role || null,
        participantStatus: participation?.status || null,
      };
    });

    return enrichedTournaments;
  }

  /**
   * Get tournament by ID
   */
  static async getTournamentById(tournamentId: string, userId?: string) {
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
      include: {
        creator: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
        staff: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                discordUsername: true,
                avatar: true,
              },
            },
          },
          orderBy: [
            { createdAt: 'asc' },
          ],
        },
        participants: {
          where: {
            status: {
              in: [ParticipantStatus.APPROVED, ParticipantStatus.PENDING, ParticipantStatus.WAITLISTED],
            },
          },
          include: {
            user: {
              select: {
                id: true,
                username: true,
                discordUsername: true,
                avatar: true,
              },
            },
            tournamentDeck: {
              select: {
                id: true,
                name: true,
                format: true,
                colors: true,
                isValid: true,
              },
            },
            // Drop status only: standings may be hidden, see getStandingsVisibility
            standing: {
              select: { isDropped: true, droppedAfterRound: true },
            },
          },
          orderBy: [
            { status: 'asc' }, // APPROVED first, then PENDING, then WAITLISTED
            { approvalOrder: 'asc' }, // Within same status, sort by approval order
            { createdAt: 'asc' }, // Fallback to registration time
          ],
        },
      },
    });

    if (!tournament) return null;

    // Note: Anyone with the direct link can access the tournament,
    // even if it's in DRAFT status or marked as private (isPublic=false).
    // This allows organizers to share the tournament URL before publishing it.

    // Get user's participation status if authenticated
    // Only return active participations (not WITHDRAWN or REJECTED)
    let userParticipation = null;
    if (userId) {
      userParticipation = await prisma.tournamentParticipant.findFirst({
        where: {
          tournamentId,
          userId,
          status: {
            notIn: [ParticipantStatus.WITHDRAWN, ParticipantStatus.REJECTED],
          },
        },
        include: {
          tournamentDeck: {
            select: {
              id: true,
              name: true,
              colors: true,
            },
          },
        },
      });
    }

    // Check if user is a staff judge
    const isStaffJudge = userId && tournament.staff.some(
      (s: { userId: string; roles: TournamentRole[] }) => s.userId === userId && (s.roles.includes(TournamentRole.HEAD_JUDGE) || s.roles.includes(TournamentRole.JUDGE))
    );

    const visibility = getDeckVisibility(tournament, !!isStaffJudge);

    // Filter deck and color information from participants if user is not authorized
    const sanitizedParticipants = tournament.participants.map(participant => {
      // Always strip staffNotes and notes from public endpoint
      const { staffNotes, notes, standing, ...participantWithoutStaffNotes } = participant;
      return {
        ...sanitizeParticipantDeck(participantWithoutStaffNotes, visibility),
        isDropped: standing?.isDropped ?? false,
        droppedAfterRound: standing?.droppedAfterRound ?? null,
      };
    });

    return {
      ...tournament,
      participants: sanitizedParticipants,
      entryFee: tournament.entryFee ? parseFloat(tournament.entryFee.toString()) : null,
      userParticipation,
    };
  }

  /**
   * Create a new tournament
   */
  static async createTournament(userId: string, data: CreateTournamentData) {
    // Import SingleEliminationService for validation
    const { SingleEliminationService } = await import('./SingleEliminationService');

    // Validate topCutSize if provided
    if (data.topCutSize) {
      const validation = SingleEliminationService.validateTopCutSize(data.topCutSize, data.maxPlayers);
      if (!validation.valid) {
        throw new Error(validation.error);
      }
    }

    // Validate structure and topCutSize consistency
    if (data.structure === 'HYBRID' && !data.topCutSize) {
      throw new Error('Top Cut size is required for Hybrid tournaments');
    }

    // Calculate default banner if no imageUrl provided
    const startDate = new Date(data.startDate);
    const imageUrl = data.imageUrl ?? await getDefaultTournamentBanner(startDate);

    const tournament = await prisma.tournament.create({
      data: {
        name: data.name,
        startDate,
        endDate: data.endDate ? new Date(data.endDate) : null,
        playType: data.playType as TournamentPlayType,
        location: data.location,
        description: data.description ? sanitizeTeamDescription(data.description) : null,
        maxPlayers: data.maxPlayers,
        entryFee: data.entryFee ? new Decimal(data.entryFee) : null,
        format: data.format as TournamentFormat,
        proxiesAllowed: data.proxiesAllowed ?? false,
        allowedProxySets: data.allowedProxySets ?? [],
        streamUrl: data.streamUrl,
        isPublic: data.isPublic ?? true,
        status: TournamentStatus.DRAFT,
        organizedBy: data.organizedBy,
        timezone: data.timezone,
        imageUrl,
        creatorId: userId,
        structure: data.structure as any,
        numberOfRounds: data.numberOfRounds,
        matchFormat: data.matchFormat as any,
        roundDurationMinutes: data.roundDurationMinutes,
        checkInEnabled: data.checkInEnabled ?? true,
        checkInStartMinutes: data.checkInStartMinutes ?? 60,
        checkInEndMinutes: data.checkInEndMinutes ?? 0,
        requireApproval: data.requireApproval ?? false,
        publicDecklists: data.publicDecklists ?? false,
        requireDeckRegistration: data.requireDeckRegistration ?? true,
        requireColors: data.requireColors ?? false,
        publicColors: data.publicColors ?? false,
        requireDecklistExternal: data.requireDecklistExternal ?? false,
        topCutSize: data.topCutSize,
        topCutMatchFormat: data.topCutMatchFormat as any,
        topCutRoundDurationMinutes: data.topCutRoundDurationMinutes,
        thirdPlaceMatch: data.thirdPlaceMatch ?? true,
        isInterTeam: data.isInterTeam ?? false,
      },
      include: {
        creator: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
      },
    });

    // Log tournament creation
    await TournamentHistoryService.logAction(
      tournament.id,
      userId,
      TournamentActionType.TOURNAMENT_CREATED
    );

    return {
      ...tournament,
      entryFee: tournament.entryFee ? parseFloat(tournament.entryFee.toString()) : null,
    };
  }

  /**
   * Update tournament
   */
  static async updateTournament(tournamentId: string, userId: string, data: UpdateTournamentData) {
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
    });

    if (!tournament) {
      throw new Error('TOURNAMENT_NOT_FOUND');
    }

    // Check if user is Head Judge (can only update publicDecklists)
    const isHeadJudge = await this.isHeadJudge(tournamentId, userId);

    // Check permissions
    const canManage = await this.canManageTournament(tournamentId, userId);

    // Head Judge can only update publicDecklists and publicColors
    if (!canManage && isHeadJudge) {
      // Filter to only allow publicDecklists and publicColors
      const headJudgeAllowedFields = ['publicDecklists', 'publicColors'];
      const requestedFields = Object.keys(data);
      const hasOnlyAllowedFields = requestedFields.every(field => headJudgeAllowedFields.includes(field));

      if (!hasOnlyAllowedFields) {
        throw new Error('UNAUTHORIZED');
      }
      // Head Judge is allowed to proceed with publicDecklists update
    } else if (!canManage) {
      throw new Error('UNAUTHORIZED');
    }

    // Check if user is admin (admins can bypass all restrictions)
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });
    const isAdmin = user?.role === UserRole.ADMIN;

    // Define fields that can be updated even when tournament has started (ongoing or completed)
    // Note: Staff management is handled separately via dedicated routes
    const allowedStartedFields = [
      'streamUrl',
      'imageUrl',
      'description',
      'organizedBy',
      'endDate',
      'numberOfRounds',
      'roundDurationMinutes',
      'topCutRoundDurationMinutes',
      'isPublic',
      'publicDecklists',
      'publicColors',
      'publicStandings',
      'liveStandings',
    ];

    // Check if tournament is already started
    const isStarted = tournament.status === TournamentStatus.ONGOING || tournament.status === TournamentStatus.COMPLETED;

    // Filter data to only include allowed fields for ongoing tournaments
    // Admins can bypass this restriction and update all fields
    let filteredData = data;
    if (isStarted && !isAdmin) {
      // For started tournaments, only keep allowed fields
      filteredData = Object.keys(data).reduce((acc, key) => {
        if (allowedStartedFields.includes(key)) {
          acc[key] = (data as any)[key];
        }
        return acc;
      }, {} as any);

      // If no valid fields to update, throw error
      if (Object.keys(filteredData).length === 0) {
        throw new Error('TOURNAMENT_ALREADY_STARTED');
      }
    }

    // Import SingleEliminationService for validation (only if not started, or if admin)
    if (!isStarted || isAdmin) {
      const { SingleEliminationService } = await import('./SingleEliminationService');

      // Validate topCutSize if provided
      if (filteredData.topCutSize) {
        const maxPlayers = filteredData.maxPlayers || tournament.maxPlayers;
        const validation = SingleEliminationService.validateTopCutSize(filteredData.topCutSize, maxPlayers);
        if (!validation.valid) {
          throw new Error(validation.error);
        }
      }

      // Validate structure and topCutSize consistency
      const newStructure = filteredData.structure || tournament.structure;
      const newTopCutSize = filteredData.topCutSize !== undefined ? filteredData.topCutSize : tournament.topCutSize;
      if (newStructure === 'HYBRID' && !newTopCutSize) {
        throw new Error('Top Cut size is required for Hybrid tournaments');
      }
    }

    // Validate maxPlayers reduction
    if (filteredData.maxPlayers && filteredData.maxPlayers < tournament.maxPlayers) {
      const approvedPlayerCount = await prisma.tournamentParticipant.count({
        where: {
          tournamentId,
          role: ParticipantRole.PLAYER,
          status: ParticipantStatus.APPROVED,
        },
      });

      if (filteredData.maxPlayers < approvedPlayerCount) {
        throw new Error('MAX_PLAYERS_BELOW_APPROVED_COUNT');
      }
    }

    const updateData: any = {};
    if (filteredData.name) updateData.name = filteredData.name;
    if (filteredData.startDate) updateData.startDate = new Date(filteredData.startDate);
    if (filteredData.endDate !== undefined) updateData.endDate = filteredData.endDate ? new Date(filteredData.endDate) : null;
    if (filteredData.playType) updateData.playType = filteredData.playType as TournamentPlayType;
    if (filteredData.location !== undefined) updateData.location = filteredData.location;
    if (filteredData.description !== undefined) updateData.description = filteredData.description ? sanitizeTeamDescription(filteredData.description) : null;
    if (filteredData.maxPlayers) updateData.maxPlayers = filteredData.maxPlayers;
    if (filteredData.entryFee !== undefined) updateData.entryFee = filteredData.entryFee ? new Decimal(filteredData.entryFee) : null;
    if (filteredData.format) updateData.format = filteredData.format as TournamentFormat;
    if (filteredData.proxiesAllowed !== undefined) updateData.proxiesAllowed = filteredData.proxiesAllowed;
    if (filteredData.allowedProxySets !== undefined) updateData.allowedProxySets = filteredData.allowedProxySets;
    if (filteredData.streamUrl !== undefined) updateData.streamUrl = filteredData.streamUrl;
    if (filteredData.isPublic !== undefined) updateData.isPublic = filteredData.isPublic;
    if (filteredData.publicDecklists !== undefined) updateData.publicDecklists = filteredData.publicDecklists;
    if (filteredData.publicStandings !== undefined) updateData.publicStandings = filteredData.publicStandings;
    if (filteredData.liveStandings !== undefined) updateData.liveStandings = filteredData.liveStandings;
    // Public decklists imply public colors; hiding colors also hides decklists
    if (filteredData.publicDecklists === true) updateData.publicColors = true;
    if (filteredData.publicColors === false) updateData.publicDecklists = false;
    if (filteredData.organizedBy !== undefined) updateData.organizedBy = filteredData.organizedBy;
    if (filteredData.timezone !== undefined) updateData.timezone = filteredData.timezone;
    if (filteredData.imageUrl !== undefined) updateData.imageUrl = filteredData.imageUrl;
    if (filteredData.status !== undefined) updateData.status = filteredData.status as TournamentStatus;
    if (filteredData.structure !== undefined) updateData.structure = filteredData.structure as any;
    if (filteredData.numberOfRounds !== undefined) updateData.numberOfRounds = filteredData.numberOfRounds;
    if (filteredData.matchFormat !== undefined) updateData.matchFormat = filteredData.matchFormat as any;
    if (filteredData.roundDurationMinutes !== undefined) updateData.roundDurationMinutes = filteredData.roundDurationMinutes;
    if (filteredData.requireDeckRegistration !== undefined) updateData.requireDeckRegistration = filteredData.requireDeckRegistration;
    if (filteredData.requireColors !== undefined) updateData.requireColors = filteredData.requireColors;
    if (filteredData.publicColors !== undefined && filteredData.publicDecklists !== true) updateData.publicColors = filteredData.publicColors;
    if (filteredData.requireDecklistExternal !== undefined) updateData.requireDecklistExternal = filteredData.requireDecklistExternal;
    if (filteredData.topCutSize !== undefined) updateData.topCutSize = filteredData.topCutSize;
    if (filteredData.topCutMatchFormat !== undefined) updateData.topCutMatchFormat = filteredData.topCutMatchFormat as any;
    if (filteredData.topCutRoundDurationMinutes !== undefined) updateData.topCutRoundDurationMinutes = filteredData.topCutRoundDurationMinutes;
    if (filteredData.thirdPlaceMatch !== undefined) updateData.thirdPlaceMatch = filteredData.thirdPlaceMatch;
    if (filteredData.isInterTeam !== undefined) updateData.isInterTeam = filteredData.isInterTeam;
    if (filteredData.checkInEnabled !== undefined) updateData.checkInEnabled = filteredData.checkInEnabled;
    if (filteredData.checkInStartMinutes !== undefined) updateData.checkInStartMinutes = filteredData.checkInStartMinutes;
    if (filteredData.checkInEndMinutes !== undefined) updateData.checkInEndMinutes = filteredData.checkInEndMinutes;

    const updated = await prisma.tournament.update({
      where: { id: tournamentId },
      data: updateData,
      include: {
        creator: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
      },
    });

    // Clients must refetch (or drop) the standings they already loaded
    if (updated.publicStandings !== tournament.publicStandings || updated.liveStandings !== tournament.liveStandings) {
      TournamentSocketService.emitStandingsSettingsChanged(tournamentId);
    }

    // Log tournament update
    await TournamentHistoryService.logAction(
      tournamentId,
      userId,
      TournamentActionType.TOURNAMENT_UPDATED
    );

    // If status changed to PUBLISHED, log that too
    if (updateData.status === TournamentStatus.PUBLISHED && tournament.status !== TournamentStatus.PUBLISHED) {
      await TournamentHistoryService.logAction(
        tournamentId,
        userId,
        TournamentActionType.TOURNAMENT_PUBLISHED
      );
    }

    return {
      ...updated,
      entryFee: updated.entryFee ? parseFloat(updated.entryFee.toString()) : null,
    };
  }

  /**
   * Delete tournament
   */
  static async deleteTournament(tournamentId: string, userId: string) {
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
    });

    if (!tournament) {
      throw new Error('TOURNAMENT_NOT_FOUND');
    }

    // Only creator or TO can delete
    const canManage = await this.canManageTournament(tournamentId, userId);
    if (!canManage) {
      throw new Error('UNAUTHORIZED');
    }

    // Cannot delete if already started
    if (tournament.status === TournamentStatus.ONGOING || tournament.status === TournamentStatus.COMPLETED) {
      throw new Error('TOURNAMENT_ALREADY_STARTED');
    }

    await prisma.tournament.delete({
      where: { id: tournamentId },
    });
  }

  /**
   * Register participant for tournament
   */
  static async registerParticipant(tournamentId: string, userId: string, data: RegisterParticipantData) {
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
    });

    if (!tournament) {
      throw new Error('TOURNAMENT_NOT_FOUND');
    }

    // Tournament must be published
    if (tournament.status !== TournamentStatus.PUBLISHED) {
      throw new Error('TOURNAMENT_NOT_PUBLISHED');
    }

    // Check if user already registered with this role
    const existingParticipant = await prisma.tournamentParticipant.findUnique({
      where: {
        tournamentId_userId_role: {
          tournamentId,
          userId,
          role: data.role as ParticipantRole,
        },
      },
    });

    // If participant exists and is not withdrawn or rejected, they can't register again
    if (existingParticipant &&
        existingParticipant.status !== ParticipantStatus.WITHDRAWN &&
        existingParticipant.status !== ParticipantStatus.REJECTED) {
      throw new Error('ALREADY_REGISTERED');
    }

    // Variables to store deck references
    let originalDeckId: string | undefined;
    let tournamentDeckId: string | undefined;

    // Check if we're in check-in period (for auto check-in on registration)
    const isInCheckInPeriod = this.isCheckInPeriod(tournament);

    // If registering as player, check for tournament capacity (including waitlist)
    if (data.role === 'PLAYER') {
      const approvedPlayerCount = await this.getApprovedPlayerCount(tournamentId);

      // Calculate waitlist capacity (25% of maxPlayers)
      const waitlistCapacity = Math.ceil(tournament.maxPlayers * 0.25);
      const totalCapacity = tournament.maxPlayers + waitlistCapacity;

      // Get total pending/approved/waitlisted player count
      const totalPlayerCount = await prisma.tournamentParticipant.count({
        where: {
          tournamentId,
          role: ParticipantRole.PLAYER,
          status: {
            in: [ParticipantStatus.PENDING, ParticipantStatus.APPROVED, ParticipantStatus.WAITLISTED],
          },
        },
      });

      // Check if we've reached total capacity (including waitlist)
      if (totalPlayerCount >= totalCapacity) {
        throw new Error('TOURNAMENT_FULL');
      }

      // Deck requirement logic:
      // - If check-in is enabled and we're OUTSIDE check-in period: deck NOT required at registration
      // - If check-in is enabled and we're IN check-in period: deck required + auto check-in
      // - If check-in is disabled: deck required at registration (original behavior)
      if (tournament.requireDeckRegistration && !data.deckId) {
        if (!tournament.checkInEnabled || isInCheckInPeriod) {
          // Check-in disabled OR in check-in period: deck is required now
          throw new Error('DECK_REQUIRED');
        }
        // Otherwise: check-in enabled and outside check-in period, deck will be required at check-in
      }

      // Colors requirement logic (mutually exclusive with deck registration):
      // If requireColors is true, validate colors are provided
      if (tournament.requireColors && !tournament.requireDeckRegistration && !data.deckId) {
        if (!data.colors || data.colors.length === 0) {
          if (!tournament.checkInEnabled || isInCheckInPeriod) {
            throw new Error('COLORS_REQUIRED');
          }
        } else {
          // Validate colors format: valid Lorcana colors
          const validColors = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];
          for (const color of data.colors) {
            if (!validColors.includes(color)) {
              throw new Error('INVALID_COLORS');
            }
          }
        }
      }

      // Process deck if provided
      if (data.deckId) {
        // Verify deck exists and belongs to user (include cards for snapshot and validation)
        const deck = await prisma.deck.findUnique({
          where: { id: data.deckId },
          include: {
            deckCards: {
              where: { isSideboard: false },
              include: {
                card: {
                  include: {
                    translations: {
                      where: { language: 'en' },
                      select: { language: true, name: true, subtypes: true },
                    },
                  },
                },
              },
            },
          },
        });

        if (!deck) {
          throw new Error('DECK_NOT_FOUND');
        }

        if (deck.userId !== userId) {
          throw new Error('DECK_NOT_FOUND');
        }

        // A list is not a playable deck
        if (deck.kind === 'LIST') {
          throw new Error('INVALID_DECK');
        }

        // Verify deck format is compatible with tournament format
        // CORE tournaments: only CORE decks
        // INFINITY tournaments: both CORE and INFINITY decks
        // UNRESTRICTED tournaments: any deck, no validation
        if (tournament.format !== TournamentFormat.UNRESTRICTED) {
          if (tournament.format === TournamentFormat.CORE && deck.format !== TournamentFormat.CORE) {
            throw new Error('DECK_FORMAT_MISMATCH');
          }
          if (tournament.format === TournamentFormat.INFINITY &&
              deck.format !== TournamentFormat.CORE &&
              deck.format !== TournamentFormat.INFINITY) {
            throw new Error('DECK_FORMAT_MISMATCH');
          }

          // Re-validate deck contents (don't trust isValid flag alone)
          if (!DeckValidator.validateDeck(deck)) {
            throw new Error('INVALID_DECK');
          }
        }

        // Store original deck reference for information
        originalDeckId = deck.id;

        // Create a snapshot of the deck for the tournament
        // This ensures that modifications to the original deck won't affect the tournament
        // Note: deckCards already filtered to main deck only (isSideboard: false) in query
        const tournamentDeck = await prisma.tournamentDeck.create({
          data: {
            name: deck.name,
            format: deck.format,
            colors: deck.colors,
            isValid: true, // We just validated above
            originalDeckId: deck.id,
            cards: {
              create: deck.deckCards.map((deckCard) => ({
                cardId: deckCard.cardId,
                quantity: deckCard.quantity,
              })),
            },
          },
        });

        // Store the tournament deck ID for the participant
        tournamentDeckId = tournamentDeck.id;
      }
    }

    // If registering as streamer, stream URL is required
    if (data.role === 'STREAMER' && !data.streamUrl) {
      throw new Error('STREAM_URL_REQUIRED');
    }

    // Determine initial status based on role and tournament settings
    let status: ParticipantStatus;

    if (data.role === 'STREAMER') {
      // Streamers always require approval
      status = ParticipantStatus.PENDING;
    } else if (data.role === 'PLAYER') {
      // For players, check if they should be waitlisted or pending/approved
      const approvedPlayerCount = await this.getApprovedPlayerCount(tournamentId);

      if (approvedPlayerCount >= tournament.maxPlayers) {
        // Tournament is full, player goes to waitlist
        status = ParticipantStatus.WAITLISTED;
      } else if (tournament.requireApproval) {
        // Approval required, set as pending
        status = ParticipantStatus.PENDING;
      } else {
        // No approval required, auto-approve
        status = ParticipantStatus.APPROVED;
      }
    } else {
      status = ParticipantStatus.PENDING;
    }

    // Determine if player should be auto checked-in (registering during check-in period)
    const shouldAutoCheckIn = data.role === 'PLAYER' && isInCheckInPeriod && tournament.checkInEnabled;

    // Use upsert to allow re-registration after withdrawal/rejection
    const participant = await prisma.tournamentParticipant.upsert({
      where: {
        tournamentId_userId_role: {
          tournamentId,
          userId,
          role: data.role as ParticipantRole,
        },
      },
      update: {
        status,
        tournamentDeckId,
        colors: data.colors || [],
        streamUrl: data.streamUrl,
        notes: data.notes,
        // Reset createdAt on re-registration so player goes to end of waitlist
        createdAt: new Date(),
        // Reset approval order on re-registration
        approvalOrder: null,
        // Auto check-in if registering during check-in period
        ...(shouldAutoCheckIn && {
          checkedIn: true,
          checkedInAt: new Date(),
        }),
      },
      create: {
        tournamentId,
        userId,
        role: data.role as ParticipantRole,
        status,
        tournamentDeckId,
        colors: data.colors || [],
        streamUrl: data.streamUrl,
        notes: data.notes,
        // Auto check-in if registering during check-in period
        ...(shouldAutoCheckIn && {
          checkedIn: true,
          checkedInAt: new Date(),
        }),
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
        tournamentDeck: {
          select: {
            id: true,
            name: true,
            format: true,
            colors: true,
            isValid: true,
          },
        },
      },
    });

    return participant;
  }

  /**
   * Withdraw from tournament (withdraws all participations: player, judge, streamer)
   * If an approved player withdraws and there are waitlisted players, the first one is promoted
   */
  static async withdrawParticipant(tournamentId: string, userId: string) {
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
    });

    if (!tournament) {
      throw new Error('TOURNAMENT_NOT_FOUND');
    }

    // Cannot withdraw if tournament already started
    if (tournament.status === TournamentStatus.ONGOING || tournament.status === TournamentStatus.COMPLETED) {
      throw new Error('TOURNAMENT_ALREADY_STARTED');
    }

    // Check if user has any active participations
    const activeParticipations = await prisma.tournamentParticipant.findMany({
      where: {
        tournamentId,
        userId,
        status: {
          notIn: [ParticipantStatus.WITHDRAWN, ParticipantStatus.REJECTED],
        },
      },
    });

    if (activeParticipations.length === 0) {
      throw new Error('NOT_REGISTERED');
    }

    // Check if an approved player is withdrawing
    const wasApprovedPlayer = activeParticipations.some(
      p => p.role === ParticipantRole.PLAYER && p.status === ParticipantStatus.APPROVED
    );

    // Update ALL participations to WITHDRAWN (player, judge, streamer, etc.)
    await prisma.tournamentParticipant.updateMany({
      where: {
        tournamentId,
        userId,
        status: {
          notIn: [ParticipantStatus.WITHDRAWN, ParticipantStatus.REJECTED],
        },
      },
      data: { status: ParticipantStatus.WITHDRAWN },
    });

    // If an approved player withdrew, promote the first waitlisted player
    if (wasApprovedPlayer) {
      await this.promoteFirstWaitlistedPlayer(tournamentId);
    }
  }

  /**
   * Promote the first waitlisted player to approved status
   */
  private static async promoteFirstWaitlistedPlayer(tournamentId: string) {
    // Find the first waitlisted player (by createdAt order)
    const firstWaitlisted = await prisma.tournamentParticipant.findFirst({
      where: {
        tournamentId,
        role: ParticipantRole.PLAYER,
        status: ParticipantStatus.WAITLISTED,
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    if (!firstWaitlisted) {
      return null; // No one in waitlist
    }

    // Get the next approval order
    const lastApproved = await prisma.tournamentParticipant.findFirst({
      where: {
        tournamentId,
        role: ParticipantRole.PLAYER,
        status: ParticipantStatus.APPROVED,
        approvalOrder: { not: null },
      },
      orderBy: {
        approvalOrder: 'desc',
      },
    });

    const nextApprovalOrder = (lastApproved?.approvalOrder ?? 0) + 1;

    // Promote the waitlisted player
    const promoted = await prisma.tournamentParticipant.update({
      where: { id: firstWaitlisted.id },
      data: {
        status: ParticipantStatus.APPROVED,
        approvalOrder: nextApprovalOrder,
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
          },
        },
      },
    });

    return promoted;
  }

  /**
   * Get list of approved players who haven't checked in
   */
  static async getNonCheckedInPlayers(tournamentId: string) {
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
    });

    if (!tournament) {
      return [];
    }

    // Only relevant for tournaments with check-in enabled and deck required
    if (!tournament.checkInEnabled || !tournament.requireDeckRegistration) {
      return [];
    }

    const nonCheckedInPlayers = await prisma.tournamentParticipant.findMany({
      where: {
        tournamentId,
        role: ParticipantRole.PLAYER,
        status: ParticipantStatus.APPROVED,
        checkedIn: false,
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
          },
        },
      },
    });

    return nonCheckedInPlayers.map(p => ({
      id: p.id,
      username: p.isManual
        ? (p.pseudo || 'Unknown')
        : (p.user?.username || p.user?.discordUsername || 'Unknown'),
    }));
  }

  /**
   * Start tournament
   */
  static async startTournament(tournamentId: string, userId: string) {
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
    });

    if (!tournament) {
      throw new Error('TOURNAMENT_NOT_FOUND');
    }

    // Check permissions
    const canManage = await this.canManageTournament(tournamentId, userId);
    if (!canManage) {
      throw new Error('UNAUTHORIZED');
    }

    // Must be published
    if (tournament.status !== TournamentStatus.PUBLISHED) {
      throw new Error('TOURNAMENT_NOT_PUBLISHED');
    }

    // If tournament has check-in enabled and deck required, exclude non-checked-in players
    const excludedPlayers: string[] = [];
    if (tournament.checkInEnabled && tournament.requireDeckRegistration) {
      const nonCheckedInPlayers = await prisma.tournamentParticipant.findMany({
        where: {
          tournamentId,
          role: ParticipantRole.PLAYER,
          status: ParticipantStatus.APPROVED,
          checkedIn: false,
        },
        include: {
          user: {
            select: {
              username: true,
              discordUsername: true,
            },
          },
        },
      });

      // Change status of non-checked-in players to WITHDRAWN
      for (const participant of nonCheckedInPlayers) {
        await prisma.tournamentParticipant.update({
          where: { id: participant.id },
          data: { status: ParticipantStatus.WITHDRAWN },
        });
        excludedPlayers.push(
          participant.isManual
            ? (participant.pseudo || 'Unknown')
            : (participant.user?.username || participant.user?.discordUsername || 'Unknown')
        );
      }
    }

    // Check minimum player count (after excluding non-checked-in players)
    const approvedPlayerCount = await this.getApprovedPlayerCount(tournamentId);
    if (approvedPlayerCount < 2) {
      throw new Error('MINIMUM_TWO_PLAYERS_REQUIRED');
    }

    // Calculate numberOfRounds if not already set (for Swiss tournaments)
    let numberOfRoundsToSet = tournament.numberOfRounds;
    if (!numberOfRoundsToSet && tournament.structure !== 'SINGLE_ELIMINATION') {
      numberOfRoundsToSet = SwissPairingService.calculateNumberOfRounds(approvedPlayerCount);
    }

    const updated = await prisma.tournament.update({
      where: { id: tournamentId },
      data: {
        status: TournamentStatus.ONGOING,
        ...(numberOfRoundsToSet && !tournament.numberOfRounds ? { numberOfRounds: numberOfRoundsToSet } : {}),
      },
      include: {
        creator: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
      },
    });

    // Log tournament start
    await TournamentHistoryService.logAction(
      tournamentId,
      userId,
      TournamentActionType.TOURNAMENT_STARTED
    );

    // Emit socket event
    TournamentSocketService.emitStatusChanged(tournamentId, TournamentStatus.ONGOING);

    // Create deck play sessions for all eligible participants
    TournamentDeckPlayService.createSessionsForTournament(tournamentId).catch((error) => {
      console.error('[TournamentService] Error creating deck play sessions:', error);
    });

    return {
      ...updated,
      entryFee: updated.entryFee ? parseFloat(updated.entryFee.toString()) : null,
      excludedPlayers,
    };
  }

  /**
   * Cancel tournament start (revert ONGOING to PUBLISHED)
   */
  static async cancelTournamentStart(tournamentId: string, userId: string) {
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
      include: {
        creator: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
      },
    });

    if (!tournament) {
      throw new Error('TOURNAMENT_NOT_FOUND');
    }

    // Only creator or TO can cancel start
    const canManage = await this.canManageTournament(tournamentId, userId);
    if (!canManage) {
      throw new Error('UNAUTHORIZED');
    }

    // Must be ongoing
    if (tournament.status !== TournamentStatus.ONGOING) {
      throw new Error('TOURNAMENT_NOT_ONGOING');
    }

    // Check if any published rounds exist
    const publishedRoundCount = await prisma.tournamentRound.count({
      where: {
        tournamentId,
        isPublished: true,
      },
    });

    if (publishedRoundCount > 0) {
      throw new Error('CANNOT_CANCEL_START_WITH_ROUNDS');
    }

    // Delete all unpublished rounds and their matches
    // First, get unpublished rounds
    const unpublishedRounds = await prisma.tournamentRound.findMany({
      where: {
        tournamentId,
        isPublished: false,
      },
      select: { id: true },
    });

    // Delete matches for unpublished rounds
    if (unpublishedRounds.length > 0) {
      await prisma.tournamentMatch.deleteMany({
        where: {
          roundId: {
            in: unpublishedRounds.map(r => r.id),
          },
        },
      });

      // Delete the unpublished rounds
      await prisma.tournamentRound.deleteMany({
        where: {
          id: {
            in: unpublishedRounds.map(r => r.id),
          },
        },
      });
    }

    // Delete all standings to reset the tournament
    await prisma.tournamentStanding.deleteMany({
      where: { tournamentId },
    });

    // Revert to PUBLISHED status
    const updated = await prisma.tournament.update({
      where: { id: tournamentId },
      data: { status: TournamentStatus.PUBLISHED },
      include: {
        creator: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
      },
    });

    // Log the cancellation of tournament start
    await TournamentHistoryService.logAction(
      tournamentId,
      userId,
      TournamentActionType.TOURNAMENT_START_CANCELLED
    );

    // Emit Socket.io event to notify all participants
    TournamentSocketService.emitStatusChanged(tournamentId, TournamentStatus.PUBLISHED);

    return {
      ...updated,
      entryFee: updated.entryFee ? parseFloat(updated.entryFee.toString()) : null,
    };
  }

  /**
   * Cancel tournament
   */
  static async cancelTournament(tournamentId: string, userId: string, userRole?: string) {
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
    });

    if (!tournament) {
      throw new Error('TOURNAMENT_NOT_FOUND');
    }

    // Only creator or TO can cancel
    const canManage = await this.canManageTournament(tournamentId, userId);
    if (!canManage) {
      throw new Error('UNAUTHORIZED');
    }

    // Cannot cancel if completed
    if (tournament.status === TournamentStatus.COMPLETED) {
      throw new Error('TOURNAMENT_ALREADY_COMPLETED');
    }

    // Only ADMIN can cancel ongoing tournaments
    if (tournament.status === TournamentStatus.ONGOING && userRole !== 'ADMIN') {
      throw new Error('ONLY_ADMIN_CAN_CANCEL_ONGOING');
    }

    const updated = await prisma.tournament.update({
      where: { id: tournamentId },
      data: { status: TournamentStatus.CANCELLED },
      include: {
        creator: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
      },
    });

    return {
      ...updated,
      entryFee: updated.entryFee ? parseFloat(updated.entryFee.toString()) : null,
    };
  }

  /**
   * Get tournament participants (for admin panel)
   */
  static async getParticipants(tournamentId: string, userId: string) {
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
      include: {
        staff: {
          where: { userId },
        },
      },
    });

    if (!tournament) {
      throw new Error('TOURNAMENT_NOT_FOUND');
    }

    // Check permissions (creator, staff member, or LH ADMIN)
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });

    // Check if user is a staff member
    const userStaffEntry = tournament.staff[0];

    const canView =
      user?.role === UserRole.ADMIN ||
      tournament.creatorId === userId ||
      !!userStaffEntry;

    if (!canView) {
      throw new Error('UNAUTHORIZED');
    }

    // Check if user can see tournament decks and colors
    // Visible if: staff judge (HEAD_JUDGE or JUDGE), or publicDecklists/publicColors is enabled
    const isStaffJudge = userStaffEntry &&
      (userStaffEntry.roles.includes(TournamentRole.HEAD_JUDGE) || userStaffEntry.roles.includes(TournamentRole.JUDGE));

    const canViewDecks = !!isStaffJudge || tournament.publicDecklists;
    const visibility = { canViewDecks, canViewColors: canViewDecks || tournament.publicColors };

    const participants = await prisma.tournamentParticipant.findMany({
      where: { tournamentId },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
            email: true,
          },
        },
        // Deck details are stripped below if the user cannot view decks
        tournamentDeck: {
          select: {
            id: true,
            name: true,
            format: true,
            colors: true,
            isValid: true,
          },
        },
      },
      orderBy: [
        { role: 'asc' },
        { status: 'asc' }, // APPROVED first, then PENDING, then WAITLISTED
        { approvalOrder: 'asc' }, // Within same status, sort by approval order
        { createdAt: 'asc' }, // Fallback to registration time
      ],
    });

    // hasDeck lets organizers track deck registration without seeing the deck itself
    return participants.map(participant => ({
      ...sanitizeParticipantDeck(participant, visibility),
      hasDeck: !!participant.tournamentDeckId,
    }));
  }

  /**
   * Approve participant
   */
  static async approveParticipant(tournamentId: string, participantId: string, userId: string, overwriteStreamUrl?: boolean) {
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
    });

    if (!tournament) {
      throw new Error('TOURNAMENT_NOT_FOUND');
    }

    // Check permissions
    const canManage = await this.canManageTournament(tournamentId, userId);
    if (!canManage) {
      throw new Error('UNAUTHORIZED');
    }

    const participant = await prisma.tournamentParticipant.findUnique({
      where: { id: participantId },
    });

    if (!participant || participant.tournamentId !== tournamentId) {
      throw new Error('PARTICIPANT_NOT_FOUND');
    }

    if (participant.status !== ParticipantStatus.PENDING && participant.status !== ParticipantStatus.WAITLISTED) {
      throw new Error('PARTICIPANT_NOT_PENDING');
    }

    // If player, check capacity and calculate approval order
    let approvalOrder: number | undefined;
    if (participant.role === ParticipantRole.PLAYER) {
      const approvedPlayerCount = await this.getApprovedPlayerCount(tournamentId);
      if (approvedPlayerCount >= tournament.maxPlayers) {
        throw new Error('TOURNAMENT_FULL');
      }

      // Calculate approval order (max approvalOrder + 1)
      const maxOrderParticipant = await prisma.tournamentParticipant.findFirst({
        where: {
          tournamentId,
          role: ParticipantRole.PLAYER,
          status: ParticipantStatus.APPROVED,
          approvalOrder: { not: null },
        },
        orderBy: { approvalOrder: 'desc' },
      });

      approvalOrder = (maxOrderParticipant?.approvalOrder ?? 0) + 1;
    }

    // If streamer and overwriteStreamUrl is true, update tournament streamUrl
    if (participant.role === ParticipantRole.STREAMER && overwriteStreamUrl && participant.streamUrl) {
      await prisma.tournament.update({
        where: { id: tournamentId },
        data: { streamUrl: participant.streamUrl },
      });
    }

    const updated = await prisma.tournamentParticipant.update({
      where: { id: participantId },
      data: {
        status: ParticipantStatus.APPROVED,
        approvalOrder,
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
      },
    });

    return updated;
  }

  /**
   * Reject participant
   */
  static async rejectParticipant(tournamentId: string, participantId: string, userId: string) {
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
    });

    if (!tournament) {
      throw new Error('TOURNAMENT_NOT_FOUND');
    }

    // Check permissions
    const canManage = await this.canManageTournament(tournamentId, userId);
    if (!canManage) {
      throw new Error('UNAUTHORIZED');
    }

    const participant = await prisma.tournamentParticipant.findUnique({
      where: { id: participantId },
    });

    if (!participant || participant.tournamentId !== tournamentId) {
      throw new Error('PARTICIPANT_NOT_FOUND');
    }

    if (participant.status !== ParticipantStatus.PENDING && participant.status !== ParticipantStatus.WAITLISTED) {
      throw new Error('PARTICIPANT_NOT_PENDING');
    }

    const updated = await prisma.tournamentParticipant.update({
      where: { id: participantId },
      data: { status: ParticipantStatus.REJECTED },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
      },
    });

    return updated;
  }

  /**
   * Waitlist an approved participant (only for PUBLISHED tournaments)
   */
  static async waitlistParticipant(tournamentId: string, participantId: string, userId: string) {
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
    });

    if (!tournament) {
      throw new Error('TOURNAMENT_NOT_FOUND');
    }

    // Only allow waitlisting in PUBLISHED status
    if (tournament.status !== TournamentStatus.PUBLISHED) {
      throw new Error('TOURNAMENT_NOT_PUBLISHED');
    }

    // Check permissions
    const canManage = await this.canManageTournament(tournamentId, userId);
    if (!canManage) {
      throw new Error('UNAUTHORIZED');
    }

    const participant = await prisma.tournamentParticipant.findUnique({
      where: { id: participantId },
    });

    if (!participant || participant.tournamentId !== tournamentId) {
      throw new Error('PARTICIPANT_NOT_FOUND');
    }

    if (participant.role !== ParticipantRole.PLAYER) {
      throw new Error('ONLY_PLAYERS_CAN_BE_WAITLISTED');
    }

    if (participant.status !== ParticipantStatus.APPROVED) {
      throw new Error('PARTICIPANT_NOT_APPROVED');
    }

    const updated = await prisma.tournamentParticipant.update({
      where: { id: participantId },
      data: {
        status: ParticipantStatus.WAITLISTED,
        approvalOrder: null, // Reset approval order
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
      },
    });

    return updated;
  }

  /**
   * Remove participant
   */
  static async removeParticipant(tournamentId: string, participantId: string, userId: string) {
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
    });

    if (!tournament) {
      throw new Error('TOURNAMENT_NOT_FOUND');
    }

    // Check permissions
    const canManage = await this.canManageTournament(tournamentId, userId);
    if (!canManage) {
      throw new Error('UNAUTHORIZED');
    }

    const participant = await prisma.tournamentParticipant.findUnique({
      where: { id: participantId },
    });

    if (!participant || participant.tournamentId !== tournamentId) {
      throw new Error('PARTICIPANT_NOT_FOUND');
    }

    await prisma.tournamentParticipant.delete({
      where: { id: participantId },
    });
  }

  /**
   * Les rondes non publiées ne sont accessibles qu'au créateur, au staff et aux admins LorcaHub
   */
  private static async canAccessUnpublishedRounds(tournamentId: string, userId?: string): Promise<boolean> {
    if (!userId) return false;

    const [tournament, user] = await Promise.all([
      prisma.tournament.findUnique({
        where: { id: tournamentId },
        select: { creatorId: true, staff: { where: { userId } } },
      }),
      prisma.user.findUnique({ where: { id: userId }, select: { role: true } }),
    ]);

    if (!tournament) return false;
    return user?.role === UserRole.ADMIN || tournament.creatorId === userId || tournament.staff.length > 0;
  }

  /**
   * Récupère les rondes d'un tournoi.
   * Hors organisation, les rondes non publiées sont exclues, sauf la suite d'un bracket
   * d'élimination déjà commencé (affichée aux joueurs).
   */
  static async getRounds(tournamentId: string, userId?: string) {
    const canAccessUnpublished = await this.canAccessUnpublishedRounds(tournamentId, userId);
    const allRounds = await prisma.tournamentRound.findMany({
      where: { tournamentId },
      orderBy: { roundNumber: 'asc' },
      include: {
        matches: {
          include: {
            round: {
              select: {
                id: true,
                roundNumber: true,
                roundType: true,
                eliminationRound: true,
                isPublished: true,
                startedAt: true,
                publishedAt: true,
              },
            },
          },
          orderBy: { tableNumber: 'asc' },
        },
      },
    });

    const bracketStarted = allRounds.some(r => r.roundType === 'ELIMINATION' && r.isPublished);
    const rounds = canAccessUnpublished
      ? allRounds
      : allRounds.filter(r => r.isPublished || (r.roundType === 'ELIMINATION' && bracketStarted));

    // Collect all participantIds from matches
    // Note: player1Id/player2Id/winnerId are now participantIds
    const participantIds = new Set<string>();
    for (const round of rounds) {
      for (const match of round.matches) {
        if (match.player1Id) participantIds.add(match.player1Id);
        if (match.player2Id) participantIds.add(match.player2Id);
        if (match.winnerId) participantIds.add(match.winnerId);
      }
    }

    // Fetch participants with user info
    const participants = await prisma.tournamentParticipant.findMany({
      where: { id: { in: Array.from(participantIds) } },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
      },
    });

    const participantMap = new Map(participants.map(p => [p.id, p]));

    // Helper to get player info from participantId
    const getPlayerInfo = (participantId: string | null) => {
      if (!participantId) return null;
      const participant = participantMap.get(participantId);
      if (!participant) return null;

      if (participant.isManual) {
        return {
          id: participant.id,
          username: participant.pseudo,
          discordUsername: null,
          avatar: null,
          isManual: true,
        };
      }

      return participant.user ? {
        id: participant.user.id,
        username: participant.user.username,
        discordUsername: participant.user.discordUsername,
        avatar: participant.user.avatar,
        participantId: participant.id,
      } : null;
    };

    // Transform rounds to include player info in matches
    return rounds.map(round => ({
      ...round,
      matches: round.matches.map(match => ({
        ...match,
        player1: getPlayerInfo(match.player1Id),
        player2: getPlayerInfo(match.player2Id),
        winner: getPlayerInfo(match.winnerId),
      })),
    }));
  }

  /**
   * Récupère une ronde spécifique avec tous ses matchs
   */
  static async getRoundWithMatches(tournamentId: string, roundId: string, userId?: string) {
    const round = await prisma.tournamentRound.findFirst({
      where: { id: roundId, tournamentId },
      include: {
        tournament: true,
        matches: {
          include: {
            reportedBy: {
              select: {
                id: true,
                username: true,
                discordUsername: true,
                avatar: true,
              },
            },
          },
          orderBy: { tableNumber: 'asc' },
        },
      },
    });

    if (!round) return null;
    if (!round.isPublished && !(await this.canAccessUnpublishedRounds(tournamentId, userId))) return null;

    // Collect all participantIds from matches
    // Note: player1Id/player2Id/winnerId are now participantIds
    const participantIds = new Set<string>();
    for (const match of round.matches) {
      if (match.player1Id) participantIds.add(match.player1Id);
      if (match.player2Id) participantIds.add(match.player2Id);
      if (match.winnerId) participantIds.add(match.winnerId);
    }

    // Fetch participants with user info
    const participants = await prisma.tournamentParticipant.findMany({
      where: { id: { in: Array.from(participantIds) } },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
      },
    });

    const participantMap = new Map(participants.map(p => [p.id, p]));

    // Helper to get player info from participantId
    const getPlayerInfo = (participantId: string | null) => {
      if (!participantId) return null;
      const participant = participantMap.get(participantId);
      if (!participant) return null;

      if (participant.isManual) {
        return {
          id: participant.id,
          username: participant.pseudo,
          discordUsername: null,
          avatar: null,
          isManual: true,
        };
      }

      return participant.user ? {
        id: participant.user.id,
        username: participant.user.username,
        discordUsername: participant.user.discordUsername,
        avatar: participant.user.avatar,
        participantId: participant.id,
      } : null;
    };

    // Transform round to include player info in matches
    return {
      ...round,
      matches: round.matches.map(match => ({
        ...match,
        player1: getPlayerInfo(match.player1Id),
        player2: getPlayerInfo(match.player2Id),
        winner: getPlayerInfo(match.winnerId),
      })),
    };
  }

  /**
   * Récupère tous les matchs d'un tournoi, optionnellement filtrés par ronde
   * Si l'utilisateur n'a pas les permissions d'administration, ne retourne que les matchs des rondes publiées
   */
  static async getMatches(tournamentId: string, roundId?: string, userId?: string) {
    const canAccessUnpublishedRounds = await this.canAccessUnpublishedRounds(tournamentId, userId);

    // Get user's participantId for this tournament (to check their own matches)
    let userParticipantId: string | undefined;
    if (userId) {
      const userParticipant = await prisma.tournamentParticipant.findFirst({
        where: { tournamentId, userId },
        select: { id: true },
      });
      userParticipantId = userParticipant?.id;
    }

    // If user cannot access unpublished rounds, filter by isPublished: true
    // EXCEPT for matches where the user is a participant (player1 or player2)
    // Note: player1Id/player2Id are now participantIds
    const matches = await prisma.tournamentMatch.findMany({
      where: {
        tournamentId,
        ...(roundId && { roundId }),
        ...(!canAccessUnpublishedRounds && {
          OR: [
            {
              round: {
                isPublished: true,
              },
            },
            // Allow users to see their own matches even in unpublished rounds
            ...(userParticipantId ? [
              { player1Id: userParticipantId },
              { player2Id: userParticipantId },
            ] : []),
          ],
        }),
      },
      include: {
        round: true,
        reportedBy: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
      },
      orderBy: [{ round: { roundNumber: 'asc' } }, { tableNumber: 'asc' }],
    });

    // Get all unique participantIds from matches
    const participantIds = new Set<string>();
    for (const match of matches) {
      if (match.player1Id) participantIds.add(match.player1Id);
      if (match.player2Id) participantIds.add(match.player2Id);
      if (match.winnerId) participantIds.add(match.winnerId);
    }

    // Fetch participants with user info
    const participants = await prisma.tournamentParticipant.findMany({
      where: { id: { in: Array.from(participantIds) } },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
      },
    });

    // Create a map for quick lookup
    const participantMap = new Map(participants.map(p => [p.id, p]));

    // Helper to get player info from participantId
    const getPlayerInfo = (participantId: string | null) => {
      if (!participantId) return null;
      const participant = participantMap.get(participantId);
      if (!participant) return null;

      if (participant.isManual) {
        return {
          id: participant.id,
          username: participant.pseudo,
          discordUsername: null,
          avatar: null,
          isManual: true,
        };
      }

      return participant.user ? {
        id: participant.user.id,
        username: participant.user.username,
        discordUsername: participant.user.discordUsername,
        avatar: participant.user.avatar,
        participantId: participant.id,
      } : null;
    };

    // Transform matches to include player info
    const matchesWithPlayers = matches.map(match => ({
      ...match,
      player1: getPlayerInfo(match.player1Id),
      player2: getPlayerInfo(match.player2Id),
      winner: getPlayerInfo(match.winnerId),
    }));

    return matchesWithPlayers;
  }

  static async updateBroadcastMessage(tournamentId: string, broadcastMessage: string | null): Promise<void> {
    await prisma.tournament.update({
      where: { id: tournamentId },
      data: { broadcastMessage },
    });

    // Emit socket event
    TournamentSocketService.emitBroadcastUpdated(tournamentId, broadcastMessage);
  }

  static async getBroadcastMessage(tournamentId: string): Promise<string | null> {
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
      select: { broadcastMessage: true },
    });

    return tournament?.broadcastMessage || null;
  }

  /**
   * Check if tournament is currently in check-in period
   * If checkInEndMinutes is 0, check-in remains open as long as tournament status is PUBLISHED
   */
  static isCheckInPeriod(tournament: {
    startDate: Date;
    checkInEnabled: boolean;
    checkInStartMinutes: number;
    checkInEndMinutes: number;
    status?: TournamentStatus;
  }): boolean {
    if (!tournament.checkInEnabled) {
      return false;
    }

    const now = new Date();
    const startDate = new Date(tournament.startDate);
    const checkInStart = new Date(startDate.getTime() - tournament.checkInStartMinutes * 60 * 1000);

    // Check if we've passed the start time
    if (now < checkInStart) {
      return false;
    }

    // If checkInEndMinutes is 0, check-in remains open as long as tournament is PUBLISHED
    if (tournament.checkInEndMinutes === 0) {
      // If status is provided, use it; otherwise fall back to time-based check
      if (tournament.status !== undefined) {
        return tournament.status === TournamentStatus.PUBLISHED;
      }
      // Fallback: check if we haven't passed the start date
      return now <= startDate;
    }

    // Normal case: check against the end time
    const checkInEnd = new Date(startDate.getTime() - tournament.checkInEndMinutes * 60 * 1000);
    return now <= checkInEnd;
  }

  /**
   * Get check-in period information for a tournament
   */
  static getCheckInInfo(tournament: {
    startDate: Date;
    checkInEnabled: boolean;
    checkInStartMinutes: number;
    checkInEndMinutes: number;
  }): {
    enabled: boolean;
    isOpen: boolean;
    startTime: Date;
    endTime: Date;
  } {
    const startDate = new Date(tournament.startDate);
    const checkInStart = new Date(startDate.getTime() - tournament.checkInStartMinutes * 60 * 1000);
    const checkInEnd = new Date(startDate.getTime() - tournament.checkInEndMinutes * 60 * 1000);

    return {
      enabled: tournament.checkInEnabled,
      isOpen: this.isCheckInPeriod(tournament),
      startTime: checkInStart,
      endTime: checkInEnd,
    };
  }

  /**
   * Player check-in for tournament
   */
  static async checkIn(tournamentId: string, userId: string, deckId?: string) {
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
    });

    if (!tournament) {
      throw new Error('TOURNAMENT_NOT_FOUND');
    }

    // Tournament must be published
    if (tournament.status !== TournamentStatus.PUBLISHED) {
      throw new Error('TOURNAMENT_NOT_PUBLISHED');
    }

    // Check-in must be enabled
    if (!tournament.checkInEnabled) {
      throw new Error('CHECKIN_NOT_ENABLED');
    }

    // Must be in check-in period
    if (!this.isCheckInPeriod(tournament)) {
      throw new Error('CHECKIN_NOT_OPEN');
    }

    // Find participant
    const participant = await prisma.tournamentParticipant.findFirst({
      where: {
        tournamentId,
        userId,
        role: ParticipantRole.PLAYER,
        status: {
          in: [ParticipantStatus.APPROVED, ParticipantStatus.PENDING],
        },
      },
    });

    if (!participant) {
      throw new Error('NOT_REGISTERED');
    }

    // Already checked in
    if (participant.checkedIn) {
      throw new Error('ALREADY_CHECKED_IN');
    }

    // Variable to store tournament deck reference
    let tournamentDeckId: string | undefined = participant.tournamentDeckId || undefined;

    // If deck is required and not already registered, process deck
    if (tournament.requireDeckRegistration && !participant.tournamentDeckId) {
      if (!deckId) {
        throw new Error('DECK_REQUIRED');
      }

      // Verify deck exists and belongs to user
      const deck = await prisma.deck.findUnique({
        where: { id: deckId },
        include: {
          deckCards: {
            include: {
              card: true,
            },
          },
        },
      });

      if (!deck) {
        throw new Error('DECK_NOT_FOUND');
      }

      if (deck.userId !== userId) {
        throw new Error('DECK_NOT_FOUND');
      }

      // A list is not a playable deck
      if (deck.kind === 'LIST') {
        throw new Error('INVALID_DECK');
      }

      // Verify deck format is compatible with tournament format
      // UNRESTRICTED tournaments: any deck, no validation
      if (tournament.format !== TournamentFormat.UNRESTRICTED) {
        if (tournament.format === TournamentFormat.CORE && deck.format !== TournamentFormat.CORE) {
          throw new Error('DECK_FORMAT_MISMATCH');
        }
        if (tournament.format === TournamentFormat.INFINITY &&
            deck.format !== TournamentFormat.CORE &&
            deck.format !== TournamentFormat.INFINITY) {
          throw new Error('DECK_FORMAT_MISMATCH');
        }

        // Verify deck is valid
        if (!deck.isValid) {
          throw new Error('INVALID_DECK');
        }
      }

      // Create a snapshot of the deck for the tournament (exclude sideboard cards)
      const mainDeckCards = deck.deckCards.filter((dc) => !dc.isSideboard);
      const tournamentDeck = await prisma.tournamentDeck.create({
        data: {
          name: deck.name,
          format: deck.format,
          colors: deck.colors,
          isValid: deck.isValid,
          originalDeckId: deck.id,
          cards: {
            create: mainDeckCards.map((deckCard) => ({
              cardId: deckCard.cardId,
              quantity: deckCard.quantity,
            })),
          },
        },
      });

      tournamentDeckId = tournamentDeck.id;
    }

    // Update participant with check-in status and deck
    const updatedParticipant = await prisma.tournamentParticipant.update({
      where: { id: participant.id },
      data: {
        checkedIn: true,
        checkedInAt: new Date(),
        tournamentDeckId,
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
        tournamentDeck: {
          select: {
            id: true,
            name: true,
            format: true,
            colors: true,
            isValid: true,
          },
        },
      },
    });

    return updatedParticipant;
  }

  /**
   * Admin manual check-in for participant (only if deck not required)
   */
  static async adminCheckIn(tournamentId: string, participantId: string, adminId: string) {
    // Verify admin has permission
    const canManage = await this.canManageTournament(tournamentId, adminId);
    if (!canManage) {
      throw new Error('FORBIDDEN');
    }

    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
    });

    if (!tournament) {
      throw new Error('TOURNAMENT_NOT_FOUND');
    }

    // Tournament must be published
    if (tournament.status !== TournamentStatus.PUBLISHED) {
      throw new Error('TOURNAMENT_NOT_PUBLISHED');
    }

    // Find participant
    const participant = await prisma.tournamentParticipant.findFirst({
      where: {
        id: participantId,
        tournamentId,
        role: ParticipantRole.PLAYER,
        status: {
          in: [ParticipantStatus.APPROVED, ParticipantStatus.PENDING],
        },
      },
    });

    if (!participant) {
      throw new Error('PARTICIPANT_NOT_FOUND');
    }

    // Cannot manually check-in if deck is required but participant has no deck
    if (tournament.requireDeckRegistration && !participant.tournamentDeckId) {
      throw new Error('DECK_REQUIRED');
    }

    // Cannot manually check-in if colors are required but participant has no colors
    if (tournament.requireColors && !tournament.requireDeckRegistration && (!participant.colors || participant.colors.length === 0)) {
      throw new Error('COLORS_REQUIRED');
    }

    // Already checked in
    if (participant.checkedIn) {
      throw new Error('ALREADY_CHECKED_IN');
    }

    // Update participant with check-in status
    const updatedParticipant = await prisma.tournamentParticipant.update({
      where: { id: participant.id },
      data: {
        checkedIn: true,
        checkedInAt: new Date(),
        checkedInById: adminId,
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
      },
    });

    return updatedParticipant;
  }

  /**
   * Admin cancel check-in for participant
   */
  static async cancelCheckIn(tournamentId: string, participantId: string, adminId: string) {
    // Verify admin has permission
    const canManage = await this.canManageTournament(tournamentId, adminId);
    if (!canManage) {
      throw new Error('FORBIDDEN');
    }

    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
    });

    if (!tournament) {
      throw new Error('TOURNAMENT_NOT_FOUND');
    }

    // Tournament must be published
    if (tournament.status !== TournamentStatus.PUBLISHED) {
      throw new Error('TOURNAMENT_NOT_PUBLISHED');
    }

    // Find participant
    const participant = await prisma.tournamentParticipant.findFirst({
      where: {
        id: participantId,
        tournamentId,
        role: ParticipantRole.PLAYER,
        status: ParticipantStatus.APPROVED,
      },
    });

    if (!participant) {
      throw new Error('PARTICIPANT_NOT_FOUND');
    }

    // Must be checked in
    if (!participant.checkedIn) {
      throw new Error('NOT_CHECKED_IN');
    }

    // Update participant to remove check-in status
    const updatedParticipant = await prisma.tournamentParticipant.update({
      where: { id: participant.id },
      data: {
        checkedIn: false,
        checkedInAt: null,
        checkedInById: null,
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
      },
    });

    return updatedParticipant;
  }

  /**
   * Player update deck until tournament starts (only for tournaments with deck required)
   * Can be used before or during check-in period, as long as tournament hasn't started
   * If newDeckId is null/undefined, it removes the deck from the participant (only allowed before check-in)
   */
  static async updateCheckInDeck(tournamentId: string, userId: string, newDeckId: string | null | undefined) {
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
    });

    if (!tournament) {
      throw new Error('TOURNAMENT_NOT_FOUND');
    }

    // Tournament must be published (not started yet)
    if (tournament.status !== TournamentStatus.PUBLISHED) {
      throw new Error('TOURNAMENT_NOT_PUBLISHED');
    }

    // Must require deck registration
    if (!tournament.requireDeckRegistration) {
      throw new Error('DECK_NOT_REQUIRED');
    }

    // Find participant (must be approved player)
    const participant = await prisma.tournamentParticipant.findFirst({
      where: {
        tournamentId,
        userId,
        role: ParticipantRole.PLAYER,
        status: ParticipantStatus.APPROVED,
      },
    });

    if (!participant) {
      throw new Error('NOT_REGISTERED');
    }

    // If newDeckId is null/undefined, remove the deck (only allowed if check-in is enabled AND not checked in AND not in check-in period)
    if (!newDeckId) {
      // Cannot remove deck if check-in is not enabled (deck is required and cannot be removed)
      if (!tournament.checkInEnabled) {
        throw new Error('CANNOT_REMOVE_DECK_WITHOUT_CHECKIN');
      }

      // Check if participant is already checked in
      if (participant.checkedIn) {
        throw new Error('CANNOT_REMOVE_DECK_AFTER_CHECKIN');
      }

      // Check if we're in check-in period
      const now = new Date();
      const startDate = new Date(tournament.startDate);
      const checkInStartMinutes = tournament.checkInStartMinutes ?? 60;
      const checkInEndMinutes = tournament.checkInEndMinutes ?? 0;
      const checkInStart = new Date(startDate.getTime() - checkInStartMinutes * 60 * 1000);
      const checkInEnd = new Date(startDate.getTime() - checkInEndMinutes * 60 * 1000);

      if (now >= checkInStart && now <= checkInEnd) {
        throw new Error('CANNOT_REMOVE_DECK_DURING_CHECKIN');
      }

      // Delete the old tournament deck if it exists
      if (participant.tournamentDeckId) {
        await prisma.tournamentDeckCard.deleteMany({
          where: { tournamentDeckId: participant.tournamentDeckId },
        });
        await prisma.tournamentDeck.delete({
          where: { id: participant.tournamentDeckId },
        });
      }

      // Update participant to remove deck reference
      const updatedParticipant = await prisma.tournamentParticipant.update({
        where: { id: participant.id },
        data: {
          tournamentDeckId: null,
        },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              discordUsername: true,
              avatar: true,
            },
          },
          tournamentDeck: {
            select: {
              id: true,
              name: true,
              format: true,
              colors: true,
            },
          },
        },
      });

      return updatedParticipant;
    }

    // Verify the new deck exists and belongs to user (include cards for validation)
    const newDeck = await prisma.deck.findFirst({
      where: {
        id: newDeckId,
        userId,
      },
      include: {
        deckCards: {
          where: { isSideboard: false },
          include: {
            card: {
              include: {
                translations: {
                  where: { language: 'en' },
                  select: { language: true, name: true },
                },
              },
            },
          },
        },
      },
    });

    if (!newDeck) {
      throw new Error('DECK_NOT_FOUND');
    }

    // A list is not a playable deck
    if (newDeck.kind === 'LIST') {
      throw new Error('INVALID_DECK');
    }

    // Validate deck format (skip for UNRESTRICTED tournaments)
    if (tournament.format !== TournamentFormat.UNRESTRICTED) {
      if (tournament.format === TournamentFormat.CORE && newDeck.format !== 'CORE') {
        throw new Error('INVALID_DECK_FORMAT');
      }

      // Re-validate deck contents (don't trust isValid flag alone)
      if (!DeckValidator.validateDeck(newDeck)) {
        throw new Error('INVALID_DECK');
      }
    }

    // Delete the old tournament deck if it exists
    if (participant.tournamentDeckId) {
      await prisma.tournamentDeckCard.deleteMany({
        where: { tournamentDeckId: participant.tournamentDeckId },
      });
      await prisma.tournamentDeck.delete({
        where: { id: participant.tournamentDeckId },
      });
    }

    // Create new tournament deck snapshot
    // Note: deckCards already filtered to main deck only (isSideboard: false) in query
    const tournamentDeck = await prisma.tournamentDeck.create({
      data: {
        name: newDeck.name,
        format: newDeck.format,
        colors: newDeck.colors,
        isValid: true, // We just validated above
        originalDeckId: newDeckId,
        cards: {
          create: newDeck.deckCards.map(dc => ({
            cardId: dc.cardId,
            quantity: dc.quantity,
          })),
        },
      },
    });

    // Update participant with new deck reference
    const updatedParticipant = await prisma.tournamentParticipant.update({
      where: { id: participant.id },
      data: {
        tournamentDeckId: tournamentDeck.id,
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
        tournamentDeck: {
          select: {
            id: true,
            name: true,
            format: true,
            colors: true,
            isValid: true,
          },
        },
      },
    });

    return updatedParticipant;
  }

  /**
   * Update participant colors (for tournaments with requireColors enabled)
   * Colors can be updated while tournament is PUBLISHED (not started yet)
   */
  static async updateParticipantColors(tournamentId: string, userId: string, colors: string[]) {
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
    });

    if (!tournament) {
      throw new Error('TOURNAMENT_NOT_FOUND');
    }

    // Tournament must be published (not started yet)
    if (tournament.status !== TournamentStatus.PUBLISHED) {
      throw new Error('TOURNAMENT_NOT_PUBLISHED');
    }

    // Must require colors (and not deck registration)
    if (!tournament.requireColors) {
      throw new Error('COLORS_NOT_REQUIRED');
    }

    // Validate colors
    const validColors = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];
    for (const color of colors) {
      if (!validColors.includes(color)) {
        throw new Error('INVALID_COLORS');
      }
    }

    // Find participant (must be approved player)
    const participant = await prisma.tournamentParticipant.findFirst({
      where: {
        tournamentId,
        userId,
        role: ParticipantRole.PLAYER,
        status: ParticipantStatus.APPROVED,
      },
    });

    if (!participant) {
      throw new Error('NOT_REGISTERED');
    }

    // Update participant colors
    const updatedParticipant = await prisma.tournamentParticipant.update({
      where: { id: participant.id },
      data: {
        colors,
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
        tournamentDeck: {
          select: {
            id: true,
            name: true,
            format: true,
            colors: true,
            isValid: true,
          },
        },
      },
    });

    return updatedParticipant;
  }

  /**
   * Check if pseudos match existing users (by username or discordUsername)
   * Returns matches for each pseudo that has a potential user match
   */
  static async checkPseudosAgainstUsers(
    tournamentId: string,
    organizerId: string,
    pseudos: string[]
  ): Promise<{
    pseudo: string;
    matchedUser: {
      id: string;
      displayName: string;
      username: string | null;
      discordUsername: string | null;
      avatar: string | null;
    } | null;
    alreadyInTournament: boolean;
  }[]> {
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
    });

    if (!tournament) {
      throw new Error('TOURNAMENT_NOT_FOUND');
    }

    // Check permissions (creator, staff ADMIN, or LH ADMIN)
    const canManage = await this.canManageTournament(tournamentId, organizerId);
    if (!canManage) {
      throw new Error('UNAUTHORIZED');
    }

    // Get existing participants in this tournament
    const existingParticipants = await prisma.tournamentParticipant.findMany({
      where: {
        tournamentId,
        status: {
          notIn: [ParticipantStatus.WITHDRAWN, ParticipantStatus.REJECTED],
        },
      },
      select: { userId: true, pseudo: true },
    });

    const existingUserIds = new Set(
      existingParticipants.filter(p => p.userId).map(p => p.userId!)
    );
    const existingPseudos = new Set(
      existingParticipants.filter(p => p.pseudo).map(p => p.pseudo!.toLowerCase())
    );

    const results: {
      pseudo: string;
      matchedUser: {
        id: string;
        displayName: string;
        username: string | null;
        discordUsername: string | null;
        avatar: string | null;
      } | null;
      alreadyInTournament: boolean;
    }[] = [];

    for (const pseudo of pseudos) {
      const pseudoLower = pseudo.trim().toLowerCase();

      // Check if pseudo already exists as manual participant
      if (existingPseudos.has(pseudoLower)) {
        results.push({
          pseudo,
          matchedUser: null,
          alreadyInTournament: true,
        });
        continue;
      }

      // Search for user by username or discordUsername (exact match, case-insensitive)
      const matchedUser = await prisma.user.findFirst({
        where: {
          isDeleted: false,
          OR: [
            { username: { equals: pseudo.trim(), mode: 'insensitive' } },
            { discordUsername: { equals: pseudo.trim(), mode: 'insensitive' } },
          ],
        },
        select: {
          id: true,
          username: true,
          discordUsername: true,
          avatar: true,
        },
      });

      if (matchedUser) {
        const alreadyInTournament = existingUserIds.has(matchedUser.id);
        results.push({
          pseudo,
          matchedUser: {
            id: matchedUser.id,
            displayName: matchedUser.username || matchedUser.discordUsername || pseudo,
            username: matchedUser.username,
            discordUsername: matchedUser.discordUsername,
            avatar: matchedUser.avatar,
          },
          alreadyInTournament,
        });
      } else {
        results.push({
          pseudo,
          matchedUser: null,
          alreadyInTournament: false,
        });
      }
    }

    return results;
  }

  /**
   * Add manual participants (for tournaments without deck registration requirement)
   * Manual participants don't have a Discord/LorcaHub account
   * Only available for PUBLISHED tournaments with requireDeckRegistration=false
   * If userId is provided, links to existing user instead of creating manual participant
   */
  static async addManualParticipants(
    tournamentId: string,
    organizerId: string,
    participants: { pseudo: string; colors?: string[]; userId?: string }[]
  ) {
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
    });

    if (!tournament) {
      throw new Error('TOURNAMENT_NOT_FOUND');
    }

    // Check permissions (creator, staff ADMIN, or LH ADMIN)
    const canManage = await this.canManageTournament(tournamentId, organizerId);
    if (!canManage) {
      throw new Error('UNAUTHORIZED');
    }

    // Tournament must be published
    if (tournament.status !== TournamentStatus.PUBLISHED) {
      throw new Error('TOURNAMENT_NOT_PUBLISHED');
    }

    // Manual participants only allowed when deck registration is NOT required
    if (tournament.requireDeckRegistration) {
      throw new Error('MANUAL_PARTICIPANTS_NOT_ALLOWED');
    }

    // Separate participants: linked users vs manual participants
    const linkedUserParticipants = participants.filter(p => p.userId);
    const manualParticipants = participants.filter(p => !p.userId);

    // Validate manual participants (pseudo required and not empty)
    for (const participant of manualParticipants) {
      if (!participant.pseudo || participant.pseudo.trim().length === 0) {
        throw new Error('PSEUDO_REQUIRED');
      }
      if (participant.pseudo.trim().length > 50) {
        throw new Error('PSEUDO_TOO_LONG');
      }
    }

    // Check for duplicate pseudos in manual participants
    const manualPseudos = manualParticipants.map(p => p.pseudo.trim().toLowerCase());
    const uniqueManualPseudos = new Set(manualPseudos);
    if (uniqueManualPseudos.size !== manualPseudos.length) {
      throw new Error('DUPLICATE_PSEUDO_IN_REQUEST');
    }

    // Check for duplicate userIds in linked participants
    const linkedUserIds = linkedUserParticipants.map(p => p.userId!);
    const uniqueUserIds = new Set(linkedUserIds);
    if (uniqueUserIds.size !== linkedUserIds.length) {
      throw new Error('DUPLICATE_USER_IN_REQUEST');
    }

    // Get existing participants in this tournament
    const existingParticipants = await prisma.tournamentParticipant.findMany({
      where: {
        tournamentId,
        status: {
          notIn: [ParticipantStatus.WITHDRAWN, ParticipantStatus.REJECTED],
        },
      },
      select: { userId: true, pseudo: true, isManual: true },
    });

    const existingUserIds = new Set(
      existingParticipants.filter(p => p.userId).map(p => p.userId!)
    );
    const existingPseudos = new Set(
      existingParticipants.filter(p => p.pseudo && p.isManual).map(p => p.pseudo!.toLowerCase())
    );

    // Check for existing linked users
    for (const userId of linkedUserIds) {
      if (existingUserIds.has(userId)) {
        throw new Error('USER_ALREADY_IN_TOURNAMENT');
      }
    }

    // Check for existing manual participants with same pseudo
    for (const pseudo of manualPseudos) {
      if (existingPseudos.has(pseudo)) {
        throw new Error('PSEUDO_ALREADY_EXISTS');
      }
    }

    // Check tournament capacity
    const approvedPlayerCount = await this.getApprovedPlayerCount(tournamentId);
    const spotsRemaining = tournament.maxPlayers - approvedPlayerCount;

    if (participants.length > spotsRemaining) {
      throw new Error('TOURNAMENT_FULL');
    }

    // Validate colors if required
    if (tournament.requireColors) {
      const validColors = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];
      for (const participant of participants) {
        if (!participant.colors || participant.colors.length === 0) {
          throw new Error('COLORS_REQUIRED');
        }
        for (const color of participant.colors) {
          if (!validColors.includes(color)) {
            throw new Error('INVALID_COLORS');
          }
        }
      }
    }

    // Calculate approval order (max approvalOrder + 1)
    const maxOrderParticipant = await prisma.tournamentParticipant.findFirst({
      where: {
        tournamentId,
        role: ParticipantRole.PLAYER,
        status: ParticipantStatus.APPROVED,
        approvalOrder: { not: null },
      },
      orderBy: { approvalOrder: 'desc' },
    });

    let nextApprovalOrder = (maxOrderParticipant?.approvalOrder ?? 0) + 1;

    // Create all participants in a transaction
    const createdParticipants = await prisma.$transaction(
      participants.map((participant, index) =>
        prisma.tournamentParticipant.create({
          data: {
            tournamentId,
            userId: participant.userId || null,
            role: ParticipantRole.PLAYER,
            status: ParticipantStatus.APPROVED, // Auto-approved
            isManual: !participant.userId, // Manual only if no userId
            pseudo: participant.userId ? null : participant.pseudo.trim(), // Pseudo only for manual
            colors: participant.colors || [],
            approvalOrder: nextApprovalOrder + index,
            checkedIn: true, // Auto-checked-in
            checkedInAt: new Date(),
            checkedInById: organizerId,
          },
        })
      )
    );

    // Create standings for all participants (so they appear in rankings)
    await prisma.$transaction(
      createdParticipants.map(participant =>
        prisma.tournamentStanding.upsert({
          where: { participantId: participant.id },
          create: {
            tournamentId,
            participantId: participant.id,
          },
          update: {},
        })
      )
    );

    return createdParticipants;
  }

  static async updateStaffNotes(tournamentId: string, participantId: string, userId: string, staffNotes: string | null) {
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
      include: {
        staff: {
          where: { userId },
        },
      },
    });

    if (!tournament) {
      throw new Error('TOURNAMENT_NOT_FOUND');
    }

    // Check permissions (creator, staff member, or LH ADMIN)
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });

    const userStaffEntry = tournament.staff[0];

    const canEdit =
      user?.role === UserRole.ADMIN ||
      tournament.creatorId === userId ||
      !!userStaffEntry;

    if (!canEdit) {
      throw new Error('UNAUTHORIZED');
    }

    // Check participant exists and belongs to tournament
    const participant = await prisma.tournamentParticipant.findFirst({
      where: { id: participantId, tournamentId },
    });

    if (!participant) {
      throw new Error('PARTICIPANT_NOT_FOUND');
    }

    // Update staffNotes (trim, null if empty)
    const trimmed = staffNotes?.trim() || null;

    return prisma.tournamentParticipant.update({
      where: { id: participantId },
      data: { staffNotes: trimmed },
    });
  }
}
