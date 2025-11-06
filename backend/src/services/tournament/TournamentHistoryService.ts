import { prisma } from '../../config/database';
import { TournamentActionType } from '@prisma/client';

export class TournamentHistoryService {
  /**
   * Logue une action dans l'historique du tournoi
   */
  static async logAction(
    tournamentId: string,
    userId: string | null,
    actionType: TournamentActionType,
    actionData?: any
  ) {
    await prisma.tournamentActionHistory.create({
      data: {
        tournamentId,
        userId,
        actionType,
        actionData: actionData || {},
      },
    });
  }

  /**
   * Récupère l'historique complet d'un tournoi
   */
  static async getHistory(tournamentId: string) {
    return await prisma.tournamentActionHistory.findMany({
      where: { tournamentId },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Récupère l'historique filtré par type d'action
   */
  static async getHistoryByType(
    tournamentId: string,
    actionType: TournamentActionType
  ) {
    return await prisma.tournamentActionHistory.findMany({
      where: {
        tournamentId,
        actionType,
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
