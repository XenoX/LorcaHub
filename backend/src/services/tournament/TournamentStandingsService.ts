import { prisma } from '../../config/database';
import { MatchResultType, Prisma, TournamentStanding } from '@prisma/client';

type MatchFormatValue = 'BO1' | 'BO3' | 'BO5';

type SwissMatch = {
  player1Id: string | null;
  player2Id: string | null;
  winnerId: string | null;
  resultType: MatchResultType | null;
  isBye: boolean;
};

type RoundWithMatches = Prisma.TournamentRoundGetPayload<{ include: { matches: true } }>;

type SwissRecord = Pick<
  TournamentStanding,
  'participantId' | 'matchPoints' | 'matchWins' | 'matchLosses' | 'matchDraws' | 'gameWins' | 'gameLosses'
>;

type DropInfo = { isDropped: boolean; droppedAfterRound: number | null };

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
            roundNumber: true,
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

    const results = this.getMatchResults(
      match,
      match.round.roundNumber,
      match.tournament.matchFormat,
      (participantId) => (participantId === player1Id ? player1Standing : player2Standing)
    );

    for (const result of results) {
      const standing = result.participantId === player1Id ? player1Standing : player2Standing!;
      await this.updatePlayerStanding(standing.id, result.points, result.gameWins, result.gameLosses);
    }

    // Recalculer les tie-breakers pour tout le tournoi (sauf si on skip)
    if (!skipTieBreakers) {
      await this.recalculateTieBreakers(match.tournamentId);
    }
  }

  /**
   * Points et games gagnés/perdus par chaque joueur d'un match.
   * Le perdant est omis si c'est un forfait d'un joueur droppé, après son drop.
   */
  private static getMatchResults(
    match: SwissMatch,
    roundNumber: number,
    matchFormat: MatchFormatValue,
    getDropInfo: (participantId: string) => DropInfo | null | undefined
  ) {
    const { player1Id, player2Id, winnerId, resultType } = match;
    if (!player1Id || !resultType) return [];

    const points = this.calculatePoints(resultType, match.isBye, matchFormat);
    const first = { points: points.player1Points, gameWins: points.player1GameWins, gameLosses: points.player1GameLosses };
    const second = { points: points.player2Points, gameWins: points.player2GameWins, gameLosses: points.player2GameLosses };

    // calculatePoints assume toujours que player1 gagne : inverser si c'est player2
    const player2Won = !!player2Id && winnerId === player2Id;
    const results = [{ participantId: player1Id, ...(player2Won ? second : first) }];
    if (player2Id) {
      results.push({ participantId: player2Id, ...(player2Won ? first : second) });
    }

    if (resultType !== MatchResultType.WIN_BY_FORFEIT || !winnerId) return results;

    return results.filter(({ participantId }) => {
      if (participantId === winnerId) return true;
      const drop = getDropInfo(participantId);
      return !(drop?.isDropped && roundNumber > (drop.droppedAfterRound || 0));
    });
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
   * Optimisé pour les grands tournois (200+ joueurs)
   * Note: player1Id/player2Id dans les matchs sont maintenant des participantId
   */
  private static async recalculateTieBreakers(tournamentId: string) {
    const standings = await prisma.tournamentStanding.findMany({
      where: { tournamentId },
    });

    // Récupérer seulement les matchs des rondes suisses
    const matches = await prisma.tournamentMatch.findMany({
      where: {
        tournamentId,
        round: {
          roundType: 'SWISS',
        },
      },
      select: {
        player1Id: true,
        player2Id: true,
        isBye: true,
      },
    });

    const tieBreakers = this.computeTieBreakers(standings, matches);

    // Batch update avec transaction pour réduire les allers-retours DB
    await prisma.$transaction(
      standings.map((standing) =>
        prisma.tournamentStanding.update({
          where: { id: standing.id },
          data: tieBreakers.get(standing.participantId)!,
        })
      )
    );
  }

  /**
   * Calcule les tie-breakers (OMW%, GW%, OGW%) de chaque joueur, par participantId
   */
  private static computeTieBreakers(
    standings: SwissRecord[],
    matches: Pick<SwissMatch, 'player1Id' | 'player2Id' | 'isBye'>[]
  ) {
    // Pré-calculer les adversaires de chaque joueur une seule fois
    // player1Id/player2Id sont des participantId
    const opponentsByParticipantId = new Map<string, string[]>();
    for (const match of matches) {
      if (match.isBye) continue;
      if (match.player1Id && match.player2Id) {
        // Ajouter player2 comme adversaire de player1
        if (!opponentsByParticipantId.has(match.player1Id)) {
          opponentsByParticipantId.set(match.player1Id, []);
        }
        opponentsByParticipantId.get(match.player1Id)!.push(match.player2Id);

        // Ajouter player1 comme adversaire de player2
        if (!opponentsByParticipantId.has(match.player2Id)) {
          opponentsByParticipantId.set(match.player2Id, []);
        }
        opponentsByParticipantId.get(match.player2Id)!.push(match.player1Id);
      }
    }

    // Pré-calculer le MWP (Match Win Percent) et GWP (Game Win Percent) de chaque joueur
    const mwpByParticipantId = new Map<string, number>();
    const gwpByParticipantId = new Map<string, number>();

    for (const standing of standings) {
      const participantId = standing.participantId;

      // MWP avec minimum 1/3 (33.33...%)
      // Formule: points / (totalMatches * 3) pour prendre en compte les draws (1 point)
      const totalMatches = standing.matchWins + standing.matchLosses + standing.matchDraws;
      const mwp = totalMatches > 0 ? standing.matchPoints / (totalMatches * 3) : 0;
      mwpByParticipantId.set(participantId, Math.max(mwp, 1 / 3));

      // GWP avec minimum 1/3 (33.33...%)
      const totalGames = standing.gameWins + standing.gameLosses;
      const gwp = totalGames > 0 ? standing.gameWins / totalGames : 0;
      gwpByParticipantId.set(participantId, Math.max(gwp, 1 / 3));
    }

    // Calculer les tiebreakers pour tous les joueurs en mémoire
    const tieBreakers = new Map<string, { omwPercent: number; gwPercent: number; ogwPercent: number }>();

    for (const standing of standings) {
      const participantId = standing.participantId;

      const opponentIds = opponentsByParticipantId.get(participantId) || [];

      // OMW% - moyenne des MWP des adversaires
      let omw = 0;
      if (opponentIds.length > 0) {
        let totalMwp = 0;
        for (const oppId of opponentIds) {
          totalMwp += mwpByParticipantId.get(oppId) || 1 / 3;
        }
        omw = totalMwp / opponentIds.length;
      }

      // GW% - déjà calculé
      const gw = gwpByParticipantId.get(participantId) || 0;

      // OGW% - moyenne des GWP des adversaires
      let ogw = 0;
      if (opponentIds.length > 0) {
        let totalGwp = 0;
        for (const oppId of opponentIds) {
          totalGwp += gwpByParticipantId.get(oppId) || 1 / 3;
        }
        ogw = totalGwp / opponentIds.length;
      }

      tieBreakers.set(participantId, {
        omwPercent: omw,
        gwPercent: gw,
        ogwPercent: ogw,
      });
    }

    return tieBreakers;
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
   * Récupère ou crée un standing par participantId
   * Note: player1Id/player2Id dans les matchs sont maintenant des participantId
   */
  private static async getOrCreateStanding(
    tournamentId: string,
    participantId: string
  ) {
    // Vérifier que le participant existe
    const participant = await prisma.tournamentParticipant.findFirst({
      where: {
        id: participantId,
        tournamentId,
        role: 'PLAYER',
      },
    });

    if (!participant) {
      throw new Error('Participant not found');
    }

    return await prisma.tournamentStanding.upsert({
      where: { participantId },
      create: {
        tournamentId,
        participantId,
      },
      update: {},
    });
  }

  /**
   * Récupère les standings triés d'un tournoi
   * @param live - Si false, s'arrête à la dernière ronde terminée
   */
  static async getStandings(tournamentId: string, live = true) {
    const standings = await this.getLiveStandings(tournamentId);
    return live ? standings : this.atLastCompletedRound(tournamentId, standings);
  }

  private static async getLiveStandings(tournamentId: string) {
    // Get tournament structure to determine sort order
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
      select: { structure: true },
    });

    // Common include for participant with user and deck
    const participantInclude = {
      include: {
        user: true,
        tournamentDeck: {
          select: {
            id: true,
            name: true,
            format: true,
            colors: true,
            isValid: true,
          },
        },
      },
    };

    // For Single Elimination tournaments, only sort by finalPlacement
    // For Swiss/Hybrid, use Swiss tiebreakers (matchPoints, OMW%, etc.)
    if (tournament?.structure === 'SINGLE_ELIMINATION') {
      return await prisma.tournamentStanding.findMany({
        where: { tournamentId },
        include: {
          participant: participantInclude,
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
        participant: participantInclude,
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
        matches: true,
      },
      orderBy: {
        roundNumber: 'desc', // Commence par les rondes finales
      },
    });

    if (eliminationRounds.length === 0) return;

    const placements = this.computePlacements(eliminationRounds);

    // Mettre à jour les standings avec les placements finaux et recalculer les wins/losses
    // Note: les clés du Map sont maintenant des participantIds
    for (const [participantId, placement] of placements.entries()) {
      // Count total wins and losses in elimination matches
      const allMatches = await prisma.tournamentMatch.findMany({
        where: {
          tournamentId,
          OR: [
            { player1Id: participantId },
            { player2Id: participantId },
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
        if (match.winnerId === participantId) {
          eliminationWins++;
        } else if (match.winnerId && !match.isBye) {
          // Lost the match (and it's not a bye)
          eliminationLosses++;
        }
      }

      // Get or create standing
      const currentStanding = await prisma.tournamentStanding.upsert({
        where: { participantId },
        create: {
          tournamentId,
          participantId,
        },
        update: {},
      });

      if (currentStanding) {
        // Store elimination stats separately
        await prisma.tournamentStanding.updateMany({
          where: {
            participantId,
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

  /**
   * Calcule les placements (participantId -> place) à partir des rondes d'élimination,
   * triées de la dernière à la première
   */
  private static computePlacements(eliminationRounds: RoundWithMatches[]) {
    // Note: player1Id, player2Id, winnerId sont maintenant des participantIds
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

    return placements;
  }

  /**
   * Remplace les statistiques par celles à l'issue de la dernière ronde terminée, sans les
   * résultats de la ronde en cours, et retrie le classement.
   * Rien n'est écrit en base : les pairings continuent d'utiliser les standings à jour.
   */
  private static async atLastCompletedRound<T extends TournamentStanding>(
    tournamentId: string,
    standings: T[]
  ): Promise<T[]> {
    const tournament = await prisma.tournament.findUniqueOrThrow({
      where: { id: tournamentId },
      select: {
        matchFormat: true,
        rounds: { include: { matches: true }, orderBy: { roundNumber: 'desc' } },
      },
    });

    return this.computeStandingsAtLastCompletedRound(standings, tournament.rounds, tournament.matchFormat);
  }

  /**
   * @param rounds - Toutes les rondes du tournoi, de la dernière à la première
   */
  static computeStandingsAtLastCompletedRound<T extends TournamentStanding>(
    standings: T[],
    rounds: RoundWithMatches[],
    matchFormat: MatchFormatValue
  ): T[] {
    const isCompleted = (round: RoundWithMatches) =>
      round.isPublished && round.matches.every((m) => m.status === 'COMPLETED');

    // Rondes suisses terminées
    const records = new Map(
      standings.map((s) => [
        s.participantId,
        {
          participantId: s.participantId,
          matchPoints: 0,
          matchWins: 0,
          matchLosses: 0,
          matchDraws: 0,
          gameWins: 0,
          gameLosses: 0,
        },
      ])
    );
    const drops = new Map<string, DropInfo>(standings.map((s) => [s.participantId, s]));
    const swissRounds = rounds.filter((r) => r.roundType === 'SWISS' && isCompleted(r));

    for (const round of swissRounds) {
      for (const match of round.matches) {
        for (const result of this.getMatchResults(match, round.roundNumber, matchFormat, (id) => drops.get(id))) {
          const record = records.get(result.participantId);
          if (!record) continue;
          record.matchPoints += result.points;
          record.gameWins += result.gameWins;
          record.gameLosses += result.gameLosses;
          if (result.points === 3) record.matchWins++;
          else if (result.points === 1) record.matchDraws++;
          else record.matchLosses++;
        }
      }
    }

    // Sans ronde terminée, aucun tie-breaker (comme à l'initialisation des standings)
    const tieBreakers = swissRounds.length > 0
      ? this.computeTieBreakers([...records.values()], swissRounds.flatMap((r) => r.matches))
      : null;

    // Rondes d'élimination : ignorer les résultats de celles qui sont en cours
    const eliminationRounds = rounds
      .filter((r) => r.roundType === 'ELIMINATION')
      .map((r) => (isCompleted(r) ? r : { ...r, matches: r.matches.map((m) => ({ ...m, winnerId: null })) }));
    const placements = this.computePlacements(eliminationRounds);
    const eliminationMatches = eliminationRounds.flatMap((r) => r.matches).filter((m) => m.winnerId);

    return standings
      .map((standing) => {
        const id = standing.participantId;
        const finalPlacement = placements.get(id) ?? null;
        const played = finalPlacement === null
          ? []
          : eliminationMatches.filter((m) => m.player1Id === id || m.player2Id === id);

        return {
          ...standing,
          ...records.get(id)!,
          ...(tieBreakers?.get(id) ?? { omwPercent: 0, gwPercent: 0, ogwPercent: 0 }),
          finalPlacement,
          eliminationWins: played.filter((m) => m.winnerId === id).length,
          eliminationLosses: played.filter((m) => m.winnerId !== id && !m.isBye).length,
        };
      })
      .sort(
        (a, b) =>
          (a.finalPlacement ?? Number.MAX_SAFE_INTEGER) - (b.finalPlacement ?? Number.MAX_SAFE_INTEGER) ||
          b.matchPoints - a.matchPoints ||
          b.omwPercent - a.omwPercent ||
          b.gwPercent - a.gwPercent ||
          b.ogwPercent - a.ogwPercent ||
          // Ordre stable : celui de la base change à chaque match enregistré
          a.participantId.localeCompare(b.participantId)
      );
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

  /**
   * Calcule le classement par équipe pour les tournois inter-équipes
   * Seules les équipes avec 2+ membres participants apparaissent
   * @param live - Si false, s'arrête à la dernière ronde terminée
   */
  static async calculateTeamStandings(
    tournamentId: string,
    tournamentStructure: 'SWISS' | 'SINGLE_ELIMINATION' | 'HYBRID',
    live = true
  ) {
    // Récupérer tous les standings avec infos user
    const liveStandings = await prisma.tournamentStanding.findMany({
      where: { tournamentId },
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
            tournamentDeck: {
              select: {
                colors: true,
              },
            },
          },
        },
      },
      orderBy: [
        { finalPlacement: { sort: 'asc', nulls: 'last' } },
        { matchPoints: 'desc' },
        { omwPercent: 'desc' },
        { gwPercent: 'desc' },
        { ogwPercent: 'desc' },
      ],
    });
    const standings = live ? liveStandings : await this.atLastCompletedRound(tournamentId, liveStandings);

    // Calculer les rangs des joueurs (uniquement ceux avec userId)
    const playerRanks = new Map<string, number>();
    standings.forEach((s, index) => {
      if (s.participant.userId) {
        playerRanks.set(s.participant.userId, index + 1);
      }
    });

    // Récupérer les appartenances aux équipes pour tous les utilisateurs participants
    const userIds = standings
      .map(s => s.participant.userId)
      .filter((id): id is string => id !== null);
    const teamMemberships = await prisma.teamMember.findMany({
      where: {
        userId: { in: userIds },
      },
      include: {
        team: {
          select: {
            id: true,
            name: true,
            tag: true,
            tagNumber: true,
            logoUrl: true,
          },
        },
      },
    });

    // Map userId -> team
    const userTeamMap = new Map<string, typeof teamMemberships[0]['team']>();
    teamMemberships.forEach(tm => {
      userTeamMap.set(tm.userId, tm.team);
    });

    // Grouper les standings par équipe
    const teamDataMap = new Map<string, {
      team: typeof teamMemberships[0]['team'];
      members: typeof standings;
    }>();

    standings.forEach(standing => {
      if (!standing.participant.userId) return; // Skip manual participants
      const team = userTeamMap.get(standing.participant.userId);
      if (!team) return; // Joueur sans équipe

      if (!teamDataMap.has(team.id)) {
        teamDataMap.set(team.id, { team, members: [] });
      }
      teamDataMap.get(team.id)!.members.push(standing);
    });

    // Calculer les classements d'équipe (seulement équipes avec 2+ membres)
    const teamStandings: {
      teamId: string;
      teamName: string;
      teamTag: string;
      teamTagNumber: number;
      teamLogoUrl: string | null;
      memberCount: number;
      averagePlacement: number;
      averageMatchPoints: number;
      averageOmwPercent: number;
      averageGwPercent: number;
      averageOgwPercent: number;
      bestPlacement: number;
      members: Array<{
        rank: number;
        userId: string | null;
        username: string | null;
        discordUsername: string | null;
        avatar: string | null;
        matchPoints: number;
        matchWins: number;
        matchLosses: number;
        matchDraws: number;
        finalPlacement: number | null;
        deckColors: string[] | null;
      }>;
    }[] = [];

    teamDataMap.forEach((data, teamId) => {
      if (data.members.length < 2) return; // Filtrer équipes avec moins de 2 membres

      const ranks = data.members.map(m => m.participant.userId ? playerRanks.get(m.participant.userId) || 999 : 999);
      const avgPlacement = ranks.reduce((a, b) => a + b, 0) / ranks.length;
      const bestPlacement = Math.min(...ranks);

      // Calculer les moyennes des tiebreakers
      const avgMatchPoints = data.members.reduce((sum, m) => sum + m.matchPoints, 0) / data.members.length;
      const avgOmw = data.members.reduce((sum, m) => sum + m.omwPercent, 0) / data.members.length;
      const avgGw = data.members.reduce((sum, m) => sum + m.gwPercent, 0) / data.members.length;
      const avgOgw = data.members.reduce((sum, m) => sum + m.ogwPercent, 0) / data.members.length;

      teamStandings.push({
        teamId,
        teamName: data.team.name,
        teamTag: data.team.tag,
        teamTagNumber: data.team.tagNumber,
        teamLogoUrl: data.team.logoUrl,
        memberCount: data.members.length,
        averagePlacement: avgPlacement,
        averageMatchPoints: avgMatchPoints,
        averageOmwPercent: avgOmw,
        averageGwPercent: avgGw,
        averageOgwPercent: avgOgw,
        bestPlacement,
        members: data.members.map(m => ({
          rank: m.participant.userId ? playerRanks.get(m.participant.userId) || 999 : 999,
          userId: m.participant.userId,
          username: m.participant.user?.username || null,
          discordUsername: m.participant.user?.discordUsername || null,
          avatar: m.participant.user?.avatar || null,
          matchPoints: m.matchPoints,
          matchWins: m.matchWins,
          matchLosses: m.matchLosses,
          matchDraws: m.matchDraws,
          finalPlacement: m.finalPlacement,
          deckColors: m.participant.tournamentDeck?.colors || null,
        })).sort((a, b) => a.rank - b.rank),
      });
    });

    // Trier les équipes
    if (tournamentStructure === 'SINGLE_ELIMINATION') {
      // Pour les tournois d'élimination, utiliser le meilleur membre comme critère principal
      teamStandings.sort((a, b) => {
        if (a.bestPlacement !== b.bestPlacement) {
          return a.bestPlacement - b.bestPlacement;
        }
        return a.averagePlacement - b.averagePlacement;
      });
    } else {
      // Pour Swiss/Hybrid, utiliser le placement moyen avec tiebreakers
      teamStandings.sort((a, b) => {
        if (Math.abs(a.averagePlacement - b.averagePlacement) > 0.001) {
          return a.averagePlacement - b.averagePlacement;
        }
        if (Math.abs(a.averageMatchPoints - b.averageMatchPoints) > 0.001) {
          return b.averageMatchPoints - a.averageMatchPoints;
        }
        if (Math.abs(a.averageOmwPercent - b.averageOmwPercent) > 0.001) {
          return b.averageOmwPercent - a.averageOmwPercent;
        }
        if (Math.abs(a.averageGwPercent - b.averageGwPercent) > 0.001) {
          return b.averageGwPercent - a.averageGwPercent;
        }
        return b.averageOgwPercent - a.averageOgwPercent;
      });
    }

    return teamStandings;
  }
}
