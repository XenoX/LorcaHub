"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TeamService = void 0;
const database_1 = require("../../config/database");
const client_1 = require("@prisma/client");
const sanitizeHtml_1 = require("../../utils/sanitizeHtml");
class TeamService {
    /**
     * Check if user has already created a team
     */
    static async userHasCreatedTeam(userId) {
        const team = await database_1.prisma.team.findUnique({
            where: { creatorId: userId },
        });
        return team !== null;
    }
    /**
     * Get the next available tag number for a given tag
     */
    static async getNextTagNumber(tag) {
        const existingTeams = await database_1.prisma.team.findMany({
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
    static async createTeam(userId, data) {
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
        const team = await database_1.prisma.team.create({
            data: {
                name: data.name,
                tag: data.tag.toUpperCase(),
                tagNumber,
                shortDescription: data.shortDescription,
                description: data.description ? (0, sanitizeHtml_1.sanitizeTeamDescription)(data.description) : undefined,
                location: data.location,
                locationLat: data.locationLat,
                locationLng: data.locationLng,
                isRecruiting: data.isRecruiting ?? true,
                creatorId: userId,
                members: {
                    create: {
                        userId,
                        role: client_1.TeamMemberRole.CREATOR,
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
                            where: { status: client_1.TeamApplicationStatus.PENDING },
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
    static async getTeamById(teamId, userId) {
        const team = await database_1.prisma.team.findUnique({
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
                        status: client_1.TeamApplicationStatus.PENDING,
                    },
                } : false,
                _count: {
                    select: {
                        members: true,
                        applications: {
                            where: { status: client_1.TeamApplicationStatus.PENDING },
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
    static async getTeams(filters) {
        const where = {};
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
        // Filter by location (simple text search)
        if (filters.location) {
            where.location = {
                contains: filters.location,
                mode: 'insensitive',
            };
        }
        // TODO: Implement location radius filter when needed
        // This would require a raw SQL query using PostGIS or calculating distances
        const [teams, total] = await Promise.all([
            database_1.prisma.team.findMany({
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
                orderBy: { createdAt: 'desc' },
                take: filters.limit || 20,
                skip: filters.offset || 0,
            }),
            database_1.prisma.team.count({ where }),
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
    static async updateTeam(teamId, userId, data) {
        // Check if user is the creator
        const team = await database_1.prisma.team.findUnique({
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
        const updateData = { ...data };
        // Sanitize description if provided
        if (data.description !== undefined) {
            updateData.description = data.description ? (0, sanitizeHtml_1.sanitizeTeamDescription)(data.description) : null;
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
        const updatedTeam = await database_1.prisma.team.update({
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
                            where: { status: client_1.TeamApplicationStatus.PENDING },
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
    static async deleteTeam(teamId, userId) {
        // Check if user is the creator
        const team = await database_1.prisma.team.findUnique({
            where: { id: teamId },
        });
        if (!team) {
            throw new Error('TEAM_NOT_FOUND');
        }
        if (team.creatorId !== userId) {
            throw new Error('UNAUTHORIZED');
        }
        await database_1.prisma.team.delete({
            where: { id: teamId },
        });
        return { success: true };
    }
    /**
     * Apply to join a team
     */
    static async applyToTeam(teamId, userId, message) {
        // Check if team exists and is recruiting
        const team = await database_1.prisma.team.findUnique({
            where: { id: teamId },
        });
        if (!team) {
            throw new Error('TEAM_NOT_FOUND');
        }
        if (!team.isRecruiting) {
            throw new Error('TEAM_NOT_RECRUITING');
        }
        // Check if user is already a member
        const existingMember = await database_1.prisma.teamMember.findUnique({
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
        const existingApp = await database_1.prisma.teamApplication.findUnique({
            where: {
                teamId_userId: {
                    teamId,
                    userId,
                },
            },
        });
        // Check 24h cooldown for rejected applications
        if (existingApp?.status === client_1.TeamApplicationStatus.REJECTED && existingApp.rejectedAt) {
            const cooldownEnd = new Date(existingApp.rejectedAt.getTime() + 24 * 60 * 60 * 1000);
            if (new Date() < cooldownEnd) {
                throw new Error('APPLICATION_COOLDOWN');
            }
        }
        // Create or update application
        const application = await database_1.prisma.teamApplication.upsert({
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
                status: client_1.TeamApplicationStatus.PENDING,
            },
            update: {
                message,
                status: client_1.TeamApplicationStatus.PENDING,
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
    static async getTeamApplications(teamId, userId) {
        // Check if user is the creator
        const team = await database_1.prisma.team.findUnique({
            where: { id: teamId },
        });
        if (!team) {
            throw new Error('TEAM_NOT_FOUND');
        }
        if (team.creatorId !== userId) {
            throw new Error('UNAUTHORIZED');
        }
        const applications = await database_1.prisma.teamApplication.findMany({
            where: {
                teamId,
                status: client_1.TeamApplicationStatus.PENDING,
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
    static async acceptApplication(teamId, applicationId, userId) {
        // Check if user is the creator
        const team = await database_1.prisma.team.findUnique({
            where: { id: teamId },
        });
        if (!team) {
            throw new Error('TEAM_NOT_FOUND');
        }
        if (team.creatorId !== userId) {
            throw new Error('UNAUTHORIZED');
        }
        // Get application
        const application = await database_1.prisma.teamApplication.findUnique({
            where: { id: applicationId },
        });
        if (!application || application.teamId !== teamId) {
            throw new Error('APPLICATION_NOT_FOUND');
        }
        if (application.status !== client_1.TeamApplicationStatus.PENDING) {
            throw new Error('APPLICATION_NOT_PENDING');
        }
        // Accept application and add member in transaction
        const [updatedApp, newMember] = await database_1.prisma.$transaction([
            database_1.prisma.teamApplication.update({
                where: { id: applicationId },
                data: { status: client_1.TeamApplicationStatus.ACCEPTED },
            }),
            database_1.prisma.teamMember.create({
                data: {
                    teamId,
                    userId: application.userId,
                    role: client_1.TeamMemberRole.MEMBER,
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
    static async rejectApplication(teamId, applicationId, userId) {
        // Check if user is the creator
        const team = await database_1.prisma.team.findUnique({
            where: { id: teamId },
        });
        if (!team) {
            throw new Error('TEAM_NOT_FOUND');
        }
        if (team.creatorId !== userId) {
            throw new Error('UNAUTHORIZED');
        }
        // Get application
        const application = await database_1.prisma.teamApplication.findUnique({
            where: { id: applicationId },
        });
        if (!application || application.teamId !== teamId) {
            throw new Error('APPLICATION_NOT_FOUND');
        }
        if (application.status !== client_1.TeamApplicationStatus.PENDING) {
            throw new Error('APPLICATION_NOT_PENDING');
        }
        // Reject application with timestamp for cooldown
        const updatedApp = await database_1.prisma.teamApplication.update({
            where: { id: applicationId },
            data: {
                status: client_1.TeamApplicationStatus.REJECTED,
                rejectedAt: new Date(),
            },
        });
        return updatedApp;
    }
    /**
     * Remove member from team (creator only, cannot remove creator)
     */
    static async removeMember(teamId, memberId, userId) {
        // Check if user is the creator
        const team = await database_1.prisma.team.findUnique({
            where: { id: teamId },
        });
        if (!team) {
            throw new Error('TEAM_NOT_FOUND');
        }
        if (team.creatorId !== userId) {
            throw new Error('UNAUTHORIZED');
        }
        // Get member
        const member = await database_1.prisma.teamMember.findUnique({
            where: { id: memberId },
        });
        if (!member || member.teamId !== teamId) {
            throw new Error('MEMBER_NOT_FOUND');
        }
        // Cannot remove creator
        if (member.role === client_1.TeamMemberRole.CREATOR) {
            throw new Error('CANNOT_REMOVE_CREATOR');
        }
        await database_1.prisma.teamMember.delete({
            where: { id: memberId },
        });
        return { success: true };
    }
    /**
     * Leave team (regular members only, not creator)
     */
    static async leaveTeam(teamId, userId) {
        // Get member
        const member = await database_1.prisma.teamMember.findUnique({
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
        if (member.role === client_1.TeamMemberRole.CREATOR) {
            throw new Error('CREATOR_CANNOT_LEAVE');
        }
        // Check 24h cooldown
        const user = await database_1.prisma.user.findUnique({
            where: { id: userId },
            select: { leftTeamAt: true },
        });
        if (user?.leftTeamAt) {
            const cooldownEnd = new Date(user.leftTeamAt.getTime() + 24 * 60 * 60 * 1000);
            if (new Date() < cooldownEnd) {
                throw new Error('LEAVE_COOLDOWN');
            }
        }
        // Remove member and update user's leftTeamAt
        await database_1.prisma.$transaction([
            database_1.prisma.teamMember.delete({
                where: { id: member.id },
            }),
            database_1.prisma.user.update({
                where: { id: userId },
                data: { leftTeamAt: new Date() },
            }),
        ]);
        return { success: true };
    }
    /**
     * Get existing invite for a team (creator only)
     */
    static async getTeamInvite(teamId, userId) {
        // Check if user is the creator
        const team = await database_1.prisma.team.findUnique({
            where: { id: teamId },
        });
        if (!team) {
            throw new Error('TEAM_NOT_FOUND');
        }
        if (team.creatorId !== userId) {
            throw new Error('UNAUTHORIZED');
        }
        // Get the invite
        const invite = await database_1.prisma.teamInvite.findFirst({
            where: { teamId },
        });
        return invite;
    }
    /**
     * Create invite link (creator only)
     */
    static async createInvite(teamId, userId, expiresAt) {
        // Check if user is the creator
        const team = await database_1.prisma.team.findUnique({
            where: { id: teamId },
        });
        if (!team) {
            throw new Error('TEAM_NOT_FOUND');
        }
        if (team.creatorId !== userId) {
            throw new Error('UNAUTHORIZED');
        }
        // Delete all existing invites for this team before creating a new one
        await database_1.prisma.teamInvite.deleteMany({
            where: { teamId },
        });
        // Set expiration to 7 days from now if not provided
        const finalExpiresAt = expiresAt || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        const invite = await database_1.prisma.teamInvite.create({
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
    static async joinViaInvite(inviteCode, userId) {
        // Get invite
        const invite = await database_1.prisma.teamInvite.findUnique({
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
        const existingMember = await database_1.prisma.teamMember.findUnique({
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
        // Add member and delete the invite in a transaction
        const [member] = await database_1.prisma.$transaction([
            database_1.prisma.teamMember.create({
                data: {
                    teamId: invite.teamId,
                    userId,
                    role: client_1.TeamMemberRole.MEMBER,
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
            }),
            database_1.prisma.teamInvite.delete({
                where: { code: inviteCode },
            }),
        ]);
        return member;
    }
    /**
     * Get invite information (without joining)
     */
    static async getInviteInfo(inviteCode, userId) {
        // Get invite
        const invite = await database_1.prisma.teamInvite.findUnique({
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
            const existingMember = await database_1.prisma.teamMember.findUnique({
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
    static async getUserTeams(userId) {
        const [createdTeam, memberTeams] = await Promise.all([
            database_1.prisma.team.findUnique({
                where: { creatorId: userId },
                include: {
                    _count: {
                        select: {
                            members: true,
                        },
                    },
                },
            }),
            database_1.prisma.teamMember.findMany({
                where: {
                    userId,
                    role: client_1.TeamMemberRole.MEMBER, // Only non-creator memberships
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
    static async getUserPrimaryTeamTag(userId) {
        const team = await database_1.prisma.team.findUnique({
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
}
exports.TeamService = TeamService;
//# sourceMappingURL=TeamService.js.map