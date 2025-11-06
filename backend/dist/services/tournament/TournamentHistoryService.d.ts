import { TournamentActionType } from '@prisma/client';
export declare class TournamentHistoryService {
    /**
     * Logue une action dans l'historique du tournoi
     */
    static logAction(tournamentId: string, userId: string | null, actionType: TournamentActionType, actionData?: any): Promise<void>;
    /**
     * Récupère l'historique complet d'un tournoi
     */
    static getHistory(tournamentId: string): Promise<({
        user: {
            discordUsername: string | null;
            avatar: string | null;
            id: string;
            username: string | null;
        } | null;
    } & {
        id: string;
        createdAt: Date;
        userId: string | null;
        tournamentId: string;
        actionType: import(".prisma/client").$Enums.TournamentActionType;
        actionData: import("@prisma/client/runtime/library").JsonValue;
    })[]>;
    /**
     * Récupère l'historique filtré par type d'action
     */
    static getHistoryByType(tournamentId: string, actionType: TournamentActionType): Promise<({
        user: {
            discordUsername: string | null;
            avatar: string | null;
            id: string;
            username: string | null;
        } | null;
    } & {
        id: string;
        createdAt: Date;
        userId: string | null;
        tournamentId: string;
        actionType: import(".prisma/client").$Enums.TournamentActionType;
        actionData: import("@prisma/client/runtime/library").JsonValue;
    })[]>;
}
//# sourceMappingURL=TournamentHistoryService.d.ts.map