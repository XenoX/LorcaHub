import { prisma } from '../../config/database';
import { SwissPairingService } from './SwissPairingService';
import { SingleEliminationService } from './SingleEliminationService';
import { TournamentStandingsService } from './TournamentStandingsService';
import { TournamentHistoryService } from './TournamentHistoryService';
import { TournamentSocketService } from './TournamentSocketService';
import { TournamentDeckPlayService } from './TournamentDeckPlayService';
import {
  TournamentMatchStatus,
  MatchResultType,
  MatchFormat,
  TournamentStructure,
  TournamentStatus,
  TournamentActionType,
  ParticipantRole,
  ParticipantStatus,
  RoundType,
  UserRole,
  TournamentRole,
} from '@prisma/client';

export class TournamentMatchService {
  /**
   * Valide un résultat de match selon les règles Lorcana
   * - En BO3, 2 victoires suffisent, en BO5, 3 victoires suffisent
   * - Un seul draw possible (sauf draw intentionnel 0-0-N)
   * - Pas de draw possible après avoir atteint les victoires requises
   * - Résultats incomplets autorisés seulement si timer expiré ou arbitre
   */
  static validateMatchResult(
    format: MatchFormat,
    wins: number,
    losses: number,
    draws: number,
    isTimerExpired: boolean,
    isArbiter: boolean,
    isEliminationRound: boolean
  ): { valid: boolean; error?: string } {
    const maxGames = format === MatchFormat.BO1 ? 1 : format === MatchFormat.BO3 ? 3 : 5;
    const winsRequired = format === MatchFormat.BO1 ? 1 : format === MatchFormat.BO3 ? 2 : 3;
    const totalGames = wins + losses + draws;

    // 1. Vérifier le nombre max de parties
    if (totalGames > maxGames) {
      return { valid: false, error: 'tooManyGames' };
    }

    // 2. Vérifier qu'il n'y a pas plus d'un draw (sauf draw intentionnel)
    const isIntentionalDraw = wins === 0 && losses === 0 && draws === maxGames;
    if (draws > 1 && !isIntentionalDraw) {
      return { valid: false, error: 'onlyOneDrawAllowed' };
    }

    // 3. Si un joueur a atteint les victoires requises, pas de draw possible après
    if (wins >= winsRequired && draws > 0) {
      return { valid: false, error: 'noDrawAfterWin' };
    }
    if (losses >= winsRequired && draws > 0) {
      return { valid: false, error: 'noDrawAfterWin' };
    }

    // 4. Si un joueur a dépassé les victoires requises, invalide
    if (wins > winsRequired || losses > winsRequired) {
      return { valid: false, error: 'winsExceedRequired' };
    }

    // 5. Match incomplet (personne n'a gagné)
    // Un match est complet si:
    // - Un joueur a atteint les victoires requises
    // - C'est un draw intentionnel (0-0-N)
    // - Toutes les parties ont été jouées (ex: 1-1-1 en BO3, 2-2-1 en BO5)
    const allGamesPlayed = totalGames === maxGames;
    const isMatchComplete = wins >= winsRequired || losses >= winsRequired || isIntentionalDraw || allGamesPlayed;
    // En élimination, aucun draw n'est autorisé (il faut un gagnant)
    if (isEliminationRound && draws > 0) {
      return { valid: false, error: 'noDrawInElimination' };
    }

    if (!isMatchComplete) {
      // Match incomplet autorisé seulement si timer expiré ou arbitre
      if (!isTimerExpired && !isArbiter) {
        return { valid: false, error: 'matchIncomplete' };
      }
    }

    return { valid: true };
  }

  /**
   * Parse un resultType pour extraire wins, losses, draws
   */
  static parseResultType(resultType: MatchResultType, isReporterWinner: boolean): { wins: number; losses: number; draws: number } {
    switch (resultType) {
      // Best of 1
      case MatchResultType.WIN_1_0:
        return isReporterWinner ? { wins: 1, losses: 0, draws: 0 } : { wins: 0, losses: 1, draws: 0 };
      // Best of 3 - Complets
      case MatchResultType.WIN_2_0:
        return isReporterWinner ? { wins: 2, losses: 0, draws: 0 } : { wins: 0, losses: 2, draws: 0 };
      case MatchResultType.WIN_2_1:
        return isReporterWinner ? { wins: 2, losses: 1, draws: 0 } : { wins: 1, losses: 2, draws: 0 };
      // Best of 3 - Incomplets
      case MatchResultType.WIN_1_0_INCOMPLETE:
        return isReporterWinner ? { wins: 1, losses: 0, draws: 0 } : { wins: 0, losses: 1, draws: 0 };
      case MatchResultType.WIN_1_1_INCOMPLETE:
        return { wins: 1, losses: 1, draws: 0 }; // 1-1 sans game 3
      case MatchResultType.WIN_1_1_DRAW:
        return { wins: 1, losses: 1, draws: 1 };
      // Best of 5 - Complets
      case MatchResultType.WIN_3_0:
        return isReporterWinner ? { wins: 3, losses: 0, draws: 0 } : { wins: 0, losses: 3, draws: 0 };
      case MatchResultType.WIN_3_1:
        return isReporterWinner ? { wins: 3, losses: 1, draws: 0 } : { wins: 1, losses: 3, draws: 0 };
      case MatchResultType.WIN_3_2:
        return isReporterWinner ? { wins: 3, losses: 2, draws: 0 } : { wins: 2, losses: 3, draws: 0 };
      // Best of 5 - Incomplets
      case MatchResultType.WIN_1_0_INCOMPLETE_BO5:
        return isReporterWinner ? { wins: 1, losses: 0, draws: 0 } : { wins: 0, losses: 1, draws: 0 };
      case MatchResultType.WIN_2_0_INCOMPLETE:
        return isReporterWinner ? { wins: 2, losses: 0, draws: 0 } : { wins: 0, losses: 2, draws: 0 };
      case MatchResultType.WIN_2_1_INCOMPLETE:
        return isReporterWinner ? { wins: 2, losses: 1, draws: 0 } : { wins: 1, losses: 2, draws: 0 };
      case MatchResultType.WIN_2_2_DRAW:
        return { wins: 2, losses: 2, draws: 1 };
      // Autres
      case MatchResultType.DRAW:
        // Draw intentionnel ou draw par timeout - on considère que c'est un match complet de draws
        return { wins: 0, losses: 0, draws: 3 }; // Considéré comme draw intentionnel
      case MatchResultType.BYE:
      case MatchResultType.WIN_BY_FORFEIT:
        return { wins: 1, losses: 0, draws: 0 };
      default:
        return { wins: 0, losses: 0, draws: 0 };
    }
  }

