import { prisma } from '../../config/database';
import { TournamentFormat, TournamentPlayType, TournamentStatus, ParticipantRole, ParticipantStatus, UserRole } from '@prisma/client';
import { sanitizeTeamDescription } from '../../utils/sanitizeHtml';
import { Decimal } from '@prisma/client/runtime/library';

interface CreateTournamentData {
  name: string;
  startDate: string;
  endDate?: string;
  playType: 'REMOTE' | 'PHYSICAL';
  location?: string;
  description?: string;
  maxPlayers: number;
  entryFee?: number;
  format: 'CORE' | 'INFINITY';
  proxiesAllowed?: boolean;
  streamUrl?: string;
  isPublic?: boolean;
  organizedBy?: string;
  timezone: string;
  imageUrl?: string | null;
  tournamentOrganizerId?: string;
  headJudgeId?: string;
  structure?: 'SWISS' | 'SINGLE_ELIMINATION' | 'HYBRID';
  numberOfRounds?: number;
  matchFormat?: 'BO1' | 'BO3' | 'BO5';
  roundDurationMinutes?: number;
  requireDeckRegistration?: boolean;
  topCutSize?: number;
  topCutMatchFormat?: 'BO1' | 'BO3' | 'BO5';
  thirdPlaceMatch?: boolean;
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
  format?: 'CORE' | 'INFINITY';
  proxiesAllowed?: boolean;
  streamUrl?: string | null;
  isPublic?: boolean;
  organizedBy?: string | null;
  timezone?: string;
  imageUrl?: string | null;
  tournamentOrganizerId?: string | null;
  headJudgeId?: string | null;
  status?: 'DRAFT' | 'PUBLISHED' | 'ONGOING' | 'COMPLETED' | 'CANCELLED';
  structure?: 'SWISS' | 'SINGLE_ELIMINATION' | 'HYBRID';
  numberOfRounds?: number | null;
  matchFormat?: 'BO1' | 'BO3' | 'BO5';
  roundDurationMinutes?: number | null;
  requireDeckRegistration?: boolean;
  topCutSize?: number | null;
  topCutMatchFormat?: 'BO1' | 'BO3' | 'BO5' | null;
  thirdPlaceMatch?: boolean;
}

interface TournamentFilters {
  query?: string;
  format?: 'CORE' | 'INFINITY';
  playType?: 'REMOTE' | 'PHYSICAL';
  status?: string;
  location?: string;
  proxiesAllowed?: boolean;
  limit?: number;
  offset?: number;
  userId?: string;
}

interface RegisterParticipantData {
  role: 'PLAYER' | 'JUDGE' | 'STREAMER';
  deckId?: string;
  streamUrl?: string;
  notes?: string;
}

