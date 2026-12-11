import { prisma } from '../../config/database';
import { TeamApplicationStatus, TeamMemberRole } from '@prisma/client';
import { sanitizeTeamDescription } from '../../utils/sanitizeHtml';
import { UploadService } from '../upload/UploadService';

interface CreateTeamData {
  name: string;
  tag: string; // 4 characters max
  shortDescription?: string;
  description?: string;
  location?: string;
  locationLat?: number;
  locationLng?: number;
  countryCode?: string; // ISO 3166-1 alpha-2 country code (e.g., "FR")
  isRecruiting?: boolean;
  isPrivate?: boolean;
}

interface UpdateTeamData {
  name?: string;
  tag?: string;
  shortDescription?: string;
  description?: string;
  location?: string;
  locationLat?: number;
  locationLng?: number;
  countryCode?: string; // ISO 3166-1 alpha-2 country code (e.g., "FR")
  isRecruiting?: boolean;
  isPrivate?: boolean;
}

interface TeamsFilters {
  query?: string; // Search in name
  isRecruiting?: boolean;
  location?: string;
  // Bounding box filter (viewport from Google Places)
  neLat?: number; // Northeast latitude
  neLng?: number; // Northeast longitude
  swLat?: number; // Southwest latitude
  swLng?: number; // Southwest longitude
  sortBy?: 'default' | 'createdAt' | 'members';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
  userId?: string; // Authenticated user ID (to include their private team)
}

export class TeamService {
  // Role hierarchy - higher number = higher permission level
  private static readonly ROLE_HIERARCHY: Record<TeamMemberRole, number> = {
    [TeamMemberRole.MEMBER]: 0,
    [TeamMemberRole.RECRUITER]: 1,
    [TeamMemberRole.MODERATOR]: 2,
    [TeamMemberRole.ADMINISTRATOR]: 3,
    [TeamMemberRole.CREATOR]: 4,
  };

  /**
   * Get user's role in a team
   */
  private static async getMemberRole(teamId: string, userId: string): Promise<TeamMemberRole | null> {
    const member = await prisma.teamMember.findUnique({
      where: {
        teamId_userId: { teamId, userId },
      },
      select: { role: true },
    });
    return member?.role ?? null;
  }

  /**
   * Check if user's role is at least the minimum required role
   */
  private static hasMinimumRole(userRole: TeamMemberRole | null, minimumRole: TeamMemberRole): boolean {
    if (!userRole) return false;
    return this.ROLE_HIERARCHY[userRole] >= this.ROLE_HIERARCHY[minimumRole];
  }

  /**
   * Check if user can manage another member (for role assignment/removal)
   * User can only manage members with strictly lower role
   */
  private static canManageMemberRole(actorRole: TeamMemberRole, targetRole: TeamMemberRole): boolean {
    return this.ROLE_HIERARCHY[actorRole] > this.ROLE_HIERARCHY[targetRole];
  }

  /**
   * Permission check: Can manage applications (RECRUITER+)
   */
  static async canManageApplications(teamId: string, userId: string): Promise<boolean> {
    const role = await this.getMemberRole(teamId, userId);
    return this.hasMinimumRole(role, TeamMemberRole.RECRUITER);
  }

  /**
   * Permission check: Can manage invites (RECRUITER+)
   */
  static async canManageInvites(teamId: string, userId: string): Promise<boolean> {
    return this.canManageApplications(teamId, userId); // Same permission level
  }

  /**
   * Permission check: Can remove a specific member (MODERATOR+ and higher role than target)
   */
  static async canRemoveMember(teamId: string, userId: string, targetMemberId: string): Promise<boolean> {
    const [actorRole, targetMember] = await Promise.all([
      this.getMemberRole(teamId, userId),
      prisma.teamMember.findUnique({
        where: { id: targetMemberId },
        select: { role: true, teamId: true },
      }),
    ]);

    if (!actorRole || !targetMember || targetMember.teamId !== teamId) return false;
    if (!this.hasMinimumRole(actorRole, TeamMemberRole.MODERATOR)) return false;
    return this.canManageMemberRole(actorRole, targetMember.role);
  }

  /**
   * Permission check: Can edit team info (MODERATOR+)
   */
  static async canEditTeamInfo(teamId: string, userId: string): Promise<boolean> {
    const role = await this.getMemberRole(teamId, userId);
    return this.hasMinimumRole(role, TeamMemberRole.MODERATOR);
  }

  /**
   * Permission check: Can manage team deck folders (MODERATOR+)
   */
  static async canManageDeckFolders(teamId: string, userId: string): Promise<boolean> {
    const role = await this.getMemberRole(teamId, userId);
    return this.hasMinimumRole(role, TeamMemberRole.MODERATOR);
  }

  /**
   * Permission check: Can assign/remove roles (ADMINISTRATOR+)
   */
  static async canManageRoles(teamId: string, userId: string): Promise<boolean> {
    const role = await this.getMemberRole(teamId, userId);
    return this.hasMinimumRole(role, TeamMemberRole.ADMINISTRATOR);
  }

  /**
   * Permission check: Can delete team (CREATOR only)
   */
  static async canDeleteTeam(teamId: string, userId: string): Promise<boolean> {
    const team = await prisma.team.findUnique({
      where: { id: teamId },
      select: { creatorId: true },
    });
    return team?.creatorId === userId;
  }

  /**
   * Check if user has already created a team
   */
  static async userHasCreatedTeam(userId: string): Promise<boolean> {
    const team = await prisma.team.findUnique({
      where: { creatorId: userId },
    });
    return team !== null;
  }

