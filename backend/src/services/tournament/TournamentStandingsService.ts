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
   * @param skipTieBreakers - Si true, ne recalcule pas les tiebreakers (utile pour batch updates)
   */
  static async updateStandingsForMatch(matchId: string, skipTieBreakers = false) {
    const match = await prisma.tournamentMatch.findUnique({
      where: { id: matchId },
      include: {
        tournament: {
          select: {
            matchFormat: true,
          },
        },
        round: {
          select: {
            roundType: true,
          },
        },
      },
    });

    if (!match || !match.resultType) {
      return;
    }

    // Ne mettre à jour les standings que pour les rondes suisses
    if (match.round.roundType !== 'SWISS') {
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
    let { player1Points, player2Points, player1GameWins, player2GameWins, player1GameLosses, player2GameLosses } =
      this.calculatePoints(match.resultType, match.isBye, match.tournament.matchFormat);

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

    // Recalculer les tie-breakers pour tout le tournoi (sauf si on skip)
    if (!skipTieBreakers) {
      await this.recalculateTieBreakers(match.tournamentId);
    }
  }

  /**
   * Calcule les points d'un match
   */
  private static calculatePoints(resultType: MatchResultType, isBye: boolean, matchFormat: 'BO1' | 'BO3' | 'BO5') {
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
      case MatchResultType.WIN_BY_FORFEIT:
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
      // BO3 - Résultats incomplets (timer expiré)
      case MatchResultType.WIN_1_0_INCOMPLETE:
        // Victoire 1-0 incomplète (BO3): le joueur avec plus de victoires gagne
        return {
          player1Points: 3,
          player2Points: 0,
          player1GameWins: 1,
          player2GameWins: 0,
          player1GameLosses: 0,
          player2GameLosses: 1,
        };
      case MatchResultType.WIN_1_1_INCOMPLETE:
        // Match nul 1-1 incomplet (BO3, pas de game 3): égalité
        return {
          player1Points: 1,
          player2Points: 1,
          player1GameWins: 1,
          player2GameWins: 1,
          player1GameLosses: 1,
          player2GameLosses: 1,
        };
      case MatchResultType.WIN_1_1_DRAW:
        // Match nul 1-1 avec draw sur game 3 (BO3): égalité intentionnelle
        return {
          player1Points: 1,
          player2Points: 1,
          player1GameWins: 1,
          player2GameWins: 1,
          player1GameLosses: 1,
          player2GameLosses: 1,
        };
      // BO5 - Résultats incomplets (timer expiré)
      case MatchResultType.WIN_1_0_INCOMPLETE_BO5:
        // Victoire 1-0 incomplète (BO5)
        return {
          player1Points: 3,
          player2Points: 0,
          player1GameWins: 1,
          player2GameWins: 0,
          player1GameLosses: 0,
          player2GameLosses: 1,
        };
      case MatchResultType.WIN_2_0_INCOMPLETE:
        // Victoire 2-0 incomplète (BO5)
        return {
          player1Points: 3,
          player2Points: 0,
          player1GameWins: 2,
          player2GameWins: 0,
          player1GameLosses: 0,
          player2GameLosses: 2,
        };
      case MatchResultType.WIN_2_1_INCOMPLETE:
        // Victoire 2-1 incomplète (BO5)
        return {
          player1Points: 3,
          player2Points: 0,
          player1GameWins: 2,
          player2GameWins: 1,
          player1GameLosses: 1,
          player2GameLosses: 2,
        };
      case MatchResultType.WIN_2_2_DRAW:
        // Match nul 2-2 avec draw sur game 5 (BO5): égalité intentionnelle
        return {
          player1Points: 1,
          player2Points: 1,
          player1GameWins: 2,
          player2GameWins: 2,
          player1GameLosses: 2,
          player2GameLosses: 2,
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

    // Récupérer seulement les matchs des rondes suisses
    const matches = await prisma.tournamentMatch.findMany({
      where: {
        tournamentId,
        round: {
          roundType: 'SWISS',
        },
      },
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

    // Recalculer à partir des matchs des rondes suisses uniquement
    const matches = await prisma.tournamentMatch.findMany({
      where: {
        tournamentId,
        status: 'COMPLETED',
        round: {
          roundType: 'SWISS',
        },
      },
    });

    // OPTIMISATION: Mettre à jour tous les matchs sans recalculer les tiebreakers à chaque fois
    for (const match of matches) {
      await this.updateStandingsForMatch(match.id, true); // Skip tiebreakers
    }

    // Recalculer les tiebreakers UNE SEULE FOIS à la fin
    await this.recalculateTieBreakers(tournamentId);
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
    // Get tournament structure to determine sort order
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
      select: { structure: true },
    });

    // For Single Elimination tournaments, only sort by finalPlacement
    // For Swiss/Hybrid, use Swiss tiebreakers (matchPoints, OMW%, etc.)
    if (tournament?.structure === 'SINGLE_ELIMINATION') {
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
          { finalPlacement: 'asc' }, // Only sort by placement for SE
        ],
      });
    }

    // For Swiss/Hybrid tournaments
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
        { finalPlacement: { sort: 'asc', nulls: 'last' } }, // 1er d'abord (si défini), nulls à la fin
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
  static async calculateFinalPlacements(tournamentId: string) {
    // Récupérer toutes les rondes d'élimination
    const eliminationRounds = await prisma.tournamentRound.findMany({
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

    if (eliminationRounds.length === 0) return;

    const placements = new Map<string, number>();

    // Check if THIRD_PLACE round exists
    const hasThirdPlaceMatch = eliminationRounds.some(r => r.eliminationRound === 'THIRD_PLACE');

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
          // Les perdants des demi-finales
          if (match.winnerId && match.player1Id && match.player2Id) {
            const loserId = match.player1Id === match.winnerId ? match.player2Id : match.player1Id;
            // Si pas déjà placé (par le match 3ème place)
            if (!placements.has(loserId)) {
              if (hasThirdPlaceMatch) {
                // Si match 3ème place existe, attendre les résultats (ne rien faire ici)
                // Les placements seront définis par le match THIRD_PLACE
              } else {
                // Si pas de match 3ème place, tous les perdants de demi-finale sont ex-aequo 3ème
                placements.set(loserId, 3);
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

    // Placer les joueurs encore en course (matchs non terminés)
    // Cela permet d'afficher tous les joueurs du top cut même si le tournoi n'est pas terminé
    for (const round of eliminationRounds) {
      for (const match of round.matches) {
        // Si le match n'est pas terminé, placer les deux joueurs avec un placement temporaire
        if (!match.winnerId && match.player1Id && match.player2Id) {
          // Finale
          if (round.eliminationRound === 'FINALS') {
            if (!placements.has(match.player1Id)) placements.set(match.player1Id, 1); // Temporaire: 1er
            if (!placements.has(match.player2Id)) placements.set(match.player2Id, 1); // Temporaire: 1er
          }
          // Match 3ème place
          else if (round.eliminationRound === 'THIRD_PLACE') {
            if (!placements.has(match.player1Id)) placements.set(match.player1Id, 3); // Temporaire: 3ème
            if (!placements.has(match.player2Id)) placements.set(match.player2Id, 3); // Temporaire: 3ème
          }
        }
      }
    }

    // Mettre à jour les standings avec les placements finaux et recalculer les wins/losses
    for (const [userId, placement] of placements.entries()) {
      const participant = await prisma.tournamentParticipant.findFirst({
        where: {
          tournamentId,
          userId,
          role: 'PLAYER',
        },
      });

      if (participant) {
        // Count total wins and losses in elimination matches
        const allMatches = await prisma.tournamentMatch.findMany({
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
          } else if (match.winnerId && !match.isBye) {
            // Lost the match (and it's not a bye)
            eliminationLosses++;
          }
        }

        // Get or create standing
        const currentStanding = await prisma.tournamentStanding.upsert({
          where: { participantId: participant.id },
          create: {
            tournamentId,
            participantId: participant.id,
          },
          update: {},
        });

        if (currentStanding) {
          // Store elimination stats separately
          await prisma.tournamentStanding.updateMany({
            where: {
              participantId: participant.id,
            },
            data: {
              finalPlacement: placement,
              eliminationWins: eliminationWins,
              eliminationLosses: eliminationLosses,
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
  static async getTopCutPlayers(tournamentId: string, topCutSize: number) {
    const standings = await prisma.tournamentStanding.findMany({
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
