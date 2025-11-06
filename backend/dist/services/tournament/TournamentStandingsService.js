"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TournamentStandingsService = void 0;
const database_1 = require("../../config/database");
const client_1 = require("@prisma/client");
class TournamentStandingsService {
    /**
     * Initialise les standings pour tous les participants d'un tournoi
     */
    static async initializeStandings(tournamentId) {
        const participants = await database_1.prisma.tournamentParticipant.findMany({
            where: {
                tournamentId,
                role: 'PLAYER',
                status: 'APPROVED',
            },
        });
        for (const participant of participants) {
            await database_1.prisma.tournamentStanding.upsert({
                where: { participantId: participant.id },
                create: {
                    tournamentId,
                    participantId: participant.id,
                },
                update: {},
            });
        }
    }
    /**
     * Met à jour les standings après un match terminé
     */
    static async updateStandingsForMatch(matchId) {
        const match = await database_1.prisma.tournamentMatch.findUnique({
            where: { id: matchId },
            include: {
                tournament: {
                    select: {
                        matchFormat: true,
                    },
                },
            },
        });
        if (!match || !match.resultType) {
            return;
        }
        const player1Id = match.player1Id;
        const player2Id = match.player2Id;
        if (!player1Id)
            return;
        // Récupérer les standings
        const player1Standing = await this.getOrCreateStanding(match.tournamentId, player1Id);
        const player2Standing = player2Id
            ? await this.getOrCreateStanding(match.tournamentId, player2Id)
            : null;
        // Calculer les points en fonction du résultat
        let { player1Points, player2Points, player1GameWins, player2GameWins, player1GameLosses, player2GameLosses } = this.calculatePoints(match.resultType, match.isBye, match.tournament.matchFormat);
        // Si player2 a gagné, inverser les points et games
        // (calculatePoints assume toujours que player1 gagne)
        if (match.winnerId && player2Id && match.winnerId === player2Id) {
            const temp = {
                points: player1Points,
                gameWins: player1GameWins,
                gameLosses: player1GameLosses,
            };
            player1Points = player2Points;
            player1GameWins = player2GameWins;
            player1GameLosses = player2GameLosses;
            player2Points = temp.points;
            player2GameWins = temp.gameWins;
            player2GameLosses = temp.gameLosses;
        }
        // Mettre à jour player1
        await this.updatePlayerStanding(player1Standing.id, player1Points, player1GameWins, player1GameLosses);
        // Mettre à jour player2 (si pas un bye)
        if (player2Standing) {
            await this.updatePlayerStanding(player2Standing.id, player2Points, player2GameWins, player2GameLosses);
        }
        // Recalculer les tie-breakers pour tout le tournoi
        await this.recalculateTieBreakers(match.tournamentId);
    }
    /**
     * Calcule les points d'un match
     */
    static calculatePoints(resultType, isBye, matchFormat) {
        if (isBye) {
            // Pour un BYE, donner autant de games que nécessaire pour gagner le match
            const gamesForBye = matchFormat === 'BO1' ? 1 : matchFormat === 'BO3' ? 2 : 3;
            return {
                player1Points: 3,
                player2Points: 0,
                player1GameWins: gamesForBye,
                player2GameWins: 0,
                player1GameLosses: 0,
                player2GameLosses: 0,
            };
        }
        switch (resultType) {
            case client_1.MatchResultType.WIN_1_0:
                return {
                    player1Points: 3,
                    player2Points: 0,
                    player1GameWins: 1,
                    player2GameWins: 0,
                    player1GameLosses: 0,
                    player2GameLosses: 1,
                };
            case client_1.MatchResultType.WIN_2_0:
                return {
                    player1Points: 3,
                    player2Points: 0,
                    player1GameWins: 2,
                    player2GameWins: 0,
                    player1GameLosses: 0,
                    player2GameLosses: 2,
                };
            case client_1.MatchResultType.WIN_2_1:
                return {
                    player1Points: 3,
                    player2Points: 0,
                    player1GameWins: 2,
                    player2GameWins: 1,
                    player1GameLosses: 1,
                    player2GameLosses: 2,
                };
            case client_1.MatchResultType.WIN_3_0:
                return {
                    player1Points: 3,
                    player2Points: 0,
                    player1GameWins: 3,
                    player2GameWins: 0,
                    player1GameLosses: 0,
                    player2GameLosses: 3,
                };
            case client_1.MatchResultType.WIN_3_1:
                return {
                    player1Points: 3,
                    player2Points: 0,
                    player1GameWins: 3,
                    player2GameWins: 1,
                    player1GameLosses: 1,
                    player2GameLosses: 3,
                };
            case client_1.MatchResultType.WIN_3_2:
                return {
                    player1Points: 3,
                    player2Points: 0,
                    player1GameWins: 3,
                    player2GameWins: 2,
                    player1GameLosses: 2,
                    player2GameLosses: 3,
                };
            case client_1.MatchResultType.DRAW:
                return {
                    player1Points: 1,
                    player2Points: 1,
                    player1GameWins: 1,
                    player2GameWins: 1,
                    player1GameLosses: 1,
                    player2GameLosses: 1,
                };
            case client_1.MatchResultType.WIN_BY_FORFEIT:
                // Victoire par forfait: 3 points, autant de games que nécessaire pour gagner
                const gamesForForfeit = matchFormat === 'BO1' ? 1 : matchFormat === 'BO3' ? 2 : 3;
                return {
                    player1Points: 3,
                    player2Points: 0,
                    player1GameWins: gamesForForfeit,
                    player2GameWins: 0,
                    player1GameLosses: 0,
                    player2GameLosses: gamesForForfeit,
                };
            default:
                return {
                    player1Points: 0,
                    player2Points: 0,
                    player1GameWins: 0,
                    player2GameWins: 0,
                    player1GameLosses: 0,
                    player2GameLosses: 0,
                };
        }
    }
    /**
     * Met à jour le standing d'un joueur
     */
    static async updatePlayerStanding(standingId, pointsToAdd, gameWinsToAdd, gameLossesToAdd) {
        const standing = await database_1.prisma.tournamentStanding.findUnique({
            where: { id: standingId },
        });
        if (!standing)
            return;
        let matchWinsInc = 0;
        let matchLossesInc = 0;
        let matchDrawsInc = 0;
        if (pointsToAdd === 3)
            matchWinsInc = 1;
        else if (pointsToAdd === 0)
            matchLossesInc = 1;
        else if (pointsToAdd === 1)
            matchDrawsInc = 1;
        await database_1.prisma.tournamentStanding.update({
            where: { id: standingId },
            data: {
                matchPoints: { increment: pointsToAdd },
                matchWins: { increment: matchWinsInc },
                matchLosses: { increment: matchLossesInc },
                matchDraws: { increment: matchDrawsInc },
                gameWins: { increment: gameWinsToAdd },
                gameLosses: { increment: gameLossesToAdd },
            },
        });
    }
    /**
     * Recalcule les tie-breakers pour tous les joueurs
     */
    static async recalculateTieBreakers(tournamentId) {
        const standings = await database_1.prisma.tournamentStanding.findMany({
            where: { tournamentId },
            include: {
                participant: {
                    include: {
                        user: true,
                    },
                },
            },
        });
        // Récupérer tous les matchs
        const matches = await database_1.prisma.tournamentMatch.findMany({
            where: { tournamentId },
        });
        for (const standing of standings) {
            const userId = standing.participant.userId;
            // Trouver tous les adversaires
            const opponentIds = matches
                .filter((m) => (m.player1Id === userId || m.player2Id === userId) && !m.isBye)
                .map((m) => (m.player1Id === userId ? m.player2Id : m.player1Id))
                .filter((id) => id !== null);
            // Calculer OMW%
            const omw = await this.calculateOMW(opponentIds, standings.filter((s) => opponentIds.includes(s.participant.userId)));
            // Calculer GW%
            const gw = this.calculateGW(standing.gameWins, standing.gameLosses);
            // Calculer OGW%
            const ogw = await this.calculateOGW(opponentIds, standings.filter((s) => opponentIds.includes(s.participant.userId)));
            await database_1.prisma.tournamentStanding.update({
                where: { id: standing.id },
                data: {
                    omwPercent: omw,
                    gwPercent: gw,
                    ogwPercent: ogw,
                },
            });
        }
    }
    /**
     * Calcule l'Opponent Match Win percentage (minimum 33.33%)
     */
    static async calculateOMW(opponentIds, opponentStandings) {
        if (opponentIds.length === 0)
            return 0;
        let totalMatchWinPercent = 0;
        for (const opponent of opponentStandings) {
            const totalMatches = opponent.matchWins + opponent.matchLosses + opponent.matchDraws;
            const winPercent = totalMatches > 0 ? opponent.matchWins / totalMatches : 0;
            // Minimum 33.33% par adversaire
            totalMatchWinPercent += Math.max(winPercent, 0.3333);
        }
        return totalMatchWinPercent / opponentIds.length;
    }
    /**
     * Calcule le Game Win percentage (minimum 33.33%)
     */
    static calculateGW(gameWins, gameLosses) {
        const totalGames = gameWins + gameLosses;
        if (totalGames === 0)
            return 0;
        const gwPercent = gameWins / totalGames;
        return Math.max(gwPercent, 0.3333);
    }
    /**
     * Calcule l'Opponent Game Win percentage
     */
    static async calculateOGW(opponentIds, opponentStandings) {
        if (opponentIds.length === 0)
            return 0;
        let totalGameWinPercent = 0;
        for (const opponent of opponentStandings) {
            const totalGames = opponent.gameWins + opponent.gameLosses;
            const gwPercent = totalGames > 0 ? opponent.gameWins / totalGames : 0;
            totalGameWinPercent += Math.max(gwPercent, 0.3333);
        }
        return totalGameWinPercent / opponentIds.length;
    }
    /**
     * Recalcule tous les standings d'un tournoi depuis zéro
     */
    static async recalculateAllStandings(tournamentId) {
        // Réinitialiser tous les standings
        await database_1.prisma.tournamentStanding.updateMany({
            where: { tournamentId },
            data: {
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
        // Recalculer à partir de tous les matchs
        const matches = await database_1.prisma.tournamentMatch.findMany({
            where: {
                tournamentId,
                status: 'COMPLETED',
            },
        });
        for (const match of matches) {
            await this.updateStandingsForMatch(match.id);
        }
    }
    /**
     * Récupère ou crée un standing
     */
    static async getOrCreateStanding(tournamentId, userId) {
        const participant = await database_1.prisma.tournamentParticipant.findFirst({
            where: {
                tournamentId,
                userId,
                role: 'PLAYER',
            },
        });
        if (!participant) {
            throw new Error('Participant not found');
        }
        return await database_1.prisma.tournamentStanding.upsert({
            where: { participantId: participant.id },
            create: {
                tournamentId,
                participantId: participant.id,
            },
            update: {},
        });
    }
    /**
     * Récupère les standings triés d'un tournoi
     */
    static async getStandings(tournamentId) {
        // Get tournament structure to determine sort order
        const tournament = await database_1.prisma.tournament.findUnique({
            where: { id: tournamentId },
            select: { structure: true },
        });
        // For Single Elimination tournaments, only sort by finalPlacement
        // For Swiss/Hybrid, use Swiss tiebreakers (matchPoints, OMW%, etc.)
        if (tournament?.structure === 'SINGLE_ELIMINATION') {
            return await database_1.prisma.tournamentStanding.findMany({
                where: { tournamentId },
                include: {
                    participant: {
                        include: {
                            user: true,
                            tournamentDeck: true,
                        },
                    },
                },
                orderBy: [
                    { finalPlacement: 'asc' }, // Only sort by placement for SE
                ],
            });
        }
        // For Swiss/Hybrid tournaments
        return await database_1.prisma.tournamentStanding.findMany({
            where: { tournamentId },
            include: {
                participant: {
                    include: {
                        user: true,
                        tournamentDeck: true,
                    },
                },
            },
            orderBy: [
                { finalPlacement: 'asc' }, // 1er d'abord (si défini)
                { matchPoints: 'desc' },
                { omwPercent: 'desc' },
                { gwPercent: 'desc' },
                { ogwPercent: 'desc' },
            ],
        });
    }
    /**
     * Calcule et met à jour les placements finaux basés sur les résultats du bracket d'élimination
     */
    static async calculateFinalPlacements(tournamentId) {
        // Récupérer toutes les rondes d'élimination
        const eliminationRounds = await database_1.prisma.tournamentRound.findMany({
            where: {
                tournamentId,
                roundType: 'ELIMINATION',
            },
            include: {
                matches: {
                    include: {
                        player1: true,
                        player2: true,
                        winner: true,
                    },
                },
            },
            orderBy: {
                roundNumber: 'desc', // Commence par les rondes finales
            },
        });
        if (eliminationRounds.length === 0)
            return;
        const placements = new Map();
        for (const round of eliminationRounds) {
            for (const match of round.matches) {
                // Finale (FINALS)
                if (round.eliminationRound === 'FINALS') {
                    if (match.winnerId && match.player1Id && match.player2Id) {
                        placements.set(match.winnerId, 1); // 1er
                        const loserId = match.player1Id === match.winnerId ? match.player2Id : match.player1Id;
                        placements.set(loserId, 2); // 2ème
                    }
                }
                // Match pour la 3ème place
                else if (round.eliminationRound === 'THIRD_PLACE') {
                    if (match.winnerId && match.player1Id && match.player2Id) {
                        placements.set(match.winnerId, 3); // 3ème
                        const loserId = match.player1Id === match.winnerId ? match.player2Id : match.player1Id;
                        placements.set(loserId, 4); // 4ème
                    }
                }
                // Demi-finales (SEMIFINALS)
                else if (round.eliminationRound === 'SEMIFINALS') {
                    // Les perdants des demi-finales sont 3-4 (si pas de match 3ème place) ou 5-6
                    if (match.winnerId && match.player1Id && match.player2Id) {
                        const loserId = match.player1Id === match.winnerId ? match.player2Id : match.player1Id;
                        // Si pas déjà placé (par le match 3ème place), placer en 3-4
                        if (!placements.has(loserId)) {
                            const existingPlacement3or4 = Array.from(placements.values()).filter(p => p === 3 || p === 4).length;
                            if (existingPlacement3or4 === 0) {
                                placements.set(loserId, 3);
                            }
                            else {
                                placements.set(loserId, 4);
                            }
                        }
                    }
                }
                // Quarts de finale (QUARTERFINALS)
                else if (round.eliminationRound === 'QUARTERFINALS') {
                    if (match.winnerId && match.player1Id && match.player2Id) {
                        const loserId = match.player1Id === match.winnerId ? match.player2Id : match.player1Id;
                        if (!placements.has(loserId)) {
                            // Les perdants des quarts sont 5-8
                            const existingTop8 = Array.from(placements.values()).filter(p => p >= 5 && p <= 8).length;
                            placements.set(loserId, 5 + existingTop8);
                        }
                    }
                }
                // Round of 16
                else if (round.eliminationRound === 'ROUND_OF_16') {
                    if (match.winnerId && match.player1Id && match.player2Id) {
                        const loserId = match.player1Id === match.winnerId ? match.player2Id : match.player1Id;
                        if (!placements.has(loserId)) {
                            // Les perdants des R16 sont 9-16
                            const existingTop16 = Array.from(placements.values()).filter(p => p >= 9 && p <= 16).length;
                            placements.set(loserId, 9 + existingTop16);
                        }
                    }
                }
            }
        }
        // Mettre à jour les standings avec les placements finaux et recalculer les wins/losses
        for (const [userId, placement] of placements.entries()) {
            const participant = await database_1.prisma.tournamentParticipant.findFirst({
                where: {
                    tournamentId,
                    userId,
                    role: 'PLAYER',
                },
            });
            if (participant) {
                // Count total wins and losses in elimination matches
                const allMatches = await database_1.prisma.tournamentMatch.findMany({
                    where: {
                        tournamentId,
                        OR: [
                            { player1Id: userId },
                            { player2Id: userId },
                        ],
                        round: {
                            roundType: 'ELIMINATION',
                        },
                        status: 'COMPLETED',
                    },
                });
                let eliminationWins = 0;
                let eliminationLosses = 0;
                for (const match of allMatches) {
                    if (match.winnerId === userId) {
                        eliminationWins++;
                    }
                    else if (match.winnerId && !match.isBye) {
                        // Lost the match (and it's not a bye)
                        eliminationLosses++;
                    }
                }
                // Get current standing to preserve Swiss stats
                const currentStanding = await database_1.prisma.tournamentStanding.findUnique({
                    where: { participantId: participant.id },
                });
                if (currentStanding) {
                    // Calculate total wins/losses including elimination matches
                    // We need to recalculate from scratch for elimination tournaments
                    const tournament = await database_1.prisma.tournament.findUnique({
                        where: { id: tournamentId },
                    });
                    let totalWins = eliminationWins;
                    let totalLosses = eliminationLosses;
                    // For Hybrid tournaments, include Swiss round stats
                    if (tournament?.structure === 'HYBRID') {
                        // Get Swiss matches
                        const swissMatches = await database_1.prisma.tournamentMatch.findMany({
                            where: {
                                tournamentId,
                                OR: [
                                    { player1Id: userId },
                                    { player2Id: userId },
                                ],
                                round: {
                                    roundType: 'SWISS',
                                },
                                status: 'COMPLETED',
                            },
                        });
                        for (const match of swissMatches) {
                            if (match.winnerId === userId) {
                                totalWins++;
                            }
                            else if (match.winnerId && !match.isBye) {
                                totalLosses++;
                            }
                        }
                    }
                    await database_1.prisma.tournamentStanding.updateMany({
                        where: {
                            participantId: participant.id,
                        },
                        data: {
                            finalPlacement: placement,
                            matchWins: totalWins,
                            matchLosses: totalLosses,
                        },
                    });
                }
            }
        }
    }
    /**
     * Récupère les X meilleurs joueurs pour le Top Cut (mode Hybride)
     * Les joueurs sont triés selon les standings suisses (matchPoints, OMW%, GW%, OGW%)
     */
    static async getTopCutPlayers(tournamentId, topCutSize) {
        const standings = await database_1.prisma.tournamentStanding.findMany({
            where: {
                tournamentId,
                isDropped: false,
                participant: {
                    role: 'PLAYER',
                },
            },
            include: {
                participant: {
                    include: {
                        user: {
                            select: {
                                id: true,
                                username: true,
                                discordUsername: true,
                                avatar: true,
                            },
                        },
                        tournamentDeck: true,
                    },
                },
            },
            orderBy: [
                { matchPoints: 'desc' },
                { omwPercent: 'desc' },
                { gwPercent: 'desc' },
                { ogwPercent: 'desc' },
            ],
            take: topCutSize,
        });
        return standings;
    }
}
exports.TournamentStandingsService = TournamentStandingsService;
//# sourceMappingURL=TournamentStandingsService.js.map