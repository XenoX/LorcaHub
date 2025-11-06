"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TournamentMatchIncidentService = void 0;
const database_1 = require("../../config/database");
class TournamentMatchIncidentService {
    /**
     * Créer un incident pour un match
     */
    static async createIncident(tournamentId, matchId, userId, message) {
        // Vérifier que le match existe et appartient au tournoi
        const match = await database_1.prisma.tournamentMatch.findFirst({
            where: {
                id: matchId,
                tournamentId: tournamentId,
            },
        });
        if (!match) {
            throw new Error('Match not found');
        }
        // Vérifier que l'utilisateur est un des deux joueurs du match
        if (match.player1Id !== userId && match.player2Id !== userId) {
            throw new Error(`Only match players can report incidents. User ${userId} is not player1 (${match.player1Id}) or player2 (${match.player2Id})`);
        }
        // Créer l'incident
        const incident = await database_1.prisma.tournamentMatchIncident.create({
            data: {
                matchId,
                reportedById: userId,
                message,
            },
            include: {
                reportedBy: {
                    select: {
                        id: true,
                        username: true,
                        discordUsername: true,
                    },
                },
            },
        });
        return incident;
    }
    /**
     * Récupérer les incidents d'un match (admin only)
     */
    static async getMatchIncidents(tournamentId, matchId, userId) {
        // Vérifier que le match existe et appartient au tournoi
        const match = await database_1.prisma.tournamentMatch.findFirst({
            where: {
                id: matchId,
                tournamentId: tournamentId,
            },
        });
        if (!match) {
            throw new Error('Match not found');
        }
        // Vérifier que l'utilisateur peut gérer le tournoi
        const tournament = await database_1.prisma.tournament.findUnique({
            where: { id: tournamentId },
            include: {
                creator: true,
                participants: {
                    where: {
                        userId,
                        role: { in: ['JUDGE'] },
                    },
                },
            },
        });
        if (!tournament) {
            throw new Error('Tournament not found');
        }
        const user = await database_1.prisma.user.findUnique({
            where: { id: userId },
        });
        const isAdmin = user?.role === 'ADMIN';
        const isCreator = tournament.creatorId === userId;
        const isTO = tournament.tournamentOrganizerId === userId;
        const isHeadJudge = tournament.headJudgeId === userId;
        const isJudge = tournament.participants.length > 0;
        if (!isAdmin && !isCreator && !isTO && !isHeadJudge && !isJudge) {
            throw new Error('Permission denied');
        }
        // Récupérer les incidents du match
        const incidents = await database_1.prisma.tournamentMatchIncident.findMany({
            where: {
                matchId,
            },
            include: {
                reportedBy: {
                    select: {
                        id: true,
                        username: true,
                        discordUsername: true,
                    },
                },
                resolvedBy: {
                    select: {
                        id: true,
                        username: true,
                        discordUsername: true,
                    },
                },
            },
            orderBy: {
                createdAt: 'desc',
            },
        });
        return incidents;
    }
    /**
     * Récupérer tous les incidents d'un tournoi (admin only)
     */
    static async getTournamentIncidents(tournamentId, userId) {
        // Vérifier que le tournoi existe
        const tournament = await database_1.prisma.tournament.findUnique({
            where: { id: tournamentId },
            include: {
                participants: {
                    where: {
                        userId,
                        role: { in: ['JUDGE'] },
                    },
                },
            },
        });
        if (!tournament) {
            throw new Error('Tournament not found');
        }
        const user = await database_1.prisma.user.findUnique({
            where: { id: userId },
        });
        const isAdmin = user?.role === 'ADMIN';
        const isCreator = tournament.creatorId === userId;
        const isTO = tournament.tournamentOrganizerId === userId;
        const isHeadJudge = tournament.headJudgeId === userId;
        const isJudge = tournament.participants.length > 0;
        if (!isAdmin && !isCreator && !isTO && !isHeadJudge && !isJudge) {
            throw new Error('Permission denied');
        }
        // Récupérer tous les incidents non résolus du tournoi
        const incidents = await database_1.prisma.tournamentMatchIncident.findMany({
            where: {
                match: {
                    tournamentId,
                },
                resolved: false,
            },
            include: {
                match: {
                    include: {
                        player1: {
                            select: {
                                id: true,
                                username: true,
                                discordUsername: true,
                            },
                        },
                        player2: {
                            select: {
                                id: true,
                                username: true,
                                discordUsername: true,
                            },
                        },
                    },
                },
                reportedBy: {
                    select: {
                        id: true,
                        username: true,
                        discordUsername: true,
                    },
                },
            },
            orderBy: {
                createdAt: 'desc',
            },
        });
        return incidents;
    }
    /**
     * Résoudre un ou plusieurs incidents d'un match (admin only)
     */
    static async resolveMatchIncidents(tournamentId, matchId, userId) {
        // Vérifier que le match existe et appartient au tournoi
        const match = await database_1.prisma.tournamentMatch.findFirst({
            where: {
                id: matchId,
                tournamentId: tournamentId,
            },
        });
        if (!match) {
            throw new Error('Match not found');
        }
        // Vérifier que l'utilisateur peut gérer le tournoi
        const tournament = await database_1.prisma.tournament.findUnique({
            where: { id: tournamentId },
            include: {
                participants: {
                    where: {
                        userId,
                        role: { in: ['JUDGE'] },
                    },
                },
            },
        });
        if (!tournament) {
            throw new Error('Tournament not found');
        }
        const user = await database_1.prisma.user.findUnique({
            where: { id: userId },
        });
        const isAdmin = user?.role === 'ADMIN';
        const isCreator = tournament.creatorId === userId;
        const isTO = tournament.tournamentOrganizerId === userId;
        const isHeadJudge = tournament.headJudgeId === userId;
        const isJudge = tournament.participants.length > 0;
        if (!isAdmin && !isCreator && !isTO && !isHeadJudge && !isJudge) {
            throw new Error('Permission denied');
        }
        // Résoudre tous les incidents non résolus du match
        await database_1.prisma.tournamentMatchIncident.updateMany({
            where: {
                matchId,
                resolved: false,
            },
            data: {
                resolved: true,
                resolvedAt: new Date(),
                resolvedById: userId,
            },
        });
        return { success: true };
    }
    /**
     * Vérifier si un match a des incidents non résolus
     */
    static async hasUnresolvedIncidents(matchId) {
        const count = await database_1.prisma.tournamentMatchIncident.count({
            where: {
                matchId,
                resolved: false,
            },
        });
        return count > 0;
    }
}
exports.TournamentMatchIncidentService = TournamentMatchIncidentService;
//# sourceMappingURL=TournamentMatchIncidentService.js.map