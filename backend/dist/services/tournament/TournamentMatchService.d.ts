import { MatchResultType } from '@prisma/client';
export declare class TournamentMatchService {
    /**
     * Génère une nouvelle ronde pour un tournoi Swiss
     */
    static generateRound(tournamentId: string, userId: string): Promise<{
        id: string;
        createdAt: Date;
        tournamentId: string;
        roundNumber: number;
        isPublished: boolean;
        publishedAt: Date | null;
        startedAt: Date | null;
    }>;
    /**
     * Publie une ronde (la rend visible aux joueurs)
     */
    static publishRound(roundId: string, tournamentId: string, userId: string): Promise<void>;
    /**
     * Supprime une ronde (seulement si non publiée)
     */
    static deleteRound(roundId: string, tournamentId: string, userId: string): Promise<void>;
    /**
     * Édite un match (seulement avant publication)
     */
    static editMatch(matchId: string, userId: string, data: {
        player1Id?: string;
        player2Id?: string;
        tableNumber?: number;
    }): Promise<void>;
    /**
     * Reporte le résultat d'un match
     */
    static reportResult(matchId: string, userId: string, resultType: MatchResultType, providedWinnerId?: string | null | undefined): Promise<{
        round: {
            id: string;
            createdAt: Date;
            tournamentId: string;
            roundNumber: number;
            isPublished: boolean;
            publishedAt: Date | null;
            startedAt: Date | null;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: import(".prisma/client").$Enums.TournamentMatchStatus;
        tournamentId: string;
        tableNumber: number | null;
        roundId: string;
        player1Id: string | null;
        player2Id: string | null;
        isBye: boolean;
        winnerId: string | null;
        resultType: import(".prisma/client").$Enums.MatchResultType | null;
        reportedById: string | null;
        reportedAt: Date | null;
        canBeOverridden: boolean;
    }>;
    /**
     * Override le résultat d'un match (arbitres seulement)
     */
    static overrideResult(matchId: string, userId: string, newResultType: MatchResultType, newWinnerId: string | null, reason?: string): Promise<void>;
    /**
     * Drop un joueur du tournoi
     */
    static dropPlayer(tournamentId: string, participantId: string, userId: string): Promise<void>;
    /**
     * Vérifie si tous les matchs d'une ronde sont terminés
     */
    static isRoundCompleted(roundId: string): Promise<boolean>;
    /**
     * Vérifie si un tournoi est terminé (toutes les rondes jouées)
     */
    static isTournamentCompleted(tournamentId: string): Promise<boolean>;
    /**
     * Termine un tournoi
     */
    static completeTournament(tournamentId: string, userId: string): Promise<{
        success: boolean;
    }>;
}
//# sourceMappingURL=TournamentMatchService.d.ts.map