export class TournamentService {
  /**
   * Check if user has permission to manage tournament (creator, TO, or ADMIN)
   */
  private static async canManageTournament(tournamentId: string, userId: string): Promise<boolean> {
    const [tournament, user] = await Promise.all([
      prisma.tournament.findUnique({
        where: { id: tournamentId },
        select: {
          creatorId: true,
          tournamentOrganizerId: true,
          headJudgeId: true,
        },
      }),
      prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      }),
    ]);

    if (!tournament) return false;

    // ADMIN users can manage any tournament
    if (user?.role === UserRole.ADMIN) return true;

    return (
      tournament.creatorId === userId ||
      tournament.tournamentOrganizerId === userId ||
      tournament.headJudgeId === userId
    );
  }

  /**
   * Check if user is creator or ADMIN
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

    // ADMIN users have creator permissions
    if (user?.role === UserRole.ADMIN) return true;

    return tournament?.creatorId === userId;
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
        // Public tournaments that are published or ongoing
        {
          isPublic: true,
          status: {
            in: [TournamentStatus.PUBLISHED, TournamentStatus.ONGOING],
          },
        },
      ],
    };

    // If user is authenticated, also show their own tournaments (regardless of status/visibility)
    // and tournaments where they are registered as a participant
    if (filters.userId) {
      where.OR.push({
        creatorId: filters.userId,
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
        tournamentOrganizer: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
        headJudge: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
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
            deck: {
              select: {
                id: true,
                name: true,
                format: true,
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
          orderBy: [
            { status: 'asc' }, // APPROVED first, then PENDING, then WAITLISTED
            { approvalOrder: 'asc' }, // Within same status, sort by approval order
            { createdAt: 'asc' }, // Fallback to registration time
          ],
        },
      },
    });

    if (!tournament) return null;

    // Check if tournament is accessible (public or user has permission)
    if (!tournament.isPublic) {
      if (!userId) return null;

      // Check if user is ADMIN
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      });

      const canAccess =
        user?.role === UserRole.ADMIN ||
        tournament.creatorId === userId ||
        tournament.tournamentOrganizerId === userId ||
        tournament.headJudgeId === userId;

      if (!canAccess) return null;
    }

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
      });
    }

    return {
      ...tournament,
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

    const tournament = await prisma.tournament.create({
      data: {
        name: data.name,
        startDate: new Date(data.startDate),
        endDate: data.endDate ? new Date(data.endDate) : null,
        playType: data.playType as TournamentPlayType,
        location: data.location,
        description: data.description ? sanitizeTeamDescription(data.description) : null,
        maxPlayers: data.maxPlayers,
        entryFee: data.entryFee ? new Decimal(data.entryFee) : null,
        format: data.format as TournamentFormat,
        proxiesAllowed: data.proxiesAllowed ?? false,
        streamUrl: data.streamUrl,
        isPublic: data.isPublic ?? true,
        status: TournamentStatus.DRAFT,
        organizedBy: data.organizedBy,
        timezone: data.timezone,
        imageUrl: data.imageUrl,
        creatorId: userId,
        tournamentOrganizerId: data.tournamentOrganizerId,
        headJudgeId: data.headJudgeId,
        structure: data.structure as any,
        numberOfRounds: data.numberOfRounds,
        matchFormat: data.matchFormat as any,
        roundDurationMinutes: data.roundDurationMinutes,
        requireDeckRegistration: data.requireDeckRegistration ?? true,
        topCutSize: data.topCutSize,
        topCutMatchFormat: data.topCutMatchFormat as any,
        thirdPlaceMatch: data.thirdPlaceMatch ?? true,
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

    // Check permissions
    const canManage = await this.canManageTournament(tournamentId, userId);
    if (!canManage) {
      throw new Error('UNAUTHORIZED');
    }

    // Cannot update if tournament already started
    if (tournament.status === TournamentStatus.ONGOING || tournament.status === TournamentStatus.COMPLETED) {
      throw new Error('TOURNAMENT_ALREADY_STARTED');
    }

    // Cannot update requireDeckRegistration if tournament is already published
    if (data.requireDeckRegistration !== undefined && tournament.status !== TournamentStatus.DRAFT) {
      throw new Error('CANNOT_UPDATE_DECK_REGISTRATION_REQUIREMENT');
    }

    // Import SingleEliminationService for validation
    const { SingleEliminationService } = await import('./SingleEliminationService');

    // Validate topCutSize if provided
    if (data.topCutSize) {
      const maxPlayers = data.maxPlayers || tournament.maxPlayers;
      const validation = SingleEliminationService.validateTopCutSize(data.topCutSize, maxPlayers);
      if (!validation.valid) {
        throw new Error(validation.error);
      }
    }

    // Validate structure and topCutSize consistency
    const newStructure = data.structure || tournament.structure;
    const newTopCutSize = data.topCutSize !== undefined ? data.topCutSize : tournament.topCutSize;
    if (newStructure === 'HYBRID' && !newTopCutSize) {
      throw new Error('Top Cut size is required for Hybrid tournaments');
    }

    const updateData: any = {};
    if (data.name) updateData.name = data.name;
    if (data.startDate) updateData.startDate = new Date(data.startDate);
    if (data.endDate !== undefined) updateData.endDate = data.endDate ? new Date(data.endDate) : null;
    if (data.playType) updateData.playType = data.playType as TournamentPlayType;
    if (data.location !== undefined) updateData.location = data.location;
    if (data.description !== undefined) updateData.description = data.description ? sanitizeTeamDescription(data.description) : null;
    if (data.maxPlayers) updateData.maxPlayers = data.maxPlayers;
    if (data.entryFee !== undefined) updateData.entryFee = data.entryFee ? new Decimal(data.entryFee) : null;
    if (data.format) updateData.format = data.format as TournamentFormat;
    if (data.proxiesAllowed !== undefined) updateData.proxiesAllowed = data.proxiesAllowed;
    if (data.streamUrl !== undefined) updateData.streamUrl = data.streamUrl;
    if (data.isPublic !== undefined) updateData.isPublic = data.isPublic;
    if (data.organizedBy !== undefined) updateData.organizedBy = data.organizedBy;
    if (data.timezone !== undefined) updateData.timezone = data.timezone;
    if (data.imageUrl !== undefined) updateData.imageUrl = data.imageUrl;
    if (data.tournamentOrganizerId !== undefined) updateData.tournamentOrganizerId = data.tournamentOrganizerId;
    if (data.headJudgeId !== undefined) updateData.headJudgeId = data.headJudgeId;
    if (data.status !== undefined) updateData.status = data.status as TournamentStatus;
    if (data.structure !== undefined) updateData.structure = data.structure as any;
    if (data.numberOfRounds !== undefined) updateData.numberOfRounds = data.numberOfRounds;
    if (data.matchFormat !== undefined) updateData.matchFormat = data.matchFormat as any;
    if (data.roundDurationMinutes !== undefined) updateData.roundDurationMinutes = data.roundDurationMinutes;
    if (data.requireDeckRegistration !== undefined) updateData.requireDeckRegistration = data.requireDeckRegistration;
    if (data.topCutSize !== undefined) updateData.topCutSize = data.topCutSize;
    if (data.topCutMatchFormat !== undefined) updateData.topCutMatchFormat = data.topCutMatchFormat as any;
    if (data.thirdPlaceMatch !== undefined) updateData.thirdPlaceMatch = data.thirdPlaceMatch;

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

      // Deck is required for players if tournament requires it
      if (tournament.requireDeckRegistration && !data.deckId) {
        throw new Error('DECK_REQUIRED');
      }

      // Process deck if provided
      if (data.deckId) {
        // Verify deck exists and belongs to user (include cards for snapshot)
        const deck = await prisma.deck.findUnique({
          where: { id: data.deckId },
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

        // Verify deck format is compatible with tournament format
        // CORE tournaments: only CORE decks
        // INFINITY tournaments: both CORE and INFINITY decks
        if (tournament.format === TournamentFormat.CORE && deck.format !== TournamentFormat.CORE) {
          throw new Error('DECK_FORMAT_MISMATCH');
        }
        if (tournament.format === TournamentFormat.INFINITY &&
            deck.format !== TournamentFormat.CORE &&
            deck.format !== TournamentFormat.INFINITY) {
          throw new Error('DECK_FORMAT_MISMATCH');
        }

        // Store original deck reference for information
        originalDeckId = deck.id;

        // Create a snapshot of the deck for the tournament
        // This ensures that modifications to the original deck won't affect the tournament
        const tournamentDeck = await prisma.tournamentDeck.create({
          data: {
            name: deck.name,
            format: deck.format,
            colors: deck.colors,
            isValid: deck.isValid,
            originalDeckId: deck.id,
            cards: {
              create: deck.deckCards.map((deckCard) => ({
                cardId: deckCard.cardId,
                quantity: deckCard.quantity,
                isSideboard: deckCard.isSideboard,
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

    if (data.role === 'JUDGE' || data.role === 'STREAMER') {
      // Judges and streamers always require approval
      status = ParticipantStatus.PENDING;
    } else if (data.role === 'PLAYER') {
      // For players, check if they should be waitlisted or pending/approved
      const approvedPlayerCount = await this.getApprovedPlayerCount(tournamentId);

      if (approvedPlayerCount >= tournament.maxPlayers) {
        // Tournament is full, player goes to waitlist
        status = ParticipantStatus.WAITLISTED;
      } else if (!tournament.entryFee || tournament.entryFee.equals(0)) {
        // No entry fee, auto-approve
        status = ParticipantStatus.APPROVED;
      } else {
        // Has entry fee, requires approval
        status = ParticipantStatus.PENDING;
      }
    } else {
      status = ParticipantStatus.PENDING;
    }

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
        deckId: originalDeckId,
        tournamentDeckId,
        streamUrl: data.streamUrl,
        notes: data.notes,
      },
      create: {
        tournamentId,
        userId,
        role: data.role as ParticipantRole,
        status,
        deckId: originalDeckId,
        tournamentDeckId,
        streamUrl: data.streamUrl,
        notes: data.notes,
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
        deck: {
          select: {
            id: true,
            name: true,
            format: true,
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

    const updated = await prisma.tournament.update({
      where: { id: tournamentId },
      data: { status: TournamentStatus.ONGOING },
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
   * Cancel tournament
   */
  static async cancelTournament(tournamentId: string, userId: string) {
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
    });

    if (!tournament) {
      throw new Error('TOURNAMENT_NOT_FOUND');
    }

    // Check permissions (creator, TO, Head Judge, approved Judge, or ADMIN)
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });

    // Check if user is an approved judge
    const userParticipation = await prisma.tournamentParticipant.findFirst({
      where: {
        tournamentId,
        userId,
        role: ParticipantRole.JUDGE,
        status: ParticipantStatus.APPROVED,
      },
    });

    const canView =
      user?.role === UserRole.ADMIN ||
      tournament.creatorId === userId ||
      tournament.tournamentOrganizerId === userId ||
      tournament.headJudgeId === userId ||
      !!userParticipation;

    if (!canView) {
      throw new Error('UNAUTHORIZED');
    }

    // Check if user can see tournament decks
    // Only approved judges and head judge can see decks
    const isApprovedJudge = userParticipation &&
      userParticipation.role === ParticipantRole.JUDGE &&
      userParticipation.status === ParticipantStatus.APPROVED;

    const isHeadJudge = tournament.headJudgeId === userId;

    const canViewDecks = isApprovedJudge || isHeadJudge;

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
        deck: {
          select: {
            id: true,
            name: true,
            format: true,
          },
        },
        tournamentDeck: canViewDecks ? {
          select: {
            id: true,
            name: true,
            format: true,
            colors: true,
            isValid: true,
          },
        } : false,
      },
      orderBy: [
        { role: 'asc' },
        { status: 'asc' }, // APPROVED first, then PENDING, then WAITLISTED
        { approvalOrder: 'asc' }, // Within same status, sort by approval order
        { createdAt: 'asc' }, // Fallback to registration time
      ],
    });

    return participants;
  }

  /**
   * Approve participant
   */
  static async approveParticipant(tournamentId: string, participantId: string, userId: string) {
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
        deck: {
          select: {
            id: true,
            name: true,
            format: true,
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
        deck: {
          select: {
            id: true,
            name: true,
            format: true,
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
   * Récupère toutes les rondes d'un tournoi
   */
  static async getRounds(tournamentId: string) {
    return await prisma.tournamentRound.findMany({
      where: { tournamentId },
      orderBy: { roundNumber: 'asc' },
      include: {
        matches: {
          include: {
            player1: {
              select: {
                id: true,
                username: true,
                discordUsername: true,
                avatar: true,
              },
            },
            player2: {
              select: {
                id: true,
                username: true,
                discordUsername: true,
                avatar: true,
              },
            },
            winner: {
              select: {
                id: true,
                username: true,
                discordUsername: true,
                avatar: true,
              },
            },
          },
        },
      },
    });
  }

  /**
   * Récupère une ronde spécifique avec tous ses matchs
   */
  static async getRoundWithMatches(roundId: string) {
    return await prisma.tournamentRound.findUnique({
      where: { id: roundId },
      include: {
        tournament: true,
        matches: {
          include: {
            player1: {
              select: {
                id: true,
                username: true,
                discordUsername: true,
                avatar: true,
              },
            },
            player2: {
              select: {
                id: true,
                username: true,
                discordUsername: true,
                avatar: true,
              },
            },
            winner: {
              select: {
                id: true,
                username: true,
                discordUsername: true,
                avatar: true,
              },
            },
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
  }

  /**
   * Récupère tous les matchs d'un tournoi, optionnellement filtrés par ronde
   */
  static async getMatches(tournamentId: string, roundId?: string) {
    return await prisma.tournamentMatch.findMany({
      where: {
        tournamentId,
        ...(roundId && { roundId }),
      },
      include: {
        round: true,
        player1: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
        player2: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
        winner: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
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
  }
}
