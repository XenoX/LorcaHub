import { MatchFormat } from '@prisma/client';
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
export declare class SingleEliminationService {
    /**
     * Calculate the bracket size (next power of 2 >= player count)
     */
    static calculateBracketSize(playerCount: number): number;
    /**
     * Calculate number of rounds needed for a bracket
     */
    static calculateRounds(bracketSize: number): number;
    /**
     * Get the round name based on number of matches in that round
     */
    static getRoundName(matchesInRound: number): string;
    /**
     * Generate seeding for players
     * Standard bracket seeding: 1 vs last, 2 vs second-to-last, etc.
     */
    private static generateSeeding;
    /**
     * Standard bracket pairing algorithm
     * Seeds are paired as: 1-n, 2-(n-1), 3-(n-2), etc.
     */
    private static generateBracketPairings;
    /**
     * Generate complete bracket structure
     */
    static generateBracket(playerIds: string[], isRandomSeeded?: boolean, includeThirdPlaceMatch?: boolean): BracketStructure;
    /**
     * Create all elimination rounds and matches in database
     */
    static createEliminationRounds(tournamentId: string, bracket: BracketStructure, matchFormat: MatchFormat, startingRoundNumber?: number): Promise<void>;
    /**
     * Advance winner to next match
     */
    static advanceWinner(completedMatchId: string, winnerId: string, nextMatchId: string): Promise<void>;
    /**
     * Handle third place match setup when semifinals are complete
     */
    static handleThirdPlaceMatch(tournamentId: string, semifinalLoser1Id: string, semifinalLoser2Id: string): Promise<void>;
    /**
     * Get suggested top cut size based on participant count
     */
    static suggestTopCutSize(participantCount: number): number;
    /**
     * Validate top cut size
     */
    static validateTopCutSize(topCutSize: number, maxPlayers: number): {
        valid: boolean;
        error?: string;
    };
}
export {};
//# sourceMappingURL=SingleEliminationService.d.ts.map