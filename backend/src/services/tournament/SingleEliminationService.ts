import { prisma } from '../../config/database';
import { MatchFormat, RoundType } from '@prisma/client';

interface BracketPlayer {
  id: string;
  seed: number;
}

interface BracketMatch {
  roundNumber: number;
  bracketPosition: number;
  player1?: BracketPlayer;
  player2?: BracketPlayer;
  nextMatchBracketPosition?: number;
  isThirdPlaceMatch?: boolean;
}

interface BracketStructure {
  totalRounds: number;
  matches: BracketMatch[];
  thirdPlaceMatch?: BracketMatch;
}

export class SingleEliminationService {
  /**
   * Calculate the bracket size (next power of 2 >= player count)
   */
  static calculateBracketSize(playerCount: number): number {
    return Math.pow(2, Math.ceil(Math.log2(playerCount)));
  }

  /**
   * Calculate number of rounds needed for a bracket
   */
  static calculateRounds(bracketSize: number): number {
    return Math.log2(bracketSize);
  }

  /**
   * Get the round name based on number of matches in that round
   */
  static getRoundName(matchesInRound: number): string {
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
  private static generateSeeding(playerIds: string[], isRandomSeeded: boolean): BracketPlayer[] {
    if (isRandomSeeded) {
      // Random shuffle
      const shuffled = [...playerIds].sort(() => Math.random() - 0.5);
      return shuffled.map((id, index) => ({
        id,
        seed: index + 1,
      }));
    } else {
      // Ordered seeding (based on standings for hybrid mode)
      return playerIds.map((id, index) => ({
        id,
        seed: index + 1,
      }));
    }
  }

  /**
   * Generate standard bracket seed order
   * This ensures that top seeds meet as late as possible in the bracket
   * For 4: [1, 4, 2, 3] → matches: 1v4, 2v3
   * For 8: [1, 8, 4, 5, 2, 7, 3, 6] → matches: 1v8, 4v5, 2v7, 3v6
   */
  private static generateBracketSeedOrder(bracketSize: number): number[] {
    let order = [1, 2];

    while (order.length < bracketSize) {
      const newSize = order.length * 2;
      const newOrder: number[] = [];

      for (const seed of order) {
        newOrder.push(seed);
        newOrder.push(newSize + 1 - seed);
      }

      order = newOrder;
    }

    return order;
  }

  /**
   * Standard bracket pairing algorithm
   * Seeds are paired to ensure top seeds meet late in the bracket
   * 1 vs last, but positioned so 1 and 2 can only meet in finals
   */
  private static generateBracketPairings(players: BracketPlayer[], bracketSize: number): BracketMatch[] {
    const matches: BracketMatch[] = [];
    const playersMap = new Map(players.map(p => [p.seed, p]));

    // Generate the proper bracket seed order
    const seedOrder = this.generateBracketSeedOrder(bracketSize);

    // Calculate number of first round matches
    const firstRoundMatches = bracketSize / 2;
    let bracketPosition = 1;

    // Generate first round pairings using bracket seed order
    // Seeds are paired: seedOrder[0] vs seedOrder[1], seedOrder[2] vs seedOrder[3], etc.
    for (let i = 0; i < firstRoundMatches; i++) {
      const seed1 = seedOrder[i * 2];
      const seed2 = seedOrder[i * 2 + 1];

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
   * Adjust bracket seeding to separate teammates in early rounds
   * Tries to swap players so that teammates meet as late as possible
   */
  static adjustBracketForTeamSeparation(
    playerIds: string[],
    teamMembershipMap: Map<string, string>
  ): string[] {
    const bracketSize = this.calculateBracketSize(playerIds.length);
    const seedOrder = this.generateBracketSeedOrder(bracketSize);
    const adjustedPlayerIds = [...playerIds];

    // Pad with nulls for BYEs
    while (adjustedPlayerIds.length < bracketSize) {
      adjustedPlayerIds.push('');
    }

    // Check first round matchups and try to swap if same team
    const firstRoundMatchCount = bracketSize / 2;

    for (let i = 0; i < firstRoundMatchCount; i++) {
      const seed1Index = seedOrder[i * 2] - 1;
      const seed2Index = seedOrder[i * 2 + 1] - 1;

      if (seed1Index >= playerIds.length || seed2Index >= playerIds.length) continue;

      const player1 = adjustedPlayerIds[seed1Index];
      const player2 = adjustedPlayerIds[seed2Index];

      if (!player1 || !player2) continue;

      const team1 = teamMembershipMap.get(player1);
      const team2 = teamMembershipMap.get(player2);

      // If same team, try to find a swap
      if (team1 && team2 && team1 === team2) {
        // Look for a swap candidate in other matches
        for (let j = i + 1; j < firstRoundMatchCount; j++) {
          const swapSeed1Index = seedOrder[j * 2] - 1;
          const swapSeed2Index = seedOrder[j * 2 + 1] - 1;

          // Try swapping player2 with swapMatch's player2
          if (swapSeed2Index < playerIds.length) {
            const swapPlayer = adjustedPlayerIds[swapSeed2Index];
            if (!swapPlayer) continue;

            const swapTeam = teamMembershipMap.get(swapPlayer);
            const swapPartnerTeam = swapSeed1Index < playerIds.length
              ? teamMembershipMap.get(adjustedPlayerIds[swapSeed1Index])
              : undefined;

            // Check if swap improves both matches
            if (swapTeam !== team1 && (!swapPartnerTeam || swapPartnerTeam !== team2)) {
              // Perform swap
              [adjustedPlayerIds[seed2Index], adjustedPlayerIds[swapSeed2Index]] =
                [adjustedPlayerIds[swapSeed2Index], adjustedPlayerIds[seed2Index]];
              break;
            }
          }

          // Try swapping player2 with swapMatch's player1
          if (swapSeed1Index < playerIds.length) {
            const swapPlayer = adjustedPlayerIds[swapSeed1Index];
            if (!swapPlayer) continue;

            const swapTeam = teamMembershipMap.get(swapPlayer);
            const swapPartnerTeam = swapSeed2Index < playerIds.length
              ? teamMembershipMap.get(adjustedPlayerIds[swapSeed2Index])
              : undefined;

            // Check if swap improves both matches
            if (swapTeam !== team1 && (!swapPartnerTeam || swapPartnerTeam !== team2)) {
              // Perform swap
              [adjustedPlayerIds[seed2Index], adjustedPlayerIds[swapSeed1Index]] =
                [adjustedPlayerIds[swapSeed1Index], adjustedPlayerIds[seed2Index]];
              break;
            }
          }
        }
      }
    }

    // Remove padding and return
    return adjustedPlayerIds.filter(id => id !== '');
  }

  /**
   * Generate complete bracket structure
   * @param teamMembershipMap Optional team map for inter-team tournaments to adjust seeding
   */
  static generateBracket(
    playerIds: string[],
    isRandomSeeded: boolean = true,
    includeThirdPlaceMatch: boolean = true,
    teamMembershipMap?: Map<string, string>
  ): BracketStructure {
    // If team map is provided, adjust seeding to separate teammates
    // Apply team separation regardless of seeding type (random or ordered)
    let adjustedPlayerIds = playerIds;
    if (teamMembershipMap && teamMembershipMap.size > 0) {
      adjustedPlayerIds = this.adjustBracketForTeamSeparation(playerIds, teamMembershipMap);
    }

    const playerCount = adjustedPlayerIds.length;
    const bracketSize = this.calculateBracketSize(playerCount);
    const totalRounds = this.calculateRounds(bracketSize);

    // Generate seeded players
    const seededPlayers = this.generateSeeding(adjustedPlayerIds, isRandomSeeded);

    // If fewer players than bracket size, add BYEs to top seeds
    const playersWithByes: BracketPlayer[] = [];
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
    let thirdPlaceMatch: BracketMatch | undefined;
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
  static async createEliminationRounds(
    tournamentId: string,
    bracket: BracketStructure,
    matchFormat: MatchFormat,
    startingRoundNumber: number = 1
  ): Promise<void> {
    const rounds = new Map<number, string>(); // roundNumber -> roundId

    // Group matches by round
    const matchesByRound = new Map<number, BracketMatch[]>();
    for (const match of bracket.matches) {
      if (!matchesByRound.has(match.roundNumber)) {
        matchesByRound.set(match.roundNumber, []);
      }
      matchesByRound.get(match.roundNumber)!.push(match);
    }

    // Add third place match to its own round if it exists
    if (bracket.thirdPlaceMatch) {
      matchesByRound.set(bracket.thirdPlaceMatch.roundNumber, [bracket.thirdPlaceMatch]);
    }

    // Create rounds in order
    const sortedRoundNumbers = Array.from(matchesByRound.keys()).sort((a, b) => a - b);

    for (const roundNumber of sortedRoundNumbers) {
      const matchesInRound = matchesByRound.get(roundNumber)!;
      const isThirdPlaceRound = matchesInRound[0].isThirdPlaceMatch;

      // Determine round name
      let eliminationRound: string;
      if (isThirdPlaceRound) {
        eliminationRound = 'THIRD_PLACE';
      } else {
        eliminationRound = this.getRoundName(matchesInRound.length);
      }

      // Create round
      const round = await prisma.tournamentRound.create({
        data: {
          tournamentId,
          roundNumber: startingRoundNumber + roundNumber - 1,
          roundType: RoundType.ELIMINATION,
          eliminationRound,
          isPublished: false, // Organizer will publish when ready
        },
      });

      rounds.set(roundNumber, round.id);
    }

    // Create matches with proper linking
    const createdMatches = new Map<number, string>(); // bracketPosition -> matchId

    for (const roundNumber of sortedRoundNumbers) {
      const matchesInRound = matchesByRound.get(roundNumber)!;
      const roundId = rounds.get(roundNumber)!;

      // Assign table numbers sequentially for each round
      let tableNumber = 1;

      for (const match of matchesInRound) {
        // Determine if this match has a BYE (player1 but no player2)
        const isBye = match.player1 && !match.player2;

        // Create match
        const createdMatch = await prisma.tournamentMatch.create({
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
            winnerId: isBye ? match.player1!.id : null,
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
        const matchId = createdMatches.get(match.bracketPosition)!;
        const nextMatchId = createdMatches.get(match.nextMatchBracketPosition)!;

        await prisma.tournamentMatch.update({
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
  static async advanceWinner(
    completedMatchId: string,
    winnerId: string,
    nextMatchId: string
  ): Promise<void> {
    // Récupérer la position du match actuel pour déterminer le slot correct
    const currentMatch = await prisma.tournamentMatch.findUnique({
      where: { id: completedMatchId },
      select: { bracketPosition: true },
    });

    if (!currentMatch || currentMatch.bracketPosition === null) return;

    // Déterminer le slot correct dans le match suivant
    // Les matchs avec position impaire (1, 3, 5, 7) vont dans player1
    // Les matchs avec position paire (2, 4, 6, 8) vont dans player2
    const isOddPosition = currentMatch.bracketPosition % 2 === 1;

    await prisma.tournamentMatch.update({
      where: { id: nextMatchId },
      data: isOddPosition ? { player1Id: winnerId } : { player2Id: winnerId },
    });
  }

  /**
   * Handle third place match setup when semifinals are complete
   */
  static async handleThirdPlaceMatch(
    tournamentId: string,
    semifinalLoser1Id: string,
    semifinalLoser2Id: string
  ): Promise<void> {
    // Find the third place match
    const thirdPlaceMatch = await prisma.tournamentMatch.findFirst({
      where: {
        tournamentId,
        isThirdPlaceMatch: true,
      },
    });

    if (!thirdPlaceMatch) return;

    // Assign the two semifinal losers
    await prisma.tournamentMatch.update({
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
  static suggestTopCutSize(participantCount: number): number {
    if (participantCount >= 64) return 16;
    if (participantCount >= 32) return 8;
    if (participantCount >= 16) return 4;
    if (participantCount >= 8) return 4;
    return 4; // Minimum
  }

  /**
   * Validate top cut size
   */
  static validateTopCutSize(topCutSize: number, maxPlayers: number): { valid: boolean; error?: string } {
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
