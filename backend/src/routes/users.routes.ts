import { Router, Request, Response } from 'express';
import { prisma } from '../config/database';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

// Search users by username or discordUsername
router.get('/search', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { query } = req.query;

    if (!query || typeof query !== 'string' || query.length < 2) {
      return res.json([]);
    }

    const searchQuery = query.toLowerCase().trim();

    const users = await prisma.user.findMany({
      where: {
        isDeleted: false, // Exclude soft-deleted users from search
        OR: [
          {
            username: {
              contains: searchQuery,
              mode: 'insensitive',
            },
          },
          {
            discordUsername: {
              contains: searchQuery,
              mode: 'insensitive',
            },
          },
        ],
      },
      select: {
        id: true,
        username: true,
        discordUsername: true,
        avatar: true,
      },
      take: 10,
    });

    const results = users.map((user) => ({
      id: user.id,
      displayName: user.username || user.discordUsername || 'Unknown User',
      username: user.username,
      discordUsername: user.discordUsername,
      avatar: user.avatar,
    }));

    res.json(results);
  } catch (error: any) {
    console.error('Error searching users:', error);
    res.status(500).json({ error: 'Failed to search users' });
  }
});

// Get public user profile (must come before /:userId to avoid matching conflict)
router.get('/:userId/public-profile', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        discordUsername: true,
        discordId: true,
        avatar: true,
        isPublicCollection: true,
        isPublicWishlist: true,
        isPublicForTrade: true,
        createdAt: true,
        creatorProfile: {
          select: {
            id: true,
            creatorName: true,
          },
        },
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Calculate displayName (same logic as AuthService)
    const displayName = user.username || user.discordUsername || 'Unknown User';

    // Determine auth provider
    const authProvider = user.discordId ? 'discord' : 'email';

    res.json({
      id: user.id,
      displayName,
      avatar: user.avatar,
      isPublicCollection: user.isPublicCollection,
      isPublicWishlist: user.isPublicWishlist,
      isPublicForTrade: user.isPublicForTrade,
      createdAt: user.createdAt,
      authProvider,
      creatorProfile: user.creatorProfile ? {
        id: user.creatorProfile.id,
        creatorName: user.creatorProfile.creatorName,
      } : null,
    });
  } catch (error: any) {
    console.error('Error fetching public user profile:', error);
    res.status(500).json({ error: 'Failed to fetch user profile' });
  }
});

// Get user by ID (for autocomplete)
router.get('/:userId', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { userId } = req.params;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        discordUsername: true,
        avatar: true,
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const result = {
      id: user.id,
      displayName: user.username || user.discordUsername || 'Unknown User',
      username: user.username,
      discordUsername: user.discordUsername,
      avatar: user.avatar,
    };

    res.json(result);
  } catch (error: any) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// Get user personal data (GDPR - Right to data portability)
