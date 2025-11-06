"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SwissPairingService = void 0;
const database_1 = require("../../config/database");
const client_1 = require("@prisma/client");
class SwissPairingService {
    /**
     * Génère les pairages pour une ronde Swiss
     * @param tournamentId ID du tournoi
     * @param roundNumber Numéro de la ronde à générer
     * @returns Liste des pairages
     */
    static async generatePairings(tournamentId, roundNumber) {
        // 1. Récupérer tous les participants joueurs actifs (approuvés et non droppés)
        const participants = await database_1.prisma.tournamentParticipant.findMany({
            where: {
                tournamentId,
                role: client_1.ParticipantRole.PLAYER,
                status: client_1.ParticipantStatus.APPROVED,
            },
            include: {
                standing: true,
            },
        });
        // Filtrer les joueurs non droppés
        const activePlayers = participants.filter((p) => !p.standing?.isDropped);
        if (activePlayers.length === 0) {
            throw new Error('No active players in tournament');
        }
        // 2. Récupérer l'historique des matchs pour éviter les rematches
        const previousMatches = await database_1.prisma.tournamentMatch.findMany({
            where: {
                tournamentId,
                isBye: false, // Ignorer les byes pour l'historique des opposants
            },
            select: {
                player1Id: true,
                player2Id: true,
            },
        });
        // 2b. Récupérer l'historique des BYE séparément
        const previousByes = await database_1.prisma.tournamentMatch.findMany({
            where: {
                tournamentId,
                isBye: true,
            },
            select: {
                player1Id: true,
                player2Id: true,
            },
        });
        // 3. Construire les données des joueurs
        const players = activePlayers.map((participant) => {
            const standing = participant.standing;
            const previousOpponentIds = new Set();
            // Ajouter les opposants précédents
            previousMatches.forEach((match) => {
                if (match.player1Id === participant.userId && match.player2Id) {
                    previousOpponentIds.add(match.player2Id);
                }
                else if (match.player2Id === participant.userId && match.player1Id) {
                    previousOpponentIds.add(match.player1Id);
                }
            });
            // Vérifier si le joueur a déjà eu un bye
            const hasHadBye = previousByes.some((match) => match.player1Id === participant.userId ||
                match.player2Id === participant.userId);
            return {
                id: participant.id,
                participantId: participant.id,
                userId: participant.userId,
                matchPoints: standing?.matchPoints || 0,
                omwPercent: standing?.omwPercent || 0,
                previousOpponentIds,
                hasHadBye,
            };
        });
        // 4. Trier les joueurs par points, puis par OMW% (tie-breaker)
        players.sort((a, b) => {
            if (b.matchPoints !== a.matchPoints) {
                return b.matchPoints - a.matchPoints;
            }
            return b.omwPercent - a.omwPercent;
        });
        // 5. Générer les pairages Swiss
        const pairings = this.pairPlayers(players);
        return pairings;
    }
    /**
     * Algorithme de pairage Swiss
     * Groupe les joueurs par brackets (même nombre de points) et appaire dans chaque bracket
     */
    static pairPlayers(players) {
        const pairings = [];
        const unpaired = new Set(players.map((p) => p.userId));
        // Si le nombre de joueurs est impair, assigner le BYE dès le début
        // Prioriser les joueurs avec le moins de points qui n'ont jamais eu de BYE
        if (players.length % 2 === 1) {
            // Trier par points (ascendant) pour donner le BYE au joueur le plus bas
            const sortedForBye = [...players].sort((a, b) => {
                // D'abord, prioriser ceux qui n'ont jamais eu de BYE
                if (a.hasHadBye !== b.hasHadBye) {
                    return a.hasHadBye ? 1 : -1;
                }
                // Ensuite, donner le BYE au joueur avec le moins de points
                return a.matchPoints - b.matchPoints;
            });
            const byePlayer = sortedForBye[0];
            pairings.push({
                player1Id: byePlayer.userId,
                player2Id: null, // bye
            });
            unpaired.delete(byePlayer.userId);
        }
        // Grouper les joueurs par brackets (même nombre de points)
        const brackets = new Map();
        players.forEach((player) => {
            if (unpaired.has(player.userId)) {
                if (!brackets.has(player.matchPoints)) {
                    brackets.set(player.matchPoints, []);
                }
                brackets.get(player.matchPoints).push(player);
            }
        });
        // Pairer dans chaque bracket, en commençant par le plus haut
        const sortedBrackets = Array.from(brackets.entries()).sort(([a], [b]) => b - a);
        for (const [_, bracketPlayers] of sortedBrackets) {
            this.pairBracket(bracketPlayers, unpaired, pairings);
        }
        // Gérer les joueurs restants (ne devrait plus arriver avec le BYE assigné au début)
        if (unpaired.size > 1) {
            // Si plusieurs joueurs restent, on les appaire de force
            const remainingPlayers = players.filter((p) => unpaired.has(p.userId));
            for (let i = 0; i < remainingPlayers.length - 1; i += 2) {
                pairings.push({
                    player1Id: remainingPlayers[i].userId,
                    player2Id: remainingPlayers[i + 1].userId,
                });
            }
            // S'il en reste un, bye (ne devrait pas arriver)
            if (remainingPlayers.length % 2 === 1) {
                const playerWithoutBye = remainingPlayers.find(p => !p.hasHadBye);
                const byePlayer = playerWithoutBye || remainingPlayers[remainingPlayers.length - 1];
                pairings.push({
                    player1Id: byePlayer.userId,
                    player2Id: null,
                });
            }
        }
        else if (unpaired.size === 1) {
            // Un seul joueur reste (ne devrait pas arriver avec le BYE assigné au début)
            const byePlayer = players.find((p) => unpaired.has(p.userId));
            pairings.push({
                player1Id: byePlayer.userId,
                player2Id: null,
            });
        }
        return pairings;
    }
    /**
     * Appaire les joueurs dans un bracket (même nombre de points)
     * Utilise un algorithme greedy pour éviter les rematches
     */
    static pairBracket(bracketPlayers, unpaired, pairings) {
        const bracket = bracketPlayers.filter((p) => unpaired.has(p.userId));
        while (bracket.length >= 2) {
            const player1 = bracket[0];
            let paired = false;
            // Essayer de trouver un adversaire qui n'a pas encore joué contre player1
            for (let i = 1; i < bracket.length; i++) {
                const player2 = bracket[i];
                if (!player1.previousOpponentIds.has(player2.userId)) {
                    // Pairage trouvé !
                    pairings.push({
                        player1Id: player1.userId,
                        player2Id: player2.userId,
                    });
                    unpaired.delete(player1.userId);
                    unpaired.delete(player2.userId);
                    bracket.splice(i, 1); // Retirer player2
                    bracket.shift(); // Retirer player1
                    paired = true;
                    break;
                }
            }
            // Si on n'a pas trouvé d'adversaire sans rematch, pairer avec le premier disponible
            if (!paired && bracket.length >= 2) {
                const player2 = bracket[1];
                pairings.push({
                    player1Id: player1.userId,
                    player2Id: player2.userId,
                });
                unpaired.delete(player1.userId);
                unpaired.delete(player2.userId);
                bracket.splice(1, 1); // Retirer player2
                bracket.shift(); // Retirer player1
            }
            else if (!paired) {
                // Un seul joueur reste dans ce bracket, on le laisse pour un bracket inférieur
                break;
            }
        }
    }
    /**
     * Calcule le nombre de rondes recommandé en fonction du nombre de joueurs
     * Basé sur les standards des tournois Lorcana/Magic
     */
    static calculateNumberOfRounds(playerCount) {
        if (playerCount <= 8)
            return 3;
        if (playerCount <= 16)
            return 4;
        if (playerCount <= 32)
            return 5;
        if (playerCount <= 64)
            return 6;
        if (playerCount <= 128)
            return 7;
        if (playerCount <= 226)
            return 8;
        return 9;
    }
    /**
     * Assigne des numéros de tables aux pairages
     * Tables assignées par ordre de classement (meilleurs joueurs = table 1)
     */
    static assignTableNumbers(pairings) {
        const tableNumbers = new Map();
        let tableNumber = 1;
        pairings.forEach((pairing) => {
            tableNumbers.set(pairing, tableNumber++);
        });
        return tableNumbers;
    }
}
exports.SwissPairingService = SwissPairingService;
//# sourceMappingURL=SwissPairingService.js.map