  /**
   * Génère une nouvelle ronde pour un tournoi Swiss ou Single Elimination
   */
  static async generateRound(tournamentId: string, userId: string) {
    await this.assertManager(tournamentId, userId);

    // Vérifier que le tournoi existe et est en cours
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
      include: {
        rounds: {
          orderBy: { roundNumber: 'desc' },
          take: 1,
        },
      },
    });

    if (!tournament) {
      throw new Error('Tournament not found');
    }

    // Pour les tournois Single Elimination, appeler la méthode dédiée
    if (tournament.structure === TournamentStructure.SINGLE_ELIMINATION) {
      const result = await this.generateEliminationRounds(tournamentId, userId, true);
      // Retourner la première ronde créée pour compatibilité avec l'interface
      const firstRound = await prisma.tournamentRound.findFirst({
        where: { tournamentId },
        orderBy: { roundNumber: 'asc' },
        include: {
          matches: true,
        },
      });
      return firstRound;
    }

    // Les tournois Swiss et Hybrid utilisent le système de génération ci-dessous

    // Déterminer le numéro de la prochaine ronde
    const nextRoundNumber = tournament.rounds[0]?.roundNumber
      ? tournament.rounds[0].roundNumber + 1
      : 1;

    // Initialiser les standings pour tous les participants approuvés si c'est la première ronde
    if (nextRoundNumber === 1) {
      await TournamentStandingsService.initializeStandings(tournamentId);
    }

    // Vérifier que la ronde précédente est terminée (sauf pour la première ronde)
    if (nextRoundNumber > 1) {
      const previousRound = await prisma.tournamentRound.findFirst({
        where: {
          tournamentId,
          roundNumber: nextRoundNumber - 1,
          roundType: RoundType.SWISS,
        },
        include: {
          matches: true,
        },
      });

      if (previousRound) {
        // Vérifier que tous les matchs de la ronde précédente sont complétés
        const incompleteMatches = previousRound.matches.filter(
          (m) => m.status !== TournamentMatchStatus.COMPLETED
        );

        if (incompleteMatches.length > 0) {
          throw new Error('PREVIOUS_ROUND_NOT_COMPLETED');
        }
      }
    }

    // Vérifier qu'on ne dépasse pas le nombre de rondes
    // Si numberOfRounds n'est pas défini, calculer basé sur le nombre de joueurs RÉELS, pas maxPlayers
    let maxRounds = tournament.numberOfRounds;
    if (!maxRounds) {
      const approvedPlayerCount = await prisma.tournamentParticipant.count({
        where: {
          tournamentId,
          role: ParticipantRole.PLAYER,
          status: ParticipantStatus.APPROVED,
        },
      });
      maxRounds = SwissPairingService.calculateNumberOfRounds(approvedPlayerCount);
    }

    if (nextRoundNumber > maxRounds) {
      throw new Error('All rounds have been completed');
    }

    // Générer les pairages
    const pairings = await SwissPairingService.generatePairings(
      tournamentId,
      nextRoundNumber,
      maxRounds,
      tournament.isInterTeam
    );

    // Assigner les numéros de tables
    const tableNumbers = SwissPairingService.assignTableNumbers(pairings);

    // Créer la ronde
    const round = await prisma.tournamentRound.create({
      data: {
        tournamentId,
        roundNumber: nextRoundNumber,
        isPublished: false, // Pas encore publiée, permet édition
      },
    });

    // Créer les matchs
    const matchesData = Array.from(tableNumbers.entries()).map(
      ([pairing, tableNumber]) => {
        const isBye = pairing.player2Id === null;
        return {
          roundId: round.id,
          tournamentId,
          tableNumber,
          player1Id: pairing.player1Id,
          player2Id: pairing.player2Id,
          isBye,
          status: isBye ? TournamentMatchStatus.COMPLETED : TournamentMatchStatus.PENDING,
          resultType: isBye ? MatchResultType.BYE : null,
          winnerId: isBye ? pairing.player1Id : null,
        };
      }
    );

    await prisma.tournamentMatch.createMany({
      data: matchesData,
    });

    // Note: Les standings pour les matchs BYE seront mis à jour lors de la publication de la ronde
    // pour éviter de montrer des changements de classement aux joueurs avant que la ronde soit visible

    // Logger l'action
    await TournamentHistoryService.logAction(
      tournamentId,
      userId,
      TournamentActionType.ROUND_GENERATED,
      { roundNumber: nextRoundNumber }
    );

    // Mettre à jour currentRound du tournoi
    await prisma.tournament.update({
      where: { id: tournamentId },
      data: { currentRound: nextRoundNumber },
    });

    return round;
  }

  /**
   * Publie une ronde (la rend visible aux joueurs)
   */
  static async publishRound(
    roundId: string,
    tournamentId: string,
    userId: string
  ) {
    await this.assertManager(tournamentId, userId);

    const round = await prisma.tournamentRound.findUnique({
      where: { id: roundId },
    });

    if (!round || round.tournamentId !== tournamentId) {
      throw new Error('Round not found');
    }

    if (round.isPublished) {
      throw new Error('Round is already published');
    }

    await prisma.tournamentRound.update({
      where: { id: roundId },
      data: {
        isPublished: true,
        publishedAt: new Date(),
        // Note: startedAt n'est plus défini ici, le timer est démarré manuellement via startRoundTimer()
      },
    });

    // Passer tous les matchs non-BYE en IN_PROGRESS pour que les joueurs puissent voir leurs adversaires
    await prisma.tournamentMatch.updateMany({
      where: {
        roundId,
        isBye: false,
        status: TournamentMatchStatus.PENDING,
      },
      data: {
        status: TournamentMatchStatus.IN_PROGRESS,
      },
    });

    // Mettre à jour les standings pour les matchs BYE (maintenant que la ronde est publiée)
    const byeMatches = await prisma.tournamentMatch.findMany({
      where: {
        roundId,
        isBye: true,
      },
    });

    for (const byeMatch of byeMatches) {
      await TournamentStandingsService.updateStandingsForMatch(byeMatch.id);
    }

    // Si c'est une ronde d'élimination, marquer les matchs de la ronde précédente comme non-overridable
    if (round.roundType === RoundType.ELIMINATION) {
      // Trouver tous les matchs qui pointent vers cette ronde (via nextMatchId)
      const matchesInThisRound = await prisma.tournamentMatch.findMany({
        where: { roundId },
        select: { id: true },
      });

      const matchIds = matchesInThisRound.map(m => m.id);

      if (matchIds.length > 0) {
        // Mettre à jour tous les matchs dont nextMatchId pointe vers un match de cette ronde
        await prisma.tournamentMatch.updateMany({
          where: {
            nextMatchId: { in: matchIds },
            status: TournamentMatchStatus.COMPLETED,
          },
          data: {
            canBeOverridden: false,
          },
        });
      }
    }

    await TournamentHistoryService.logAction(
      tournamentId,
      userId,
      TournamentActionType.ROUND_PUBLISHED,
      { roundNumber: round.roundNumber }
    );

    // Emit socket event
    TournamentSocketService.emitRoundPublished(tournamentId, roundId, round.roundNumber);
  }

  /**
   * Supprime une ronde
   * @param canDeletePublished - Si true, permet de supprimer une ronde publiée (pour admins)
   */
  static async deleteRound(
    roundId: string,
    tournamentId: string,
    userId: string,
    canDeletePublished: boolean = false
  ) {
    const round = await prisma.tournamentRound.findUnique({
      where: { id: roundId },
      include: {
        matches: true,
      },
    });

    if (!round || round.tournamentId !== tournamentId) {
      throw new Error('Round not found');
    }

    if (round.isPublished && !canDeletePublished) {
      throw new Error('Cannot delete a published round');
    }

    // Cannot delete elimination rounds (Top Cut)
    if (round.roundType === RoundType.ELIMINATION) {
      throw new Error('Cannot delete elimination rounds');
    }

    // Supprimer tous les matchs de la ronde
    await prisma.tournamentMatch.deleteMany({
      where: { roundId },
    });

    // Supprimer la ronde
    await prisma.tournamentRound.delete({
      where: { id: roundId },
    });

    // Mettre à jour le numéro de ronde actuelle du tournoi
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
    });

    if (tournament && tournament.currentRound === round.roundNumber) {
      await prisma.tournament.update({
        where: { id: tournamentId },
        data: { currentRound: Math.max(0, round.roundNumber - 1) },
      });
    }

    // Log l'action dans l'historique
    await TournamentHistoryService.logAction(
      tournamentId,
      userId,
      TournamentActionType.ROUND_DELETED,
      {
        roundNumber: round.roundNumber,
        matchCount: round.matches.length,
      }
    );
  }

  /**
   * Édite un match (seulement avant publication)
   */
  static async editMatch(
    matchId: string,
    userId: string,
    data: { player1Id?: string; player2Id?: string; tableNumber?: number }
  ) {
    const match = await prisma.tournamentMatch.findUnique({
      where: { id: matchId },
      include: { round: true },
    });

    if (!match) {
      throw new Error('Match not found');
    }

    await this.assertManager(match.tournamentId, userId);

    // Get user role
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });

    const isAdmin = user?.role === 'ADMIN';

    // ADMIN can always edit, others have restrictions
    if (!isAdmin) {
      if (match.round.isPublished) {
        throw new Error('Cannot edit match after round is published');
      }

      // For elimination rounds, can only edit the first elimination round
      if (match.round.roundType === RoundType.ELIMINATION) {
        // Get all elimination rounds for this tournament
        const eliminationRounds = await prisma.tournamentRound.findMany({
          where: {
            tournamentId: match.tournamentId,
            roundType: RoundType.ELIMINATION,
          },
          orderBy: { roundNumber: 'asc' },
          select: { id: true },
        });

        // Check if this is the first elimination round
        const isFirstEliminationRound = eliminationRounds.length > 0 && eliminationRounds[0].id === match.round.id;

        if (!isFirstEliminationRound) {
          throw new Error('Cannot edit elimination matches after first round');
        }
      }
    }

    // Determine if the match is now a BYE
    const isNowBye = data.player2Id === null;

    // Prepare base update data using direct ID fields (not relations)
    const updateData: any = {
      isBye: isNowBye,
    };

    // Update tableNumber if provided
    if (data.tableNumber !== undefined) {
      updateData.tableNumber = data.tableNumber;
    }

    // Update player IDs directly (Prisma allows this for optional foreign keys)
    if (data.player1Id !== undefined) {
      updateData.player1Id = data.player1Id;
    }

    if (data.player2Id !== undefined) {
      updateData.player2Id = data.player2Id;
    }

    // Handle result, winner and status based on BYE status
    if (isNowBye && data.player1Id) {
      // Converting to BYE: set result to BYE, winner to player1, and mark as COMPLETED
      updateData.resultType = 'BYE';
      updateData.winnerId = data.player1Id;
      updateData.status = 'COMPLETED';
    } else if (!isNowBye && match.isBye) {
      // Converting from BYE to normal match: clear result, winner, and reset to PENDING
      updateData.resultType = null;
      updateData.winnerId = null;
      updateData.status = 'PENDING';
    }

    await prisma.tournamentMatch.update({
      where: { id: matchId },
      data: updateData,
    });

    await TournamentHistoryService.logAction(
      match.tournamentId,
      userId,
      TournamentActionType.MATCH_EDITED,
      { matchId, roundNumber: match.round.roundNumber }
    );
  }

  /**
   * Reporte le résultat d'un match
   */
  static async reportResult(
    matchId: string,
    userId: string,
    resultType: MatchResultType,
    providedWinnerId?: string | null | undefined
  ) {
    const match = await prisma.tournamentMatch.findUnique({
      where: { id: matchId },
      include: { round: true },
    });

    if (!match) {
      throw new Error('Match not found');
    }

    if (!match.round.isPublished) {
      throw new Error('Round is not yet published');
    }

    if (match.status === TournamentMatchStatus.COMPLETED) {
      throw new Error('Match is already completed');
    }

    // Récupérer le tournoi pour les infos de format et timer
    const tournament = await prisma.tournament.findUnique({
      where: { id: match.tournamentId },
      include: {
        staff: {
          where: { userId },
        },
      },
    });

    if (!tournament) {
      throw new Error('Tournament not found');
    }

    // Récupérer le participant de l'utilisateur pour ce tournoi
    // (player1Id et player2Id sont des participantIds, pas des userIds)
    const userParticipant = await prisma.tournamentParticipant.findFirst({
      where: {
        tournamentId: match.tournamentId,
        userId,
      },
    });
    const userParticipantId = userParticipant?.id;

    // Récupérer le rôle de l'utilisateur pour vérifier s'il est admin
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });
    const isLHAdmin = user?.role === 'ADMIN';

    // Déterminer si l'utilisateur est un arbitre (admin LH, créateur, ou staff)
    const isStaff = tournament.staff.length > 0;
    const isArbiter =
      isLHAdmin ||
      tournament.creatorId === userId ||
      isStaff;

    // Déterminer le format du match (BO1, BO3, BO5)
    const isEliminationRound = match.round.roundType === RoundType.ELIMINATION;

    // Déterminer si le timer est expiré
    // Utiliser topCutRoundDurationMinutes pour les rondes ELIMINATION si défini
    let isTimerExpired = false;
    const roundDuration = isEliminationRound && tournament.topCutRoundDurationMinutes
      ? tournament.topCutRoundDurationMinutes
      : tournament.roundDurationMinutes;
    if (match.round.startedAt && roundDuration) {
      const startTime = new Date(match.round.startedAt).getTime();
      const extensionMinutes = match.timeExtensionMinutes || 0;
      const timerAdjustment = match.round.timerAdjustmentMinutes || 0;
      const totalDuration = (roundDuration + timerAdjustment + extensionMinutes) * 60 * 1000;
      isTimerExpired = Date.now() > startTime + totalDuration;
    }
    const matchFormat = isEliminationRound && tournament.topCutMatchFormat
      ? tournament.topCutMatchFormat
      : tournament.matchFormat;

    // Déterminer le vainqueur
    let winnerId: string | null = null;
    // Les résultats qui sont des matchs nuls (pas de gagnant)
    const isDrawResult =
      resultType === MatchResultType.DRAW ||
      resultType === MatchResultType.WIN_1_1_INCOMPLETE ||  // BO3 1-1-0
      resultType === MatchResultType.WIN_1_1_DRAW ||  // BO3 1-1-1
      resultType === MatchResultType.WIN_2_2_DRAW;    // BO5 2-2-1
    if (match.isBye) {
      winnerId = match.player1Id;
    } else if (isDrawResult) {
      winnerId = null; // Match nul
    } else {
      // WIN_2_0 ou WIN_2_1 : utiliser le winnerId fourni ou déterminer automatiquement
      if (providedWinnerId !== undefined) {
        // Valider que le winnerId fourni est bien l'un des deux joueurs
        if (providedWinnerId !== match.player1Id && providedWinnerId !== match.player2Id) {
          throw new Error('Invalid winner: must be one of the players in the match');
        }
        winnerId = providedWinnerId;
      } else {
        // Par convention, si le reporter est player1, player1 gagne, sinon player2 gagne
        // Note: player1Id et player2Id sont des participantIds
        winnerId = userParticipantId === match.player1Id ? match.player1Id : match.player2Id;
      }
    }

    // Valider le résultat selon les règles Lorcana (seulement pour BO3 et BO5)
    if (matchFormat !== MatchFormat.BO1 && !match.isBye && resultType !== MatchResultType.WIN_BY_FORFEIT) {
      const isReporterWinner = winnerId === userParticipantId || (providedWinnerId && providedWinnerId === match.player1Id);
      const { wins, losses, draws } = this.parseResultType(resultType, !!isReporterWinner);

      const validation = this.validateMatchResult(
        matchFormat,
        wins,
        losses,
        draws,
        isTimerExpired,
        isArbiter,
        isEliminationRound
      );

      if (!validation.valid) {
        throw new Error(`Invalid result: ${validation.error}`);
      }
    }

    // Déterminer si le match peut être override plus tard
    // Pour Swiss: toujours autorisé (n'affecte que le classement)
    // Pour Elimination: seulement si la ronde suivante n'est pas publiée
    let canBeOverridden = true;
    if (match.round.roundType === RoundType.ELIMINATION && match.nextMatchId) {
      // Vérifier si la ronde suivante est publiée
      const nextMatch = await prisma.tournamentMatch.findUnique({
        where: { id: match.nextMatchId },
        include: { round: true },
      });
      if (nextMatch?.round?.isPublished) {
        canBeOverridden = false;
      }
    }

    // Mettre à jour le match
    await prisma.tournamentMatch.update({
      where: { id: matchId },
      data: {
        status: TournamentMatchStatus.COMPLETED,
        resultType,
        winnerId,
        reportedById: userId,
        reportedAt: new Date(),
        canBeOverridden,
      },
    });

    // Mettre à jour les standings (seulement pour les rondes suisses)
    if (match.round.roundType === RoundType.SWISS) {
      await TournamentStandingsService.updateStandingsForMatch(matchId);
    }

    // Si c'est un match d'élimination, traiter les conséquences
    if (match.round.roundType === RoundType.ELIMINATION) {
      // Si le match a un nextMatchId, avancer le gagnant
      if (match.nextMatchId && winnerId) {
        await SingleEliminationService.advanceWinner(matchId, winnerId, match.nextMatchId);

        // Si c'est une demi-finale, gérer le match de 3e place
        if (match.round.eliminationRound === 'SEMIFINALS') {
          await this.checkAndSetupThirdPlaceMatch(match.tournamentId);
        }
      }

      // Recalculer les placements finaux après TOUT match d'élimination (y compris finale et 3ème place)
      await TournamentStandingsService.calculateFinalPlacements(match.tournamentId);
    }

    // Récupérer les informations des participants pour l'historique
    // Note: player1Id/player2Id sont maintenant des participantIds
    const participantIds = [match.player1Id, match.player2Id].filter((id): id is string => id !== null);
    const participants = await prisma.tournamentParticipant.findMany({
      where: { id: { in: participantIds } },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
          },
        },
      },
    });

    const participantMap = new Map(participants.map(p => [p.id, p]));
    const player1Participant = match.player1Id ? participantMap.get(match.player1Id) : null;
    const player2Participant = match.player2Id ? participantMap.get(match.player2Id) : null;

    // Logger l'action
    await TournamentHistoryService.logAction(
      match.tournamentId,
      userId,
      TournamentActionType.RESULT_REPORTED,
      {
        matchId,
        roundNumber: match.round.roundNumber,
        resultType,
        winnerId,
        player1: player1Participant ? {
          id: player1Participant.id,
          name: player1Participant.isManual
            ? player1Participant.pseudo
            : (player1Participant.user?.username || player1Participant.user?.discordUsername),
        } : null,
        player2: player2Participant ? {
          id: player2Participant.id,
          name: player2Participant.isManual
            ? player2Participant.pseudo
            : (player2Participant.user?.username || player2Participant.user?.discordUsername),
        } : null,
      }
    );

    // Emit socket events
    TournamentSocketService.emitMatchResultReported(
      match.tournamentId,
      matchId,
      match.roundId,
      userId
    );
    TournamentSocketService.emitStandingsUpdated(match.tournamentId);

    // Add match to deck play sessions for both players
    TournamentDeckPlayService.addMatchToSession(matchId).catch((error) => {
      console.error('[TournamentMatchService] Error adding match to deck play session:', error);
    });

    return match;
  }

  /**
   * Override le résultat d'un match (arbitres seulement)
   */
  static async overrideResult(
    matchId: string,
    userId: string,
    newResultType: MatchResultType,
    newWinnerId: string | null,
    reason?: string
  ) {
    const match = await prisma.tournamentMatch.findUnique({
      where: { id: matchId },
      include: { round: true },
    });

    if (!match) {
      throw new Error('Match not found');
    }

    const { isManager, isHeadJudge } = await this.getPermissions(match.tournamentId, userId);
    if (!isManager && !isHeadJudge) {
      throw new Error('UNAUTHORIZED');
    }

    if (match.isBye) {
      throw new Error('Cannot override BYE matches');
    }

    // Check if tournament is COMPLETED
    const tournament = await prisma.tournament.findUnique({
      where: { id: match.tournamentId },
      select: { status: true },
    });

    if (tournament?.status === TournamentStatus.COMPLETED) {
      throw new Error('Cannot override results after tournament is completed');
    }

    if (!match.canBeOverridden) {
      throw new Error('This match cannot be overridden');
    }

    // Sauvegarder l'ancien résultat
    const previousResult = match.resultType;
    const previousWinnerId = match.winnerId;

    // Créer l'override
    await prisma.tournamentMatchResultOverride.create({
      data: {
        matchId,
        overriddenById: userId,
        previousResult,
        previousWinnerId,
        newResult: newResultType,
        newWinnerId,
        reason,
      },
    });

    // Mettre à jour le match
    await prisma.tournamentMatch.update({
      where: { id: matchId },
      data: {
        resultType: newResultType,
        winnerId: newWinnerId,
        status: TournamentMatchStatus.COMPLETED,
      },
    });

    // Si c'est un match d'élimination avec un nextMatchId et que le gagnant a changé
    if (match.round.roundType === RoundType.ELIMINATION && match.nextMatchId && previousWinnerId !== newWinnerId) {
      // Récupérer le match suivant pour savoir quelle position mettre à jour
      const nextMatch = await prisma.tournamentMatch.findUnique({
        where: { id: match.nextMatchId },
      });

      if (nextMatch) {
        // Déterminer quelle position de joueur à mettre à jour dans le match suivant
        // Si l'ancien gagnant était player1 du match suivant, mettre à jour player1
        // Si l'ancien gagnant était player2 du match suivant, mettre à jour player2
        const updateData: any = {};

        if (nextMatch.player1Id === previousWinnerId) {
          updateData.player1Id = newWinnerId;
        } else if (nextMatch.player2Id === previousWinnerId) {
          updateData.player2Id = newWinnerId;
        }

        // Mettre à jour le match suivant si nécessaire
        if (Object.keys(updateData).length > 0) {
          // Vérifier si le nouveau match devient un BYE
          const isNowBye = (updateData.player1Id === null && nextMatch.player2Id === null) ||
                          (nextMatch.player1Id === null && updateData.player2Id === null);
          updateData.isBye = isNowBye;

          await prisma.tournamentMatch.update({
            where: { id: match.nextMatchId },
            data: updateData,
          });
        }
      }
    }

    // Si c'est une demi-finale et que le gagnant a changé, mettre à jour le match de 3ème place
    if (match.round.eliminationRound === 'SEMIFINALS' && previousWinnerId !== newWinnerId) {
      // Déterminer l'ancien perdant et le nouveau perdant
      const previousLoserId = match.player1Id === previousWinnerId ? match.player2Id : match.player1Id;
      const newLoserId = match.player1Id === newWinnerId ? match.player2Id : match.player1Id;

      if (previousLoserId && newLoserId && previousLoserId !== newLoserId) {
        // Trouver le match de 3ème place
        const thirdPlaceMatch = await prisma.tournamentMatch.findFirst({
          where: {
            tournamentId: match.tournamentId,
            round: {
              eliminationRound: 'THIRD_PLACE',
            },
          },
        });

        if (thirdPlaceMatch) {
          // Remplacer l'ancien perdant par le nouveau perdant
          const updateData: any = {};

          if (thirdPlaceMatch.player1Id === previousLoserId) {
            updateData.player1Id = newLoserId;
          } else if (thirdPlaceMatch.player2Id === previousLoserId) {
            updateData.player2Id = newLoserId;
          }

          // Mettre à jour le match de 3ème place si nécessaire
          if (Object.keys(updateData).length > 0) {
            await prisma.tournamentMatch.update({
              where: { id: thirdPlaceMatch.id },
              data: updateData,
            });
          }
        }
      }
    }

    // Recalculer les standings seulement pour les rondes SWISS
    // Les rondes ELIMINATION n'affectent pas le classement
    if (match.round.roundType !== RoundType.ELIMINATION) {
      await TournamentStandingsService.recalculateAllStandings(
        match.tournamentId
      );
    }

    // Si c'est un match d'élimination, recalculer aussi les placements finaux
    if (match.round.roundType === RoundType.ELIMINATION) {
      await TournamentStandingsService.calculateFinalPlacements(match.tournamentId);
    }

    // Récupérer les informations des participants pour l'historique
    // Note: player1Id/player2Id sont maintenant des participantIds
    const overrideParticipantIds = [match.player1Id, match.player2Id].filter((id): id is string => id !== null);
    const overrideParticipants = await prisma.tournamentParticipant.findMany({
      where: { id: { in: overrideParticipantIds } },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
          },
        },
      },
    });

    const overrideParticipantMap = new Map(overrideParticipants.map(p => [p.id, p]));
    const overridePlayer1 = match.player1Id ? overrideParticipantMap.get(match.player1Id) : null;
    const overridePlayer2 = match.player2Id ? overrideParticipantMap.get(match.player2Id) : null;

    // Logger l'action
    await TournamentHistoryService.logAction(
      match.tournamentId,
      userId,
      TournamentActionType.RESULT_OVERRIDDEN,
      {
        matchId,
        roundNumber: match.round.roundNumber,
        previousResult,
        newResult: newResultType,
        reason,
        player1: overridePlayer1 ? {
          id: overridePlayer1.id,
          name: overridePlayer1.isManual
            ? overridePlayer1.pseudo
            : (overridePlayer1.user?.username || overridePlayer1.user?.discordUsername),
        } : null,
        player2: overridePlayer2 ? {
          id: overridePlayer2.id,
          name: overridePlayer2.isManual
            ? overridePlayer2.pseudo
            : (overridePlayer2.user?.username || overridePlayer2.user?.discordUsername),
        } : null,
      }
    );

    // Emit socket events
    TournamentSocketService.emitMatchResultOverridden(
      match.tournamentId,
      matchId,
      match.roundId,
      userId
    );
    TournamentSocketService.emitStandingsUpdated(match.tournamentId);

    // Update deck play sessions with the new result
    TournamentDeckPlayService.updateMatchFromOverride(matchId).catch((error) => {
      console.error('[TournamentMatchService] Error updating deck play session from override:', error);
    });
  }

  /**
   * Drop un joueur du tournoi
   */
  static async dropPlayer(
    tournamentId: string,
    participantId: string,
    userId: string
  ) {
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
    });

    if (!tournament) {
      throw new Error('Tournament not found');
    }

    // Récupérer le participant pour obtenir son userId et son nom
    const participant = await prisma.tournamentParticipant.findUnique({
      where: { id: participantId },
      include: {
        user: {
          select: {
            username: true,
            discordUsername: true,
          },
        },
      },
    });

    if (!participant || participant.tournamentId !== tournamentId) {
      throw new Error('Participant not found');
    }

    // Un joueur peut drop lui-même ; sinon il faut être gestionnaire du tournoi
    if (participant.userId !== userId) {
      await this.assertManager(tournamentId, userId);
    }

    const droppedPlayerId = participantId;
    const playerName = participant.isManual
      ? (participant.pseudo || 'Unknown')
      : (participant.user?.username || participant.user?.discordUsername || 'Unknown');

    // Trouver tous les matchs non terminés du joueur qui drop
    // Only in PUBLISHED rounds - we'll handle unpublished rounds separately
    const publishedRoundMatches = await prisma.tournamentMatch.findMany({
      where: {
        tournamentId,
        OR: [
          { player1Id: droppedPlayerId },
          { player2Id: droppedPlayerId },
        ],
        status: {
          in: [TournamentMatchStatus.PENDING, TournamentMatchStatus.IN_PROGRESS],
        },
        round: {
          isPublished: true,
        },
      },
      include: {
        round: true,
      },
    });

    // Déterminer droppedAfterRound:
    // - Si le joueur a des matchs en attente, utiliser le round le plus bas (round actuel où il drop)
    // - Sinon, utiliser le dernier match complété
    let droppedAfterRound = 0;

    if (publishedRoundMatches.length > 0) {
      // Le joueur drop pendant un round où il a un match en attente
      // droppedAfterRound = le round le plus bas parmi les matchs en attente
      const pendingRounds = publishedRoundMatches.map((m) => m.round.roundNumber);
      droppedAfterRound = Math.min(...pendingRounds);
    } else {
      // Le joueur drop après avoir joué tous ses matchs
      // droppedAfterRound = le dernier match complété
      const lastCompletedMatch = await prisma.tournamentMatch.findFirst({
        where: {
          tournamentId,
          OR: [
            { player1Id: droppedPlayerId },
            { player2Id: droppedPlayerId },
          ],
          status: TournamentMatchStatus.COMPLETED,
        },
        include: {
          round: true,
        },
        orderBy: {
          round: {
            roundNumber: 'desc',
          },
        },
      });
      droppedAfterRound = lastCompletedMatch?.round.roundNumber || 0;
    }

    // IMPORTANT: Marquer le participant comme dropped AVANT de traiter les forfeits
    // Cela permet à updateStandingsForMatch de détecter les forfeits post-drop
    await prisma.tournamentStanding.upsert({
      where: { participantId },
      update: {
        isDropped: true,
        droppedAfterRound: droppedAfterRound,
      },
      create: {
        participantId,
        tournamentId,
        isDropped: true,
        droppedAfterRound: droppedAfterRound,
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

    // Traiter les matchs des rondes publiées (marquer comme forfait)
    for (const match of publishedRoundMatches) {
      // Déterminer l'adversaire (celui qui va gagner par forfait)
      const opponentId = match.player1Id === droppedPlayerId ? match.player2Id : match.player1Id;

      // Si l'adversaire existe (pas un BYE)
      if (opponentId) {
        // Mettre à jour le match avec victoire par forfait
        await prisma.tournamentMatch.update({
          where: { id: match.id },
          data: {
            status: TournamentMatchStatus.COMPLETED,
            winnerId: opponentId,
            resultType: MatchResultType.WIN_BY_FORFEIT,
            reportedById: userId,
            reportedAt: new Date(),
          },
        });

        // Mettre à jour les standings pour ce match
        await TournamentStandingsService.updateStandingsForMatch(match.id);

        // Pour les matchs d'élimination, faire avancer le gagnant au prochain match
        if (match.round.roundType === RoundType.ELIMINATION && match.nextMatchId) {
          const { SingleEliminationService } = require('./SingleEliminationService');
          await SingleEliminationService.advanceWinner(
            match.id,
            opponentId,
            match.nextMatchId
          );
        }

        // Logger la victoire automatique
        await TournamentHistoryService.logAction(
          tournamentId,
          userId,
          TournamentActionType.RESULT_REPORTED,
          {
            matchId: match.id,
            roundNumber: match.round.roundNumber,
            winnerId: opponentId,
            resultType: MatchResultType.WIN_BY_FORFEIT,
            reason: 'Opponent dropped from tournament',
          }
        );
      }
    }

    // For unpublished rounds, remove the player from future matches
    // This is especially important for Single Elimination tournaments
    const unpublishedRoundMatches = await prisma.tournamentMatch.findMany({
      where: {
        tournamentId,
        OR: [
          { player1Id: droppedPlayerId },
          { player2Id: droppedPlayerId },
        ],
        round: {
          isPublished: false,
        },
      },
    });

    // Remove player from unpublished matches (convert to BYE for opponent)
    for (const match of unpublishedRoundMatches) {
      if (match.player1Id === droppedPlayerId) {
        // Player is player1, set to null (BYE for player2)
        const isBye = match.player2Id !== null;
        const winnerId = isBye ? match.player2Id : null;
        await prisma.tournamentMatch.update({
          where: { id: match.id },
          data: {
            player1Id: null,
            isBye, // Only set BYE if there's an opponent
            canBeOverridden: !isBye, // BYE matches cannot be overridden
            // If it's a BYE, complete the match automatically
            status: isBye ? TournamentMatchStatus.COMPLETED : match.status,
            winnerId: winnerId,
            resultType: isBye ? MatchResultType.BYE : null,
          },
        });
      } else if (match.player2Id === droppedPlayerId) {
        // Player is player2, set to null (BYE for player1)
        const isBye = match.player1Id !== null;
        const winnerId = isBye ? match.player1Id : null;
        await prisma.tournamentMatch.update({
          where: { id: match.id },
          data: {
            player2Id: null,
            isBye, // Only set BYE if there's an opponent
            canBeOverridden: !isBye, // BYE matches cannot be overridden
            // If it's a BYE, complete the match automatically
            status: isBye ? TournamentMatchStatus.COMPLETED : match.status,
            winnerId: winnerId,
            resultType: isBye ? MatchResultType.BYE : null,
          },
        });
      }
    }

    // Logger l'action de drop
    await TournamentHistoryService.logAction(
      tournamentId,
      userId,
      TournamentActionType.PLAYER_DROPPED,
      {
        participantId,
        playerName,
        roundNumber: droppedAfterRound,
        affectedPublishedMatches: publishedRoundMatches.length,
        affectedUnpublishedMatches: unpublishedRoundMatches.length,
      }
    );
  }

  /**
   * Annuler le drop d'un joueur (uniquement si le drop a eu lieu pendant la ronde actuelle en Swiss)
   */
  static async undropPlayer(
    tournamentId: string,
    participantId: string,
    actorUserId: string
  ) {
    // Récupérer le tournoi avec la ronde actuelle
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
      select: {
        id: true,
        creatorId: true,
        currentRound: true,
        rounds: {
          where: { roundNumber: { gt: 0 } },
          orderBy: { roundNumber: 'desc' },
          take: 1,
        },
        staff: {
          where: { userId: actorUserId, roles: { has: TournamentRole.ADMIN } },
        },
      },
    });

    if (!tournament) {
      throw new Error('Tournament not found');
    }

    // Vérifier que l'acteur est admin du tournoi (créateur, staff ADMIN, ou admin global)
    const actorUser = await prisma.user.findUnique({
      where: { id: actorUserId },
      select: { role: true },
    });

    const isGlobalAdmin = actorUser?.role === UserRole.ADMIN;
    const isCreator = tournament.creatorId === actorUserId;
    const isStaffAdmin = tournament.staff.length > 0;

    if (!isGlobalAdmin && !isCreator && !isStaffAdmin) {
      throw new Error('Only tournament admins can undrop players');
    }

    // Récupérer le standing du joueur
    const standing = await prisma.tournamentStanding.findUnique({
      where: { participantId },
      include: {
        participant: {
          include: {
            user: {
              select: {
                username: true,
                discordUsername: true,
              },
            },
          },
        },
      },
    });

    if (!standing) {
      throw new Error('Player standing not found');
    }

    if (!standing.isDropped) {
      throw new Error('Player is not dropped');
    }

    // Vérifier que la ronde actuelle est celle où le joueur a drop
    const currentRoundNumber = tournament.currentRound || 0;
    if (standing.droppedAfterRound !== currentRoundNumber) {
      throw new Error('Can only undrop during the same round the player dropped');
    }

    // Vérifier que la ronde actuelle est de type SWISS
    const currentRound = tournament.rounds[0];
    if (!currentRound || currentRound.roundType !== RoundType.SWISS) {
      throw new Error('Can only undrop during Swiss rounds');
    }

    const playerName = standing.participant.isManual
      ? (standing.participant.pseudo || 'Unknown')
      : (standing.participant.user?.username || standing.participant.user?.discordUsername || 'Unknown');
    const droppedPlayerId = standing.participant.userId;

    // Trouver les matchs de la ronde actuelle où ce joueur a perdu par forfait
    const forfeitMatches = await prisma.tournamentMatch.findMany({
      where: {
        tournamentId,
        round: {
          roundNumber: currentRoundNumber,
        },
        OR: [
          { player1Id: droppedPlayerId },
          { player2Id: droppedPlayerId },
        ],
        resultType: MatchResultType.WIN_BY_FORFEIT,
        status: TournamentMatchStatus.COMPLETED,
      },
      include: {
        round: true,
      },
    });

    // Annuler les forfeits
    for (const match of forfeitMatches) {
      // Déterminer l'adversaire (celui qui avait gagné par forfait)
      const opponentId = match.player1Id === droppedPlayerId ? match.player2Id : match.player1Id;

      if (opponentId) {
        // Annuler la victoire de l'adversaire dans les standings
        const opponentParticipant = await prisma.tournamentParticipant.findFirst({
          where: {
            tournamentId,
            userId: opponentId,
          },
        });

        if (opponentParticipant) {
          // Soustraire les points de la victoire par forfait (3 points pour une victoire, 2-0 en games)
          await prisma.tournamentStanding.update({
            where: { participantId: opponentParticipant.id },
            data: {
              matchPoints: { decrement: 3 },
              matchWins: { decrement: 1 },
              gameWins: { decrement: 2 },
            },
          });
        }
      }

      // Remettre le match à PENDING
      await prisma.tournamentMatch.update({
        where: { id: match.id },
        data: {
          status: TournamentMatchStatus.PENDING,
          winnerId: null,
          resultType: null,
          reportedById: null,
          reportedAt: null,
        },
      });
    }

    // Restaurer le joueur
    await prisma.tournamentStanding.update({
      where: { participantId },
      data: {
        isDropped: false,
        droppedAfterRound: null,
      },
    });

    // Logger l'action
    await TournamentHistoryService.logAction(
      tournamentId,
      actorUserId,
      TournamentActionType.PLAYER_UNDROPPED,
      {
        participantId,
        playerName,
        roundNumber: currentRoundNumber,
        restoredMatches: forfeitMatches.length,
      }
    );

    // Émettre l'événement socket
    TournamentSocketService.emitPlayerUndropped(tournamentId, participantId, actorUserId);
    TournamentSocketService.emitStandingsUpdated(tournamentId);
  }

  /**
   * Vérifie si tous les matchs d'une ronde sont terminés
   */
  static async isRoundCompleted(roundId: string): Promise<boolean> {
    const incompleteMatch = await prisma.tournamentMatch.findFirst({
      where: {
        roundId,
        status: { not: TournamentMatchStatus.COMPLETED },
      },
    });

    return !incompleteMatch;
  }

  /**
   * Vérifie si un tournoi est terminé (toutes les rondes jouées)
   */
  static async isTournamentCompleted(tournamentId: string): Promise<boolean> {
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
    });

    if (!tournament) {
      return false;
    }

    // For Single Elimination tournaments
    if (tournament.structure === TournamentStructure.SINGLE_ELIMINATION) {
      // Check if FINALS is completed
      const finalsRound = await prisma.tournamentRound.findFirst({
        where: {
          tournamentId,
          eliminationRound: 'FINALS',
        },
      });

      if (!finalsRound || !(await this.isRoundCompleted(finalsRound.id))) {
        return false;
      }

      // Check if THIRD_PLACE exists and is completed
      const thirdPlaceRound = await prisma.tournamentRound.findFirst({
        where: {
          tournamentId,
          eliminationRound: 'THIRD_PLACE',
        },
      });

      if (thirdPlaceRound && !(await this.isRoundCompleted(thirdPlaceRound.id))) {
        return false;
      }

      return true;
    }

    // For Hybrid tournaments
    if (tournament.structure === TournamentStructure.HYBRID) {
      // Check if there are elimination rounds started
      const hasEliminationRounds = await prisma.tournamentRound.findFirst({
        where: {
          tournamentId,
          roundType: RoundType.ELIMINATION,
        },
      });

      // If elimination rounds started, use same logic as SE
      if (hasEliminationRounds) {
        const finalsRound = await prisma.tournamentRound.findFirst({
          where: {
            tournamentId,
            eliminationRound: 'FINALS',
          },
        });

        if (!finalsRound || !(await this.isRoundCompleted(finalsRound.id))) {
          return false;
        }

        const thirdPlaceRound = await prisma.tournamentRound.findFirst({
          where: {
            tournamentId,
            eliminationRound: 'THIRD_PLACE',
          },
        });

        if (thirdPlaceRound && !(await this.isRoundCompleted(thirdPlaceRound.id))) {
          return false;
        }

        return true;
      }

      // If no elimination rounds, fall through to Swiss logic
    }

    // For Swiss tournaments (or Hybrid without elimination rounds started)
    // Calculer le nombre de rondes basé sur le nombre de joueurs RÉELS, pas maxPlayers
    let maxRounds = tournament.numberOfRounds;
    if (!maxRounds) {
      const approvedPlayerCount = await prisma.tournamentParticipant.count({
        where: {
          tournamentId,
          role: ParticipantRole.PLAYER,
          status: ParticipantStatus.APPROVED,
        },
      });
      maxRounds = SwissPairingService.calculateNumberOfRounds(approvedPlayerCount);
    }
    const currentRound = tournament.currentRound || 0;

    if (currentRound < maxRounds) {
      return false;
    }

    // Vérifier que la dernière ronde est terminée
    const lastRound = await prisma.tournamentRound.findFirst({
      where: {
        tournamentId,
        roundNumber: maxRounds,
      },
    });

    if (!lastRound) {
      return false;
    }

    return await this.isRoundCompleted(lastRound.id);
  }

  /**
   * Termine un tournoi
   */
  static async completeTournament(tournamentId: string, userId: string) {
    await this.assertManager(tournamentId, userId);

    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
      include: {
        rounds: {
          orderBy: { roundNumber: 'desc' },
          take: 1,
        },
      },
    });

    if (!tournament) {
      throw new Error('Tournament not found');
    }

    if (tournament.status === 'COMPLETED') {
      throw new Error('Tournament is already completed');
    }

    // Vérifier que toutes les rondes sont terminées
    const isCompleted = await this.isTournamentCompleted(tournamentId);
    if (!isCompleted) {
      throw new Error('All rounds must be completed before finishing the tournament');
    }

    // Calculer les placements finaux si le tournoi a des rondes d'élimination
    const hasEliminationRounds = await prisma.tournamentRound.findFirst({
      where: {
        tournamentId,
        roundType: RoundType.ELIMINATION,
      },
    });

    if (hasEliminationRounds) {
      await TournamentStandingsService.calculateFinalPlacements(tournamentId);
    }

    // Mettre à jour le statut du tournoi
    await prisma.tournament.update({
      where: { id: tournamentId },
      data: {
        status: 'COMPLETED',
      },
    });

    // Mettre à jour tous les matchs pour qu'ils ne puissent plus être overridden
    await prisma.tournamentMatch.updateMany({
      where: {
        tournamentId,
        status: TournamentMatchStatus.COMPLETED,
      },
      data: {
        canBeOverridden: false,
      },
    });

    // Logger l'action
    await TournamentHistoryService.logAction(
      tournamentId,
      userId,
      TournamentActionType.TOURNAMENT_COMPLETED,
      {}
    );

    // Emit Socket.io event to notify all participants
    TournamentSocketService.emitTournamentCompleted(tournamentId);

    return { success: true };
  }

  /**
   * Place les perdants des demi-finales dans le match de 3ème place au fur et à mesure
   */
  private static async checkAndSetupThirdPlaceMatch(tournamentId: string) {
    // Récupérer le match de 3ème place
    const thirdPlaceMatch = await prisma.tournamentMatch.findFirst({
      where: {
        tournamentId,
        round: {
          eliminationRound: 'THIRD_PLACE',
        },
      },
    });

    if (!thirdPlaceMatch) {
      return; // Pas de match de 3ème place
    }

    // Récupérer toutes les demi-finales terminées
    const completedSemifinals = await prisma.tournamentMatch.findMany({
      where: {
        tournamentId,
        round: {
          eliminationRound: 'SEMIFINALS',
        },
        status: TournamentMatchStatus.COMPLETED,
      },
    });

    // Pour chaque demi-finale terminée, placer le perdant dans le match de 3ème place
    for (const semifinal of completedSemifinals) {
      const loserId = semifinal.player1Id === semifinal.winnerId
        ? semifinal.player2Id
        : semifinal.player1Id;

      if (!loserId) continue;

      // Vérifier si ce perdant est déjà dans le match de 3ème place
      if (thirdPlaceMatch.player1Id === loserId || thirdPlaceMatch.player2Id === loserId) {
        continue; // Déjà placé
      }

      // Placer le perdant dans la première position disponible
      if (!thirdPlaceMatch.player1Id) {
        await prisma.tournamentMatch.update({
          where: { id: thirdPlaceMatch.id },
          data: { player1Id: loserId },
        });
        thirdPlaceMatch.player1Id = loserId; // Update local cache
      } else if (!thirdPlaceMatch.player2Id) {
        await prisma.tournamentMatch.update({
          where: { id: thirdPlaceMatch.id },
          data: { player2Id: loserId },
        });
        thirdPlaceMatch.player2Id = loserId; // Update local cache
      }
    }
  }

  /**
   * Génère toutes les rondes d'élimination pour un tournoi Single Elimination
   */
  static async generateEliminationRounds(
    tournamentId: string,
    userId: string,
    isRandomSeeded: boolean = true
  ) {
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
      include: {
        participants: {
          where: {
            status: ParticipantStatus.APPROVED,
            role: ParticipantRole.PLAYER,
          },
          select: { id: true, userId: true },
        },
      },
    });

    if (!tournament) {
      throw new Error('Tournament not found');
    }

    if (tournament.structure !== TournamentStructure.SINGLE_ELIMINATION) {
      throw new Error('This method is only for Single Elimination tournaments');
    }

    // Initialiser les standings pour tous les participants approuvés
    await TournamentStandingsService.initializeStandings(tournamentId);

    // Récupérer les IDs des participants approuvés (participantId, pas userId)
    // Note: player1Id/player2Id dans les matchs sont des participantIds
    const playerIds = tournament.participants.map(p => p.id);

    if (playerIds.length < 4) {
      throw new Error('At least 4 players required for Single Elimination');
    }

    // Pour les tournois inter-équipes, récupérer les appartenances aux équipes
    // Note: teamMembershipMap utilise participantId comme clé (pas userId)
    let teamMembershipMap: Map<string, string> | undefined;
    if (tournament.isInterTeam) {
      // Créer une map participantId -> userId pour les participants non manuels
      const participantUserIds = tournament.participants
        .filter(p => p.userId !== null)
        .map(p => ({ participantId: p.id, odlUserId: p.userId! }));

      if (participantUserIds.length > 0) {
        const teamMembers = await prisma.teamMember.findMany({
          where: {
            userId: { in: participantUserIds.map(p => p.odlUserId) },
          },
          select: {
            userId: true,
            teamId: true,
          },
        });

        if (teamMembers.length > 0) {
          // Créer une map userId -> teamId
          const userTeamMap = new Map(teamMembers.map(tm => [tm.userId, tm.teamId]));
          // Convertir en participantId -> teamId
          teamMembershipMap = new Map(
            participantUserIds
              .filter(p => userTeamMap.has(p.odlUserId))
              .map(p => [p.participantId, userTeamMap.get(p.odlUserId)!])
          );
        }
      }
    }

    // Générer le bracket
    const bracket = SingleEliminationService.generateBracket(
      playerIds,
      isRandomSeeded,
      tournament.thirdPlaceMatch,
      teamMembershipMap
    );

    // Déterminer le format de match (utiliser topCutMatchFormat si défini, sinon matchFormat)
    const matchFormat = tournament.topCutMatchFormat || tournament.matchFormat;

    // Créer toutes les rondes et matches
    await SingleEliminationService.createEliminationRounds(
      tournamentId,
      bracket,
      matchFormat,
      1
    );

    // Logger l'action
    await TournamentHistoryService.logAction(
      tournamentId,
      userId,
      TournamentActionType.ROUND_GENERATED,
      { roundCount: bracket.totalRounds }
    );

    return { success: true, roundCount: bracket.totalRounds };
  }

  /**
   * Permissions d'un utilisateur sur un tournoi
   * - isManager : créateur, staff ADMIN ou admin LorcaHub (rondes, top cut, édition des matchs, fin du tournoi)
   * - isHeadJudge : staff HEAD_JUDGE (peut aussi corriger des résultats)
   */
  private static async getPermissions(tournamentId: string, userId: string) {
    const [tournament, user] = await Promise.all([
      prisma.tournament.findUnique({
        where: { id: tournamentId },
        select: {
          creatorId: true,
          staff: { where: { userId }, select: { roles: true } },
        },
      }),
      prisma.user.findUnique({ where: { id: userId }, select: { role: true } }),
    ]);

    if (!tournament) return { isManager: false, isHeadJudge: false };

    const roles = tournament.staff.flatMap(s => s.roles);
    return {
      isManager: user?.role === UserRole.ADMIN || tournament.creatorId === userId || roles.includes(TournamentRole.ADMIN),
      isHeadJudge: roles.includes(TournamentRole.HEAD_JUDGE),
    };
  }

  private static async assertManager(tournamentId: string, userId: string) {
    const { isManager } = await this.getPermissions(tournamentId, userId);
    if (!isManager) {
      throw new Error('UNAUTHORIZED');
    }
  }

  /**
   * Annule le Top Cut d'un tournoi Hybrid : supprime toutes les rondes d'élimination
   * pour permettre de corriger les rondes suisses puis de relancer le Top Cut.
   */
  static async cancelTopCut(tournamentId: string, userId: string) {
    await this.assertManager(tournamentId, userId);

    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
      select: { structure: true, status: true, eliminationStartRound: true },
    });

    if (!tournament) {
      throw new Error('Tournament not found');
    }

    if (tournament.structure !== TournamentStructure.HYBRID) {
      throw new Error('This method is only for Hybrid tournaments');
    }

    if (tournament.status !== TournamentStatus.ONGOING) {
      throw new Error('Top Cut can only be cancelled while the tournament is ongoing');
    }

    if (tournament.eliminationStartRound === null) {
      throw new Error('Top Cut has not been started');
    }

    const eliminationRounds = await prisma.tournamentRound.findMany({
      where: { tournamentId, roundType: RoundType.ELIMINATION },
      select: { id: true },
    });

    const lastSwissRound = await prisma.tournamentRound.findFirst({
      where: { tournamentId, roundType: RoundType.SWISS },
      orderBy: { roundNumber: 'desc' },
      select: { roundNumber: true },
    });

    await prisma.$transaction([
      prisma.tournamentMatch.deleteMany({
        where: { roundId: { in: eliminationRounds.map(r => r.id) } },
      }),
      prisma.tournamentRound.deleteMany({
        where: { id: { in: eliminationRounds.map(r => r.id) } },
      }),
      prisma.tournamentStanding.updateMany({
        where: { tournamentId },
        data: { finalPlacement: null, eliminationWins: 0, eliminationLosses: 0 },
      }),
      prisma.tournament.update({
        where: { id: tournamentId },
        data: {
          eliminationStartRound: null,
          currentRound: lastSwissRound?.roundNumber ?? 0,
        },
      }),
    ]);

    await TournamentHistoryService.logAction(
      tournamentId,
      userId,
      TournamentActionType.ROUND_DELETED,
      {
        message: 'Top Cut cancelled',
        roundCount: eliminationRounds.length,
      }
    );

    return { success: true, deletedRounds: eliminationRounds.length };
  }

  /**
   * Démarre la phase de Top Cut pour un tournoi Hybrid
   */
  static async startTopCut(tournamentId: string, userId: string) {
    await this.assertManager(tournamentId, userId);

    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
      include: {
        rounds: {
          where: { roundType: RoundType.SWISS },
          orderBy: { roundNumber: 'desc' },
          take: 1,
        },
      },
    });

    if (!tournament) {
      throw new Error('Tournament not found');
    }

    if (tournament.structure !== TournamentStructure.HYBRID) {
      throw new Error('This method is only for Hybrid tournaments');
    }

    if (tournament.eliminationStartRound !== null) {
      throw new Error('Top Cut has already been started');
    }

    if (!tournament.topCutSize) {
      throw new Error('Top Cut size is not configured');
    }

    // Vérifier que toutes les rondes suisses sont terminées
    const swissRounds = await prisma.tournamentRound.findMany({
      where: {
        tournamentId,
        roundType: RoundType.SWISS,
      },
      include: {
        matches: true,
      },
    });

    const allSwissRoundsComplete = swissRounds.every(round =>
      round.matches.every(match => match.status === TournamentMatchStatus.COMPLETED)
    );

    if (!allSwissRoundsComplete) {
      throw new Error('All Swiss rounds must be completed before starting Top Cut');
    }

    // Récupérer les top X joueurs selon les standings
    const standings = await TournamentStandingsService.getTopCutPlayers(
      tournamentId,
      tournament.topCutSize
    );

    if (standings.length < tournament.topCutSize) {
      throw new Error(`Not enough players for Top ${tournament.topCutSize}. Found: ${standings.length}`);
    }

    // Générer le bracket avec seeding basé sur les standings
    // Note: on utilise les participantIds (pas userId) car player1Id/player2Id dans les matchs sont des participantIds
    const playerIds = standings.map(s => s.participant.id);

    // Pour les tournois inter-équipes, récupérer les appartenances aux équipes
    // Note: teamMembershipMap utilise participantId comme clé (pas userId)
    let teamMembershipMap: Map<string, string> | undefined;
    if (tournament.isInterTeam) {
      // Créer une map participantId -> userId pour les participants non manuels
      const participantUserIds = standings
        .filter(s => s.participant.userId !== null)
        .map(s => ({ participantId: s.participant.id, odlUserId: s.participant.userId! }));

      if (participantUserIds.length > 0) {
        const teamMembers = await prisma.teamMember.findMany({
          where: {
            userId: { in: participantUserIds.map(p => p.odlUserId) },
          },
          select: {
            userId: true,
            teamId: true,
          },
        });

        if (teamMembers.length > 0) {
          // Créer une map userId -> teamId
          const userTeamMap = new Map(teamMembers.map(tm => [tm.userId, tm.teamId]));
          // Convertir en participantId -> teamId
          teamMembershipMap = new Map(
            participantUserIds
              .filter(p => userTeamMap.has(p.odlUserId))
              .map(p => [p.participantId, userTeamMap.get(p.odlUserId)!])
          );
        }
      }
    }

    const bracket = SingleEliminationService.generateBracket(
      playerIds,
      false, // Pas aléatoire, utiliser l'ordre des standings
      tournament.thirdPlaceMatch,
      teamMembershipMap
    );

    // Déterminer le format de match pour le top cut
    const matchFormat = tournament.topCutMatchFormat || tournament.matchFormat;

    // Calculer le numéro de ronde de départ (après les rondes suisses)
    const lastSwissRoundNumber = tournament.rounds[0]?.roundNumber || 0;
    const eliminationStartRound = lastSwissRoundNumber + 1;

    // Créer toutes les rondes d'élimination
    await SingleEliminationService.createEliminationRounds(
      tournamentId,
      bracket,
      matchFormat,
      eliminationStartRound
    );

    // Mettre à jour le tournoi
    await prisma.tournament.update({
      where: { id: tournamentId },
      data: {
        eliminationStartRound,
      },
    });

    // Logger l'action
    await TournamentHistoryService.logAction(
      tournamentId,
      userId,
      TournamentActionType.ROUND_GENERATED,
      {
        message: `Top ${tournament.topCutSize} started`,
        eliminationStartRound,
      }
    );

    return {
      success: true,
      eliminationStartRound,
      topCutSize: tournament.topCutSize,
      qualifiedPlayers: playerIds,
    };
  }

  /**
   * Met à jour le compteur de Lore d'un joueur dans un match
   */
  static async updatePlayerLore(matchId: string, userId: string, loreValue: number) {
    // Récupérer le match avec les infos du tournoi
    const match = await prisma.tournamentMatch.findUnique({
      where: { id: matchId },
      include: {
        tournament: true,
      },
    });

    if (!match) {
      throw new Error('Match not found');
    }

    // Vérifier que le match est en cours (PENDING ou IN_PROGRESS)
    if (match.status !== TournamentMatchStatus.PENDING && match.status !== TournamentMatchStatus.IN_PROGRESS) {
      throw new Error('Match is not in progress');
    }

    // Trouver le participant de l'utilisateur pour ce tournoi
    // Note: player1Id/player2Id sont maintenant des participantIds
    const userParticipant = await prisma.tournamentParticipant.findFirst({
      where: {
        tournamentId: match.tournamentId,
        userId,
        role: ParticipantRole.PLAYER,
      },
    });

    if (!userParticipant) {
      throw new Error('You are not a participant in this tournament');
    }

    // Vérifier que l'utilisateur est un des joueurs du match
    if (match.player1Id !== userParticipant.id && match.player2Id !== userParticipant.id) {
      throw new Error('You are not a player in this match');
    }

    // Déterminer quel compteur mettre à jour
    const isPlayer1 = match.player1Id === userParticipant.id;
    const updateData = isPlayer1
      ? { player1Lore: loreValue }
      : { player2Lore: loreValue };

    // Mettre à jour le compteur de Lore
    const updatedMatch = await prisma.tournamentMatch.update({
      where: { id: matchId },
      data: updateData,
    });

    // Émettre un événement Socket.io pour notifier en temps réel
    await TournamentSocketService.emitMatchLoreUpdated(
      match.tournamentId,
      matchId,
      updatedMatch.player1Lore,
      updatedMatch.player2Lore
    );

    return updatedMatch;
  }

  /**
   * Démarre le timer d'une ronde (séparé de la publication)
   */
  static async startRoundTimer(
    roundId: string,
    tournamentId: string,
    userId: string
  ) {
    const round = await prisma.tournamentRound.findUnique({
      where: { id: roundId },
    });

    if (!round || round.tournamentId !== tournamentId) {
      throw new Error('Round not found');
    }

    if (!round.isPublished) {
      throw new Error('Round must be published before starting the timer');
    }

    if (round.startedAt) {
      throw new Error('Timer has already been started for this round');
    }

    const startedAt = new Date();

    await prisma.tournamentRound.update({
      where: { id: roundId },
      data: {
        startedAt,
      },
    });

    // Logger l'action
    await TournamentHistoryService.logAction(
      tournamentId,
      userId,
      TournamentActionType.TIMER_STARTED,
      { roundNumber: round.roundNumber }
    );

    // Émettre l'événement WebSocket pour notifier tous les participants
    TournamentSocketService.emitTimerStarted(
      tournamentId,
      roundId,
      round.roundNumber,
      startedAt
    );

    return { success: true, startedAt };
  }

  /**
   * Ajoute une extension de temps à un match
   */
  static async addTimeExtension(
    matchId: string,
    tournamentId: string,
    userId: string,
    minutes: number
  ) {
    if (minutes <= 0 || minutes > 60) {
      throw new Error('Extension must be between 1 and 60 minutes');
    }

    const match = await prisma.tournamentMatch.findUnique({
      where: { id: matchId },
      include: {
        round: true,
      },
    });

    if (!match || match.tournamentId !== tournamentId) {
      throw new Error('Match not found');
    }

    if (match.status === TournamentMatchStatus.COMPLETED) {
      throw new Error('Cannot add time extension to a completed match');
    }

    if (!match.round.isPublished) {
      throw new Error('Round must be published before adding time extension');
    }

    // Calculer la nouvelle extension (ajouter aux minutes existantes si déjà une extension)
    const newExtensionMinutes = (match.timeExtensionMinutes || 0) + minutes;

    await prisma.tournamentMatch.update({
      where: { id: matchId },
      data: {
        timeExtensionMinutes: newExtensionMinutes,
        timeExtensionGrantedAt: new Date(),
        timeExtensionGrantedById: userId,
      },
    });

    // Récupérer les informations des participants pour l'historique
    // Note: player1Id/player2Id sont maintenant des participantIds
    const timeExtParticipantIds = [match.player1Id, match.player2Id].filter((id): id is string => id !== null);
    const timeExtParticipants = await prisma.tournamentParticipant.findMany({
      where: { id: { in: timeExtParticipantIds } },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
          },
        },
      },
    });

    const timeExtParticipantMap = new Map(timeExtParticipants.map(p => [p.id, p]));
    const timeExtPlayer1 = match.player1Id ? timeExtParticipantMap.get(match.player1Id) : null;
    const timeExtPlayer2 = match.player2Id ? timeExtParticipantMap.get(match.player2Id) : null;

    // Logger l'action
    await TournamentHistoryService.logAction(
      tournamentId,
      userId,
      TournamentActionType.TIME_EXTENSION_ADDED,
      {
        matchId,
        roundNumber: match.round.roundNumber,
        minutes,
        totalExtension: newExtensionMinutes,
        player1: timeExtPlayer1 ? {
          id: timeExtPlayer1.id,
          name: timeExtPlayer1.isManual
            ? timeExtPlayer1.pseudo
            : (timeExtPlayer1.user?.username || timeExtPlayer1.user?.discordUsername),
        } : null,
        player2: timeExtPlayer2 ? {
          id: timeExtPlayer2.id,
          name: timeExtPlayer2.isManual
            ? timeExtPlayer2.pseudo
            : (timeExtPlayer2.user?.username || timeExtPlayer2.user?.discordUsername),
        } : null,
      }
    );

    // Émettre l'événement WebSocket
    TournamentSocketService.emitMatchTimeExtended(
      tournamentId,
      matchId,
      newExtensionMinutes,
      match.player1Id,
      match.player2Id
    );

    return {
      success: true,
      totalExtensionMinutes: newExtensionMinutes,
    };
  }

  /**
   * Ajuste le timer global d'une ronde (ajouter ou retirer des minutes)
   */
  static async adjustRoundTimer(
    roundId: string,
    tournamentId: string,
    userId: string,
    minutes: number
  ) {
    if (minutes === 0 || minutes < -60 || minutes > 60) {
      throw new Error('Adjustment must be between -60 and 60 minutes (non-zero)');
    }

    const round = await prisma.tournamentRound.findUnique({
      where: { id: roundId },
    });

    if (!round || round.tournamentId !== tournamentId) {
      throw new Error('Round not found');
    }

    if (!round.isPublished) {
      throw new Error('Round must be published before adjusting the timer');
    }

    if (!round.startedAt) {
      throw new Error('Timer must be started before adjusting');
    }

    const newAdjustment = round.timerAdjustmentMinutes + minutes;

    await prisma.tournamentRound.update({
      where: { id: roundId },
      data: {
        timerAdjustmentMinutes: newAdjustment,
      },
    });

    // Logger l'action
    await TournamentHistoryService.logAction(
      tournamentId,
      userId,
      TournamentActionType.TIMER_ADJUSTED,
      {
        roundNumber: round.roundNumber,
        adjustmentMinutes: minutes,
        totalAdjustmentMinutes: newAdjustment,
      }
    );

    // Émettre l'événement WebSocket
    TournamentSocketService.emitTimerAdjusted(
      tournamentId,
      roundId,
      minutes,
      newAdjustment
    );

    return {
      success: true,
      totalAdjustmentMinutes: newAdjustment,
    };
  }
}
