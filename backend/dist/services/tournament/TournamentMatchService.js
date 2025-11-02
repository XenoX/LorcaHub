"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TournamentMatchService = void 0;
const database_1 = require("../../config/database");
const SwissPairingService_1 = require("./SwissPairingService");
const TournamentStandingsService_1 = require("./TournamentStandingsService");
const TournamentHistoryService_1 = require("./TournamentHistoryService");
const client_1 = require("@prisma/client");
class TournamentMatchService {
    /**
     * Génère une nouvelle ronde pour un tournoi Swiss
     */
    static async generateRound(tournamentId, userId) {
        // Vérifier que le tournoi existe et est en cours
        const tournament = await database_1.prisma.tournament.findUnique({
            where: { id: tournamentId },
            include: {
                rounds: {
                    orderBy: { roundNumber: 'desc' },
                    take: 1,
                },
            },
        });
        if (!tournament) {
            throw new Error('Tournament not found');
        }
        if (tournament.structure !== client_1.TournamentStructure.SWISS) {
            throw new Error('Only Swiss tournaments are supported');
        }
        // Déterminer le numéro de la prochaine ronde
        const nextRoundNumber = tournament.rounds[0]?.roundNumber
            ? tournament.rounds[0].roundNumber + 1
            : 1;
        // Vérifier qu'on ne dépasse pas le nombre de rondes
        const maxRounds = tournament.numberOfRounds || SwissPairingService_1.SwissPairingService.calculateNumberOfRounds(tournament.maxPlayers);
        if (nextRoundNumber > maxRounds) {
            throw new Error('All rounds have been completed');
        }
        // Générer les pairages
        const pairings = await SwissPairingService_1.SwissPairingService.generatePairings(tournamentId, nextRoundNumber);
        // Assigner les numéros de tables
        const tableNumbers = SwissPairingService_1.SwissPairingService.assignTableNumbers(pairings);
        // Créer la ronde
        const round = await database_1.prisma.tournamentRound.create({
            data: {
                tournamentId,
                roundNumber: nextRoundNumber,
                isPublished: false, // Pas encore publiée, permet édition
            },
        });
        // Créer les matchs
        const matchesData = Array.from(tableNumbers.entries()).map(([pairing, tableNumber]) => {
            const isBye = pairing.player2Id === null;
            return {
                roundId: round.id,
                tournamentId,
                tableNumber,
                player1Id: pairing.player1Id,
                player2Id: pairing.player2Id,
                isBye,
                status: isBye ? client_1.TournamentMatchStatus.COMPLETED : client_1.TournamentMatchStatus.PENDING,
                resultType: isBye ? client_1.MatchResultType.BYE : null,
                winnerId: isBye ? pairing.player1Id : null,
            };
        });
        await database_1.prisma.tournamentMatch.createMany({
            data: matchesData,
        });
        // Mettre à jour les standings pour les matchs BYE (déjà complétés)
        const byeMatches = await database_1.prisma.tournamentMatch.findMany({
            where: {
                roundId: round.id,
                isBye: true,
            },
        });
        for (const byeMatch of byeMatches) {
            await TournamentStandingsService_1.TournamentStandingsService.updateStandingsForMatch(byeMatch.id);
        }
        // Logger l'action
        await TournamentHistoryService_1.TournamentHistoryService.logAction(tournamentId, userId, client_1.TournamentActionType.ROUND_GENERATED, { roundNumber: nextRoundNumber });
        // Mettre à jour currentRound du tournoi
        await database_1.prisma.tournament.update({
            where: { id: tournamentId },
            data: { currentRound: nextRoundNumber },
        });
        return round;
    }
    /**
     * Publie une ronde (la rend visible aux joueurs)
     */
    static async publishRound(roundId, tournamentId, userId) {
        const round = await database_1.prisma.tournamentRound.findUnique({
            where: { id: roundId },
        });
        if (!round || round.tournamentId !== tournamentId) {
            throw new Error('Round not found');
        }
        if (round.isPublished) {
            throw new Error('Round is already published');
        }
        await database_1.prisma.tournamentRound.update({
            where: { id: roundId },
            data: {
                isPublished: true,
                publishedAt: new Date(),
                startedAt: new Date(), // Démarre le timer automatiquement
            },
        });
        await TournamentHistoryService_1.TournamentHistoryService.logAction(tournamentId, userId, client_1.TournamentActionType.ROUND_PUBLISHED, { roundNumber: round.roundNumber });
    }
    /**
     * Supprime une ronde (seulement si non publiée)
     */
    static async deleteRound(roundId, tournamentId, userId) {
        const round = await database_1.prisma.tournamentRound.findUnique({
            where: { id: roundId },
            include: {
                matches: true,
            },
        });
        if (!round || round.tournamentId !== tournamentId) {
            throw new Error('Round not found');
        }
        if (round.isPublished) {
            throw new Error('Cannot delete a published round');
        }
        // Supprimer tous les matchs de la ronde
        await database_1.prisma.tournamentMatch.deleteMany({
            where: { roundId },
        });
        // Supprimer la ronde
        await database_1.prisma.tournamentRound.delete({
            where: { id: roundId },
        });
        // Mettre à jour le numéro de ronde actuelle du tournoi
        const tournament = await database_1.prisma.tournament.findUnique({
            where: { id: tournamentId },
        });
        if (tournament && tournament.currentRound === round.roundNumber) {
            await database_1.prisma.tournament.update({
                where: { id: tournamentId },
                data: { currentRound: Math.max(0, round.roundNumber - 1) },
            });
        }
        // Log l'action dans l'historique
        await TournamentHistoryService_1.TournamentHistoryService.logAction(tournamentId, userId, client_1.TournamentActionType.ROUND_DELETED, {
            roundNumber: round.roundNumber,
            matchCount: round.matches.length,
        });
    }
    /**
     * Édite un match (seulement avant publication)
     */
    static async editMatch(matchId, userId, data) {
        const match = await database_1.prisma.tournamentMatch.findUnique({
            where: { id: matchId },
            include: { round: true },
        });
        if (!match) {
            throw new Error('Match not found');
        }
        if (match.round.isPublished) {
            throw new Error('Cannot edit match after round is published');
        }
        await database_1.prisma.tournamentMatch.update({
            where: { id: matchId },
            data: {
                player1Id: data.player1Id,
                player2Id: data.player2Id,
                tableNumber: data.tableNumber,
                isBye: data.player2Id === null,
            },
        });
        await TournamentHistoryService_1.TournamentHistoryService.logAction(match.tournamentId, userId, client_1.TournamentActionType.MATCH_EDITED, { matchId, roundNumber: match.round.roundNumber });
    }
    /**
     * Reporte le résultat d'un match
     */
    static async reportResult(matchId, userId, resultType, providedWinnerId) {
        const match = await database_1.prisma.tournamentMatch.findUnique({
            where: { id: matchId },
            include: { round: true },
        });
        if (!match) {
            throw new Error('Match not found');
        }
        if (!match.round.isPublished) {
            throw new Error('Round is not yet published');
        }
        if (match.status === client_1.TournamentMatchStatus.COMPLETED) {
            throw new Error('Match is already completed');
        }
        // Déterminer le vainqueur
        let winnerId = null;
        if (match.isBye) {
            winnerId = match.player1Id;
        }
        else if (resultType === client_1.MatchResultType.DRAW) {
            winnerId = null; // Nulle
        }
        else {
            // WIN_2_0 ou WIN_2_1 : utiliser le winnerId fourni ou déterminer automatiquement
            if (providedWinnerId !== undefined) {
                // Valider que le winnerId fourni est bien l'un des deux joueurs
                if (providedWinnerId !== match.player1Id && providedWinnerId !== match.player2Id) {
                    throw new Error('Invalid winner: must be one of the players in the match');
                }
                winnerId = providedWinnerId;
            }
            else {
                // Par convention, si le reporter est player1, player1 gagne, sinon player2 gagne
                winnerId = userId === match.player1Id ? match.player1Id : match.player2Id;
            }
        }
        // Mettre à jour le match
        await database_1.prisma.tournamentMatch.update({
            where: { id: matchId },
            data: {
                status: client_1.TournamentMatchStatus.COMPLETED,
                resultType,
                winnerId,
                reportedById: userId,
                reportedAt: new Date(),
            },
        });
        // Mettre à jour les standings
        await TournamentStandingsService_1.TournamentStandingsService.updateStandingsForMatch(matchId);
        // Récupérer les informations des joueurs pour l'historique
        const matchWithPlayers = await database_1.prisma.tournamentMatch.findUnique({
            where: { id: matchId },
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
        });
        // Logger l'action
        await TournamentHistoryService_1.TournamentHistoryService.logAction(match.tournamentId, userId, client_1.TournamentActionType.RESULT_REPORTED, {
            matchId,
            roundNumber: match.round.roundNumber,
            resultType,
            winnerId,
            player1: matchWithPlayers?.player1 ? {
                id: matchWithPlayers.player1.id,
                name: matchWithPlayers.player1.username || matchWithPlayers.player1.discordUsername,
            } : null,
            player2: matchWithPlayers?.player2 ? {
                id: matchWithPlayers.player2.id,
                name: matchWithPlayers.player2.username || matchWithPlayers.player2.discordUsername,
            } : null,
        });
        return match;
    }
    /**
     * Override le résultat d'un match (arbitres seulement)
     */
    static async overrideResult(matchId, userId, newResultType, newWinnerId, reason) {
        const match = await database_1.prisma.tournamentMatch.findUnique({
            where: { id: matchId },
            include: { round: true },
        });
        if (!match) {
            throw new Error('Match not found');
        }
        if (!match.canBeOverridden) {
            throw new Error('This match cannot be overridden');
        }
        // Sauvegarder l'ancien résultat
        const previousResult = match.resultType;
        const previousWinnerId = match.winnerId;
        // Créer l'override
        await database_1.prisma.tournamentMatchResultOverride.create({
            data: {
                matchId,
                overriddenById: userId,
                previousResult,
                previousWinnerId,
                newResult: newResultType,
                newWinnerId,
                reason,
            },
        });
        // Mettre à jour le match
        await database_1.prisma.tournamentMatch.update({
            where: { id: matchId },
            data: {
                resultType: newResultType,
                winnerId: newWinnerId,
                status: client_1.TournamentMatchStatus.COMPLETED,
            },
        });
        // Recalculer les standings
        await TournamentStandingsService_1.TournamentStandingsService.recalculateAllStandings(match.tournamentId);
        // Récupérer les informations des joueurs pour l'historique
        const matchWithPlayers = await database_1.prisma.tournamentMatch.findUnique({
            where: { id: matchId },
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
        });
        // Logger l'action
        await TournamentHistoryService_1.TournamentHistoryService.logAction(match.tournamentId, userId, client_1.TournamentActionType.RESULT_OVERRIDDEN, {
            matchId,
            roundNumber: match.round.roundNumber,
            previousResult,
            newResult: newResultType,
            reason,
            player1: matchWithPlayers?.player1 ? {
                id: matchWithPlayers.player1.id,
                name: matchWithPlayers.player1.username || matchWithPlayers.player1.discordUsername,
            } : null,
            player2: matchWithPlayers?.player2 ? {
                id: matchWithPlayers.player2.id,
                name: matchWithPlayers.player2.username || matchWithPlayers.player2.discordUsername,
            } : null,
        });
    }
    /**
     * Drop un joueur du tournoi
     */
    static async dropPlayer(tournamentId, participantId, userId) {
        const tournament = await database_1.prisma.tournament.findUnique({
            where: { id: tournamentId },
        });
        if (!tournament) {
            throw new Error('Tournament not found');
        }
        const currentRound = tournament.currentRound || 0;
        // Récupérer le participant pour obtenir son userId et son nom
        const participant = await database_1.prisma.tournamentParticipant.findUnique({
            where: { id: participantId },
            include: {
                user: {
                    select: {
                        username: true,
                        discordUsername: true,
                    },
                },
            },
        });
        if (!participant) {
            throw new Error('Participant not found');
        }
        const droppedPlayerId = participant.userId;
        const playerName = participant.user.username || participant.user.discordUsername || 'Unknown';
        // Trouver tous les matchs non terminés du joueur qui drop
        // 1. Matchs dans la ronde actuelle (publiée) avec statut PENDING ou IN_PROGRESS
        // 2. Matchs dans les rondes brouillon (non publiées) avec statut PENDING
        const affectedMatches = await database_1.prisma.tournamentMatch.findMany({
            where: {
                tournamentId,
                OR: [
                    { player1Id: droppedPlayerId },
                    { player2Id: droppedPlayerId },
                ],
                status: {
                    in: [client_1.TournamentMatchStatus.PENDING, client_1.TournamentMatchStatus.IN_PROGRESS],
                },
            },
            include: {
                round: true,
            },
        });
        // Traiter chaque match affecté
        for (const match of affectedMatches) {
            // Déterminer l'adversaire (celui qui va gagner par forfait)
            const opponentId = match.player1Id === droppedPlayerId ? match.player2Id : match.player1Id;
            // Si l'adversaire existe (pas un BYE)
            if (opponentId) {
                // Mettre à jour le match avec victoire par forfait
                await database_1.prisma.tournamentMatch.update({
                    where: { id: match.id },
                    data: {
                        status: client_1.TournamentMatchStatus.COMPLETED,
                        winnerId: opponentId,
                        resultType: client_1.MatchResultType.WIN_BY_FORFEIT,
                        reportedById: userId,
                        reportedAt: new Date(),
                    },
                });
                // Mettre à jour les standings pour ce match
                await TournamentStandingsService_1.TournamentStandingsService.updateStandingsForMatch(match.id);
                // Logger la victoire automatique
                await TournamentHistoryService_1.TournamentHistoryService.logAction(tournamentId, userId, client_1.TournamentActionType.RESULT_REPORTED, {
                    matchId: match.id,
                    roundNumber: match.round.roundNumber,
                    winnerId: opponentId,
                    resultType: client_1.MatchResultType.WIN_BY_FORFEIT,
                    reason: 'Opponent dropped from tournament',
                });
            }
        }
        // Marquer le participant comme dropped dans les standings
        await database_1.prisma.tournamentStanding.update({
            where: { participantId },
            data: {
                isDropped: true,
                droppedAfterRound: currentRound,
            },
        });
        // Logger l'action de drop
        await TournamentHistoryService_1.TournamentHistoryService.logAction(tournamentId, userId, client_1.TournamentActionType.PLAYER_DROPPED, {
            participantId,
            playerName,
            roundNumber: currentRound,
            affectedMatches: affectedMatches.length,
        });
    }
    /**
     * Vérifie si tous les matchs d'une ronde sont terminés
     */
    static async isRoundCompleted(roundId) {
        const incompleteMatch = await database_1.prisma.tournamentMatch.findFirst({
            where: {
                roundId,
                status: { not: client_1.TournamentMatchStatus.COMPLETED },
            },
        });
        return !incompleteMatch;
    }
    /**
     * Vérifie si un tournoi est terminé (toutes les rondes jouées)
     */
    static async isTournamentCompleted(tournamentId) {
        const tournament = await database_1.prisma.tournament.findUnique({
            where: { id: tournamentId },
        });
        if (!tournament) {
            return false;
        }
        const maxRounds = tournament.numberOfRounds || SwissPairingService_1.SwissPairingService.calculateNumberOfRounds(tournament.maxPlayers);
        const currentRound = tournament.currentRound || 0;
        if (currentRound < maxRounds) {
            return false;
        }
        // Vérifier que la dernière ronde est terminée
        const lastRound = await database_1.prisma.tournamentRound.findFirst({
            where: {
                tournamentId,
                roundNumber: maxRounds,
            },
        });
        if (!lastRound) {
            return false;
        }
        return await this.isRoundCompleted(lastRound.id);
    }
    /**
     * Termine un tournoi
     */
    static async completeTournament(tournamentId, userId) {
        const tournament = await database_1.prisma.tournament.findUnique({
            where: { id: tournamentId },
            include: {
                rounds: {
                    orderBy: { roundNumber: 'desc' },
                    take: 1,
                },
            },
        });
        if (!tournament) {
            throw new Error('Tournament not found');
        }
        if (tournament.status === 'COMPLETED') {
            throw new Error('Tournament is already completed');
        }
        // Vérifier que toutes les rondes sont terminées
        const isCompleted = await this.isTournamentCompleted(tournamentId);
        if (!isCompleted) {
            throw new Error('All rounds must be completed before finishing the tournament');
        }
        // Mettre à jour le statut du tournoi
        await database_1.prisma.tournament.update({
            where: { id: tournamentId },
            data: {
                status: 'COMPLETED',
            },
        });
        // Logger l'action
        await TournamentHistoryService_1.TournamentHistoryService.logAction(tournamentId, userId, client_1.TournamentActionType.TOURNAMENT_COMPLETED, {});
        return { success: true };
    }
}
exports.TournamentMatchService = TournamentMatchService;
//# sourceMappingURL=TournamentMatchService.js.map