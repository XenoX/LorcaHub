import { prisma } from '../../config/database';
import { ReportableType, ReportStatus } from '@prisma/client';

export class AdminReportService {
  /**
   * Récupère les signalements avec filtres et pagination
   */
  static async getReports(params: {
    status?: ReportStatus;
    type?: ReportableType;
    search?: string;
    startDate?: Date;
    endDate?: Date;
    page?: number;
    limit?: number;
  }) {
    const {
      status,
      type,
      search,
      startDate,
      endDate,
      page = 1,
      limit = 50,
    } = params;

    const where: any = {};

    if (status) {
      where.status = status;
    }

    if (type) {
      where.reportableType = type;
    }

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        where.createdAt.gte = startDate;
      }
      if (endDate) {
        where.createdAt.lte = endDate;
      }
    }

    // Recherche par username du reporter ou ID de ressource
    if (search) {
      where.OR = [
        {
          reportableId: {
            contains: search,
            mode: 'insensitive',
          },
        },
        {
          reporter: {
            OR: [
              { username: { contains: search, mode: 'insensitive' } },
              { discordUsername: { contains: search, mode: 'insensitive' } },
            ],
          },
        },
      ];
    }

    const [reports, total] = await Promise.all([
      prisma.report.findMany({
        where,
        include: {
          reporter: {
            select: {
              id: true,
              username: true,
              discordUsername: true,
              avatar: true,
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
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.report.count({ where }),
    ]);

    return {
      reports,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Récupère les statistiques des signalements
   */
  static async getReportStats() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      totalReports,
      pendingReports,
      underReviewReports,
      resolvedToday,
      reportsByType,
      reportsByStatus,
    ] = await Promise.all([
      prisma.report.count(),
      prisma.report.count({ where: { status: 'PENDING' } }),
      prisma.report.count({ where: { status: 'UNDER_REVIEW' } }),
      prisma.report.count({
        where: {
          status: 'RESOLVED',
          resolvedAt: { gte: today },
        },
      }),
      prisma.report.groupBy({
        by: ['reportableType'],
        _count: true,
      }),
      prisma.report.groupBy({
        by: ['status'],
        _count: true,
      }),
    ]);

    return {
      total: totalReports,
      pending: pendingReports,
      underReview: underReviewReports,
      resolvedToday,
      byType: reportsByType.reduce(
        (acc, item) => ({
          ...acc,
          [item.reportableType]: item._count,
        }),
        {} as Record<string, number>
      ),
      byStatus: reportsByStatus.reduce(
        (acc, item) => ({
          ...acc,
          [item.status]: item._count,
        }),
        {} as Record<string, number>
      ),
    };
  }

  /**
   * Récupère un signalement par son ID
   */
  static async getReportById(reportId: string) {
    const report = await prisma.report.findUnique({
      where: { id: reportId },
      include: {
        reporter: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
            email: true,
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
    });

    if (!report) {
      throw new Error('Report not found');
    }

    // Récupérer les informations de la ressource signalée
    const resourceInfo = await this.getReportableResourceInfo(
      report.reportableType,
      report.reportableId
    );

    return {
      ...report,
      resource: resourceInfo,
    };
  }

  /**
   * Récupère les informations d'une ressource signalée
   */
  private static async getReportableResourceInfo(
    type: ReportableType,
    id: string
  ) {
    switch (type) {
      case 'DECK':
        const deck = await prisma.deck.findUnique({
          where: { id },
          select: {
            id: true,
            name: true,
            isPublic: true,
            user: {
              select: {
                id: true,
                username: true,
                discordUsername: true,
              },
            },
          },
        });
        return deck;

      case 'TEAM':
        const team = await prisma.team.findUnique({
          where: { id },
          select: {
            id: true,
            name: true,
            tag: true,
            creator: {
              select: {
                id: true,
                username: true,
                discordUsername: true,
              },
            },
          },
        });
        return team;

      case 'TOURNAMENT':
        const tournament = await prisma.tournament.findUnique({
          where: { id },
          select: {
            id: true,
            name: true,
            status: true,
            creator: {
              select: {
                id: true,
                username: true,
                discordUsername: true,
              },
            },
          },
        });
        return tournament;

      default:
        return null;
    }
  }

  /**
   * Résout un signalement
   */
  static async resolveReport(reportId: string, resolvedById: string, note?: string) {
    const report = await prisma.report.findUnique({
      where: { id: reportId },
    });

    if (!report) {
      throw new Error('Report not found');
    }

    if (report.status === 'RESOLVED' || report.status === 'DISMISSED') {
      throw new Error('Report already processed');
    }

    return prisma.report.update({
      where: { id: reportId },
      data: {
        status: 'RESOLVED',
        resolvedById,
        resolvedAt: new Date(),
        resolutionNote: note,
      },
      include: {
        reporter: {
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
    });
  }

  /**
   * Rejette un signalement
   */
  static async dismissReport(reportId: string, resolvedById: string, note?: string) {
    const report = await prisma.report.findUnique({
      where: { id: reportId },
    });

    if (!report) {
      throw new Error('Report not found');
    }

    if (report.status === 'RESOLVED' || report.status === 'DISMISSED') {
      throw new Error('Report already processed');
    }

    return prisma.report.update({
      where: { id: reportId },
      data: {
        status: 'DISMISSED',
        resolvedById,
        resolvedAt: new Date(),
        resolutionNote: note,
      },
      include: {
        reporter: {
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
    });
  }

  /**
   * Marque un signalement comme en cours de révision
   */
  static async markUnderReview(reportId: string) {
    const report = await prisma.report.findUnique({
      where: { id: reportId },
    });

    if (!report) {
      throw new Error('Report not found');
    }

    if (report.status !== 'PENDING') {
      throw new Error('Can only mark pending reports as under review');
    }

    return prisma.report.update({
      where: { id: reportId },
      data: {
        status: 'UNDER_REVIEW',
      },
    });
  }

  /**
   * Récupère tous les signalements pour une ressource donnée
   */
  static async getReportsByResource(
    type: ReportableType,
    resourceId: string
  ) {
    return prisma.report.findMany({
      where: {
        reportableType: type,
        reportableId: resourceId,
      },
      include: {
        reporter: {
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
  }
}
