"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TournamentMatchService = void 0;
const database_1 = require("../../config/database");
const SwissPairingService_1 = require("./SwissPairingService");
const SingleEliminationService_1 = require("./SingleEliminationService");
const TournamentStandingsService_1 = require("./TournamentStandingsService");
const TournamentHistoryService_1 = require("./TournamentHistoryService");
const client_1 = require("@prisma/client");
class TournamentMatchService {
    /**
     * Génère une nouvelle ronde pour un tournoi Swiss ou Single Elimination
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
        // Pour les tournois Single Elimination, appeler la méthode dédiée
        if (tournament.structure === client_1.TournamentStructure.SINGLE_ELIMINATION) {
            const result = await this.generateEliminationRounds(tournamentId, userId, true);
            // Retourner la première ronde créée pour compatibilité avec l'interface
            const firstRound = await database_1.prisma.tournamentRound.findFirst({
                where: { tournamentId },
                orderBy: { roundNumber: 'asc' },
                include: {
                    matches: true,
                },
            });
            return firstRound;
        }
        // Les tournois Swiss et Hybrid utilisent le système de génération ci-dessous
        // Déterminer le numéro de la prochaine ronde
        const nextRoundNumber = tournament.rounds[0]?.roundNumber
            ? tournament.rounds[0].roundNumber + 1
            : 1;
        // Vérifier qu'on ne dépasse pas le nombre de rondes
        // Si numberOfRounds n'est pas défini, calculer basé sur le nombre de joueurs RÉELS, pas maxPlayers
        let maxRounds = tournament.numberOfRounds;
        if (!maxRounds) {
            const approvedPlayerCount = await database_1.prisma.tournamentParticipant.count({
                where: {
                    tournamentId,
                    role: client_1.ParticipantRole.PLAYER,
                    status: client_1.ParticipantStatus.APPROVED,
                },
            });
            maxRounds = SwissPairingService_1.SwissPairingService.calculateNumberOfRounds(approvedPlayerCount);
        }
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
        // Si c'est une ronde d'élimination, marquer les matchs de la ronde précédente comme non-overridable
        if (round.roundType === client_1.RoundType.ELIMINATION) {
            // Trouver tous les matchs qui pointent vers cette ronde (via nextMatchId)
            const matchesInThisRound = await database_1.prisma.tournamentMatch.findMany({
                where: { roundId },
                select: { id: true },
            });
            const matchIds = matchesInThisRound.map(m => m.id);
            if (matchIds.length > 0) {
                // Mettre à jour tous les matchs dont nextMatchId pointe vers un match de cette ronde
                await database_1.prisma.tournamentMatch.updateMany({
                    where: {
                        nextMatchId: { in: matchIds },
                        status: client_1.TournamentMatchStatus.COMPLETED,
                    },
                    data: {
                        canBeOverridden: false,
                    },
                });
            }
        }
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
        // Cannot delete elimination rounds (Top Cut)
        if (round.roundType === client_1.RoundType.ELIMINATION) {
            throw new Error('Cannot delete elimination rounds');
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
        // Get user role
        const user = await database_1.prisma.user.findUnique({
            where: { id: userId },
            select: { role: true },
        });
        const isAdmin = user?.role === 'ADMIN';
        // ADMIN can always edit, others have restrictions
        if (!isAdmin) {
            if (match.round.isPublished) {
                throw new Error('Cannot edit match after round is published');
            }
            // For Single Elimination tournaments, can only edit first round
            if (match.round.roundType === client_1.RoundType.ELIMINATION && match.round.roundNumber !== 1) {
                throw new Error('Cannot edit elimination matches after first round');
            }
        }
        // Determine if the match is now a BYE
        const isNowBye = data.player2Id === null;
        // Prepare base update data using direct ID fields (not relations)
        const updateData = {
            isBye: isNowBye,
        };
        // Update tableNumber if provided
        if (data.tableNumber !== undefined) {
            updateData.tableNumber = data.tableNumber;
        }
        // Update player IDs directly (Prisma allows this for optional foreign keys)
        if (data.player1Id !== undefined) {
            updateData.player1Id = data.player1Id;
        }
        if (data.player2Id !== undefined) {
            updateData.player2Id = data.player2Id;
        }
        // Handle result, winner and status based on BYE status
        if (isNowBye && data.player1Id) {
            // Converting to BYE: set result to BYE, winner to player1, and mark as COMPLETED
            updateData.resultType = 'BYE';
            updateData.winnerId = data.player1Id;
            updateData.status = 'COMPLETED';
        }
        else if (!isNowBye && match.isBye) {
            // Converting from BYE to normal match: clear result, winner, and reset to PENDING
            updateData.resultType = null;
            updateData.winnerId = null;
            updateData.status = 'PENDING';
        }
        await database_1.prisma.tournamentMatch.update({
            where: { id: matchId },
            data: updateData,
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
        // Déterminer si le match peut être override plus tard
        // Pour Swiss: toujours autorisé (n'affecte que le classement)
        // Pour Elimination: seulement si la ronde suivante n'est pas publiée
        let canBeOverridden = true;
        if (match.round.roundType === client_1.RoundType.ELIMINATION && match.nextMatchId) {
            // Vérifier si la ronde suivante est publiée
            const nextMatch = await database_1.prisma.tournamentMatch.findUnique({
                where: { id: match.nextMatchId },
                include: { round: true },
            });
            if (nextMatch?.round?.isPublished) {
                canBeOverridden = false;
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
                canBeOverridden,
            },
        });
        // Mettre à jour les standings (seulement pour les rondes suisses)
        if (match.round.roundType === client_1.RoundType.SWISS) {
            await TournamentStandingsService_1.TournamentStandingsService.updateStandingsForMatch(matchId);
        }
        // Si c'est un match d'élimination avec un gagnant, avancer automatiquement au match suivant
        if (match.round.roundType === client_1.RoundType.ELIMINATION && match.nextMatchId && winnerId) {
            await SingleEliminationService_1.SingleEliminationService.advanceWinner(matchId, winnerId, match.nextMatchId);
            // Si c'est une demi-finale, gérer le match de 3e place
            if (match.round.eliminationRound === 'SEMIFINALS') {
                await this.checkAndSetupThirdPlaceMatch(match.tournamentId);
            }
            // Recalculer les placements finaux après chaque match d'élimination
            await TournamentStandingsService_1.TournamentStandingsService.calculateFinalPlacements(match.tournamentId);
        }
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
        if (match.isBye) {
            throw new Error('Cannot override BYE matches');
        }
        // Check if tournament is COMPLETED
        const tournament = await database_1.prisma.tournament.findUnique({
            where: { id: match.tournamentId },
            select: { status: true },
        });
        if (tournament?.status === client_1.TournamentStatus.COMPLETED) {
            throw new Error('Cannot override results after tournament is completed');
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
        // Si c'est un match d'élimination avec un nextMatchId et que le gagnant a changé
        if (match.round.roundType === client_1.RoundType.ELIMINATION && match.nextMatchId && previousWinnerId !== newWinnerId) {
            // Récupérer le match suivant pour savoir quelle position mettre à jour
            const nextMatch = await database_1.prisma.tournamentMatch.findUnique({
                where: { id: match.nextMatchId },
            });
            if (nextMatch) {
                // Déterminer quelle position de joueur à mettre à jour dans le match suivant
                // Si l'ancien gagnant était player1 du match suivant, mettre à jour player1
                // Si l'ancien gagnant était player2 du match suivant, mettre à jour player2
                const updateData = {};
                if (nextMatch.player1Id === previousWinnerId) {
                    updateData.player1Id = newWinnerId;
                }
                else if (nextMatch.player2Id === previousWinnerId) {
                    updateData.player2Id = newWinnerId;
                }
                // Mettre à jour le match suivant si nécessaire
                if (Object.keys(updateData).length > 0) {
                    // Vérifier si le nouveau match devient un BYE
                    const isNowBye = (updateData.player1Id === null && nextMatch.player2Id === null) ||
                        (nextMatch.player1Id === null && updateData.player2Id === null);
                    updateData.isBye = isNowBye;
                    await database_1.prisma.tournamentMatch.update({
                        where: { id: match.nextMatchId },
                        data: updateData,
                    });
                }
            }
        }
        // Recalculer les standings
        await TournamentStandingsService_1.TournamentStandingsService.recalculateAllStandings(match.tournamentId);
        // Si c'est un match d'élimination, recalculer aussi les placements finaux
        if (match.round.roundType === client_1.RoundType.ELIMINATION) {
            await TournamentStandingsService_1.TournamentStandingsService.calculateFinalPlacements(match.tournamentId);
        }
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
        // Find the last completed match of the player to determine the round after which they dropped
        const lastCompletedMatch = await database_1.prisma.tournamentMatch.findFirst({
            where: {
                tournamentId,
                OR: [
                    { player1Id: droppedPlayerId },
                    { player2Id: droppedPlayerId },
                ],
                status: client_1.TournamentMatchStatus.COMPLETED,
            },
            include: {
                round: true,
            },
            orderBy: {
                round: {
                    roundNumber: 'desc',
                },
            },
        });
        // Use the round number of the last completed match, or 0 if no match was completed
        const droppedAfterRound = lastCompletedMatch?.round.roundNumber || 0;
        // Trouver tous les matchs non terminés du joueur qui drop
        // Only in PUBLISHED rounds - we'll handle unpublished rounds separately
        const publishedRoundMatches = await database_1.prisma.tournamentMatch.findMany({
            where: {
                tournamentId,
                OR: [
                    { player1Id: droppedPlayerId },
                    { player2Id: droppedPlayerId },
                ],
                status: {
                    in: [client_1.TournamentMatchStatus.PENDING, client_1.TournamentMatchStatus.IN_PROGRESS],
                },
                round: {
                    isPublished: true,
                },
            },
            include: {
                round: true,
            },
        });
        // Traiter les matchs des rondes publiées (marquer comme forfait)
        for (const match of publishedRoundMatches) {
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
                // Pour les matchs d'élimination, faire avancer le gagnant au prochain match
                if (match.round.roundType === client_1.RoundType.ELIMINATION && match.nextMatchId) {
                    const { SingleEliminationService } = require('./SingleEliminationService');
                    await SingleEliminationService.advanceWinner(match.id, opponentId, match.nextMatchId);
                }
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
        // For unpublished rounds, remove the player from future matches
        // This is especially important for Single Elimination tournaments
        const unpublishedRoundMatches = await database_1.prisma.tournamentMatch.findMany({
            where: {
                tournamentId,
                OR: [
                    { player1Id: droppedPlayerId },
                    { player2Id: droppedPlayerId },
                ],
                round: {
                    isPublished: false,
                },
            },
        });
        // Remove player from unpublished matches (convert to BYE for opponent)
        for (const match of unpublishedRoundMatches) {
            if (match.player1Id === droppedPlayerId) {
                // Player is player1, set to null (BYE for player2)
                const isBye = match.player2Id !== null;
                await database_1.prisma.tournamentMatch.update({
                    where: { id: match.id },
                    data: {
                        player1Id: null,
                        isBye, // Only set BYE if there's an opponent
                        canBeOverridden: !isBye, // BYE matches cannot be overridden
                    },
                });
            }
            else if (match.player2Id === droppedPlayerId) {
                // Player is player2, set to null (BYE for player1)
                const isBye = match.player1Id !== null;
                await database_1.prisma.tournamentMatch.update({
                    where: { id: match.id },
                    data: {
                        player2Id: null,
                        isBye, // Only set BYE if there's an opponent
                        canBeOverridden: !isBye, // BYE matches cannot be overridden
                    },
                });
            }
        }
        // Marquer le participant comme dropped dans les standings
        // Use upsert in case standings don't exist yet (e.g., before first round)
        await database_1.prisma.tournamentStanding.upsert({
            where: { participantId },
            update: {
                isDropped: true,
                droppedAfterRound: droppedAfterRound,
            },
            create: {
                participantId,
                tournamentId,
                isDropped: true,
                droppedAfterRound: droppedAfterRound,
                matchPoints: 0,
                matchWins: 0,
                matchLosses: 0,
                matchDraws: 0,
                gameWins: 0,
                gameLosses: 0,
                omwPercent: 0,
                gwPercent: 0,
                ogwPercent: 0,
            },
        });
        // Logger l'action de drop
        await TournamentHistoryService_1.TournamentHistoryService.logAction(tournamentId, userId, client_1.TournamentActionType.PLAYER_DROPPED, {
            participantId,
            playerName,
            roundNumber: droppedAfterRound,
            affectedPublishedMatches: publishedRoundMatches.length,
            affectedUnpublishedMatches: unpublishedRoundMatches.length,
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
        // For Single Elimination tournaments
        if (tournament.structure === client_1.TournamentStructure.SINGLE_ELIMINATION) {
            // Check if FINALS is completed
            const finalsRound = await database_1.prisma.tournamentRound.findFirst({
                where: {
                    tournamentId,
                    eliminationRound: 'FINALS',
                },
            });
            if (!finalsRound || !(await this.isRoundCompleted(finalsRound.id))) {
                return false;
            }
            // Check if THIRD_PLACE exists and is completed
            const thirdPlaceRound = await database_1.prisma.tournamentRound.findFirst({
                where: {
                    tournamentId,
                    eliminationRound: 'THIRD_PLACE',
                },
            });
            if (thirdPlaceRound && !(await this.isRoundCompleted(thirdPlaceRound.id))) {
                return false;
            }
            return true;
        }
        // For Hybrid tournaments
        if (tournament.structure === client_1.TournamentStructure.HYBRID) {
            // Check if there are elimination rounds started
            const hasEliminationRounds = await database_1.prisma.tournamentRound.findFirst({
                where: {
                    tournamentId,
                    roundType: client_1.RoundType.ELIMINATION,
                },
            });
            // If elimination rounds started, use same logic as SE
            if (hasEliminationRounds) {
                const finalsRound = await database_1.prisma.tournamentRound.findFirst({
                    where: {
                        tournamentId,
                        eliminationRound: 'FINALS',
                    },
                });
                if (!finalsRound || !(await this.isRoundCompleted(finalsRound.id))) {
                    return false;
                }
                const thirdPlaceRound = await database_1.prisma.tournamentRound.findFirst({
                    where: {
                        tournamentId,
                        eliminationRound: 'THIRD_PLACE',
                    },
                });
                if (thirdPlaceRound && !(await this.isRoundCompleted(thirdPlaceRound.id))) {
                    return false;
                }
                return true;
            }
            // If no elimination rounds, fall through to Swiss logic
        }
        // For Swiss tournaments (or Hybrid without elimination rounds started)
        // Calculer le nombre de rondes basé sur le nombre de joueurs RÉELS, pas maxPlayers
        let maxRounds = tournament.numberOfRounds;
        if (!maxRounds) {
            const approvedPlayerCount = await database_1.prisma.tournamentParticipant.count({
                where: {
                    tournamentId,
                    role: client_1.ParticipantRole.PLAYER,
                    status: client_1.ParticipantStatus.APPROVED,
                },
            });
            maxRounds = SwissPairingService_1.SwissPairingService.calculateNumberOfRounds(approvedPlayerCount);
        }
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
        // Calculer les placements finaux si le tournoi a des rondes d'élimination
        const hasEliminationRounds = await database_1.prisma.tournamentRound.findFirst({
            where: {
                tournamentId,
                roundType: client_1.RoundType.ELIMINATION,
            },
        });
        if (hasEliminationRounds) {
            await TournamentStandingsService_1.TournamentStandingsService.calculateFinalPlacements(tournamentId);
        }
        // Mettre à jour le statut du tournoi
        await database_1.prisma.tournament.update({
            where: { id: tournamentId },
            data: {
                status: 'COMPLETED',
            },
        });
        // Mettre à jour tous les matchs pour qu'ils ne puissent plus être overridden
        await database_1.prisma.tournamentMatch.updateMany({
            where: {
                tournamentId,
                status: client_1.TournamentMatchStatus.COMPLETED,
            },
            data: {
                canBeOverridden: false,
            },
        });
        // Logger l'action
        await TournamentHistoryService_1.TournamentHistoryService.logAction(tournamentId, userId, client_1.TournamentActionType.TOURNAMENT_COMPLETED, {});
        return { success: true };
    }
    /**
     * Vérifie si les deux demi-finales sont terminées et configure le match de 3e place
     */
    static async checkAndSetupThirdPlaceMatch(tournamentId) {
        // Récupérer toutes les demi-finales
        const semifinals = await database_1.prisma.tournamentMatch.findMany({
            where: {
                tournamentId,
                round: {
                    eliminationRound: 'SEMIFINALS',
                },
            },
        });
        // Vérifier que les deux demi-finales sont terminées
        const allComplete = semifinals.every(sf => sf.status === client_1.TournamentMatchStatus.COMPLETED);
        if (!allComplete || semifinals.length !== 2) {
            return; // Pas encore prêt
        }
        // Récupérer les IDs des perdants
        const loser1Id = semifinals[0].player1Id === semifinals[0].winnerId
            ? semifinals[0].player2Id
            : semifinals[0].player1Id;
        const loser2Id = semifinals[1].player1Id === semifinals[1].winnerId
            ? semifinals[1].player2Id
            : semifinals[1].player1Id;
        if (!loser1Id || !loser2Id) {
            return; // Pas de perdants identifiables
        }
        // Configurer le match de 3e place
        await SingleEliminationService_1.SingleEliminationService.handleThirdPlaceMatch(tournamentId, loser1Id, loser2Id);
    }
    /**
     * Génère toutes les rondes d'élimination pour un tournoi Single Elimination
     */
    static async generateEliminationRounds(tournamentId, userId, isRandomSeeded = true) {
        const tournament = await database_1.prisma.tournament.findUnique({
            where: { id: tournamentId },
            include: {
                participants: {
                    where: {
                        status: client_1.ParticipantStatus.APPROVED,
                        role: client_1.ParticipantRole.PLAYER,
                    },
                    select: { userId: true },
                },
            },
        });
        if (!tournament) {
            throw new Error('Tournament not found');
        }
        if (tournament.structure !== client_1.TournamentStructure.SINGLE_ELIMINATION) {
            throw new Error('This method is only for Single Elimination tournaments');
        }
        // Récupérer les joueurs approuvés
        const playerIds = tournament.participants.map(p => p.userId);
        if (playerIds.length < 4) {
            throw new Error('At least 4 players required for Single Elimination');
        }
        // Générer le bracket
        const bracket = SingleEliminationService_1.SingleEliminationService.generateBracket(playerIds, isRandomSeeded, tournament.thirdPlaceMatch);
        // Déterminer le format de match (utiliser topCutMatchFormat si défini, sinon matchFormat)
        const matchFormat = tournament.topCutMatchFormat || tournament.matchFormat;
        // Créer toutes les rondes et matches
        await SingleEliminationService_1.SingleEliminationService.createEliminationRounds(tournamentId, bracket, matchFormat, 1);
        // Logger l'action
        await TournamentHistoryService_1.TournamentHistoryService.logAction(tournamentId, userId, client_1.TournamentActionType.ROUND_GENERATED, { roundCount: bracket.totalRounds });
        return { success: true, roundCount: bracket.totalRounds };
    }
    /**
     * Démarre la phase de Top Cut pour un tournoi Hybrid
     */
    static async startTopCut(tournamentId, userId) {
        const tournament = await database_1.prisma.tournament.findUnique({
            where: { id: tournamentId },
            include: {
                rounds: {
                    where: { roundType: client_1.RoundType.SWISS },
                    orderBy: { roundNumber: 'desc' },
                    take: 1,
                },
            },
        });
        if (!tournament) {
            throw new Error('Tournament not found');
        }
        if (tournament.structure !== client_1.TournamentStructure.HYBRID) {
            throw new Error('This method is only for Hybrid tournaments');
        }
        if (tournament.eliminationStartRound !== null) {
            throw new Error('Top Cut has already been started');
        }
        if (!tournament.topCutSize) {
            throw new Error('Top Cut size is not configured');
        }
        // Vérifier que toutes les rondes suisses sont terminées
        const swissRounds = await database_1.prisma.tournamentRound.findMany({
            where: {
                tournamentId,
                roundType: client_1.RoundType.SWISS,
            },
            include: {
                matches: true,
            },
        });
        const allSwissRoundsComplete = swissRounds.every(round => round.matches.every(match => match.status === client_1.TournamentMatchStatus.COMPLETED));
        if (!allSwissRoundsComplete) {
            throw new Error('All Swiss rounds must be completed before starting Top Cut');
        }
        // Récupérer les top X joueurs selon les standings
        const standings = await TournamentStandingsService_1.TournamentStandingsService.getTopCutPlayers(tournamentId, tournament.topCutSize);
        if (standings.length < tournament.topCutSize) {
            throw new Error(`Not enough players for Top ${tournament.topCutSize}. Found: ${standings.length}`);
        }
        // Générer le bracket avec seeding basé sur les standings
        const playerIds = standings.map(s => s.participant.userId);
        const bracket = SingleEliminationService_1.SingleEliminationService.generateBracket(playerIds, false, // Pas aléatoire, utiliser l'ordre des standings
        tournament.thirdPlaceMatch);
        // Déterminer le format de match pour le top cut
        const matchFormat = tournament.topCutMatchFormat || tournament.matchFormat;
        // Calculer le numéro de ronde de départ (après les rondes suisses)
        const lastSwissRoundNumber = tournament.rounds[0]?.roundNumber || 0;
        const eliminationStartRound = lastSwissRoundNumber + 1;
        // Créer toutes les rondes d'élimination
        await SingleEliminationService_1.SingleEliminationService.createEliminationRounds(tournamentId, bracket, matchFormat, eliminationStartRound);
        // Mettre à jour le tournoi
        await database_1.prisma.tournament.update({
            where: { id: tournamentId },
            data: {
                eliminationStartRound,
            },
        });
        // Logger l'action
        await TournamentHistoryService_1.TournamentHistoryService.logAction(tournamentId, userId, client_1.TournamentActionType.ROUND_GENERATED, {
            message: `Top ${tournament.topCutSize} started`,
            eliminationStartRound,
        });
        return {
            success: true,
            eliminationStartRound,
            topCutSize: tournament.topCutSize,
            qualifiedPlayers: playerIds,
        };
    }
}
exports.TournamentMatchService = TournamentMatchService;
//# sourceMappingURL=TournamentMatchService.js.map