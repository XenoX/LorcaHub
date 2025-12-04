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
  isRecruiting?: boolean;
}

interface UpdateTeamData {
  name?: string;
  tag?: string;
  shortDescription?: string;
  description?: string;
  location?: string;
  locationLat?: number;
  locationLng?: number;
  isRecruiting?: boolean;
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
  sortBy?: 'default' | 'createdAt';
  limit?: number;
  offset?: number;
}

export class TeamService {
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
        isRecruiting: data.isRecruiting ?? true,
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

    // Search by name
    if (filters.query) {
      where.OR = [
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
      ];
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
    const orderBy = filters.sortBy === 'createdAt'
      ? [{ createdAt: 'desc' as const }]
      : [
          { isRecruiting: 'desc' as const },  // Recruiting teams first
          { members: { _count: 'desc' as const } },  // Then by member count
          { updatedAt: 'desc' as const },  // Then by recent activity
        ];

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
  static async applyToTeam(teamId: string, userId: string, message?: string) {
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

    // Create or update application
    const application = await prisma.teamApplication.upsert({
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

    return application;
  }

  /**
   * Get pending applications for a team (creator only)
   */
  static async getTeamApplications(teamId: string, userId: string) {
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
      },
      orderBy: { createdAt: 'asc' },
    });

    return applications;
  }

  /**
   * Accept team application (creator only)
   */
  static async acceptApplication(teamId: string, applicationId: string, userId: string) {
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
   * Reject team application (creator only)
   */
  static async rejectApplication(teamId: string, applicationId: string, userId: string) {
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
   * Remove member from team (creator only, cannot remove creator)
   */
  static async removeMember(teamId: string, memberId: string, userId: string) {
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

    // Get member
    const member = await prisma.teamMember.findUnique({
      where: { id: memberId },
    });

    if (!member || member.teamId !== teamId) {
      throw new Error('MEMBER_NOT_FOUND');
    }

    // Cannot remove creator
    if (member.role === TeamMemberRole.CREATOR) {
      throw new Error('CANNOT_REMOVE_CREATOR');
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
   * Get existing invite for a team (creator only)
   */
  static async getTeamInvite(teamId: string, userId: string) {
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

    // Get the invite
    const invite = await prisma.teamInvite.findFirst({
      where: { teamId },
    });

    return invite;
  }

  /**
   * Create invite link (creator only)
   */
  static async createInvite(teamId: string, userId: string, expiresAt?: Date) {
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

    // Delete all existing invites for this team before creating a new one
    await prisma.teamInvite.deleteMany({
      where: { teamId },
    });

    // Set expiration to 7 days from now if not provided
    const finalExpiresAt = expiresAt || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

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

    // Check if user is already a member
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
          role: TeamMemberRole.MEMBER, // Only non-creator memberships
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

    return {
      createdTeam,
      memberTeams: memberTeams.map(m => m.team),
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
   * Upload team logo
   */
  static async uploadLogo(teamId: string, userId: string, file: Express.Multer.File) {
    // Get team and verify ownership
    const team = await prisma.team.findUnique({
      where: { id: teamId },
    });

    if (!team) {
      throw new Error('Team not found');
    }

    if (team.creatorId !== userId) {
      throw new Error('Only team creator can upload logo');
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
   * Delete team logo
   */
  static async deleteLogo(teamId: string, userId: string) {
    // Get team and verify ownership
    const team = await prisma.team.findUnique({
      where: { id: teamId },
    });

    if (!team) {
      throw new Error('Team not found');
    }

    if (team.creatorId !== userId) {
      throw new Error('Only team creator can delete logo');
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
}
