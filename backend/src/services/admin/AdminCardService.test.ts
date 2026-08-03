import { describe, it, expect, vi, beforeEach } from 'vitest';

const { mockPrisma, mockTx, mockCardCacheService, mockCollectionService, mockPopularCardsService } = vi.hoisted(() => {
  const mockTx = {
    card: { delete: vi.fn() },
    userCardCollection: {
      count: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    deckCard: {
      count: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    tournamentDeckCard: {
      count: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };

  return {
    mockTx,
    mockPrisma: {
      card: {
        findUnique: vi.fn(),
      },
      $transaction: vi.fn((cb: any) => cb(mockTx)),
    },
    mockCardCacheService: {
      removeCardFromCache: vi.fn(),
    },
    mockCollectionService: {
      invalidateSpecialCardsCache: vi.fn(),
      invalidateStatsCacheForUsers: vi.fn(),
    },
    mockPopularCardsService: {
      invalidateCache: vi.fn(),
    },
  };
});

vi.mock('../../config/database', () => ({
  prisma: mockPrisma,
}));

vi.mock('../cards/CardCacheService', () => ({
  CardCacheService: mockCardCacheService,
}));

vi.mock('../collection/CollectionService', () => ({
  CollectionService: mockCollectionService,
}));

vi.mock('../cards/PopularCardsService', () => ({
  PopularCardsService: mockPopularCardsService,
}));

import { AdminCardService, CardStillReferencedError } from './AdminCardService';

const CUSTOM_CARD = {
  id: 'custom-card-1',
  setCode: '13',
  globalId: -5,
  isCustom: true,
};

const OFFICIAL_TARGET_CARD = {
  id: 'official-card-1',
  setCode: '13',
  globalId: 3200,
  isCustom: false,
};

describe('AdminCardService.deleteCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.$transaction.mockImplementation((cb: any) => cb(mockTx));
    mockTx.userCardCollection.count.mockResolvedValue(0);
    mockTx.deckCard.count.mockResolvedValue(0);
    mockTx.tournamentDeckCard.count.mockResolvedValue(0);
    mockTx.userCardCollection.findMany.mockResolvedValue([]);
    mockTx.deckCard.findMany.mockResolvedValue([]);
    mockTx.tournamentDeckCard.findMany.mockResolvedValue([]);
  });

  it('throws when the card does not exist', async () => {
    mockPrisma.card.findUnique.mockResolvedValue(null);

    await expect(AdminCardService.deleteCard('missing-card')).rejects.toThrow('Card not found');
    expect(mockPrisma.$transaction).not.toHaveBeenCalled();
  });

  it('throws when the card is not custom', async () => {
    mockPrisma.card.findUnique.mockResolvedValue({ ...CUSTOM_CARD, isCustom: false });

    await expect(AdminCardService.deleteCard(CUSTOM_CARD.id)).rejects.toThrow('Cannot delete imported cards');
    expect(mockPrisma.$transaction).not.toHaveBeenCalled();
  });

  describe('without a replacement card', () => {
    it('deletes the card when it has no references anywhere', async () => {
      mockPrisma.card.findUnique.mockResolvedValue(CUSTOM_CARD);

      const result = await AdminCardService.deleteCard(CUSTOM_CARD.id);

      expect(mockTx.card.delete).toHaveBeenCalledWith({ where: { id: CUSTOM_CARD.id } });
      expect(mockCardCacheService.removeCardFromCache).toHaveBeenCalledWith(
        CUSTOM_CARD.id,
        CUSTOM_CARD.setCode,
        CUSTOM_CARD.globalId
      );
      expect(mockCollectionService.invalidateSpecialCardsCache).toHaveBeenCalled();
      expect(mockPopularCardsService.invalidateCache).not.toHaveBeenCalled();
      expect(result).toEqual({ success: true, migratedTo: null });
    });

    it('blocks deletion and reports collection references', async () => {
      mockPrisma.card.findUnique.mockResolvedValue(CUSTOM_CARD);
      mockTx.userCardCollection.count.mockResolvedValue(3);

      await expect(AdminCardService.deleteCard(CUSTOM_CARD.id)).rejects.toThrow(CardStillReferencedError);
      expect(mockTx.card.delete).not.toHaveBeenCalled();
    });

    it('blocks deletion and reports deck references', async () => {
      mockPrisma.card.findUnique.mockResolvedValue(CUSTOM_CARD);
      mockTx.deckCard.count.mockResolvedValue(2);

      let caught: unknown;
      try {
        await AdminCardService.deleteCard(CUSTOM_CARD.id);
      } catch (err) {
        caught = err;
      }

      expect(caught).toBeInstanceOf(CardStillReferencedError);
      expect((caught as CardStillReferencedError).references).toEqual({
        collections: 0,
        decks: 2,
        tournamentDecks: 0,
      });
      expect(mockTx.card.delete).not.toHaveBeenCalled();
    });

    it('blocks deletion and reports tournament deck references', async () => {
      mockPrisma.card.findUnique.mockResolvedValue(CUSTOM_CARD);
      mockTx.tournamentDeckCard.count.mockResolvedValue(1);

      let caught: unknown;
      try {
        await AdminCardService.deleteCard(CUSTOM_CARD.id);
      } catch (err) {
        caught = err;
      }

      expect(caught).toBeInstanceOf(CardStillReferencedError);
      expect((caught as CardStillReferencedError).references).toEqual({
        collections: 0,
        decks: 0,
        tournamentDecks: 1,
      });
    });
  });

  describe('with a replacement card', () => {
    it('rejects a replacement equal to the card being deleted', async () => {
      mockPrisma.card.findUnique.mockResolvedValue(CUSTOM_CARD);

      await expect(AdminCardService.deleteCard(CUSTOM_CARD.id, CUSTOM_CARD.id)).rejects.toThrow(
        'Replacement card must be different from the card being deleted'
      );
    });

    it('rejects a replacement card that does not exist', async () => {
      mockPrisma.card.findUnique
        .mockResolvedValueOnce(CUSTOM_CARD)
        .mockResolvedValueOnce(null);

      await expect(AdminCardService.deleteCard(CUSTOM_CARD.id, 'missing-target')).rejects.toThrow(
        'Replacement card not found'
      );
    });

    it('rejects a replacement card that is itself custom', async () => {
      mockPrisma.card.findUnique
        .mockResolvedValueOnce(CUSTOM_CARD)
        .mockResolvedValueOnce({ ...OFFICIAL_TARGET_CARD, isCustom: true });

      await expect(AdminCardService.deleteCard(CUSTOM_CARD.id, 'other-custom-card')).rejects.toThrow(
        'Replacement card must be an official (non-custom) card'
      );
    });

    it('merges UserCardCollection quantities when the user already has the target card', async () => {
      mockPrisma.card.findUnique
        .mockResolvedValueOnce(CUSTOM_CARD)
        .mockResolvedValueOnce(OFFICIAL_TARGET_CARD);

      const sourceRow = {
        id: 'col-source',
        userId: 'user-1',
        cardId: CUSTOM_CARD.id,
        quantity: 2,
        foilQuantity: 1,
        wishQuantity: 0,
        wishFoilQuantity: 0,
        tradeQuantity: 1,
        tradeFoilQuantity: 0,
      };
      const targetRow = {
        id: 'col-target',
        userId: 'user-1',
        cardId: OFFICIAL_TARGET_CARD.id,
        quantity: 1,
        foilQuantity: 0,
        wishQuantity: 3,
        wishFoilQuantity: 0,
        tradeQuantity: 0,
        tradeFoilQuantity: 0,
      };
      mockTx.userCardCollection.findMany.mockResolvedValue([sourceRow]);
      mockTx.userCardCollection.findUnique.mockResolvedValue(targetRow);

      await AdminCardService.deleteCard(CUSTOM_CARD.id, OFFICIAL_TARGET_CARD.id);

      expect(mockTx.userCardCollection.update).toHaveBeenCalledWith({
        where: { id: targetRow.id },
        data: {
          quantity: 3,
          foilQuantity: 1,
          wishQuantity: 3,
          wishFoilQuantity: 0,
          tradeQuantity: 1,
          tradeFoilQuantity: 0,
        },
      });
      expect(mockTx.userCardCollection.delete).toHaveBeenCalledWith({ where: { id: sourceRow.id } });
    });

    it('reassigns the UserCardCollection row when the user has no target card row', async () => {
      mockPrisma.card.findUnique
        .mockResolvedValueOnce(CUSTOM_CARD)
        .mockResolvedValueOnce(OFFICIAL_TARGET_CARD);

      const sourceRow = {
        id: 'col-source',
        userId: 'user-2',
        cardId: CUSTOM_CARD.id,
        quantity: 4,
        foilQuantity: 0,
        wishQuantity: 0,
        wishFoilQuantity: 0,
        tradeQuantity: 0,
        tradeFoilQuantity: 0,
      };
      mockTx.userCardCollection.findMany.mockResolvedValue([sourceRow]);
      mockTx.userCardCollection.findUnique.mockResolvedValue(null);

      await AdminCardService.deleteCard(CUSTOM_CARD.id, OFFICIAL_TARGET_CARD.id);

      expect(mockTx.userCardCollection.update).toHaveBeenCalledWith({
        where: { id: sourceRow.id },
        data: { cardId: OFFICIAL_TARGET_CARD.id },
      });
      expect(mockTx.userCardCollection.delete).not.toHaveBeenCalled();
    });

    it('merges DeckCard quantities clamped at 99, keeping the target row position', async () => {
      mockPrisma.card.findUnique
        .mockResolvedValueOnce(CUSTOM_CARD)
        .mockResolvedValueOnce(OFFICIAL_TARGET_CARD);

      const sourceRow = {
        id: 'dc-source',
        deckId: 'deck-1',
        cardId: CUSTOM_CARD.id,
        quantity: 60,
        isSideboard: false,
        position: 3,
      };
      const targetRow = {
        id: 'dc-target',
        deckId: 'deck-1',
        cardId: OFFICIAL_TARGET_CARD.id,
        quantity: 60,
        isSideboard: false,
        position: 1,
      };
      mockTx.deckCard.findMany.mockResolvedValue([sourceRow]);
      mockTx.deckCard.findUnique.mockResolvedValue(targetRow);

      await AdminCardService.deleteCard(CUSTOM_CARD.id, OFFICIAL_TARGET_CARD.id);

      expect(mockTx.deckCard.update).toHaveBeenCalledWith({
        where: { id: targetRow.id },
        data: { quantity: 99 },
      });
      expect(mockTx.deckCard.delete).toHaveBeenCalledWith({ where: { id: sourceRow.id } });
    });

    it('reassigns the DeckCard row (preserving position) when no target row exists in that deck/sideboard slot', async () => {
      mockPrisma.card.findUnique
        .mockResolvedValueOnce(CUSTOM_CARD)
        .mockResolvedValueOnce(OFFICIAL_TARGET_CARD);

      const sourceRow = {
        id: 'dc-source',
        deckId: 'deck-2',
        cardId: CUSTOM_CARD.id,
        quantity: 2,
        isSideboard: true,
        position: null,
      };
      mockTx.deckCard.findMany.mockResolvedValue([sourceRow]);
      mockTx.deckCard.findUnique.mockResolvedValue(null);

      await AdminCardService.deleteCard(CUSTOM_CARD.id, OFFICIAL_TARGET_CARD.id);

      expect(mockTx.deckCard.findUnique).toHaveBeenCalledWith({
        where: {
          deckId_cardId_isSideboard: {
            deckId: sourceRow.deckId,
            cardId: OFFICIAL_TARGET_CARD.id,
            isSideboard: true,
          },
        },
      });
      expect(mockTx.deckCard.update).toHaveBeenCalledWith({
        where: { id: sourceRow.id },
        data: { cardId: OFFICIAL_TARGET_CARD.id },
      });
      expect(mockTx.deckCard.delete).not.toHaveBeenCalled();
    });

    it('merges TournamentDeckCard quantities', async () => {
      mockPrisma.card.findUnique
        .mockResolvedValueOnce(CUSTOM_CARD)
        .mockResolvedValueOnce(OFFICIAL_TARGET_CARD);

      const sourceRow = {
        id: 'tdc-source',
        tournamentDeckId: 'tdeck-1',
        cardId: CUSTOM_CARD.id,
        quantity: 2,
        isSideboard: false,
      };
      const targetRow = {
        id: 'tdc-target',
        tournamentDeckId: 'tdeck-1',
        cardId: OFFICIAL_TARGET_CARD.id,
        quantity: 1,
        isSideboard: false,
      };
      mockTx.tournamentDeckCard.findMany.mockResolvedValue([sourceRow]);
      mockTx.tournamentDeckCard.findUnique.mockResolvedValue(targetRow);

      await AdminCardService.deleteCard(CUSTOM_CARD.id, OFFICIAL_TARGET_CARD.id);

      expect(mockTx.tournamentDeckCard.update).toHaveBeenCalledWith({
        where: { id: targetRow.id },
        data: { quantity: 3 },
      });
      expect(mockTx.tournamentDeckCard.delete).toHaveBeenCalledWith({ where: { id: sourceRow.id } });
    });

    it('invalidates the popular cards cache and per-user stats cache, and returns migratedTo', async () => {
      mockPrisma.card.findUnique
        .mockResolvedValueOnce(CUSTOM_CARD)
        .mockResolvedValueOnce(OFFICIAL_TARGET_CARD);

      const sourceRow = {
        id: 'col-source',
        userId: 'user-3',
        cardId: CUSTOM_CARD.id,
        quantity: 1,
        foilQuantity: 0,
        wishQuantity: 0,
        wishFoilQuantity: 0,
        tradeQuantity: 0,
        tradeFoilQuantity: 0,
      };
      mockTx.userCardCollection.findMany.mockResolvedValue([sourceRow]);
      mockTx.userCardCollection.findUnique.mockResolvedValue(null);

      const result = await AdminCardService.deleteCard(CUSTOM_CARD.id, OFFICIAL_TARGET_CARD.id);

      expect(mockPopularCardsService.invalidateCache).toHaveBeenCalled();
      expect(mockCollectionService.invalidateStatsCacheForUsers).toHaveBeenCalledWith(['user-3']);
      expect(result).toEqual({ success: true, migratedTo: OFFICIAL_TARGET_CARD.id });
    });
  });
});
