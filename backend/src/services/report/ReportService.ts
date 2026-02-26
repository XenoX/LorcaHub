import { prisma } from '../../config/database';
import { ReportableType } from '@prisma/client';

export class ReportService {
  /**
   * Vérifie la limite de signalements par utilisateur (max 5 par jour)
   */
  static async checkUserReportLimit(userId: string): Promise<boolean> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const reportsToday = await prisma.report.count({
      where: {
        reporterId: userId,
        createdAt: {
          gte: today,
        },
      },
    });

    return reportsToday < 5;
  }

  /**
   * Crée un nouveau signalement
   */
  static async createReport(data: {
    reporterId: string;
    reportableType: ReportableType;
    reportableId: string;
    reason?: string;
  }) {
    // Vérifier la limite quotidienne
    const canReport = await this.checkUserReportLimit(data.reporterId);
    if (!canReport) {
      throw new Error('Report limit reached. You can only create 5 reports per day.');
    }

    // Vérifier que la ressource existe selon son type
    await this.validateReportableResource(data.reportableType, data.reportableId);

    // Vérifier qu'il n'y a pas déjà un signalement en attente pour cette ressource par cet utilisateur
    const existingReport = await prisma.report.findFirst({
      where: {
        reporterId: data.reporterId,
        reportableType: data.reportableType,
        reportableId: data.reportableId,
        status: {
          in: ['PENDING', 'UNDER_REVIEW'],
        },
      },
    });

    if (existingReport) {
      throw new Error('You already have a pending report for this resource.');
    }

    // Créer le signalement
    return prisma.report.create({
      data: {
        reporterId: data.reporterId,
        reportableType: data.reportableType,
        reportableId: data.reportableId,
        reason: data.reason,
      },
      include: {
        reporter: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
          },
        },
      },
    });
  }

  /**
   * Valide qu'une ressource existe avant de créer un signalement
   */
  private static async validateReportableResource(
    type: ReportableType,
    id: string
  ): Promise<void> {
    switch (type) {
      case 'DECK':
        const deck = await prisma.deck.findUnique({
          where: { id },
        });
        if (!deck) {
          throw new Error('Deck not found');
        }
        // Vérifier que le deck est public
        if (!deck.isPublic) {
          throw new Error('Cannot report a private deck');
        }
        break;

      case 'TEAM':
        const team = await prisma.team.findUnique({
          where: { id },
        });
        if (!team) {
          throw new Error('Team not found');
        }
        break;

      case 'TOURNAMENT':
        const tournament = await prisma.tournament.findUnique({
          where: { id },
        });
        if (!tournament) {
          throw new Error('Tournament not found');
        }
        break;

      case 'CREATOR':
        const creator = await prisma.creatorProfile.findUnique({
          where: { id },
        });
        if (!creator) {
          throw new Error('Creator not found');
        }
        break;

      default:
        throw new Error('Invalid reportable type');
    }
  }

  /**
   * Récupère le nombre de signalements créés aujourd'hui par un utilisateur
   */
  static async getUserReportsToday(userId: string): Promise<number> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return prisma.report.count({
      where: {
        reporterId: userId,
        createdAt: {
          gte: today,
        },
      },
    });
  }
}
