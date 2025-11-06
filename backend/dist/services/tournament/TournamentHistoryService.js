"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TournamentHistoryService = void 0;
const database_1 = require("../../config/database");
class TournamentHistoryService {
    /**
     * Logue une action dans l'historique du tournoi
     */
    static async logAction(tournamentId, userId, actionType, actionData) {
        await database_1.prisma.tournamentActionHistory.create({
            data: {
                tournamentId,
                userId,
                actionType,
                actionData: actionData || {},
            },
        });
    }
    /**
     * Récupère l'historique complet d'un tournoi
     */
    static async getHistory(tournamentId) {
        return await database_1.prisma.tournamentActionHistory.findMany({
            where: { tournamentId },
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
            orderBy: { createdAt: 'desc' },
        });
    }
    /**
     * Récupère l'historique filtré par type d'action
     */
    static async getHistoryByType(tournamentId, actionType) {
        return await database_1.prisma.tournamentActionHistory.findMany({
            where: {
                tournamentId,
                actionType,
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
            orderBy: { createdAt: 'desc' },
        });
    }
}
exports.TournamentHistoryService = TournamentHistoryService;
//# sourceMappingURL=TournamentHistoryService.js.map