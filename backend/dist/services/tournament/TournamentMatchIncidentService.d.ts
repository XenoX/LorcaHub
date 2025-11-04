export declare class TournamentMatchIncidentService {
    /**
     * Créer un incident pour un match
     */
    static createIncident(tournamentId: string, matchId: string, userId: string, message: string): Promise<{
        reportedBy: {
            discordUsername: string | null;
            id: string;
            username: string | null;
        };
    } & {
        message: string;
        id: string;
        createdAt: Date;
        reportedById: string;
        matchId: string;
        resolved: boolean;
        resolvedAt: Date | null;
        resolvedById: string | null;
    }>;
    /**
     * Récupérer les incidents d'un match (admin only)
     */
    static getMatchIncidents(tournamentId: string, matchId: string, userId: string): Promise<({
        reportedBy: {
            discordUsername: string | null;
            id: string;
            username: string | null;
        };
        resolvedBy: {
            discordUsername: string | null;
            id: string;
            username: string | null;
        } | null;
    } & {
        message: string;
        id: string;
        createdAt: Date;
        reportedById: string;
        matchId: string;
        resolved: boolean;
        resolvedAt: Date | null;
        resolvedById: string | null;
    })[]>;
    /**
     * Récupérer tous les incidents d'un tournoi (admin only)
     */
    static getTournamentIncidents(tournamentId: string, userId: string): Promise<({
        match: {
            player1: {
                discordUsername: string | null;
                id: string;
                username: string | null;
            } | null;
            player2: {
                discordUsername: string | null;
                id: string;
                username: string | null;
            } | null;
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.TournamentMatchStatus;
            tournamentId: string;
            isThirdPlaceMatch: boolean;
            tableNumber: number | null;
            isBye: boolean;
            resultType: import(".prisma/client").$Enums.MatchResultType | null;
            reportedAt: Date | null;
            canBeOverridden: boolean;
            bracketPosition: number | null;
            nextMatchId: string | null;
            roundId: string;
            player1Id: string | null;
            player2Id: string | null;
            winnerId: string | null;
            reportedById: string | null;
        };
        reportedBy: {
            discordUsername: string | null;
            id: string;
            username: string | null;
        };
    } & {
        message: string;
        id: string;
        createdAt: Date;
        reportedById: string;
        matchId: string;
        resolved: boolean;
        resolvedAt: Date | null;
        resolvedById: string | null;
    })[]>;
    /**
     * Résoudre un ou plusieurs incidents d'un match (admin only)
     */
    static resolveMatchIncidents(tournamentId: string, matchId: string, userId: string): Promise<{
        success: boolean;
    }>;
    /**
     * Vérifier si un match a des incidents non résolus
     */
    static hasUnresolvedIncidents(matchId: string): Promise<boolean>;
}
//# sourceMappingURL=TournamentMatchIncidentService.d.ts.map