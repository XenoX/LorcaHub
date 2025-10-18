import { Router, Request, Response } from 'express';
import { prisma } from '../config/database';

const router = Router();

// Get public user profile
router.get('/:userId/public-profile', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        discordUsername: true,
        avatar: true,
        isPublicCollection: true,
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Calculate displayName (same logic as AuthService)
    const displayName = user.username || user.discordUsername || 'Unknown User';

    res.json({
      id: user.id,
      displayName,
      avatar: user.avatar,
      isPublicCollection: user.isPublicCollection,
    });
  } catch (error: any) {
    console.error('Error fetching public user profile:', error);
    res.status(500).json({ error: 'Failed to fetch user profile' });
  }
});

export default router;
