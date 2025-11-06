export declare class TournamentStandingsService {
    /**
     * Initialise les standings pour tous les participants d'un tournoi
     */
    static initializeStandings(tournamentId: string): Promise<void>;
    /**
     * Met à jour les standings après un match terminé
     */
    static updateStandingsForMatch(matchId: string): Promise<void>;
    /**
     * Calcule les points d'un match
     */
    private static calculatePoints;
    /**
     * Met à jour le standing d'un joueur
     */
    private static updatePlayerStanding;
    /**
     * Recalcule les tie-breakers pour tous les joueurs
     */
    private static recalculateTieBreakers;
    /**
     * Calcule l'Opponent Match Win percentage (minimum 33.33%)
     */
    private static calculateOMW;
    /**
     * Calcule le Game Win percentage (minimum 33.33%)
     */
    private static calculateGW;
    /**
     * Calcule l'Opponent Game Win percentage
     */
    private static calculateOGW;
    /**
     * Recalcule tous les standings d'un tournoi depuis zéro
     */
    static recalculateAllStandings(tournamentId: string): Promise<void>;
    /**
     * Récupère ou crée un standing
     */
    private static getOrCreateStanding;
    /**
     * Récupère les standings triés d'un tournoi
     */
    static getStandings(tournamentId: string): Promise<({
        participant: {
            user: {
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
            };
            tournamentDeck: {
                id: string;
                createdAt: Date;
                name: string;
                format: import(".prisma/client").$Enums.DeckFormat;
                colors: string[];
                isValid: boolean;
                originalDeckId: string | null;
            } | null;
        } & {
            role: import(".prisma/client").$Enums.ParticipantRole;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            userId: string;
            status: import(".prisma/client").$Enums.ParticipantStatus;
            deckId: string | null;
            tournamentId: string;
            approvalOrder: number | null;
            tournamentDeckId: string | null;
            streamUrl: string | null;
            notes: string | null;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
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
    })[]>;
    /**
     * Calcule et met à jour les placements finaux basés sur les résultats du bracket d'élimination
     */
    static calculateFinalPlacements(tournamentId: string): Promise<void>;
    /**
     * Récupère les X meilleurs joueurs pour le Top Cut (mode Hybride)
     * Les joueurs sont triés selon les standings suisses (matchPoints, OMW%, GW%, OGW%)
     */
    static getTopCutPlayers(tournamentId: string, topCutSize: number): Promise<({
        participant: {
            user: {
                discordUsername: string | null;
                avatar: string | null;
                id: string;
                username: string | null;
            };
            tournamentDeck: {
                id: string;
                createdAt: Date;
                name: string;
                format: import(".prisma/client").$Enums.DeckFormat;
                colors: string[];
                isValid: boolean;
                originalDeckId: string | null;
            } | null;
        } & {
            role: import(".prisma/client").$Enums.ParticipantRole;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            userId: string;
            status: import(".prisma/client").$Enums.ParticipantStatus;
            deckId: string | null;
            tournamentId: string;
            approvalOrder: number | null;
            tournamentDeckId: string | null;
            streamUrl: string | null;
            notes: string | null;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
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
    })[]>;
}
//# sourceMappingURL=TournamentStandingsService.d.ts.map