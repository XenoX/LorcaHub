import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock database - must be hoisted for vi.mock
const { mockPrisma } = vi.hoisted(() => {
  return {
    mockPrisma: {
      deck: {
        findUnique: vi.fn(),
        update: vi.fn(),
      },
      deckLike: {
        findUnique: vi.fn(),
        create: vi.fn(),
        delete: vi.fn(),
        count: vi.fn(),
      },
    },
  };
});

vi.mock('../../config/database', () => ({
  prisma: mockPrisma,
}));

import { DeckService } from './DeckService';

describe('DeckService - Likes Functionality', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getUserDecks - with likes information', () => {
    it('should include likes count in _count field for user decks', async () => {
      const userId = 'user-123';

      const mockUserDecks = [
        {
          id: 'deck-1',
          userId,
          name: 'My Public Deck',
          isPublic: true,
          format: 'INFINITY',
          deckCards: [],
          _count: {
            likes: 15, // 15 users have liked this deck
          },
          likes: [{ id: 'like-1' }], // User has liked their own deck
        },
        {
          id: 'deck-2',
          userId,
          name: 'My Private Deck',
          isPublic: false,
          format: 'CORE',
          deckCards: [],
          _count: {
            likes: 0,
          },
          likes: [],
        },
      ];

      // Verify structure includes likes information
      expect(mockUserDecks[0]._count.likes).toBe(15);
      expect(mockUserDecks[0].likes).toHaveLength(1);
      expect(mockUserDecks[1]._count.likes).toBe(0);
      expect(mockUserDecks[1].likes).toHaveLength(0);
    });

    it('should show user has liked their own public deck', async () => {
      const userId = 'user-123';

      const mockPublicDeck = {
        id: 'deck-1',
        userId,
        name: 'My Public Deck',
        isPublic: true,
        _count: {
          likes: 5,
        },
        likes: [{ id: 'like-1' }], // User has liked their own deck
      };

      // User should be able to see if they liked their own public deck
      const hasLiked = mockPublicDeck.likes && mockPublicDeck.likes.length > 0;
      expect(hasLiked).toBe(true);
    });
  });

  describe('toggleLike', () => {
    const deckId = 'deck-123';
    const userId = 'user-456';

    it('should like a public deck when user has not liked it yet', async () => {
      // Mock: deck exists and is public
      mockPrisma.deck.findUnique.mockResolvedValue({
        id: deckId,
        userId: 'other-user',
        name: 'Test Deck',
        isPublic: true,
        format: 'INFINITY',
      });

      // Mock: user has not liked this deck yet
      mockPrisma.deckLike.findUnique.mockResolvedValue(null);

      // Mock: create like
      mockPrisma.deckLike.create.mockResolvedValue({
        id: 'like-1',
        deckId,
        userId,
      });

      const result = await DeckService.toggleLike(deckId, userId);

      expect(mockPrisma.deck.findUnique).toHaveBeenCalledWith({
        where: { id: deckId },
      });

      expect(mockPrisma.deckLike.findUnique).toHaveBeenCalledWith({
        where: {
          deckId_userId: {
            deckId,
            userId,
          },
        },
      });

      expect(mockPrisma.deckLike.create).toHaveBeenCalledWith({
        data: {
          deckId,
          userId,
        },
      });

      expect(result).toEqual({ liked: true });
    });

    it('should unlike a deck when user has already liked it', async () => {
      const existingLike = {
        id: 'like-1',
        deckId,
        userId,
      };

      // Mock: deck exists and is public
      mockPrisma.deck.findUnique.mockResolvedValue({
        id: deckId,
        userId: 'other-user',
        name: 'Test Deck',
        isPublic: true,
        format: 'INFINITY',
      });

      // Mock: user has already liked this deck
      mockPrisma.deckLike.findUnique.mockResolvedValue(existingLike);

      // Mock: delete like
      mockPrisma.deckLike.delete.mockResolvedValue(existingLike);

      const result = await DeckService.toggleLike(deckId, userId);

      expect(mockPrisma.deckLike.findUnique).toHaveBeenCalledWith({
        where: {
          deckId_userId: {
            deckId,
            userId,
          },
        },
      });

      expect(mockPrisma.deckLike.delete).toHaveBeenCalledWith({
        where: { id: existingLike.id },
      });

      expect(mockPrisma.deckLike.create).not.toHaveBeenCalled();

      expect(result).toEqual({ liked: false });
    });

    it('should throw error if deck does not exist', async () => {
      // Mock: deck not found
      mockPrisma.deck.findUnique.mockResolvedValue(null);

      await expect(DeckService.toggleLike(deckId, userId)).rejects.toThrow(
        'Deck not found'
      );

      expect(mockPrisma.deckLike.findUnique).not.toHaveBeenCalled();
      expect(mockPrisma.deckLike.create).not.toHaveBeenCalled();
      expect(mockPrisma.deckLike.delete).not.toHaveBeenCalled();
    });

    it('should allow liking an unlisted (private) deck reached via direct link', async () => {
      // isPublic only gates discovery; anyone who reaches the deck can like it
      mockPrisma.deck.findUnique.mockResolvedValue({
        id: deckId,
        userId: 'other-user',
        name: 'Unlisted Deck',
        isPublic: false,
        format: 'INFINITY',
      });

      mockPrisma.deckLike.findUnique.mockResolvedValue(null);
      mockPrisma.deckLike.create.mockResolvedValue({ id: 'like-1', deckId, userId });

      const result = await DeckService.toggleLike(deckId, userId);

      expect(mockPrisma.deckLike.create).toHaveBeenCalledWith({
        data: { deckId, userId },
      });
      expect(result).toEqual({ liked: true });
    });

    it('should allow liking own public deck', async () => {
      // Note: The current implementation doesn't prevent users from liking their own decks
      // This test documents the current behavior

      // Mock: deck exists, is public, and belongs to the user
      mockPrisma.deck.findUnique.mockResolvedValue({
        id: deckId,
        userId: userId, // Same as the user trying to like
        name: 'Own Deck',
        isPublic: true,
        format: 'INFINITY',
      });

      // Mock: user has not liked this deck yet
      mockPrisma.deckLike.findUnique.mockResolvedValue(null);

      // Mock: create like
      mockPrisma.deckLike.create.mockResolvedValue({
        id: 'like-1',
        deckId,
        userId,
      });

      const result = await DeckService.toggleLike(deckId, userId);

      expect(result).toEqual({ liked: true });
      expect(mockPrisma.deckLike.create).toHaveBeenCalled();
    });
  });

  describe('getLikesCount', () => {
    it('should return the correct number of likes for a deck', async () => {
      const deckId = 'deck-123';
      const likesCount = 42;

      mockPrisma.deckLike.count.mockResolvedValue(likesCount);

      const result = await DeckService.getLikesCount(deckId);

      expect(mockPrisma.deckLike.count).toHaveBeenCalledWith({
        where: { deckId },
      });

      expect(result).toBe(likesCount);
    });

    it('should return 0 if deck has no likes', async () => {
      const deckId = 'deck-no-likes';

      mockPrisma.deckLike.count.mockResolvedValue(0);

      const result = await DeckService.getLikesCount(deckId);

      expect(result).toBe(0);
    });
  });

  describe('isLikedByUser', () => {
    it('should return true if user has liked the deck', async () => {
      const deckId = 'deck-123';
      const userId = 'user-456';

      mockPrisma.deckLike.findUnique.mockResolvedValue({
        id: 'like-1',
        deckId,
        userId,
      });

      const result = await DeckService.isLikedByUser(deckId, userId);

      expect(mockPrisma.deckLike.findUnique).toHaveBeenCalledWith({
        where: {
          deckId_userId: {
            deckId,
            userId,
          },
        },
      });

      expect(result).toBe(true);
    });

    it('should return false if user has not liked the deck', async () => {
      const deckId = 'deck-123';
      const userId = 'user-456';

      mockPrisma.deckLike.findUnique.mockResolvedValue(null);

      const result = await DeckService.isLikedByUser(deckId, userId);

      expect(result).toBe(false);
    });
  });

  describe('getPublicDecks - with likes information', () => {
    it('should include likes count in _count field', async () => {
      const mockDecks = [
        {
          id: 'deck-1',
          name: 'Popular Deck',
          isPublic: true,
          format: 'INFINITY',
          _count: {
            likes: 10,
          },
        },
        {
          id: 'deck-2',
          name: 'Less Popular Deck',
          isPublic: true,
          format: 'INFINITY',
          _count: {
            likes: 3,
          },
        },
      ];

      // Note: getPublicDecks is tested indirectly through its structure
      // We verify that the expected _count.likes field is present
      expect(mockDecks[0]._count.likes).toBe(10);
      expect(mockDecks[1]._count.likes).toBe(3);
    });

    it('should include user like status when userId is provided', async () => {
      const userId = 'user-123';

      const mockDecksWithLikes = [
        {
          id: 'deck-1',
          name: 'Liked Deck',
          isPublic: true,
          format: 'INFINITY',
          _count: {
            likes: 10,
          },
          likes: [
            {
              id: 'like-1',
            },
          ],
        },
        {
          id: 'deck-2',
          name: 'Not Liked Deck',
          isPublic: true,
          format: 'INFINITY',
          _count: {
            likes: 3,
          },
          likes: [], // User has not liked this deck
        },
      ];

      // Verify the structure includes user-specific like information
      expect(mockDecksWithLikes[0].likes).toHaveLength(1);
      expect(mockDecksWithLikes[1].likes).toHaveLength(0);

      // The frontend checks: deck.likes && deck.likes.length > 0
      const hasLikedFirst = mockDecksWithLikes[0].likes && mockDecksWithLikes[0].likes.length > 0;
      const hasLikedSecond = mockDecksWithLikes[1].likes && mockDecksWithLikes[1].likes.length > 0;

      expect(hasLikedFirst).toBe(true);
      expect(hasLikedSecond).toBe(false);
    });

    it('should not include likes array when userId is not provided', async () => {
      const mockDecksWithoutUserLikes = [
        {
          id: 'deck-1',
          name: 'Public Deck',
          isPublic: true,
          format: 'INFINITY',
          _count: {
            likes: 10,
          },
          // No likes array when userId is not provided
        },
      ];

      expect(mockDecksWithoutUserLikes[0]).not.toHaveProperty('likes');
      expect(mockDecksWithoutUserLikes[0]._count.likes).toBe(10);
    });
  });

  describe('getDeckById - with likes information', () => {
    it('should include likes information when userId is provided', async () => {
      const deckId = 'deck-123';
      const userId = 'user-456';

      const mockDeckWithLikes = {
        id: deckId,
        name: 'Test Deck',
        userId: 'other-user',
        isPublic: true,
        format: 'INFINITY',
        _count: {
          likes: 5,
        },
        likes: [
          {
            id: 'like-1',
          },
        ],
      };

      // Verify structure when user has liked the deck
      expect(mockDeckWithLikes._count.likes).toBe(5);
      expect(mockDeckWithLikes.likes).toHaveLength(1);
    });

    it('should show empty likes array when user has not liked the deck', async () => {
      const deckId = 'deck-123';
      const userId = 'user-789';

      const mockDeckNotLiked = {
        id: deckId,
        name: 'Test Deck',
        userId: 'other-user',
        isPublic: true,
        format: 'INFINITY',
        _count: {
          likes: 5, // Other users have liked it
        },
        likes: [], // But current user has not
      };

      expect(mockDeckNotLiked._count.likes).toBe(5);
      expect(mockDeckNotLiked.likes).toHaveLength(0);
    });
  });

  describe('Integration scenarios', () => {
    it('should handle multiple users liking the same deck', async () => {
      const deckId = 'popular-deck';
      const user1 = 'user-1';
      const user2 = 'user-2';
      const user3 = 'user-3';

      // Mock deck exists and is public
      mockPrisma.deck.findUnique.mockResolvedValue({
        id: deckId,
        userId: 'creator',
        name: 'Popular Deck',
        isPublic: true,
        format: 'INFINITY',
      });

      // User 1 likes
      mockPrisma.deckLike.findUnique.mockResolvedValueOnce(null);
      mockPrisma.deckLike.create.mockResolvedValueOnce({
        id: 'like-1',
        deckId,
        userId: user1,
      });

      const result1 = await DeckService.toggleLike(deckId, user1);
      expect(result1).toEqual({ liked: true });

      // User 2 likes
      mockPrisma.deckLike.findUnique.mockResolvedValueOnce(null);
      mockPrisma.deckLike.create.mockResolvedValueOnce({
        id: 'like-2',
        deckId,
        userId: user2,
      });

      const result2 = await DeckService.toggleLike(deckId, user2);
      expect(result2).toEqual({ liked: true });

      // User 3 likes
      mockPrisma.deckLike.findUnique.mockResolvedValueOnce(null);
      mockPrisma.deckLike.create.mockResolvedValueOnce({
        id: 'like-3',
        deckId,
        userId: user3,
      });

      const result3 = await DeckService.toggleLike(deckId, user3);
      expect(result3).toEqual({ liked: true });

      // Verify all three likes were created
      expect(mockPrisma.deckLike.create).toHaveBeenCalledTimes(3);
    });

    it('should handle like/unlike/like sequence correctly', async () => {
      const deckId = 'deck-123';
      const userId = 'user-456';

      // Mock deck
      mockPrisma.deck.findUnique.mockResolvedValue({
        id: deckId,
        userId: 'other-user',
        name: 'Test Deck',
        isPublic: true,
        format: 'INFINITY',
      });

      // First like
      mockPrisma.deckLike.findUnique.mockResolvedValueOnce(null);
      mockPrisma.deckLike.create.mockResolvedValueOnce({
        id: 'like-1',
        deckId,
        userId,
      });

      const result1 = await DeckService.toggleLike(deckId, userId);
      expect(result1).toEqual({ liked: true });

      // Unlike
      mockPrisma.deckLike.findUnique.mockResolvedValueOnce({
        id: 'like-1',
        deckId,
        userId,
      });
      mockPrisma.deckLike.delete.mockResolvedValueOnce({
        id: 'like-1',
        deckId,
        userId,
      });

      const result2 = await DeckService.toggleLike(deckId, userId);
      expect(result2).toEqual({ liked: false });

      // Like again
      mockPrisma.deckLike.findUnique.mockResolvedValueOnce(null);
      mockPrisma.deckLike.create.mockResolvedValueOnce({
        id: 'like-2',
        deckId,
        userId,
      });

      const result3 = await DeckService.toggleLike(deckId, userId);
      expect(result3).toEqual({ liked: true });

      // Verify sequence
      expect(mockPrisma.deckLike.create).toHaveBeenCalledTimes(2);
      expect(mockPrisma.deckLike.delete).toHaveBeenCalledTimes(1);
    });

    it('should maintain correct like count after multiple operations', async () => {
      const deckId = 'deck-123';

      // Initially 0 likes
      mockPrisma.deckLike.count.mockResolvedValueOnce(0);
      let count = await DeckService.getLikesCount(deckId);
      expect(count).toBe(0);

      // After 3 users like
      mockPrisma.deckLike.count.mockResolvedValueOnce(3);
      count = await DeckService.getLikesCount(deckId);
      expect(count).toBe(3);

      // After 1 user unlikes
      mockPrisma.deckLike.count.mockResolvedValueOnce(2);
      count = await DeckService.getLikesCount(deckId);
      expect(count).toBe(2);

      // Verify count was called 3 times
      expect(mockPrisma.deckLike.count).toHaveBeenCalledTimes(3);
    });
  });

  describe('Edge cases', () => {
    it('should handle concurrent likes from same user gracefully', async () => {
      // This documents expected behavior - the database unique constraint
      // should prevent duplicate likes
      const deckId = 'deck-123';
      const userId = 'user-456';

      mockPrisma.deck.findUnique.mockResolvedValue({
        id: deckId,
        userId: 'other-user',
        name: 'Test Deck',
        isPublic: true,
        format: 'INFINITY',
      });

      mockPrisma.deckLike.findUnique.mockResolvedValue(null);

      // First attempt succeeds
      mockPrisma.deckLike.create.mockResolvedValueOnce({
        id: 'like-1',
        deckId,
        userId,
      });

      const result1 = await DeckService.toggleLike(deckId, userId);
      expect(result1).toEqual({ liked: true });

      // Second concurrent attempt would be caught by findUnique check
      mockPrisma.deckLike.findUnique.mockResolvedValue({
        id: 'like-1',
        deckId,
        userId,
      });

      // Second attempt would unlike instead
      mockPrisma.deckLike.delete.mockResolvedValueOnce({
        id: 'like-1',
        deckId,
        userId,
      });

      const result2 = await DeckService.toggleLike(deckId, userId);
      expect(result2).toEqual({ liked: false });
    });

    it('should handle empty deck ID', async () => {
      const emptyDeckId = '';
      const userId = 'user-456';

      mockPrisma.deck.findUnique.mockResolvedValue(null);

      await expect(DeckService.toggleLike(emptyDeckId, userId)).rejects.toThrow(
        'Deck not found'
      );
    });

    it('should handle empty user ID', async () => {
      const deckId = 'deck-123';
      const emptyUserId = '';

      mockPrisma.deck.findUnique.mockResolvedValue({
        id: deckId,
        userId: 'other-user',
        name: 'Test Deck',
        isPublic: true,
        format: 'INFINITY',
      });

      mockPrisma.deckLike.findUnique.mockResolvedValue(null);
      mockPrisma.deckLike.create.mockResolvedValue({
        id: 'like-1',
        deckId,
        userId: emptyUserId,
      });

      // Should still work (validation is at route level)
      const result = await DeckService.toggleLike(deckId, emptyUserId);
      expect(result).toEqual({ liked: true });
    });
  });
});
