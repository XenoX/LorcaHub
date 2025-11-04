import { prisma } from '../../config/database';
import { MatchResultType } from '@prisma/client';

export class TournamentStandingsService {
  /**
   * Initialise les standings pour tous les participants d'un tournoi
   */
  static async initializeStandings(tournamentId: string) {
    const participants = await prisma.tournamentParticipant.findMany({
      where: {
        tournamentId,
        role: 'PLAYER',
        status: 'APPROVED',
      },
    });

    for (const participant of participants) {
      await prisma.tournamentStanding.upsert({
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
  static async updateStandingsForMatch(matchId: string) {
    const match = await prisma.tournamentMatch.findUnique({
      where: { id: matchId },
    });

    if (!match || !match.resultType) {
      return;
    }

    const player1Id = match.player1Id;
    const player2Id = match.player2Id;

    if (!player1Id) return;

    // Récupérer les standings
    const player1Standing = await this.getOrCreateStanding(
      match.tournamentId,
      player1Id
    );
    const player2Standing = player2Id
      ? await this.getOrCreateStanding(match.tournamentId, player2Id)
      : null;

    // Calculer les points en fonction du résultat
    const { player1Points, player2Points, player1GameWins, player2GameWins, player1GameLosses, player2GameLosses } =
      this.calculatePoints(match.resultType, match.isBye);

    // Mettre à jour player1
    await this.updatePlayerStanding(
      player1Standing.id,
      player1Points,
      player1GameWins,
      player1GameLosses
    );

    // Mettre à jour player2 (si pas un bye)
    if (player2Standing) {
      await this.updatePlayerStanding(
        player2Standing.id,
        player2Points,
        player2GameWins,
        player2GameLosses
      );
    }

    // Recalculer les tie-breakers pour tout le tournoi
    await this.recalculateTieBreakers(match.tournamentId);
  }

  /**
   * Calcule les points d'un match
   */
  private static calculatePoints(resultType: MatchResultType, isBye: boolean) {
    if (isBye) {
      return {
        player1Points: 3,
        player2Points: 0,
        player1GameWins: 2,
        player2GameWins: 0,
        player1GameLosses: 0,
        player2GameLosses: 0,
      };
    }

    switch (resultType) {
      case MatchResultType.WIN_1_0:
        return {
          player1Points: 3,
          player2Points: 0,
          player1GameWins: 1,
          player2GameWins: 0,
          player1GameLosses: 0,
          player2GameLosses: 1,
        };
      case MatchResultType.WIN_2_0:
        return {
          player1Points: 3,
          player2Points: 0,
          player1GameWins: 2,
          player2GameWins: 0,
          player1GameLosses: 0,
          player2GameLosses: 2,
        };
      case MatchResultType.WIN_2_1:
        return {
          player1Points: 3,
          player2Points: 0,
          player1GameWins: 2,
          player2GameWins: 1,
          player1GameLosses: 1,
          player2GameLosses: 2,
        };
      case MatchResultType.WIN_3_0:
        return {
          player1Points: 3,
          player2Points: 0,
          player1GameWins: 3,
          player2GameWins: 0,
          player1GameLosses: 0,
          player2GameLosses: 3,
        };
      case MatchResultType.WIN_3_1:
        return {
          player1Points: 3,
          player2Points: 0,
          player1GameWins: 3,
          player2GameWins: 1,
          player1GameLosses: 1,
          player2GameLosses: 3,
        };
      case MatchResultType.WIN_3_2:
        return {
          player1Points: 3,
          player2Points: 0,
          player1GameWins: 3,
          player2GameWins: 2,
          player1GameLosses: 2,
          player2GameLosses: 3,
        };
      case MatchResultType.DRAW:
        return {
          player1Points: 1,
          player2Points: 1,
          player1GameWins: 1,
          player2GameWins: 1,
          player1GameLosses: 1,
          player2GameLosses: 1,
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
  private static async updatePlayerStanding(
    standingId: string,
    pointsToAdd: number,
    gameWinsToAdd: number,
    gameLossesToAdd: number
  ) {
    const standing = await prisma.tournamentStanding.findUnique({
      where: { id: standingId },
    });

    if (!standing) return;

    let matchWinsInc = 0;
    let matchLossesInc = 0;
    let matchDrawsInc = 0;

    if (pointsToAdd === 3) matchWinsInc = 1;
    else if (pointsToAdd === 0) matchLossesInc = 1;
    else if (pointsToAdd === 1) matchDrawsInc = 1;

    await prisma.tournamentStanding.update({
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
  private static async recalculateTieBreakers(tournamentId: string) {
    const standings = await prisma.tournamentStanding.findMany({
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
    const matches = await prisma.tournamentMatch.findMany({
      where: { tournamentId },
    });

    for (const standing of standings) {
      const userId = standing.participant.userId;

      // Trouver tous les adversaires
      const opponentIds = matches
        .filter(
          (m) =>
            (m.player1Id === userId || m.player2Id === userId) && !m.isBye
        )
        .map((m) => (m.player1Id === userId ? m.player2Id : m.player1Id))
        .filter((id) => id !== null) as string[];

      // Calculer OMW%
      const omw = await this.calculateOMW(
        opponentIds,
        standings.filter((s) => opponentIds.includes(s.participant.userId))
      );

      // Calculer GW%
      const gw = this.calculateGW(
        standing.gameWins,
        standing.gameLosses
      );

      // Calculer OGW%
      const ogw = await this.calculateOGW(
        opponentIds,
        standings.filter((s) => opponentIds.includes(s.participant.userId))
      );

      await prisma.tournamentStanding.update({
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
  private static async calculateOMW(
    opponentIds: string[],
    opponentStandings: any[]
  ): Promise<number> {
    if (opponentIds.length === 0) return 0;

    let totalMatchWinPercent = 0;
    for (const opponent of opponentStandings) {
      const totalMatches =
        opponent.matchWins + opponent.matchLosses + opponent.matchDraws;
      const winPercent =
        totalMatches > 0 ? opponent.matchWins / totalMatches : 0;
      // Minimum 33.33% par adversaire
      totalMatchWinPercent += Math.max(winPercent, 0.3333);
    }

    return totalMatchWinPercent / opponentIds.length;
  }

  /**
   * Calcule le Game Win percentage (minimum 33.33%)
   */
  private static calculateGW(gameWins: number, gameLosses: number): number {
    const totalGames = gameWins + gameLosses;
    if (totalGames === 0) return 0;
    const gwPercent = gameWins / totalGames;
    return Math.max(gwPercent, 0.3333);
  }

  /**
   * Calcule l'Opponent Game Win percentage
   */
  private static async calculateOGW(
    opponentIds: string[],
    opponentStandings: any[]
  ): Promise<number> {
    if (opponentIds.length === 0) return 0;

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
  static async recalculateAllStandings(tournamentId: string) {
    // Réinitialiser tous les standings
    await prisma.tournamentStanding.updateMany({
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
    const matches = await prisma.tournamentMatch.findMany({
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
  private static async getOrCreateStanding(
    tournamentId: string,
    userId: string
  ) {
    const participant = await prisma.tournamentParticipant.findFirst({
      where: {
        tournamentId,
        userId,
        role: 'PLAYER',
      },
    });

    if (!participant) {
      throw new Error('Participant not found');
    }

    return await prisma.tournamentStanding.upsert({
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
  static async getStandings(tournamentId: string) {
    return await prisma.tournamentStanding.findMany({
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
        { matchPoints: 'desc' },
        { omwPercent: 'desc' },
        { gwPercent: 'desc' },
        { ogwPercent: 'desc' },
      ],
    });
  }

  /**
   * Récupère les X meilleurs joueurs pour le Top Cut (mode Hybride)
   * Les joueurs sont triés selon les standings suisses (matchPoints, OMW%, GW%, OGW%)
   */
  static async getTopCutPlayers(tournamentId: string, topCutSize: number) {
    const standings = await prisma.tournamentStanding.findMany({
      where: {
        tournamentId,
        isDropped: false,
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
