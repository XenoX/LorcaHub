"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SingleEliminationService = void 0;
const database_1 = require("../../config/database");
const client_1 = require("@prisma/client");
class SingleEliminationService {
    /**
     * Calculate the bracket size (next power of 2 >= player count)
     */
    static calculateBracketSize(playerCount) {
        return Math.pow(2, Math.ceil(Math.log2(playerCount)));
    }
    /**
     * Calculate number of rounds needed for a bracket
     */
    static calculateRounds(bracketSize) {
        return Math.log2(bracketSize);
    }
    /**
     * Get the round name based on number of matches in that round
     */
    static getRoundName(matchesInRound) {
        switch (matchesInRound) {
            case 1:
                return 'FINALS';
            case 2:
                return 'SEMIFINALS';
            case 4:
                return 'QUARTERFINALS';
            case 8:
                return 'ROUND_OF_16';
            case 16:
                return 'ROUND_OF_32';
            case 32:
                return 'ROUND_OF_64';
            default:
                return `ROUND_${matchesInRound * 2}`;
        }
    }
    /**
     * Generate seeding for players
     * Standard bracket seeding: 1 vs last, 2 vs second-to-last, etc.
     */
    static generateSeeding(playerIds, isRandomSeeded) {
        if (isRandomSeeded) {
            // Random shuffle
            const shuffled = [...playerIds].sort(() => Math.random() - 0.5);
            return shuffled.map((id, index) => ({
                id,
                seed: index + 1,
            }));
        }
        else {
            // Ordered seeding (based on standings for hybrid mode)
            return playerIds.map((id, index) => ({
                id,
                seed: index + 1,
            }));
        }
    }
    /**
     * Standard bracket pairing algorithm
     * Seeds are paired as: 1-n, 2-(n-1), 3-(n-2), etc.
     */
    static generateBracketPairings(players, bracketSize) {
        const matches = [];
        const playersMap = new Map(players.map(p => [p.seed, p]));
        // Calculate number of first round matches
        const firstRoundMatches = bracketSize / 2;
        let bracketPosition = 1;
        // Generate first round pairings with standard bracket seeding
        for (let i = 1; i <= firstRoundMatches; i++) {
            const seed1 = i;
            const seed2 = bracketSize - i + 1;
            const player1 = playersMap.get(seed1);
            const player2 = playersMap.get(seed2);
            matches.push({
                roundNumber: 1,
                bracketPosition: bracketPosition++,
                player1,
                player2,
            });
        }
        // Generate subsequent rounds (matches without players yet)
        let currentRoundMatches = firstRoundMatches;
        let currentRound = 2;
        let currentBracketPosition = bracketPosition;
        while (currentRoundMatches > 1) {
            currentRoundMatches = currentRoundMatches / 2;
            for (let i = 0; i < currentRoundMatches; i++) {
                matches.push({
                    roundNumber: currentRound,
                    bracketPosition: currentBracketPosition++,
                });
            }
            currentRound++;
        }
        // Link matches (set nextMatchId relationships)
        let previousRoundStart = 0;
        let currentRoundStart = firstRoundMatches;
        let matchesInPreviousRound = firstRoundMatches;
        for (let round = 2; round <= this.calculateRounds(bracketSize); round++) {
            const matchesInCurrentRound = matchesInPreviousRound / 2;
            for (let i = 0; i < matchesInPreviousRound; i++) {
                const previousMatch = matches[previousRoundStart + i];
                const nextMatchIndex = currentRoundStart + Math.floor(i / 2);
                previousMatch.nextMatchBracketPosition = matches[nextMatchIndex].bracketPosition;
            }
            previousRoundStart = currentRoundStart;
            currentRoundStart += matchesInCurrentRound;
            matchesInPreviousRound = matchesInCurrentRound;
        }
        return matches;
    }
    /**
     * Generate complete bracket structure
     */
    static generateBracket(playerIds, isRandomSeeded = true, includeThirdPlaceMatch = true) {
        const playerCount = playerIds.length;
        const bracketSize = this.calculateBracketSize(playerCount);
        const totalRounds = this.calculateRounds(bracketSize);
        // Generate seeded players
        const seededPlayers = this.generateSeeding(playerIds, isRandomSeeded);
        // If fewer players than bracket size, add BYEs to top seeds
        const playersWithByes = [];
        for (let seed = 1; seed <= bracketSize; seed++) {
            const player = seededPlayers.find(p => p.seed === seed);
            if (player) {
                playersWithByes.push(player);
            }
            // BYE will be represented as missing player2
        }
        // Generate bracket matches
        const matches = this.generateBracketPairings(playersWithByes, bracketSize);
        // Generate third place match if requested
        let thirdPlaceMatch;
        if (includeThirdPlaceMatch) {
            // The third place match is between the losers of the two semifinals
            const semifinals = matches.filter(m => m.roundNumber === totalRounds - 1);
            thirdPlaceMatch = {
                roundNumber: totalRounds + 1, // After finals
                bracketPosition: matches.length + 1,
                isThirdPlaceMatch: true,
            };
        }
        return {
            totalRounds: includeThirdPlaceMatch ? totalRounds + 1 : totalRounds,
            matches,
            thirdPlaceMatch,
        };
    }
    /**
     * Create all elimination rounds and matches in database
     */
    static async createEliminationRounds(tournamentId, bracket, matchFormat, startingRoundNumber = 1) {
        const rounds = new Map(); // roundNumber -> roundId
        // Group matches by round
        const matchesByRound = new Map();
        for (const match of bracket.matches) {
            if (!matchesByRound.has(match.roundNumber)) {
                matchesByRound.set(match.roundNumber, []);
            }
            matchesByRound.get(match.roundNumber).push(match);
        }
        // Add third place match to its own round if it exists
        if (bracket.thirdPlaceMatch) {
            matchesByRound.set(bracket.thirdPlaceMatch.roundNumber, [bracket.thirdPlaceMatch]);
        }
        // Create rounds in order
        const sortedRoundNumbers = Array.from(matchesByRound.keys()).sort((a, b) => a - b);
        for (const roundNumber of sortedRoundNumbers) {
            const matchesInRound = matchesByRound.get(roundNumber);
            const isThirdPlaceRound = matchesInRound[0].isThirdPlaceMatch;
            // Determine round name
            let eliminationRound;
            if (isThirdPlaceRound) {
                eliminationRound = 'THIRD_PLACE';
            }
            else {
                eliminationRound = this.getRoundName(matchesInRound.length);
            }
            // Create round
            const round = await database_1.prisma.tournamentRound.create({
                data: {
                    tournamentId,
                    roundNumber: startingRoundNumber + roundNumber - 1,
                    roundType: client_1.RoundType.ELIMINATION,
                    eliminationRound,
                    isPublished: false, // Organizer will publish when ready
                },
            });
            rounds.set(roundNumber, round.id);
        }
        // Create matches with proper linking
        const createdMatches = new Map(); // bracketPosition -> matchId
        for (const roundNumber of sortedRoundNumbers) {
            const matchesInRound = matchesByRound.get(roundNumber);
            const roundId = rounds.get(roundNumber);
            // Assign table numbers sequentially for each round
            let tableNumber = 1;
            for (const match of matchesInRound) {
                // Determine if this match has a BYE (player1 but no player2)
                const isBye = match.player1 && !match.player2;
                // Create match
                const createdMatch = await database_1.prisma.tournamentMatch.create({
                    data: {
                        roundId,
                        tournamentId,
                        player1Id: match.player1?.id,
                        player2Id: match.player2?.id,
                        isBye,
                        bracketPosition: match.bracketPosition,
                        tableNumber: tableNumber++,
                        isThirdPlaceMatch: match.isThirdPlaceMatch || false,
                        // If BYE, automatically complete the match
                        status: isBye ? 'COMPLETED' : 'PENDING',
                        winnerId: isBye ? match.player1.id : null,
                        resultType: isBye ? 'BYE' : null,
                        // BYE matches cannot be overridden
                        canBeOverridden: !isBye,
                    },
                });
                createdMatches.set(match.bracketPosition, createdMatch.id);
            }
        }
        // Update nextMatchId relationships
        for (const match of bracket.matches) {
            if (match.nextMatchBracketPosition) {
                const matchId = createdMatches.get(match.bracketPosition);
                const nextMatchId = createdMatches.get(match.nextMatchBracketPosition);
                await database_1.prisma.tournamentMatch.update({
                    where: { id: matchId },
                    data: { nextMatchId },
                });
                // If the current match is a BYE, advance the winner immediately
                if (match.player1 && !match.player2) {
                    await this.advanceWinner(matchId, match.player1.id, nextMatchId);
                }
            }
        }
    }
    /**
     * Advance winner to next match
     */
    static async advanceWinner(completedMatchId, winnerId, nextMatchId) {
        // Récupérer la position du match actuel pour déterminer le slot correct
        const currentMatch = await database_1.prisma.tournamentMatch.findUnique({
            where: { id: completedMatchId },
            select: { bracketPosition: true },
        });
        if (!currentMatch || currentMatch.bracketPosition === null)
            return;
        // Déterminer le slot correct dans le match suivant
        // Les matchs avec position impaire (1, 3, 5, 7) vont dans player1
        // Les matchs avec position paire (2, 4, 6, 8) vont dans player2
        const isOddPosition = currentMatch.bracketPosition % 2 === 1;
        await database_1.prisma.tournamentMatch.update({
            where: { id: nextMatchId },
            data: isOddPosition ? { player1Id: winnerId } : { player2Id: winnerId },
        });
    }
    /**
     * Handle third place match setup when semifinals are complete
     */
    static async handleThirdPlaceMatch(tournamentId, semifinalLoser1Id, semifinalLoser2Id) {
        // Find the third place match
        const thirdPlaceMatch = await database_1.prisma.tournamentMatch.findFirst({
            where: {
                tournamentId,
                isThirdPlaceMatch: true,
            },
        });
        if (!thirdPlaceMatch)
            return;
        // Assign the two semifinal losers
        await database_1.prisma.tournamentMatch.update({
            where: { id: thirdPlaceMatch.id },
            data: {
                player1Id: semifinalLoser1Id,
                player2Id: semifinalLoser2Id,
            },
        });
    }
    /**
     * Get suggested top cut size based on participant count
     */
    static suggestTopCutSize(participantCount) {
        if (participantCount >= 64)
            return 16;
        if (participantCount >= 32)
            return 8;
        if (participantCount >= 16)
            return 4;
        if (participantCount >= 8)
            return 4;
        return 4; // Minimum
    }
    /**
     * Validate top cut size
     */
    static validateTopCutSize(topCutSize, maxPlayers) {
        // Must be power of 2
        if ((topCutSize & (topCutSize - 1)) !== 0) {
            return { valid: false, error: 'Top cut size must be a power of 2 (4, 8, 16, 32...)' };
        }
        // Must be at least 4
        if (topCutSize < 4) {
            return { valid: false, error: 'Top cut size must be at least 4' };
        }
        // Must not exceed half of max players
        if (topCutSize > maxPlayers / 2) {
            return { valid: false, error: 'Top cut size cannot exceed half of max players' };
        }
        return { valid: true };
    }
}
exports.SingleEliminationService = SingleEliminationService;
//# sourceMappingURL=SingleEliminationService.js.map