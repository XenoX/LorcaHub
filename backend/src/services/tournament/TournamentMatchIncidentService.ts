import { prisma } from '../../config/database';
import { TournamentSocketService } from './TournamentSocketService';

export class TournamentMatchIncidentService {
  /**
   * Créer un incident pour un match
   */
  static async createIncident(
    tournamentId: string,
    matchId: string,
    userId: string,
    message: string
  ) {
    // Vérifier que le match existe et appartient au tournoi
    const match = await prisma.tournamentMatch.findFirst({
      where: {
        id: matchId,
        tournamentId: tournamentId,
      },
    });

    if (!match) {
      throw new Error('Match not found');
    }

    // Récupérer le participant de l'utilisateur pour ce tournoi
    // (player1Id et player2Id sont des participantIds, pas des userIds)
    const participant = await prisma.tournamentParticipant.findFirst({
      where: {
        tournamentId,
        userId,
      },
    });

    // Vérifier que l'utilisateur est un des deux joueurs du match
    if (!participant || (match.player1Id !== participant.id && match.player2Id !== participant.id)) {
      throw new Error('Only match players can report incidents');
    }

    // Créer l'incident
    const incident = await prisma.tournamentMatchIncident.create({
      data: {
        matchId,
        reportedById: userId,
        message,
      },
      include: {
        reportedBy: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
          },
        },
      },
    });

    // Emit socket event
    TournamentSocketService.emitIncidentCreated(
      tournamentId,
      incident.id,
      matchId,
      userId
    );

    return incident;
  }

  /**
   * Récupérer les incidents d'un match (admin only)
   */
  static async getMatchIncidents(
    tournamentId: string,
    matchId: string,
    userId: string
  ) {
    // Vérifier que le match existe et appartient au tournoi
    const match = await prisma.tournamentMatch.findFirst({
      where: {
        id: matchId,
        tournamentId: tournamentId,
      },
    });

    if (!match) {
      throw new Error('Match not found');
    }

    // Vérifier que l'utilisateur peut gérer le tournoi
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
      include: {
        creator: true,
        staff: {
          where: { userId },
        },
      },
    });

    if (!tournament) {
      throw new Error('Tournament not found');
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    const isLHAdmin = user?.role === 'ADMIN';
    const isCreator = tournament.creatorId === userId;
    const isStaff = tournament.staff.length > 0;

    if (!isLHAdmin && !isCreator && !isStaff) {
      throw new Error('Permission denied');
    }

    // Récupérer les incidents du match
    const incidents = await prisma.tournamentMatchIncident.findMany({
      where: {
        matchId,
      },
      include: {
        reportedBy: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
          },
        },
        resolvedBy: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return incidents;
  }

  /**
   * Récupérer tous les incidents d'un tournoi (admin only)
   */
  static async getTournamentIncidents(tournamentId: string, userId: string) {
    // Vérifier que le tournoi existe
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
      include: {
        staff: {
          where: { userId },
        },
      },
    });

    if (!tournament) {
      throw new Error('Tournament not found');
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    const isLHAdmin = user?.role === 'ADMIN';
    const isCreator = tournament.creatorId === userId;
    const isStaff = tournament.staff.length > 0;

    if (!isLHAdmin && !isCreator && !isStaff) {
      throw new Error('Permission denied');
    }

    // Récupérer tous les incidents non résolus du tournoi
    const incidents = await prisma.tournamentMatchIncident.findMany({
      where: {
        match: {
          tournamentId,
        },
        resolved: false,
      },
      include: {
        match: true,
        reportedBy: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Récupérer les informations des participants pour les matchs
    // Note: player1Id/player2Id sont maintenant des participantIds
    const participantIds = new Set<string>();
    for (const incident of incidents) {
      if (incident.match.player1Id) participantIds.add(incident.match.player1Id);
      if (incident.match.player2Id) participantIds.add(incident.match.player2Id);
    }

    const participants = await prisma.tournamentParticipant.findMany({
      where: { id: { in: Array.from(participantIds) } },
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

    // Retourner les incidents avec les infos des joueurs
    return incidents.map(incident => {
      const player1 = incident.match.player1Id ? participantMap.get(incident.match.player1Id) : null;
      const player2 = incident.match.player2Id ? participantMap.get(incident.match.player2Id) : null;

      return {
        ...incident,
        match: {
          ...incident.match,
          player1: player1 ? {
            id: player1.id,
            username: player1.isManual ? player1.pseudo : player1.user?.username,
            discordUsername: player1.isManual ? null : player1.user?.discordUsername,
          } : null,
          player2: player2 ? {
            id: player2.id,
            username: player2.isManual ? player2.pseudo : player2.user?.username,
            discordUsername: player2.isManual ? null : player2.user?.discordUsername,
          } : null,
        },
      };
    });
  }

  /**
   * Résoudre un ou plusieurs incidents d'un match (admin only)
   */
  static async resolveMatchIncidents(
    tournamentId: string,
    matchId: string,
    userId: string
  ) {
    // Vérifier que le match existe et appartient au tournoi
    const match = await prisma.tournamentMatch.findFirst({
      where: {
        id: matchId,
        tournamentId: tournamentId,
      },
    });

    if (!match) {
      throw new Error('Match not found');
    }

    // Vérifier que l'utilisateur peut gérer le tournoi
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
      include: {
        staff: {
          where: { userId },
        },
      },
    });

    if (!tournament) {
      throw new Error('Tournament not found');
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    const isLHAdmin = user?.role === 'ADMIN';
    const isCreator = tournament.creatorId === userId;
    const isStaff = tournament.staff.length > 0;

    if (!isLHAdmin && !isCreator && !isStaff) {
      throw new Error('Permission denied');
    }

    // Résoudre tous les incidents non résolus du match
    await prisma.tournamentMatchIncident.updateMany({
      where: {
        matchId,
        resolved: false,
      },
      data: {
        resolved: true,
        resolvedAt: new Date(),
        resolvedById: userId,
      },
    });

    // Emit socket event
    TournamentSocketService.emitIncidentResolved(
      tournamentId,
      matchId,
      userId
    );

    return { success: true };
  }

  /**
   * Vérifier si un match a des incidents non résolus
   */
  static async hasUnresolvedIncidents(matchId: string): Promise<boolean> {
    const count = await prisma.tournamentMatchIncident.count({
      where: {
        matchId,
        resolved: false,
      },
    });

    return count > 0;
  }
}
