import { Router, Request, Response } from 'express';
import { prisma } from '../config/database';

const router = Router();

// Get leaderboard
router.get('/', async (req: Request, res: Response) => {
  try {
    const { format = 'INFINITY', limit = 100, offset = 0 } = req.query;

    const rankings = await prisma.userRanking.findMany({
      where: {
        format: format as 'INFINITY' | 'CORE',
      },
      include: {
        user: {
          select: {
            username: true,
          },
        },
      },
      orderBy: {
        eloRanked: 'desc',
      },
      take: parseInt(limit as string),
      skip: parseInt(offset as string),
    });

    res.json(rankings);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user ranking
router.get('/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { format = 'INFINITY' } = req.query;

    const ranking = await prisma.userRanking.findUnique({
      where: {
        userId_format: {
          userId,
          format: format as 'INFINITY' | 'CORE',
        },
      },
      include: {
        user: {
          select: {
            username: true,
          },
        },
      },
    });

    if (!ranking) {
      return res.status(404).json({ error: 'Ranking not found' });
    }

    res.json(ranking);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
