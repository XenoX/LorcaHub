import { prisma } from '../../config/database';
import type {
  MatchResultType,
  MatchFormat,
  DeckPlayGameResult,
  TournamentRound,
  RoundType,
} from '@prisma/client';

interface DeckSnapshot {
  deckCards: Array<{
    cardId: string;
    quantity: number;
    isSideboard: boolean;
  }>;
  colors: string[];
  format: string;
  name: string;
}

interface GameResult {
  result: DeckPlayGameResult;
}

/**
 * Service to link tournament matches to deck play tracking sessions.
 * Creates DeckPlaySession when tournament starts and DeckPlayMatch when matches complete.
 */
export class TournamentDeckPlayService {
  /**
   * Create DeckPlaySession for all eligible participants when tournament starts.
   * Called when tournament status changes to ONGOING.
   */
  static async createSessionsForTournament(tournamentId: string): Promise<void> {
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
      include: {
        participants: {
          where: {
            role: 'PLAYER',
            status: 'APPROVED',
            tournamentDeckId: { not: null },
          },
          include: {
            tournamentDeck: {
              include: {
                cards: true,
              },
            },
            user: true,
          },
        },
      },
    });

    if (!tournament) {
      console.error(`[TournamentDeckPlayService] Tournament ${tournamentId} not found`);
      return;
    }

    for (const participant of tournament.participants) {
      try {
        await this.createSessionForParticipant(tournament, participant);
      } catch (error) {
        console.error(
          `[TournamentDeckPlayService] Error creating session for participant ${participant.id}:`,
          error
        );
      }
    }
  }

  /**
   * Create a session for a specific participant.
   */
  private static async createSessionForParticipant(
    tournament: { id: string; name: string },
    participant: {
      id: string;
      userId: string | null;
      tournamentDeck: {
        id: string;
        originalDeckId: string | null;
        name: string;
        colors: string[];
        format: string;
        cards: Array<{
          cardId: string;
          quantity: number;
          isSideboard: boolean;
        }>;
      } | null;
    }
  ): Promise<void> {
    const { tournamentDeck } = participant;

    // Skip if no tournament deck or no original deck link
    if (!tournamentDeck || !tournamentDeck.originalDeckId) {
      return;
    }

    // Build deck snapshot from tournament deck cards
    const deckSnapshot: DeckSnapshot = {
      deckCards: tournamentDeck.cards.map((card) => ({
        cardId: card.cardId,
        quantity: card.quantity,
        isSideboard: card.isSideboard,
      })),
      colors: tournamentDeck.colors,
      format: tournamentDeck.format,
      name: tournamentDeck.name,
    };

    // Create session
    await prisma.deckPlaySession.create({
      data: {
        deckId: tournamentDeck.originalDeckId,
        name: tournament.name,
        deckSnapshot: deckSnapshot as any,
        tournamentId: tournament.id,
        tournamentParticipantId: participant.id,
      },
    });
  }

  /**
   * Add DeckPlayMatch entries for both players when a tournament match is completed.
   * Called when TournamentMatch status changes to COMPLETED.
   */
  static async addMatchToSession(tournamentMatchId: string): Promise<void> {
    const match = await prisma.tournamentMatch.findUnique({
      where: { id: tournamentMatchId },
      include: {
        round: true,
        tournament: {
          include: {
            participants: {
              where: {
                role: 'PLAYER',
                status: 'APPROVED',
              },
              include: {
                tournamentDeck: true,
                user: true,
              },
            },
          },
        },
      },
    });

    if (!match) {
      console.error(`[TournamentDeckPlayService] Match ${tournamentMatchId} not found`);
      return;
    }

    // Skip BYE matches and forfeits
    if (match.isBye || match.resultType === 'WIN_BY_FORFEIT' || match.resultType === 'BYE') {
      return;
    }

    // Skip if match not completed or no result
    if (match.status !== 'COMPLETED' || !match.resultType || !match.winnerId) {
      return;
    }

    const { tournament, round } = match;

    // Note: player1Id/player2Id sont maintenant des participantIds
    if (!match.player1Id || !match.player2Id) {
      return;
    }

    // Get participants with their tournament decks
    // Map by participant ID since player1Id/player2Id are now participantIds
    const participantsMap = new Map(
      tournament.participants.map((p) => [p.id, p])
    );

    const player1Participant = participantsMap.get(match.player1Id);
    const player2Participant = participantsMap.get(match.player2Id);

    if (!player1Participant || !player2Participant) {
      return;
    }

    // Get opponent info for display (username or pseudo for manual participants)
    const getOpponentInfo = (participant: typeof player1Participant) => ({
      id: participant.id,
      username: participant.isManual ? participant.pseudo : (participant.user?.username || null),
      discordUsername: participant.isManual ? null : (participant.user?.discordUsername || null),
    });

    // Create match for player 1 (only for participants with linked decks)
    if (player1Participant.tournamentDeck?.originalDeckId) {
      await this.createPlayMatchForPlayer(
        match.tournamentId,
        player1Participant,
        getOpponentInfo(player2Participant),
        player2Participant.tournamentDeck?.colors || [],
        match.id,
        match.resultType,
        match.winnerId === match.player1Id,
        tournament.matchFormat,
        round
      );
    }

    // Create match for player 2 (only for participants with linked decks)
    if (player2Participant.tournamentDeck?.originalDeckId) {
      await this.createPlayMatchForPlayer(
        match.tournamentId,
        player2Participant,
        getOpponentInfo(player1Participant),
        player1Participant.tournamentDeck?.colors || [],
        match.id,
        match.resultType,
        match.winnerId === match.player2Id,
        tournament.matchFormat,
        round
      );
    }
  }

  /**
   * Create a DeckPlayMatch for a specific player.
   */
  private static async createPlayMatchForPlayer(
    tournamentId: string,
    participant: {
      id: string;
      userId: string | null;
      tournamentDeck: { originalDeckId: string | null } | null;
    },
    opponent: { id: string; username: string | null; discordUsername: string | null },
    opponentColors: string[],
    tournamentMatchId: string,
    resultType: MatchResultType,
    isWinner: boolean,
    matchFormat: MatchFormat,
    round: TournamentRound
  ): Promise<void> {
    if (!participant.tournamentDeck?.originalDeckId) {
      return;
    }

    // Find the session for this tournament and participant
    const session = await prisma.deckPlaySession.findFirst({
      where: {
        tournamentId,
        tournamentParticipantId: participant.id,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    if (!session) {
      console.error(
        `[TournamentDeckPlayService] No session found for tournament ${tournamentId} and participant ${participant.id}`
      );
      return;
    }

    // Check if match already exists for this tournament match
    const existingMatch = await prisma.deckPlayMatch.findFirst({
      where: {
        sessionId: session.id,
        tournamentMatchId,
      },
    });

    if (existingMatch) {
      // Match already created, skip
      return;
    }

    // Get round name for notes
    const roundName = this.getRoundName(round);

    // Parse result type to get game results
    const games = this.parseResultTypeToGames(resultType, isWinner, matchFormat);

    // Create the match with games
    await prisma.deckPlayMatch.create({
      data: {
        sessionId: session.id,
        opponentName: opponent.username || opponent.discordUsername || undefined,
        opponentColors,
        opponentArchetypes: [],
        format: matchFormat,
        tournamentMatchId,
        games: {
          create: games.map((game, index) => ({
            gameNumber: index + 1,
            result: game.result,
            wentFirst: null,
            notes: index === 0 ? roundName : null, // Only add round name to first game
          })),
        },
      },
    });
  }

  /**
   * Update DeckPlayMatch entries when a tournament match result is overridden.
   */
  static async updateMatchFromOverride(tournamentMatchId: string): Promise<void> {
    const match = await prisma.tournamentMatch.findUnique({
      where: { id: tournamentMatchId },
      include: {
        round: true,
        tournament: true,
        playMatches: {
          include: {
            session: true,
            games: true,
          },
        },
      },
    });

    if (!match) {
      return;
    }

    // If match became a forfeit or BYE, delete existing play matches
    if (match.resultType === 'WIN_BY_FORFEIT' || match.resultType === 'BYE' || match.isBye) {
      for (const playMatch of match.playMatches) {
        await prisma.deckPlayMatch.delete({
          where: { id: playMatch.id },
        });
      }
      return;
    }

    // Update existing play matches
    for (const playMatch of match.playMatches) {
      // Determine if this player is the winner
      const isWinner = playMatch.session.tournamentParticipantId
        ? this.isParticipantWinner(playMatch.session.tournamentParticipantId, match.winnerId)
        : false;

      // Delete existing games
      await prisma.deckPlayGame.deleteMany({
        where: { matchId: playMatch.id },
      });

      // Get round name for notes
      const roundName = this.getRoundName(match.round);

      // Parse new result to get games
      const games = this.parseResultTypeToGames(
        match.resultType!,
        isWinner,
        match.tournament.matchFormat
      );

      // Create new games
      await prisma.deckPlayGame.createMany({
        data: games.map((game, index) => ({
          matchId: playMatch.id,
          gameNumber: index + 1,
          result: game.result,
          wentFirst: null,
          notes: index === 0 ? roundName : null,
        })),
      });
    }
  }

  /**
   * Check if a participant is the winner of a match.
   * Note: winnerId is now a participantId, not userId
   */
  private static isParticipantWinner(
    participantId: string,
    winnerId: string | null
  ): boolean {
    if (!winnerId) return false;
    return participantId === winnerId;
  }

  /**
   * Get French round name for game notes.
   */
  private static getRoundName(round: TournamentRound): string {
    if (round.roundType === 'ELIMINATION' && round.eliminationRound) {
      switch (round.eliminationRound) {
        case 'FINALS':
          return 'Finale';
        case 'SEMIFINALS':
          return 'Demi-finales';
        case 'QUARTERFINALS':
          return 'Quarts de finale';
        case 'ROUND_OF_16':
          return '8èmes de finale';
        case 'THIRD_PLACE':
          return 'Match pour la 3e place';
        default:
          return `Ronde ${round.roundNumber}`;
      }
    }

    return `Ronde ${round.roundNumber}`;
  }

  /**
   * Parse MatchResultType to create game results.
   * Returns array of game results for the player.
   */
  private static parseResultTypeToGames(
    resultType: MatchResultType,
    isWinner: boolean,
    matchFormat: MatchFormat
  ): GameResult[] {
    const games: GameResult[] = [];

    switch (resultType) {
      // Best of 1
      case 'WIN_1_0':
        games.push({ result: isWinner ? 'WIN' : 'LOSS' });
        break;

      // Best of 3 - Complete
      case 'WIN_2_0':
        games.push({ result: isWinner ? 'WIN' : 'LOSS' });
        games.push({ result: isWinner ? 'WIN' : 'LOSS' });
        break;

      case 'WIN_2_1':
        if (isWinner) {
          games.push({ result: 'WIN' });
          games.push({ result: 'LOSS' });
          games.push({ result: 'WIN' });
        } else {
          games.push({ result: 'LOSS' });
          games.push({ result: 'WIN' });
          games.push({ result: 'LOSS' });
        }
        break;

      // Best of 3 - Incomplete
      case 'WIN_1_0_INCOMPLETE':
        games.push({ result: isWinner ? 'WIN' : 'LOSS' });
        break;

      case 'WIN_1_1_INCOMPLETE':
        games.push({ result: 'WIN' });
        games.push({ result: 'LOSS' });
        break;

      case 'WIN_1_1_DRAW':
        games.push({ result: 'WIN' });
        games.push({ result: 'LOSS' });
        games.push({ result: 'DRAW' });
        break;

      // Best of 5 - Complete
      case 'WIN_3_0':
        games.push({ result: isWinner ? 'WIN' : 'LOSS' });
        games.push({ result: isWinner ? 'WIN' : 'LOSS' });
        games.push({ result: isWinner ? 'WIN' : 'LOSS' });
        break;

      case 'WIN_3_1':
        if (isWinner) {
          games.push({ result: 'WIN' });
          games.push({ result: 'WIN' });
          games.push({ result: 'LOSS' });
          games.push({ result: 'WIN' });
        } else {
          games.push({ result: 'LOSS' });
          games.push({ result: 'LOSS' });
          games.push({ result: 'WIN' });
          games.push({ result: 'LOSS' });
        }
        break;

      case 'WIN_3_2':
        if (isWinner) {
          games.push({ result: 'WIN' });
          games.push({ result: 'LOSS' });
          games.push({ result: 'WIN' });
          games.push({ result: 'LOSS' });
          games.push({ result: 'WIN' });
        } else {
          games.push({ result: 'LOSS' });
          games.push({ result: 'WIN' });
          games.push({ result: 'LOSS' });
          games.push({ result: 'WIN' });
          games.push({ result: 'LOSS' });
        }
        break;

      // Best of 5 - Incomplete
      case 'WIN_1_0_INCOMPLETE_BO5':
        games.push({ result: isWinner ? 'WIN' : 'LOSS' });
        break;

      case 'WIN_2_0_INCOMPLETE':
        games.push({ result: isWinner ? 'WIN' : 'LOSS' });
        games.push({ result: isWinner ? 'WIN' : 'LOSS' });
        break;

      case 'WIN_2_1_INCOMPLETE':
        if (isWinner) {
          games.push({ result: 'WIN' });
          games.push({ result: 'LOSS' });
          games.push({ result: 'WIN' });
        } else {
          games.push({ result: 'LOSS' });
          games.push({ result: 'WIN' });
          games.push({ result: 'LOSS' });
        }
        break;

      case 'WIN_2_2_DRAW':
        games.push({ result: 'WIN' });
        games.push({ result: 'LOSS' });
        games.push({ result: 'WIN' });
        games.push({ result: 'LOSS' });
        games.push({ result: 'DRAW' });
        break;

      // Draw
      case 'DRAW':
        // For a draw, create games based on format
        if (matchFormat === 'BO1') {
          games.push({ result: 'DRAW' });
        } else if (matchFormat === 'BO3') {
          games.push({ result: 'DRAW' });
          games.push({ result: 'DRAW' });
          games.push({ result: 'DRAW' });
        } else {
          // BO5
          games.push({ result: 'DRAW' });
          games.push({ result: 'DRAW' });
          games.push({ result: 'DRAW' });
          games.push({ result: 'DRAW' });
          games.push({ result: 'DRAW' });
        }
        break;

      default:
        // Fallback: single game with result
        games.push({ result: isWinner ? 'WIN' : 'LOSS' });
    }

    return games;
  }
}