router.get('/me/personal-data', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;

    // Fetch all user data
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        decks: {
          include: {
            deckCards: {
              include: {
                card: {
                  select: {
                    globalId: true,
                    translations: {
                      where: {
                        language: 'en',
                      },
                      select: {
                        name: true,
                      },
                      take: 1,
                    },
                  },
                },
              },
            },
          },
        },
        collection: {
          include: {
            card: {
              select: {
                globalId: true,
                translations: {
                  where: {
                    language: 'en',
                  },
                  select: {
                    name: true,
                  },
                  take: 1,
                },
              },
            },
          },
        },
        deckLikes: {
          include: {
            deck: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        teamMemberships: {
          include: {
            team: {
              select: {
                id: true,
                name: true,
                tag: true,
                tagNumber: true,
                description: true,
                location: true,
                isRecruiting: true,
                createdAt: true,
                creatorId: true,
              },
            },
          },
        },
        tournaments: {
          select: {
            id: true,
            name: true,
            description: true,
            format: true,
            status: true,
            startDate: true,
            endDate: true,
            createdAt: true,
          },
        },
        tournamentStaffMemberships: {
          include: {
            tournament: {
              select: {
                id: true,
                name: true,
                description: true,
                format: true,
                status: true,
                startDate: true,
                endDate: true,
                createdAt: true,
              },
            },
          },
        },
        tournamentParticipations: {
          include: {
            tournament: {
              select: {
                id: true,
                name: true,
                description: true,
                format: true,
                status: true,
                startDate: true,
                endDate: true,
                createdAt: true,
              },
            },
          },
        },
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Format data for export
    const personalData = {
      // Account information
      account: {
        id: user.id,
        username: user.username,
        discordId: user.discordId,
        discordUsername: user.discordUsername,
        email: user.email,
        avatar: user.avatar,
        preferredLanguage: user.preferredLanguage,
        isPublicCollection: user.isPublicCollection,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
      // Decks created
      decks: user.decks.map((deck) => ({
        id: deck.id,
        name: deck.name,
        description: deck.description,
        colors: deck.colors,
        format: deck.format,
        isPublic: deck.isPublic,
        createdAt: deck.createdAt,
        updatedAt: deck.updatedAt,
        cards: deck.deckCards.map((dc) => ({
          cardId: dc.card.globalId,
          cardName: dc.card.translations[0]?.name || 'Unknown',
          quantity: dc.quantity,
        })),
      })),
      // Collection
      collection: user.collection
        .filter((uc) => uc.quantity > 0 || uc.foilQuantity > 0)
        .map((uc) => ({
          cardId: uc.card.globalId,
          cardName: uc.card.translations[0]?.name || 'Unknown',
          quantity: uc.quantity,
          foilQuantity: uc.foilQuantity,
          addedAt: uc.createdAt,
          updatedAt: uc.updatedAt,
        })),
      // Wishlist
      wishlist: user.collection
        .filter((uc) => uc.wishQuantity > 0 || uc.wishFoilQuantity > 0)
        .map((uc) => ({
          cardId: uc.card.globalId,
          cardName: uc.card.translations[0]?.name || 'Unknown',
          quantity: uc.wishQuantity,
          foilQuantity: uc.wishFoilQuantity,
          addedAt: uc.createdAt,
          updatedAt: uc.updatedAt,
        })),
      // Tradelist
      tradelist: user.collection
        .filter((uc) => uc.tradeQuantity > 0 || uc.tradeFoilQuantity > 0)
        .map((uc) => ({
          cardId: uc.card.globalId,
          cardName: uc.card.translations[0]?.name || 'Unknown',
          quantity: uc.tradeQuantity,
          foilQuantity: uc.tradeFoilQuantity,
          addedAt: uc.createdAt,
          updatedAt: uc.updatedAt,
        })),
      // Liked decks
      likedDecks: user.deckLikes.map((like) => ({
        deckId: like.deck.id,
        deckName: like.deck.name,
        likedAt: like.createdAt,
      })),
      // Teams
      teams: user.teamMemberships.map((membership) => ({
        id: membership.team.id,
        name: membership.team.name,
        tag: membership.team.tag,
        tagNumber: membership.team.tagNumber,
        description: membership.team.description,
        location: membership.team.location,
        isRecruiting: membership.team.isRecruiting,
        isCreator: membership.team.creatorId === userId,
        joinedAt: membership.joinedAt,
        teamCreatedAt: membership.team.createdAt,
      })),
      // Tournaments
      tournaments: {
        asCreator: user.tournaments.map((tournament) => ({
          id: tournament.id,
          name: tournament.name,
          description: tournament.description,
          format: tournament.format,
          status: tournament.status,
          startDate: tournament.startDate,
          endDate: tournament.endDate,
          role: 'CREATOR',
          createdAt: tournament.createdAt,
        })),
        asTO: user.tournamentStaffMemberships
          .filter((membership) => membership.roles.includes('ADMIN'))
          .map((membership) => ({
            id: membership.tournament.id,
            name: membership.tournament.name,
            description: membership.tournament.description,
            format: membership.tournament.format,
            status: membership.tournament.status,
            startDate: membership.tournament.startDate,
            endDate: membership.tournament.endDate,
            roles: membership.roles,
            createdAt: membership.tournament.createdAt,
          })),
        asHeadJudge: user.tournamentStaffMemberships
          .filter((membership) => membership.roles.includes('HEAD_JUDGE') || membership.roles.includes('JUDGE'))
          .map((membership) => ({
            id: membership.tournament.id,
            name: membership.tournament.name,
            description: membership.tournament.description,
            format: membership.tournament.format,
            status: membership.tournament.status,
            startDate: membership.tournament.startDate,
            endDate: membership.tournament.endDate,
            roles: membership.roles,
            createdAt: membership.tournament.createdAt,
          })),
        asParticipant: user.tournamentParticipations.map((participation) => ({
          id: participation.tournament.id,
          name: participation.tournament.name,
          description: participation.tournament.description,
          format: participation.tournament.format,
          status: participation.tournament.status,
          startDate: participation.tournament.startDate,
          endDate: participation.tournament.endDate,
          role: participation.role,
          participantStatus: participation.status,
          createdAt: participation.tournament.createdAt,
        })),
      },
      // Export metadata
      exportedAt: new Date().toISOString(),
      exportVersion: '1.3',
    };

    res.json(personalData);
  } catch (error: any) {
    console.error('Error exporting personal data:', error);
    res.status(500).json({ error: 'Failed to export personal data' });
  }
});

// Delete user account (GDPR - Right to erasure with soft delete for tournament history)
router.delete('/me', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;

    // Soft delete: anonymize user data but keep ID for tournament history integrity
    await prisma.$transaction(async (tx) => {
      // Delete deck likes
      await tx.deckLike.deleteMany({
        where: { userId },
      });

      // Delete user collection
      await tx.userCardCollection.deleteMany({
        where: { userId },
      });

      // Delete deck cards for user's decks
      const userDecks = await tx.deck.findMany({
        where: { userId },
        select: { id: true },
      });
      const deckIds = userDecks.map((deck) => deck.id);

      if (deckIds.length > 0) {
        // Delete DuelGameState entries that reference user's decks
        await tx.duelGameState.deleteMany({
          where: {
            OR: [{ player1DeckId: { in: deckIds } }, { player2DeckId: { in: deckIds } }],
          },
        });

        await tx.deckCard.deleteMany({
          where: { deckId: { in: deckIds } },
        });

        // Delete likes on user's decks
        await tx.deckLike.deleteMany({
          where: { deckId: { in: deckIds } },
        });
      }

      // Note: We keep DuelRooms to preserve match history for opponents
      // The DuelGameState is deleted above (needed to allow deck deletion due to RESTRICT constraint)
      // The rooms will still show up in history but without deck information

      // Delete user decks
      await tx.deck.deleteMany({
        where: { userId },
      });

      // Delete user rankings
      await tx.userRanking.deleteMany({
        where: { userId },
      });

      // Anonymize user data instead of deleting (preserves tournament history)
      // Keep discordId for potential account restoration
      await tx.user.update({
        where: { id: userId },
        data: {
          username: null,
          email: `deleted_${userId}@deleted.local`, // Unique placeholder to avoid constraint issues
          password: null,
          discordUsername: null,
          avatar: null,
          isDeleted: true,
          deletedAt: new Date(),
          // Keep discordId for account restoration
          // Keep preferredLanguage, role (not personal data)
        },
      });
    });

    res.json({ message: 'Account deleted successfully' });
  } catch (error: any) {
    console.error('Error deleting account:', error);
    res.status(500).json({ error: 'Failed to delete account' });
  }
});

export default router;
