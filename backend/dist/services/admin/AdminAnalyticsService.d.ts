export declare class AdminAnalyticsService {
    /**
     * Get global statistics for admin dashboard
     */
    static getGlobalStats(): Promise<{
        overview: {
            totalUsers: number;
            totalDecks: number;
            totalTeams: number;
            totalTournaments: number;
            totalCards: number;
            totalLikes: number;
        };
        recentActivity: {
            newUsersLast7Days: number;
            newDecksLast7Days: number;
            newTeamsLast7Days: number;
            newTournamentsLast7Days: number;
        };
    }>;
    /**
     * Get user growth over time
     */
    static getUserGrowth(days?: number): Promise<{
        date: string;
        count: number;
    }[]>;
    /**
     * Get deck creation over time
     */
    static getDeckGrowth(days?: number): Promise<{
        date: string;
        count: number;
    }[]>;
    /**
     * Get most popular cards (used in decks)
     */
    static getPopularCards(limit?: number): Promise<{
        cardId: string;
        name: string;
        imageUrl: string | undefined;
        usageCount: number;
        setCode: string | undefined;
        number: number | undefined;
        rarity: import(".prisma/client").$Enums.CardRarity | undefined;
        colors: string[] | undefined;
    }[]>;
    /**
     * Get format distribution
     */
    static getFormatDistribution(): Promise<{
        INFINITY: number;
        CORE: number;
    }>;
    /**
     * Get color distribution in decks
     */
    static getColorDistribution(): Promise<{
        color: string;
        count: number;
    }[]>;
    /**
     * Get team statistics
     */
    static getTeamStats(): Promise<{
        totalTeams: number;
        totalMembers: number;
        averageTeamSize: number;
    }>;
    /**
     * Get recent activity log
     */
    static getRecentActivity(limit?: number): Promise<any[]>;
}
//# sourceMappingURL=AdminAnalyticsService.d.ts.map