export interface UserListFilters {
    search?: string;
    role?: 'USER' | 'MODERATOR' | 'ADMIN';
    page?: number;
    limit?: number;
}
export declare class AdminUserService {
    /**
     * Get paginated list of users with filters
     */
    static getAllUsers(filters?: UserListFilters): Promise<{
        users: {
            displayName: string;
            stats: {
                decksCount: number;
                likesCount: number;
                collectionCount: number;
                teamsCount: number;
            };
            _count: undefined;
            role: import(".prisma/client").$Enums.UserRole;
            discordId: string | null;
            discordUsername: string | null;
            avatar: string | null;
            email: string | null;
            id: string;
            username: string | null;
            preferredLanguage: string;
            isPublicCollection: boolean;
            createdAt: Date;
        }[];
        pagination: {
            page: number;
            limit: number;
            total: number;
            totalPages: number;
        };
    }>;
    /**
     * Get detailed user information by ID
     */
    static getUserById(userId: string): Promise<{
        displayName: string;
        stats: {
            decksCount: number;
            likesCount: number;
            collectionCount: number;
            teamsCount: number;
        };
        decks: {
            id: string;
            createdAt: Date;
            _count: {
                likes: number;
            };
            name: string;
            isPublic: boolean;
            format: import(".prisma/client").$Enums.DeckFormat;
            colors: string[];
            isOfficial: boolean;
        }[];
        teamMemberships: ({
            team: {
                id: string;
                name: string;
                tag: string;
                tagNumber: number;
            };
        } & {
            role: import(".prisma/client").$Enums.TeamMemberRole;
            id: string;
            userId: string;
            teamId: string;
            joinedAt: Date;
        })[];
        _count: {
            decks: number;
            deckLikes: number;
            collection: number;
            teamMemberships: number;
        };
        role: import(".prisma/client").$Enums.UserRole;
        discordId: string | null;
        discordUsername: string | null;
        avatar: string | null;
        email: string | null;
        id: string;
        username: string | null;
        password: string | null;
        preferredLanguage: string;
        isPublicCollection: boolean;
        leftTeamAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
    }>;
    /**
     * Get global user statistics
     */
    static getUserStats(): Promise<{
        total: number;
        admins: number;
        moderators: number;
        recentRegistrations: number;
        usersWithDecks: number;
        usersWithTeams: number;
    }>;
    /**
     * Get recent user activity (registrations over time)
     */
    static getUserActivity(days?: number): Promise<{
        date: string;
        count: number;
    }[]>;
}
//# sourceMappingURL=AdminUserService.d.ts.map