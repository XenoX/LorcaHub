interface CreateTeamData {
    name: string;
    tag: string;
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
    query?: string;
    isRecruiting?: boolean;
    location?: string;
    radius?: number;
    limit?: number;
    offset?: number;
}
export declare class TeamService {
    /**
     * Check if user has already created a team
     */
    static userHasCreatedTeam(userId: string): Promise<boolean>;
    /**
     * Get the next available tag number for a given tag
     */
    private static getNextTagNumber;
    /**
     * Create a new team
     */
    static createTeam(userId: string, data: CreateTeamData): Promise<{
        _count: {
            members: number;
            applications: number;
        };
        creator: {
            discordUsername: string | null;
            avatar: string | null;
            id: string;
            username: string | null;
        };
        members: ({
            user: {
                discordUsername: string | null;
                avatar: string | null;
                id: string;
                username: string | null;
            };
        } & {
            role: import(".prisma/client").$Enums.TeamMemberRole;
            id: string;
            userId: string;
            teamId: string;
            joinedAt: Date;
        })[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        description: string | null;
        tag: string;
        tagNumber: number;
        shortDescription: string | null;
        location: string | null;
        locationLat: import("@prisma/client/runtime/library").Decimal | null;
        locationLng: import("@prisma/client/runtime/library").Decimal | null;
        isRecruiting: boolean;
        creatorId: string;
    }>;
    /**
     * Get team by ID
     */
    static getTeamById(teamId: string, userId?: string): Promise<({
        _count: {
            members: number;
            applications: number;
        };
        creator: {
            discordUsername: string | null;
            avatar: string | null;
            id: string;
            username: string | null;
        };
        members: ({
            user: {
                discordUsername: string | null;
                avatar: string | null;
                id: string;
                username: string | null;
            };
        } & {
            role: import(".prisma/client").$Enums.TeamMemberRole;
            id: string;
            userId: string;
            teamId: string;
            joinedAt: Date;
        })[];
        applications: {
            message: string | null;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            userId: string;
            status: import(".prisma/client").$Enums.TeamApplicationStatus;
            teamId: string;
            rejectedAt: Date | null;
        }[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        description: string | null;
        tag: string;
        tagNumber: number;
        shortDescription: string | null;
        location: string | null;
        locationLat: import("@prisma/client/runtime/library").Decimal | null;
        locationLng: import("@prisma/client/runtime/library").Decimal | null;
        isRecruiting: boolean;
        creatorId: string;
    }) | null>;
    /**
     * Get teams list with filters
     */
    static getTeams(filters: TeamsFilters): Promise<{
        teams: ({
            _count: {
                members: number;
            };
            creator: {
                discordUsername: string | null;
                avatar: string | null;
                id: string;
                username: string | null;
            };
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            description: string | null;
            tag: string;
            tagNumber: number;
            shortDescription: string | null;
            location: string | null;
            locationLat: import("@prisma/client/runtime/library").Decimal | null;
            locationLng: import("@prisma/client/runtime/library").Decimal | null;
            isRecruiting: boolean;
            creatorId: string;
        })[];
        total: number;
        limit: number;
        offset: number;
    }>;
    /**
     * Update team (creator only)
     */
    static updateTeam(teamId: string, userId: string, data: UpdateTeamData): Promise<{
        _count: {
            members: number;
            applications: number;
        };
        creator: {
            discordUsername: string | null;
            avatar: string | null;
            id: string;
            username: string | null;
        };
        members: ({
            user: {
                discordUsername: string | null;
                avatar: string | null;
                id: string;
                username: string | null;
            };
        } & {
            role: import(".prisma/client").$Enums.TeamMemberRole;
            id: string;
            userId: string;
            teamId: string;
            joinedAt: Date;
        })[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        description: string | null;
        tag: string;
        tagNumber: number;
        shortDescription: string | null;
        location: string | null;
        locationLat: import("@prisma/client/runtime/library").Decimal | null;
        locationLng: import("@prisma/client/runtime/library").Decimal | null;
        isRecruiting: boolean;
        creatorId: string;
    }>;
    /**
     * Delete team (creator only)
     */
    static deleteTeam(teamId: string, userId: string): Promise<{
        success: boolean;
    }>;
    /**
     * Apply to join a team
     */
    static applyToTeam(teamId: string, userId: string, message?: string): Promise<{
        user: {
            discordUsername: string | null;
            avatar: string | null;
            id: string;
            username: string | null;
        };
    } & {
        message: string | null;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        status: import(".prisma/client").$Enums.TeamApplicationStatus;
        teamId: string;
        rejectedAt: Date | null;
    }>;
    /**
     * Get pending applications for a team (creator only)
     */
    static getTeamApplications(teamId: string, userId: string): Promise<({
        user: {
            discordUsername: string | null;
            avatar: string | null;
            id: string;
            username: string | null;
        };
    } & {
        message: string | null;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        status: import(".prisma/client").$Enums.TeamApplicationStatus;
        teamId: string;
        rejectedAt: Date | null;
    })[]>;
    /**
     * Accept team application (creator only)
     */
    static acceptApplication(teamId: string, applicationId: string, userId: string): Promise<{
        application: {
            message: string | null;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            userId: string;
            status: import(".prisma/client").$Enums.TeamApplicationStatus;
            teamId: string;
            rejectedAt: Date | null;
        };
        member: {
            user: {
                discordUsername: string | null;
                avatar: string | null;
                id: string;
                username: string | null;
            };
        } & {
            role: import(".prisma/client").$Enums.TeamMemberRole;
            id: string;
            userId: string;
            teamId: string;
            joinedAt: Date;
        };
    }>;
    /**
     * Reject team application (creator only)
     */
    static rejectApplication(teamId: string, applicationId: string, userId: string): Promise<{
        message: string | null;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        status: import(".prisma/client").$Enums.TeamApplicationStatus;
        teamId: string;
        rejectedAt: Date | null;
    }>;
    /**
     * Remove member from team (creator only, cannot remove creator)
     */
    static removeMember(teamId: string, memberId: string, userId: string): Promise<{
        success: boolean;
    }>;
    /**
     * Leave team (regular members only, not creator)
     */
    static leaveTeam(teamId: string, userId: string): Promise<{
        success: boolean;
    }>;
    /**
     * Get existing invite for a team (creator only)
     */
    static getTeamInvite(teamId: string, userId: string): Promise<{
        code: string;
        id: string;
        createdAt: Date;
        creatorId: string;
        teamId: string;
        expiresAt: Date | null;
    } | null>;
    /**
     * Create invite link (creator only)
     */
    static createInvite(teamId: string, userId: string, expiresAt?: Date): Promise<{
        code: string;
        id: string;
        createdAt: Date;
        creatorId: string;
        teamId: string;
        expiresAt: Date | null;
    }>;
    /**
     * Join team via invite code
     */
    static joinViaInvite(inviteCode: string, userId: string): Promise<{
        user: {
            discordUsername: string | null;
            avatar: string | null;
            id: string;
            username: string | null;
        };
        team: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            description: string | null;
            tag: string;
            tagNumber: number;
            shortDescription: string | null;
            location: string | null;
            locationLat: import("@prisma/client/runtime/library").Decimal | null;
            locationLng: import("@prisma/client/runtime/library").Decimal | null;
            isRecruiting: boolean;
            creatorId: string;
        };
    } & {
        role: import(".prisma/client").$Enums.TeamMemberRole;
        id: string;
        userId: string;
        teamId: string;
        joinedAt: Date;
    }>;
    /**
     * Get invite information (without joining)
     */
    static getInviteInfo(inviteCode: string, userId?: string): Promise<{
        team: {
            _count: {
                members: number;
            };
            creator: {
                discordUsername: string | null;
                avatar: string | null;
                id: string;
                username: string | null;
            };
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            description: string | null;
            tag: string;
            tagNumber: number;
            shortDescription: string | null;
            location: string | null;
            locationLat: import("@prisma/client/runtime/library").Decimal | null;
            locationLng: import("@prisma/client/runtime/library").Decimal | null;
            isRecruiting: boolean;
            creatorId: string;
        };
        inviteCreator: {
            discordUsername: string | null;
            avatar: string | null;
            id: string;
            username: string | null;
        };
        isAlreadyMember: boolean;
    }>;
    /**
     * Get user's teams (both created and member of)
     */
    static getUserTeams(userId: string): Promise<{
        createdTeam: ({
            _count: {
                members: number;
            };
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            description: string | null;
            tag: string;
            tagNumber: number;
            shortDescription: string | null;
            location: string | null;
            locationLat: import("@prisma/client/runtime/library").Decimal | null;
            locationLng: import("@prisma/client/runtime/library").Decimal | null;
            isRecruiting: boolean;
            creatorId: string;
        }) | null;
        memberTeams: ({
            _count: {
                members: number;
            };
            creator: {
                discordUsername: string | null;
                avatar: string | null;
                id: string;
                username: string | null;
            };
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            description: string | null;
            tag: string;
            tagNumber: number;
            shortDescription: string | null;
            location: string | null;
            locationLat: import("@prisma/client/runtime/library").Decimal | null;
            locationLng: import("@prisma/client/runtime/library").Decimal | null;
            isRecruiting: boolean;
            creatorId: string;
        })[];
    }>;
    /**
     * Get user's primary team tag (from created team, or null)
     */
    static getUserPrimaryTeamTag(userId: string): Promise<string | null>;
}
export {};
//# sourceMappingURL=TeamService.d.ts.map