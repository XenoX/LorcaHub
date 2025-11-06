import { prisma } from '../../config/database';
import { SwissPairingService } from './SwissPairingService';
import { SingleEliminationService } from './SingleEliminationService';
import { TournamentStandingsService } from './TournamentStandingsService';
import { TournamentHistoryService } from './TournamentHistoryService';
import {
  TournamentMatchStatus,
  MatchResultType,
  TournamentStructure,
  TournamentActionType,
  ParticipantRole,
  ParticipantStatus,
  RoundType,
} from '@prisma/client';

export class TournamentMatchService {
  /**
   * Génère une nouvelle ronde pour un tournoi Swiss ou Single Elimination
   */
  static async generateRound(tournamentId: string, userId: string) {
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
      nextRoundNumber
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

    // Mettre à jour les standings pour les matchs BYE (déjà complétés)
    const byeMatches = await prisma.tournamentMatch.findMany({
      where: {
        roundId: round.id,
        isBye: true,
      },
    });

    for (const byeMatch of byeMatches) {
      await TournamentStandingsService.updateStandingsForMatch(byeMatch.id);
    }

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
        startedAt: new Date(), // Démarre le timer automatiquement
      },
    });

    await TournamentHistoryService.logAction(
      tournamentId,
      userId,
      TournamentActionType.ROUND_PUBLISHED,
      { roundNumber: round.roundNumber }
    );
  }

  /**
   * Supprime une ronde (seulement si non publiée)
   */
  static async deleteRound(
    roundId: string,
    tournamentId: string,
    userId: string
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

    if (round.isPublished) {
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

    if (match.round.isPublished) {
      throw new Error('Cannot edit match after round is published');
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

    // Déterminer le vainqueur
    let winnerId: string | null = null;
    if (match.isBye) {
      winnerId = match.player1Id;
    } else if (resultType === MatchResultType.DRAW) {
      winnerId = null; // Nulle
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
        winnerId = userId === match.player1Id ? match.player1Id : match.player2Id;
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
      },
    });

    // Mettre à jour les standings (seulement pour les rondes suisses)
    if (match.round.roundType === RoundType.SWISS) {
      await TournamentStandingsService.updateStandingsForMatch(matchId);
    }

    // Si c'est un match d'élimination avec un gagnant, avancer automatiquement au match suivant
    if (match.round.roundType === RoundType.ELIMINATION && match.nextMatchId && winnerId) {
      await SingleEliminationService.advanceWinner(matchId, winnerId, match.nextMatchId);

      // Si c'est une demi-finale, gérer le match de 3e place
      if (match.round.eliminationRound === 'SEMIFINALS') {
        await this.checkAndSetupThirdPlaceMatch(match.tournamentId);
      }

      // Recalculer les placements finaux après chaque match d'élimination
      await TournamentStandingsService.calculateFinalPlacements(match.tournamentId);
    }

    // Récupérer les informations des joueurs pour l'historique
    const matchWithPlayers = await prisma.tournamentMatch.findUnique({
      where: { id: matchId },
      include: {
        player1: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
          },
        },
        player2: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
          },
        },
      },
    });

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
        player1: matchWithPlayers?.player1 ? {
          id: matchWithPlayers.player1.id,
          name: matchWithPlayers.player1.username || matchWithPlayers.player1.discordUsername,
        } : null,
        player2: matchWithPlayers?.player2 ? {
          id: matchWithPlayers.player2.id,
          name: matchWithPlayers.player2.username || matchWithPlayers.player2.discordUsername,
        } : null,
      }
    );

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

    // Recalculer les standings
    await TournamentStandingsService.recalculateAllStandings(
      match.tournamentId
    );

    // Si c'est un match d'élimination, recalculer aussi les placements finaux
    if (match.round.roundType === RoundType.ELIMINATION) {
      await TournamentStandingsService.calculateFinalPlacements(match.tournamentId);
    }

    // Récupérer les informations des joueurs pour l'historique
    const matchWithPlayers = await prisma.tournamentMatch.findUnique({
      where: { id: matchId },
      include: {
        player1: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
          },
        },
        player2: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
          },
        },
      },
    });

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
        player1: matchWithPlayers?.player1 ? {
          id: matchWithPlayers.player1.id,
          name: matchWithPlayers.player1.username || matchWithPlayers.player1.discordUsername,
        } : null,
        player2: matchWithPlayers?.player2 ? {
          id: matchWithPlayers.player2.id,
          name: matchWithPlayers.player2.username || matchWithPlayers.player2.discordUsername,
        } : null,
      }
    );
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

    const currentRound = tournament.currentRound || 0;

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

    if (!participant) {
      throw new Error('Participant not found');
    }

    const droppedPlayerId = participant.userId;
    const playerName = participant.user.username || participant.user.discordUsername || 'Unknown';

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
        await prisma.tournamentMatch.update({
          where: { id: match.id },
          data: {
            player1Id: null,
            isBye: match.player2Id !== null, // Only set BYE if there's an opponent
          },
        });
      } else if (match.player2Id === droppedPlayerId) {
        // Player is player2, set to null (BYE for player1)
        await prisma.tournamentMatch.update({
          where: { id: match.id },
          data: {
            player2Id: null,
            isBye: match.player1Id !== null, // Only set BYE if there's an opponent
          },
        });
      }
    }

    // Marquer le participant comme dropped dans les standings
    // Use upsert in case standings don't exist yet (e.g., before first round)
    await prisma.tournamentStanding.upsert({
      where: { participantId },
      update: {
        isDropped: true,
        droppedAfterRound: currentRound,
      },
      create: {
        participantId,
        tournamentId,
        isDropped: true,
        droppedAfterRound: currentRound,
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

    // Logger l'action de drop
    await TournamentHistoryService.logAction(
      tournamentId,
      userId,
      TournamentActionType.PLAYER_DROPPED,
      {
        participantId,
        playerName,
        roundNumber: currentRound,
        affectedPublishedMatches: publishedRoundMatches.length,
        affectedUnpublishedMatches: unpublishedRoundMatches.length,
      }
    );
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

    // Logger l'action
    await TournamentHistoryService.logAction(
      tournamentId,
      userId,
      TournamentActionType.TOURNAMENT_COMPLETED,
      {}
    );

    return { success: true };
  }

  /**
   * Vérifie si les deux demi-finales sont terminées et configure le match de 3e place
   */
  private static async checkAndSetupThirdPlaceMatch(tournamentId: string) {
    // Récupérer toutes les demi-finales
    const semifinals = await prisma.tournamentMatch.findMany({
      where: {
        tournamentId,
        round: {
          eliminationRound: 'SEMIFINALS',
        },
      },
    });

    // Vérifier que les deux demi-finales sont terminées
    const allComplete = semifinals.every(sf => sf.status === TournamentMatchStatus.COMPLETED);
    if (!allComplete || semifinals.length !== 2) {
      return; // Pas encore prêt
    }

    // Récupérer les IDs des perdants
    const loser1Id = semifinals[0].player1Id === semifinals[0].winnerId
      ? semifinals[0].player2Id
      : semifinals[0].player1Id;

    const loser2Id = semifinals[1].player1Id === semifinals[1].winnerId
      ? semifinals[1].player2Id
      : semifinals[1].player1Id;

    if (!loser1Id || !loser2Id) {
      return; // Pas de perdants identifiables
    }

    // Configurer le match de 3e place
    await SingleEliminationService.handleThirdPlaceMatch(
      tournamentId,
      loser1Id,
      loser2Id
    );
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
          select: { userId: true },
        },
      },
    });

    if (!tournament) {
      throw new Error('Tournament not found');
    }

    if (tournament.structure !== TournamentStructure.SINGLE_ELIMINATION) {
      throw new Error('This method is only for Single Elimination tournaments');
    }

    // Récupérer les joueurs approuvés
    const playerIds = tournament.participants.map(p => p.userId);

    if (playerIds.length < 4) {
      throw new Error('At least 4 players required for Single Elimination');
    }

    // Générer le bracket
    const bracket = SingleEliminationService.generateBracket(
      playerIds,
      isRandomSeeded,
      tournament.thirdPlaceMatch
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
   * Démarre la phase de Top Cut pour un tournoi Hybrid
   */
  static async startTopCut(tournamentId: string, userId: string) {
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
    const playerIds = standings.map(s => s.participant.userId);

    const bracket = SingleEliminationService.generateBracket(
      playerIds,
      false, // Pas aléatoire, utiliser l'ordre des standings
      tournament.thirdPlaceMatch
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
}