  /**
   * Get the next available tag number for a given tag
   */
  private static async getNextTagNumber(tag: string): Promise<number> {
    const existingTeams = await prisma.team.findMany({
      where: { tag: tag.toUpperCase() },
      orderBy: { tagNumber: 'desc' },
      take: 1,
    });

    if (existingTeams.length === 0) {
      return 1;
    }

    return existingTeams[0].tagNumber + 1;
  }

  /**
   * Create a new team
   */
  static async createTeam(userId: string, data: CreateTeamData) {
    // Check if user already created a team
    const hasTeam = await this.userHasCreatedTeam(userId);
    if (hasTeam) {
      throw new Error('USER_ALREADY_HAS_TEAM');
    }

    // Validate tag length (max 4 characters)
    if (data.tag.length > 4) {
      throw new Error('TAG_TOO_LONG');
    }

    // Get next tag number
    const tagNumber = await this.getNextTagNumber(data.tag);

    // Create team and add creator as member
    const team = await prisma.team.create({
      data: {
        name: data.name,
        tag: data.tag.toUpperCase(),
        tagNumber,
        shortDescription: data.shortDescription,
        description: data.description ? sanitizeTeamDescription(data.description) : undefined,
        location: data.location,
        locationLat: data.locationLat,
        locationLng: data.locationLng,
        countryCode: data.countryCode,
        isRecruiting: data.isRecruiting ?? true,
        isPrivate: data.isPrivate ?? false,
        creatorId: userId,
        members: {
          create: {
            userId,
            role: TeamMemberRole.CREATOR,
          },
        },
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
        members: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                discordUsername: true,
                avatar: true,
                isPublicCollection: true,
                isPublicWishlist: true,
                isPublicForTrade: true,
              },
            },
          },
        },
        _count: {
          select: {
            members: true,
            applications: {
              where: { status: TeamApplicationStatus.PENDING },
            },
          },
        },
      },
    });

    return team;
  }

  /**
   * Get team by ID
   */
  static async getTeamById(teamId: string, userId?: string) {
    const team = await prisma.team.findUnique({
      where: { id: teamId },
      include: {
        creator: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                discordUsername: true,
                avatar: true,
                isPublicCollection: true,
                isPublicWishlist: true,
                isPublicForTrade: true,
              },
            },
          },
          orderBy: {
            joinedAt: 'asc', // Oldest to newest
          },
        },
        applications: userId ? {
          where: {
            userId,
            status: TeamApplicationStatus.PENDING,
          },
          include: {
            answers: {
              include: {
                question: true,
              },
            },
          },
        } : false,
        _count: {
          select: {
            members: true,
            applications: {
              where: { status: TeamApplicationStatus.PENDING },
            },
          },
        },
      },
    });

    return team;
  }

  /**
   * Get teams list with filters
   */
  static async getTeams(filters: TeamsFilters) {
    const where: any = {};
    const andConditions: any[] = [];

    // Exclude private teams from public list, but include the user's own private team
    if (filters.userId) {
      const userMemberships = await prisma.teamMember.findMany({
        where: { userId: filters.userId },
        select: { teamId: true },
      });
      const userTeamIds = userMemberships.map(m => m.teamId);

      if (userTeamIds.length > 0) {
        andConditions.push({
          OR: [
            { isPrivate: false },
            { id: { in: userTeamIds } },
          ],
        });
      } else {
        where.isPrivate = false;
      }
    } else {
      where.isPrivate = false;
    }

    // Search by name
    if (filters.query) {
      andConditions.push({
        OR: [
          {
            name: {
              contains: filters.query,
              mode: 'insensitive',
            },
          },
          {
            tag: {
              contains: filters.query,
              mode: 'insensitive',
            },
          },
        ],
      });
    }

    if (andConditions.length > 0) {
      where.AND = andConditions;
    }

    // Filter by recruiting status
    if (filters.isRecruiting !== undefined) {
      where.isRecruiting = filters.isRecruiting;
    }

    // Filter by location (simple text search) - only if not using geo filter
    const useGeoFilter =
      filters.neLat !== undefined &&
      filters.neLng !== undefined &&
      filters.swLat !== undefined &&
      filters.swLng !== undefined;

    if (filters.location && !useGeoFilter) {
      where.location = {
        contains: filters.location,
        mode: 'insensitive',
      };
    }

    // Geographic bounding box filter
    if (useGeoFilter) {
      // Filter teams within the bounding box using Prisma
      where.locationLat = {
        not: null,
        gte: filters.swLat,
        lte: filters.neLat,
      };
      where.locationLng = {
        not: null,
        gte: filters.swLng,
        lte: filters.neLng,
      };
    }

    // Build orderBy clause based on sortBy parameter
    const sortOrder = filters.sortOrder || 'desc';
    let orderBy: any[];

    switch (filters.sortBy) {
      case 'createdAt':
        orderBy = [{ createdAt: sortOrder as 'asc' | 'desc' }];
        break;
      case 'members':
        orderBy = [{ members: { _count: sortOrder as 'asc' | 'desc' } }];
        break;
      default:
        // Default sorting: recruiting first, then by member count, then by activity
        orderBy = [
          { isRecruiting: 'desc' as const },
          { members: { _count: 'desc' as const } },
          { updatedAt: 'desc' as const },
        ];
    }

    // Standard query without geo filter
    const [teams, total] = await Promise.all([
      prisma.team.findMany({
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
              members: true,
            },
          },
        },
        orderBy,
        take: filters.limit || 20,
        skip: filters.offset || 0,
      }),
      prisma.team.count({ where }),
    ]);

    return {
      teams,
      total,
      limit: filters.limit || 20,
      offset: filters.offset || 0,
    };
  }

  /**
   * Update team (creator only)
   */
  static async updateTeam(teamId: string, userId: string, data: UpdateTeamData) {
    // Check if user can edit team info (MODERATOR+)
    const canEdit = await this.canEditTeamInfo(teamId, userId);
    if (!canEdit) {
      // Check if team exists to return proper error
      const teamExists = await prisma.team.findUnique({
        where: { id: teamId },
        select: { id: true },
      });
      if (!teamExists) {
        throw new Error('TEAM_NOT_FOUND');
      }
      throw new Error('UNAUTHORIZED');
    }

    const team = await prisma.team.findUnique({
      where: { id: teamId },
    });

    if (!team) {
      throw new Error('TEAM_NOT_FOUND');
    }

    // Validate tag length if provided
    if (data.tag && data.tag.length > 4) {
      throw new Error('TAG_TOO_LONG');
    }

    // Prepare update data
    const updateData: any = { ...data };

    // Sanitize description if provided
    if (data.description !== undefined) {
      updateData.description = data.description ? sanitizeTeamDescription(data.description) : null;
    }

    // Handle shortDescription
    if (data.shortDescription !== undefined) {
      updateData.shortDescription = data.shortDescription || null;
    }

    // If tag is being changed, get the next tag number
    if (data.tag && data.tag.toUpperCase() !== team.tag) {
      updateData.tag = data.tag.toUpperCase();
      updateData.tagNumber = await this.getNextTagNumber(data.tag);
    }

    const updatedTeam = await prisma.team.update({
      where: { id: teamId },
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
        members: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                discordUsername: true,
                avatar: true,
                isPublicCollection: true,
                isPublicWishlist: true,
                isPublicForTrade: true,
              },
            },
          },
        },
        _count: {
          select: {
            members: true,
            applications: {
              where: { status: TeamApplicationStatus.PENDING },
            },
          },
        },
      },
    });

    return updatedTeam;
  }

  /**
   * Delete team (creator only)
   */
  static async deleteTeam(teamId: string, userId: string) {
    // Check if user is the creator
    const team = await prisma.team.findUnique({
      where: { id: teamId },
    });

    if (!team) {
      throw new Error('TEAM_NOT_FOUND');
    }

    if (team.creatorId !== userId) {
      throw new Error('UNAUTHORIZED');
    }

    await prisma.team.delete({
      where: { id: teamId },
    });

    return { success: true };
  }

  /**
   * Apply to join a team
   */
  static async applyToTeam(
    teamId: string,
    userId: string,
    message?: string,
    answers?: Array<{ questionId: string; answer: string }>
  ) {
    // Check if team exists and is recruiting
    const team = await prisma.team.findUnique({
      where: { id: teamId },
    });

    if (!team) {
      throw new Error('TEAM_NOT_FOUND');
    }

    if (!team.isRecruiting) {
      throw new Error('TEAM_NOT_RECRUITING');
    }

    // Get team questions to validate required ones
    const questions = await prisma.teamApplicationQuestion.findMany({
      where: { teamId },
    });

    // Validate required questions have answers
    const requiredQuestions = questions.filter(q => q.isRequired);
    for (const required of requiredQuestions) {
      const answer = answers?.find(a => a.questionId === required.id);
      if (!answer || !answer.answer.trim()) {
        throw new Error('MISSING_REQUIRED_ANSWER');
      }
    }

    // Validate all provided answers reference valid questions
    if (answers) {
      const questionIds = new Set(questions.map(q => q.id));
      for (const answer of answers) {
        if (!questionIds.has(answer.questionId)) {
          throw new Error('INVALID_QUESTION_ID');
        }
      }
    }

    // Check if user is already a member
    const existingMember = await prisma.teamMember.findUnique({
      where: {
        teamId_userId: {
          teamId,
          userId,
        },
      },
    });

    if (existingMember) {
      throw new Error('ALREADY_MEMBER');
    }

    // Check if user is already a member of any team (one team per user)
    const existingMembership = await prisma.teamMember.findFirst({
      where: { userId },
    });

    if (existingMembership) {
      throw new Error('ALREADY_MEMBER_OF_TEAM');
    }

    // Check for existing application
    const existingApp = await prisma.teamApplication.findUnique({
      where: {
        teamId_userId: {
          teamId,
          userId,
        },
      },
    });

    // Check 24h cooldown for rejected applications
    if (existingApp?.status === TeamApplicationStatus.REJECTED && existingApp.rejectedAt) {
      const cooldownEnd = new Date(existingApp.rejectedAt.getTime() + 24 * 60 * 60 * 1000);
      if (new Date() < cooldownEnd) {
        throw new Error('APPLICATION_COOLDOWN');
      }
    }

    // Create or update application with answers in a transaction
    const application = await prisma.$transaction(async (tx) => {
      // Upsert the application
      const app = await tx.teamApplication.upsert({
        where: {
          teamId_userId: {
            teamId,
            userId,
          },
        },
        create: {
          teamId,
          userId,
          message,
          status: TeamApplicationStatus.PENDING,
        },
        update: {
          message,
          status: TeamApplicationStatus.PENDING,
          rejectedAt: null,
        },
      });

      // Delete existing answers if re-applying
      if (existingApp) {
        await tx.teamApplicationAnswer.deleteMany({
          where: { applicationId: app.id },
        });
      }

      // Create new answers
      if (answers && answers.length > 0) {
        await tx.teamApplicationAnswer.createMany({
          data: answers.map(a => ({
            applicationId: app.id,
            questionId: a.questionId,
            answer: a.answer,
          })),
        });
      }

      // Return application with user and answers
      return tx.teamApplication.findUnique({
        where: { id: app.id },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              discordUsername: true,
              avatar: true,
            },
          },
          answers: {
            include: {
              question: true,
            },
          },
        },
      });
    });

    return application;
  }

  /**
   * Get pending applications for a team (RECRUITER+)
   */
  static async getTeamApplications(teamId: string, userId: string) {
    // Check if user can manage applications (RECRUITER+)
    const canManage = await this.canManageApplications(teamId, userId);
    if (!canManage) {
      const teamExists = await prisma.team.findUnique({
        where: { id: teamId },
        select: { id: true },
      });
      if (!teamExists) {
        throw new Error('TEAM_NOT_FOUND');
      }
      throw new Error('UNAUTHORIZED');
    }

    const applications = await prisma.teamApplication.findMany({
      where: {
        teamId,
        status: TeamApplicationStatus.PENDING,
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
        answers: {
          include: {
            question: true,
          },
          orderBy: {
            question: {
              order: 'asc',
            },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return applications;
  }

  /**
   * Accept team application (RECRUITER+)
   */
  static async acceptApplication(teamId: string, applicationId: string, userId: string) {
    // Check if user can manage applications (RECRUITER+)
    const canManage = await this.canManageApplications(teamId, userId);
    if (!canManage) {
      const teamExists = await prisma.team.findUnique({
        where: { id: teamId },
        select: { id: true },
      });
      if (!teamExists) {
        throw new Error('TEAM_NOT_FOUND');
      }
      throw new Error('UNAUTHORIZED');
    }

    // Get application
    const application = await prisma.teamApplication.findUnique({
      where: { id: applicationId },
    });

    if (!application || application.teamId !== teamId) {
      throw new Error('APPLICATION_NOT_FOUND');
    }

    if (application.status !== TeamApplicationStatus.PENDING) {
      throw new Error('APPLICATION_NOT_PENDING');
    }

    // Check if applicant is already a member of any team (one team per user)
    const existingMembership = await prisma.teamMember.findFirst({
      where: { userId: application.userId },
    });

    if (existingMembership) {
      throw new Error('ALREADY_MEMBER_OF_TEAM');
    }

    // Accept application and add member in transaction
    const [updatedApp, newMember] = await prisma.$transaction([
      prisma.teamApplication.update({
        where: { id: applicationId },
        data: { status: TeamApplicationStatus.ACCEPTED },
      }),
      prisma.teamMember.create({
        data: {
          teamId,
          userId: application.userId,
          role: TeamMemberRole.MEMBER,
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
      }),
    ]);

    return { application: updatedApp, member: newMember };
  }

  /**
   * Reject team application (RECRUITER+)
   */
  static async rejectApplication(teamId: string, applicationId: string, userId: string) {
    // Check if user can manage applications (RECRUITER+)
    const canManage = await this.canManageApplications(teamId, userId);
    if (!canManage) {
      const teamExists = await prisma.team.findUnique({
        where: { id: teamId },
        select: { id: true },
      });
      if (!teamExists) {
        throw new Error('TEAM_NOT_FOUND');
      }
      throw new Error('UNAUTHORIZED');
    }

    // Get application
    const application = await prisma.teamApplication.findUnique({
      where: { id: applicationId },
    });

    if (!application || application.teamId !== teamId) {
      throw new Error('APPLICATION_NOT_FOUND');
    }

    if (application.status !== TeamApplicationStatus.PENDING) {
      throw new Error('APPLICATION_NOT_PENDING');
    }

    // Reject application with timestamp for cooldown
    const updatedApp = await prisma.teamApplication.update({
      where: { id: applicationId },
      data: {
        status: TeamApplicationStatus.REJECTED,
        rejectedAt: new Date(),
      },
    });

    return updatedApp;
  }

  /**
   * Remove member from team (MODERATOR+, must have higher role than target)
   */
  static async removeMember(teamId: string, memberId: string, userId: string) {
    // Get member first to check if it exists
    const member = await prisma.teamMember.findUnique({
      where: { id: memberId },
    });

    if (!member || member.teamId !== teamId) {
      // Check if team exists to return proper error
      const teamExists = await prisma.team.findUnique({
        where: { id: teamId },
        select: { id: true },
      });
      if (!teamExists) {
        throw new Error('TEAM_NOT_FOUND');
      }
      throw new Error('MEMBER_NOT_FOUND');
    }

    // Cannot remove creator
    if (member.role === TeamMemberRole.CREATOR) {
      throw new Error('CANNOT_REMOVE_CREATOR');
    }

    // Check if user can remove this specific member (MODERATOR+ and higher role than target)
    const canRemove = await this.canRemoveMember(teamId, userId, memberId);
    if (!canRemove) {
      throw new Error('UNAUTHORIZED');
    }

    // Check if user has other teams
    const otherTeams = await prisma.teamMember.findMany({
      where: {
        userId: member.userId,
        teamId: { not: teamId },
      },
    });

    // If no other teams, revoke deck sharing
    await prisma.$transaction(async (tx) => {
      await tx.teamMember.delete({
        where: { id: memberId },
      });

      // The member's decks leave this team's folders
      await tx.deckFolderItem.deleteMany({
        where: { deck: { userId: member.userId }, folder: { teamId } },
      });

      if (otherTeams.length === 0) {
        await tx.deck.updateMany({
          where: {
            userId: member.userId,
            sharedWithTeam: true,
          },
          data: {
            sharedWithTeam: false,
          },
        });
      }
    });

    return { success: true };
  }

  /**
   * Leave team (regular members only, not creator)
   */
  static async leaveTeam(teamId: string, userId: string) {
    // Get member
    const member = await prisma.teamMember.findUnique({
      where: {
        teamId_userId: {
          teamId,
          userId,
        },
      },
    });

    if (!member) {
      throw new Error('NOT_A_MEMBER');
    }

    // Creator cannot leave, must delete team instead
    if (member.role === TeamMemberRole.CREATOR) {
      throw new Error('CREATOR_CANNOT_LEAVE');
    }

    // Check 24h cooldown
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { leftTeamAt: true },
    });

    if (user?.leftTeamAt) {
      const cooldownEnd = new Date(user.leftTeamAt.getTime() + 24 * 60 * 60 * 1000);
      if (new Date() < cooldownEnd) {
        throw new Error('LEAVE_COOLDOWN');
      }
    }

    // Check if user has other teams
    const otherTeams = await prisma.teamMember.findMany({
      where: {
        userId,
        teamId: { not: teamId },
      },
    });

    // Remove member, update leftTeamAt, and revoke deck sharing if no other teams
    await prisma.$transaction(async (tx) => {
      await tx.teamMember.delete({
        where: { id: member.id },
      });

      // The member's decks leave this team's folders
      await tx.deckFolderItem.deleteMany({
        where: { deck: { userId }, folder: { teamId } },
      });

      await tx.user.update({
        where: { id: userId },
        data: { leftTeamAt: new Date() },
      });

      if (otherTeams.length === 0) {
        await tx.deck.updateMany({
          where: {
            userId,
            sharedWithTeam: true,
          },
          data: {
            sharedWithTeam: false,
          },
        });
      }
    });

    return { success: true };
  }

  /**
   * Get existing invite for a team (RECRUITER+)
   */
  static async getTeamInvite(teamId: string, userId: string) {
    // Check if user can manage invites (RECRUITER+)
    const canManage = await this.canManageInvites(teamId, userId);
    if (!canManage) {
      const teamExists = await prisma.team.findUnique({
        where: { id: teamId },
        select: { id: true },
      });
      if (!teamExists) {
        throw new Error('TEAM_NOT_FOUND');
      }
      throw new Error('UNAUTHORIZED');
    }

    // Get the invite
    const invite = await prisma.teamInvite.findFirst({
      where: { teamId },
    });

    return invite;
  }

  /**
   * Create invite link (RECRUITER+)
   * @param expiresAt - Date for expiration, null for no expiration, undefined for default (7 days)
   */
  static async createInvite(teamId: string, userId: string, expiresAt?: Date | null) {
    // Check if user can manage invites (RECRUITER+)
    const canManage = await this.canManageInvites(teamId, userId);
    if (!canManage) {
      const teamExists = await prisma.team.findUnique({
        where: { id: teamId },
        select: { id: true },
      });
      if (!teamExists) {
        throw new Error('TEAM_NOT_FOUND');
      }
      throw new Error('UNAUTHORIZED');
    }

    // Delete all existing invites for this team before creating a new one
    await prisma.teamInvite.deleteMany({
      where: { teamId },
    });

    // expiresAt: null = no expiration, undefined = default 7 days, Date = specific date
    const finalExpiresAt = expiresAt === null ? null : (expiresAt || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));

    const invite = await prisma.teamInvite.create({
      data: {
        teamId,
        creatorId: userId,
        expiresAt: finalExpiresAt,
      },
    });

    return invite;
  }

  /**
   * Update invite expiration date (RECRUITER+)
   * @param expiresAt - Date for expiration, null for no expiration
   */
  static async updateInvite(teamId: string, userId: string, expiresAt: Date | null) {
    // Check if user can manage invites (RECRUITER+)
    const canManage = await this.canManageInvites(teamId, userId);
    if (!canManage) {
      const teamExists = await prisma.team.findUnique({
        where: { id: teamId },
        select: { id: true },
      });
      if (!teamExists) {
        throw new Error('TEAM_NOT_FOUND');
      }
      throw new Error('UNAUTHORIZED');
    }

    // Find existing invite
    const existingInvite = await prisma.teamInvite.findFirst({
      where: { teamId },
    });

    if (!existingInvite) {
      throw new Error('INVITE_NOT_FOUND');
    }

    // Update the expiration date
    const invite = await prisma.teamInvite.update({
      where: { id: existingInvite.id },
      data: { expiresAt },
    });

    return invite;
  }

  /**
   * Join team via invite code
   */
  static async joinViaInvite(inviteCode: string, userId: string) {
    // Get invite
    const invite = await prisma.teamInvite.findUnique({
      where: { code: inviteCode },
      include: {
        team: true,
      },
    });

    if (!invite) {
      throw new Error('INVITE_NOT_FOUND');
    }

    // Check expiration
    if (invite.expiresAt && new Date() > invite.expiresAt) {
      throw new Error('INVITE_EXPIRED');
    }

    // Check if user is already a member of this team
    const existingMember = await prisma.teamMember.findUnique({
      where: {
        teamId_userId: {
          teamId: invite.teamId,
          userId,
        },
      },
    });

    if (existingMember) {
      throw new Error('ALREADY_MEMBER');
    }

    // Check if user is already a member of any other team (one team per user)
    const existingMembership = await prisma.teamMember.findFirst({
      where: { userId },
    });

    if (existingMembership) {
      throw new Error('ALREADY_MEMBER_OF_TEAM');
    }

    // Add member (keep the invite valid for other users)
    const member = await prisma.teamMember.create({
      data: {
        teamId: invite.teamId,
        userId,
        role: TeamMemberRole.MEMBER,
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
        team: true,
      },
    });

    return member;
  }

  /**
   * Get invite information (without joining)
   */
  static async getInviteInfo(inviteCode: string, userId?: string) {
    // Get invite
    const invite = await prisma.teamInvite.findUnique({
      where: { code: inviteCode },
      include: {
        team: {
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
                members: true,
              },
            },
          },
        },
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

    if (!invite) {
      throw new Error('INVITE_NOT_FOUND');
    }

    // Check expiration
    if (invite.expiresAt && new Date() > invite.expiresAt) {
      throw new Error('INVITE_EXPIRED');
    }

    // Check if user is already a member
    let isAlreadyMember = false;
    if (userId) {
      const existingMember = await prisma.teamMember.findUnique({
        where: {
          teamId_userId: {
            teamId: invite.teamId,
            userId,
          },
        },
      });
      isAlreadyMember = !!existingMember;
    }

    return {
      team: invite.team,
      inviteCreator: invite.creator,
      isAlreadyMember,
    };
  }

  /**
   * Get user's teams (both created and member of)
   */
  static async getUserTeams(userId: string) {
    const [createdTeam, memberTeams] = await Promise.all([
      prisma.team.findUnique({
        where: { creatorId: userId },
        include: {
          _count: {
            select: {
              members: true,
            },
          },
        },
      }),
      prisma.teamMember.findMany({
        where: {
          userId,
          role: { not: TeamMemberRole.CREATOR }, // All memberships except creator (already fetched above)
        },
        include: {
          team: {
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
                  members: true,
                },
              },
            },
          },
        },
      }),
    ]);

    // myRole: the user's role in each team (used for role-based UI, e.g. team deck folders)
    return {
      createdTeam: createdTeam ? { ...createdTeam, myRole: TeamMemberRole.CREATOR } : null,
      memberTeams: memberTeams.map(m => ({ ...m.team, myRole: m.role })),
    };
  }

  /**
   * Get user's primary team tag (from created team, or null)
   */
  static async getUserPrimaryTeamTag(userId: string): Promise<string | null> {
    const team = await prisma.team.findUnique({
      where: { creatorId: userId },
      select: {
        tag: true,
        tagNumber: true,
      },
    });

    if (!team) {
      return null;
    }

    return team.tagNumber === 1 ? team.tag : `${team.tag}#${team.tagNumber}`;
  }

  /**
   * Upload team logo (MODERATOR+)
   */
  static async uploadLogo(teamId: string, userId: string, file: Express.Multer.File) {
    // Check if user can edit team info (MODERATOR+)
    const canEdit = await this.canEditTeamInfo(teamId, userId);
    if (!canEdit) {
      const teamExists = await prisma.team.findUnique({
        where: { id: teamId },
        select: { id: true },
      });
      if (!teamExists) {
        throw new Error('Team not found');
      }
      throw new Error('UNAUTHORIZED');
    }

    // Get team for logo URL
    const team = await prisma.team.findUnique({
      where: { id: teamId },
    });

    if (!team) {
      throw new Error('Team not found');
    }

    // Process and save logo
    const logoUrl = await UploadService.processTeamLogo(file);

    // Delete old logo if exists
    if (team.logoUrl) {
      await UploadService.deleteTeamLogo(team.logoUrl);
    }

    // Update team with new logo URL
    const updatedTeam = await prisma.team.update({
      where: { id: teamId },
      data: { logoUrl },
      include: {
        creator: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
          },
        },
        _count: {
          select: {
            members: true,
          },
        },
      },
    });

    return updatedTeam;
  }

  /**
   * Delete team logo (MODERATOR+)
   */
  static async deleteLogo(teamId: string, userId: string) {
    // Check if user can edit team info (MODERATOR+)
    const canEdit = await this.canEditTeamInfo(teamId, userId);
    if (!canEdit) {
      const teamExists = await prisma.team.findUnique({
        where: { id: teamId },
        select: { id: true },
      });
      if (!teamExists) {
        throw new Error('Team not found');
      }
      throw new Error('UNAUTHORIZED');
    }

    // Get team for logo URL
    const team = await prisma.team.findUnique({
      where: { id: teamId },
    });

    if (!team) {
      throw new Error('Team not found');
    }

    if (!team.logoUrl) {
      throw new Error('Team has no logo');
    }

    // Delete logo file
    await UploadService.deleteTeamLogo(team.logoUrl);

    // Update team to remove logo URL
    const updatedTeam = await prisma.team.update({
      where: { id: teamId },
      data: { logoUrl: null },
      include: {
        creator: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
          },
        },
        _count: {
          select: {
            members: true,
          },
        },
      },
    });

    return updatedTeam;
  }

  /**
   * Assign role to team member (ADMINISTRATOR+)
   * Admins cannot assign ADMINISTRATOR role to others
   * Only CREATOR can assign ADMINISTRATOR
   */
  static async assignMemberRole(
    teamId: string,
    memberId: string,
    newRole: TeamMemberRole,
    actorUserId: string
  ) {
    // Cannot assign CREATOR role
    if (newRole === TeamMemberRole.CREATOR) {
      throw new Error('CANNOT_ASSIGN_CREATOR_ROLE');
    }

    const [actor, targetMember, team] = await Promise.all([
      prisma.teamMember.findUnique({
        where: { teamId_userId: { teamId, userId: actorUserId } },
        select: { role: true },
      }),
      prisma.teamMember.findUnique({
        where: { id: memberId },
        select: { role: true, userId: true, teamId: true },
      }),
      prisma.team.findUnique({
        where: { id: teamId },
        select: { creatorId: true },
      }),
    ]);

    if (!team) throw new Error('TEAM_NOT_FOUND');
    if (!actor) throw new Error('NOT_A_MEMBER');
    if (!targetMember || targetMember.teamId !== teamId) throw new Error('MEMBER_NOT_FOUND');

    // Cannot modify creator's role
    if (targetMember.role === TeamMemberRole.CREATOR) {
      throw new Error('CANNOT_MODIFY_CREATOR_ROLE');
    }

    // Only CREATOR can assign ADMINISTRATOR role
    if (newRole === TeamMemberRole.ADMINISTRATOR && team.creatorId !== actorUserId) {
      throw new Error('ONLY_CREATOR_CAN_ASSIGN_ADMIN');
    }

    // Actor must be ADMINISTRATOR+ to assign roles
    if (!this.hasMinimumRole(actor.role, TeamMemberRole.ADMINISTRATOR)) {
      throw new Error('UNAUTHORIZED');
    }

    // Actor must have higher role than target's current role
    if (!this.canManageMemberRole(actor.role, targetMember.role)) {
      throw new Error('CANNOT_MANAGE_EQUAL_OR_HIGHER_ROLE');
    }

    // Actor must have higher role than the new role being assigned (except CREATOR can assign anything)
    if (team.creatorId !== actorUserId && !this.canManageMemberRole(actor.role, newRole)) {
      throw new Error('CANNOT_ASSIGN_EQUAL_OR_HIGHER_ROLE');
    }

    const updatedMember = await prisma.teamMember.update({
      where: { id: memberId },
      data: { role: newRole },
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

    return updatedMember;
  }

  /**
   * Transfer team ownership to another member
   * Only the current CREATOR can transfer ownership
   * The new owner must be an existing team member
   * The old creator becomes ADMINISTRATOR
   */
  static async transferOwnership(teamId: string, newOwnerUserId: string, actorUserId: string) {
    // Get team and verify actor is creator
    const team = await prisma.team.findUnique({
      where: { id: teamId },
      select: { id: true, creatorId: true },
    });

    if (!team) {
      throw new Error('TEAM_NOT_FOUND');
    }

    if (team.creatorId !== actorUserId) {
      throw new Error('ONLY_CREATOR_CAN_TRANSFER_OWNERSHIP');
    }

    // Cannot transfer to yourself
    if (newOwnerUserId === actorUserId) {
      throw new Error('CANNOT_TRANSFER_TO_SELF');
    }

    // Verify new owner is an existing team member
    const newOwnerMember = await prisma.teamMember.findUnique({
      where: { teamId_userId: { teamId, userId: newOwnerUserId } },
      select: { id: true, role: true },
    });

    if (!newOwnerMember) {
      throw new Error('NEW_OWNER_NOT_A_MEMBER');
    }

    // Get old creator's member record
    const oldCreatorMember = await prisma.teamMember.findUnique({
      where: { teamId_userId: { teamId, userId: actorUserId } },
      select: { id: true },
    });

    if (!oldCreatorMember) {
      throw new Error('CREATOR_MEMBER_NOT_FOUND');
    }

    // Execute transfer in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Update team creator
      await tx.team.update({
        where: { id: teamId },
        data: { creatorId: newOwnerUserId },
      });

      // Update new owner's role to CREATOR
      await tx.teamMember.update({
        where: { id: newOwnerMember.id },
        data: { role: TeamMemberRole.CREATOR },
      });

      // Update old creator's role to ADMINISTRATOR
      await tx.teamMember.update({
        where: { id: oldCreatorMember.id },
        data: { role: TeamMemberRole.ADMINISTRATOR },
      });

      // Return updated team
      return tx.team.findUnique({
        where: { id: teamId },
        include: {
          creator: {
            select: {
              id: true,
              username: true,
              discordUsername: true,
              avatar: true,
            },
          },
          members: {
            include: {
              user: {
                select: {
                  id: true,
                  username: true,
                  discordUsername: true,
                  avatar: true,
                  isPublicCollection: true,
                  isPublicWishlist: true,
                  isPublicForTrade: true,
                },
              },
            },
            orderBy: [{ role: 'desc' }, { joinedAt: 'asc' }],
          },
        },
      });
    });

    return result;
  }

  /**
   * Check if a user is a member of a team
   */
  static async isTeamMember(teamId: string, userId: string): Promise<boolean> {
    const member = await prisma.teamMember.findUnique({
      where: {
        teamId_userId: {
          teamId,
          userId,
        },
      },
    });

    return !!member;
  }

  // =====================
  // Application Questions
  // =====================

  /**
   * Get application questions for a team (public)
   */
  static async getTeamQuestions(teamId: string) {
    const team = await prisma.team.findUnique({
      where: { id: teamId },
      select: { id: true },
    });

    if (!team) {
      throw new Error('TEAM_NOT_FOUND');
    }

    const questions = await prisma.teamApplicationQuestion.findMany({
      where: { teamId },
      orderBy: { order: 'asc' },
    });

    return questions;
  }

  /**
   * Create an application question (RECRUITER+)
   */
  static async createQuestion(
    teamId: string,
    userId: string,
    data: { text: string; isRequired?: boolean }
  ) {
    // Check if user can manage applications (RECRUITER+)
    const canManage = await this.canManageApplications(teamId, userId);
    if (!canManage) {
      const teamExists = await prisma.team.findUnique({
        where: { id: teamId },
        select: { id: true },
      });
      if (!teamExists) {
        throw new Error('TEAM_NOT_FOUND');
      }
      throw new Error('UNAUTHORIZED');
    }

    // Get the next order value
    const maxOrderQuestion = await prisma.teamApplicationQuestion.findFirst({
      where: { teamId },
      orderBy: { order: 'desc' },
      select: { order: true },
    });

    const nextOrder = (maxOrderQuestion?.order ?? -1) + 1;

    const question = await prisma.teamApplicationQuestion.create({
      data: {
        teamId,
        text: data.text,
        isRequired: data.isRequired ?? false,
        order: nextOrder,
      },
    });

    return question;
  }

  /**
   * Update an application question (RECRUITER+)
   */
  static async updateQuestion(
    teamId: string,
    questionId: string,
    userId: string,
    data: { text?: string; isRequired?: boolean }
  ) {
    // Check if user can manage applications (RECRUITER+)
    const canManage = await this.canManageApplications(teamId, userId);
    if (!canManage) {
      const teamExists = await prisma.team.findUnique({
        where: { id: teamId },
        select: { id: true },
      });
      if (!teamExists) {
        throw new Error('TEAM_NOT_FOUND');
      }
      throw new Error('UNAUTHORIZED');
    }

    // Check if question exists and belongs to this team
    const question = await prisma.teamApplicationQuestion.findUnique({
      where: { id: questionId },
    });

    if (!question || question.teamId !== teamId) {
      throw new Error('QUESTION_NOT_FOUND');
    }

    const updatedQuestion = await prisma.teamApplicationQuestion.update({
      where: { id: questionId },
      data: {
        text: data.text,
        isRequired: data.isRequired,
      },
    });

    return updatedQuestion;
  }

  /**
   * Delete an application question (RECRUITER+)
   */
  static async deleteQuestion(teamId: string, questionId: string, userId: string) {
    // Check if user can manage applications (RECRUITER+)
    const canManage = await this.canManageApplications(teamId, userId);
    if (!canManage) {
      const teamExists = await prisma.team.findUnique({
        where: { id: teamId },
        select: { id: true },
      });
      if (!teamExists) {
        throw new Error('TEAM_NOT_FOUND');
      }
      throw new Error('UNAUTHORIZED');
    }

    // Check if question exists and belongs to this team
    const question = await prisma.teamApplicationQuestion.findUnique({
      where: { id: questionId },
    });

    if (!question || question.teamId !== teamId) {
      throw new Error('QUESTION_NOT_FOUND');
    }

    await prisma.teamApplicationQuestion.delete({
      where: { id: questionId },
    });

    return { success: true };
  }

  /**
   * Reorder application questions (RECRUITER+)
   */
  static async reorderQuestions(
    teamId: string,
    userId: string,
    questionOrders: Array<{ id: string; order: number }>
  ) {
    // Check if user can manage applications (RECRUITER+)
    const canManage = await this.canManageApplications(teamId, userId);
    if (!canManage) {
      const teamExists = await prisma.team.findUnique({
        where: { id: teamId },
        select: { id: true },
      });
      if (!teamExists) {
        throw new Error('TEAM_NOT_FOUND');
      }
      throw new Error('UNAUTHORIZED');
    }

    // Verify all questions belong to this team
    const questionIds = questionOrders.map(q => q.id);
    const questions = await prisma.teamApplicationQuestion.findMany({
      where: {
        id: { in: questionIds },
        teamId,
      },
    });

    if (questions.length !== questionIds.length) {
      throw new Error('INVALID_QUESTION_IDS');
    }

    // Update all orders in a transaction
    await prisma.$transaction(
      questionOrders.map(({ id, order }) =>
        prisma.teamApplicationQuestion.update({
          where: { id },
          data: { order },
        })
      )
    );

    // Return updated questions
    const updatedQuestions = await prisma.teamApplicationQuestion.findMany({
      where: { teamId },
      orderBy: { order: 'asc' },
    });

    return updatedQuestions;
  }

  /**
   * Unshare a deck from the team
   * Sets sharedWithTeam = false on the deck
   * Allowed for: MODERATOR+ OR the deck owner (if they are a team member)
   */
  static async unshareDeckFromTeam(teamId: string, deckId: string, actorUserId: string) {
    // Verify team exists
    const team = await prisma.team.findUnique({
      where: { id: teamId },
      select: { id: true },
    });

    if (!team) {
      throw new Error('TEAM_NOT_FOUND');
    }

    // Get the deck
    const deck = await prisma.deck.findUnique({
      where: { id: deckId },
      select: { id: true, userId: true, sharedWithTeam: true },
    });

    if (!deck) {
      throw new Error('DECK_NOT_FOUND');
    }

    // Check if deck owner is a team member
    const deckOwnerMember = await prisma.teamMember.findUnique({
      where: { teamId_userId: { teamId, userId: deck.userId } },
    });

    if (!deckOwnerMember) {
      throw new Error('DECK_OWNER_NOT_IN_TEAM');
    }

    // Check authorization: either deck owner OR MODERATOR+
    const isDeckOwner = deck.userId === actorUserId;
    const actorRole = await this.getMemberRole(teamId, actorUserId);
    const isModerator = this.hasMinimumRole(actorRole, TeamMemberRole.MODERATOR);

    if (!isDeckOwner && !isModerator) {
      throw new Error('UNAUTHORIZED');
    }

    // Update the deck to unshare it, and take it out of team folders
    await prisma.$transaction([
      prisma.deckFolderItem.deleteMany({
        where: { deckId, folder: { teamId: { not: null } } },
      }),
      prisma.deck.update({
        where: { id: deckId },
        data: { sharedWithTeam: false },
      }),
    ]);

    return { success: true };
  }
}
