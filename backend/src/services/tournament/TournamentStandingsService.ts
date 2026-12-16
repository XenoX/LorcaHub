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
  private static async updateStandingsForMatch(matchId: string, skipTieBreakers = false) {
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

    // Vérifier si c'est un forfait d'un joueur droppé (ne pas compter la défaite)
    let skipLoserUpdate = false;
    if (match.resultType === MatchResultType.WIN_BY_FORFEIT && match.winnerId) {
      // Identifier le perdant
      const loserId = match.winnerId === player1Id ? player2Id : player1Id;
      const loserStanding = loserId === player1Id ? player1Standing : player2Standing;

      // Si le perdant est un joueur droppé et que le match est après son drop
      if (
        loserStanding &&
        loserStanding.isDropped &&
        match.round.roundNumber > (loserStanding.droppedAfterRound || 0)
      ) {
        skipLoserUpdate = true;
      }
    }

    // Déterminer qui est le gagnant et le perdant
    const isPlayer1Winner = match.winnerId === player1Id;

    // Mettre à jour player1
    const shouldUpdatePlayer1 = !skipLoserUpdate || isPlayer1Winner;
    if (shouldUpdatePlayer1) {
      await this.updatePlayerStanding(
        player1Standing.id,
        player1Points,
        player1GameWins,
        player1GameLosses
      );
    }

    // Mettre à jour player2 (si pas un bye)
    if (player2Standing) {
      const shouldUpdatePlayer2 = !skipLoserUpdate || !isPlayer1Winner;
      if (shouldUpdatePlayer2) {
        await this.updatePlayerStanding(
          player2Standing.id,
          player2Points,
          player2GameWins,
          player2GameLosses
        );
      }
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
   * Optimisé pour les grands tournois (200+ joueurs)
   * Note: player1Id/player2Id dans les matchs sont maintenant des participantId
   */
  private static async recalculateTieBreakers(tournamentId: string, completedRoundIds?: string[]) {
    const standings = await prisma.tournamentStanding.findMany({
      where: { tournamentId },
    });

    const roundIds = completedRoundIds ?? (await this.getCompletedSwissRoundIds(tournamentId));

    // Récupérer seulement les matchs des rondes suisses terminées
    const matches = await prisma.tournamentMatch.findMany({
      where: {
        tournamentId,
        roundId: { in: roundIds },
      },
      select: {
        player1Id: true,
        player2Id: true,
        isBye: true,
      },
    });

    // Créer un Map participantId -> standing pour accès O(1)
    const standingsByParticipantId = new Map<string, typeof standings[0]>();
    for (const standing of standings) {
      standingsByParticipantId.set(standing.participantId, standing);
    }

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
    const updates: { id: string; omwPercent: number; gwPercent: number; ogwPercent: number }[] = [];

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

      updates.push({
        id: standing.id,
        omwPercent: omw,
        gwPercent: gw,
        ogwPercent: ogw,
      });
    }

    // Batch update avec transaction pour réduire les allers-retours DB
    await prisma.$transaction(
      updates.map((u) =>
        prisma.tournamentStanding.update({
          where: { id: u.id },
          data: {
            omwPercent: u.omwPercent,
            gwPercent: u.gwPercent,
            ogwPercent: u.ogwPercent,
          },
        })
      )
    );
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

    // Recalculer à partir des rondes suisses terminées uniquement :
    // le classement ne bouge pas pendant qu'une ronde est en cours
    const completedRoundIds = await this.getCompletedSwissRoundIds(tournamentId);
    const matches = await prisma.tournamentMatch.findMany({
      where: {
        tournamentId,
        status: 'COMPLETED',
        roundId: { in: completedRoundIds },
      },
    });

    // OPTIMISATION: Mettre à jour tous les matchs sans recalculer les tiebreakers à chaque fois
    for (const match of matches) {
      await this.updateStandingsForMatch(match.id, true); // Skip tiebreakers
    }

    // Recalculer les tiebreakers UNE SEULE FOIS à la fin
    await this.recalculateTieBreakers(tournamentId, completedRoundIds);
  }

  /**
   * Rondes suisses terminées : publiées, avec au moins un match, et tous les matchs ont un résultat
   */
  static async getCompletedSwissRoundIds(tournamentId: string): Promise<string[]> {
    const rounds = await prisma.tournamentRound.findMany({
      where: {
        tournamentId,
        roundType: 'SWISS',
        isPublished: true,
      },
      select: {
        id: true,
        matches: { select: { status: true } },
      },
    });

    return rounds
      .filter((round) => round.matches.length > 0 && round.matches.every((m) => m.status === 'COMPLETED'))
      .map((round) => round.id);
  }

  /**
   * Rafraîchit le classement si la ronde suisse est terminée (tous les résultats saisis)
   * @returns true si le classement a été recalculé
   */
  static async refreshStandingsIfRoundCompleted(roundId: string): Promise<boolean> {
    const round = await prisma.tournamentRound.findUnique({
      where: { id: roundId },
      select: {
        tournamentId: true,
        roundType: true,
        isPublished: true,
        matches: { select: { status: true } },
      },
    });

    if (!round || round.roundType !== 'SWISS' || !round.isPublished) {
      return false;
    }

    const isCompleted = round.matches.length > 0 && round.matches.every((m) => m.status === 'COMPLETED');
    if (!isCompleted) {
      return false;
    }

    await this.recalculateAllStandings(round.tournamentId);
    return true;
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
   */
  static async getStandings(tournamentId: string) {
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
   */
  static async calculateTeamStandings(tournamentId: string, tournamentStructure: 'SWISS' | 'SINGLE_ELIMINATION' | 'HYBRID') {
    // Récupérer tous les standings avec infos user
    const standings = await prisma.tournamentStanding.findMany({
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
