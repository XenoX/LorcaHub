import { MatchResultType } from '@prisma/client';
export declare class TournamentMatchService {
    /**
     * Génère une nouvelle ronde pour un tournoi Swiss ou Single Elimination
     */
    static generateRound(tournamentId: string, userId: string): Promise<{
        id: string;
        createdAt: Date;
        tournamentId: string;
        roundNumber: number;
        roundType: import(".prisma/client").$Enums.RoundType;
        eliminationRound: string | null;
        isPublished: boolean;
        publishedAt: Date | null;
        startedAt: Date | null;
    } | null>;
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
            roundType: import(".prisma/client").$Enums.RoundType;
            eliminationRound: string | null;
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
    /**
     * Vérifie si les deux demi-finales sont terminées et configure le match de 3e place
     */
    private static checkAndSetupThirdPlaceMatch;
    /**
     * Génère toutes les rondes d'élimination pour un tournoi Single Elimination
     */
    static generateEliminationRounds(tournamentId: string, userId: string, isRandomSeeded?: boolean): Promise<{
        success: boolean;
        roundCount: number;
    }>;
    /**
     * Démarre la phase de Top Cut pour un tournoi Hybrid
     */
    static startTopCut(tournamentId: string, userId: string): Promise<{
        success: boolean;
        eliminationStartRound: number;
        topCutSize: number;
        qualifiedPlayers: string[];
    }>;
}
//# sourceMappingURL=TournamentMatchService.d.ts.map