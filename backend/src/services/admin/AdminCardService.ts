import { prisma } from '../../config/database';
import { CardCacheService, CachedCard } from '../cards/CardCacheService';
import { CollectionService } from '../collection/CollectionService';
import { PopularCardsService } from '../cards/PopularCardsService';
import { B2StorageService } from '../storage/B2StorageService';
import { CardType, CardRarity, Prisma } from '@prisma/client';

/**
 * Thrown when a custom card cannot be deleted without a replacement because it is
 * still referenced in user collections/wishlists/trades or decks.
 */
export class CardStillReferencedError extends Error {
  constructor(public readonly references: { collections: number; decks: number; tournamentDecks: number }) {
    super('Card is still referenced and cannot be deleted without a replacement card');
    this.name = 'CardStillReferencedError';
  }
}

export interface CardListFilters {
  query?: string;
  setCode?: string;
  colors?: string[];
  rarity?: string;
  type?: string;
  isCustom?: boolean;
  page?: number;
  limit?: number;
}

export interface AdminCard {
  id: string;
  setCode: string;
  number: number;
  name: string;
  fullName: string;
  imageUrl: string;
  thumbnailUrl: string | null;
  colors: string[];
  rarity: string;
  type: string;
  cost: number;
  isCustom: boolean;
}

export interface AdminCardDetail extends CachedCard {
  // CachedCard already has all fields including translations
}

export interface CreateCardTranslation {
  name: string;
  version?: string | null;
  text: string;
  flavorText?: string | null;
  story?: string | null;
  cardIdentifier?: string | null;
  subtypes?: string[];
  keywordAbilities?: string[];
  abilities?: string[];
}

function computeFullName(name: string, version?: string | null): string {
  return version ? `${name} - ${version}` : name;
}

/**
 * Build cardIdentifier for custom cards
 * Format with variant: "{number}/{VARIANT} {LANG} {setCode}" (e.g. "36/P2 EN 1")
 * Format without variant: "{number} {LANG} {setCode}" (e.g. "1 FR 1")
 */
function buildCardIdentifier(number: number, setCode: string, language: string, variant?: string | null): string {
  const lang = language.toUpperCase();
  if (variant) {
    return `${number}/${variant.toUpperCase()} ${lang} ${setCode}`;
  }
  return `${number} ${lang} ${setCode}`;
}

export interface CreateCardData {
  setCode: string;
  number: number;
  variant?: string | null;
  type: CardType;
  cost: number;
  inkwell: boolean;
  colors: string[];
  rarity: CardRarity;
  strength?: number | null;
  willpower?: number | null;
  lore?: number | null;
  moveCost?: number | null;
  coreAllowed?: boolean;
  hasNonFoil?: boolean;
  hasFoil?: boolean;
  cardMarketUrl?: string | null;
  cardMarketProductId?: number | null;
  artists: string[];
  translations: Record<string, CreateCardTranslation>;
}

export class AdminCardService {
  /**
   * Search cards with filters (uses English translations for display)
   */
  static async searchCards(filters: CardListFilters = {}) {
    const { query, setCode, colors, rarity, type, isCustom, page = 1, limit = 20 } = filters;

    // Get all cards from cache
    let cards = await CardCacheService.getAllCards();

    // Apply filters
    cards = cards.filter((card) => {
      // Get English translation for search
      const enTranslation = card.translations['en'];
      if (!enTranslation) return false;

      // Query filter (search in name, fullName)
      if (query) {
        const lowerQuery = query.toLowerCase();
        const matchesName = enTranslation.name.toLowerCase().includes(lowerQuery);
        const matchesFullName = enTranslation.fullName.toLowerCase().includes(lowerQuery);
        if (!matchesName && !matchesFullName) return false;
      }

      // Set filter
      if (setCode && card.setCode !== setCode) return false;

      // Colors filter (must have all specified colors)
      if (colors && colors.length > 0) {
        const hasAllColors = colors.every((color) => card.colors.includes(color));
        if (!hasAllColors) return false;
      }

      // Rarity filter
      if (rarity && card.rarity !== rarity) return false;

      // Type filter
      if (type && card.type !== type) return false;

      // Custom filter
      if (isCustom !== undefined && card.isCustom !== isCustom) return false;

      return true;
    });

    // Sort by setNumber, then by card number
    cards.sort((a, b) => {
      if (a.setNumber !== b.setNumber) return a.setNumber - b.setNumber;
      return a.number - b.number;
    });

    // Pagination
    const total = cards.length;
    const skip = (page - 1) * limit;
    const paginatedCards = cards.slice(skip, skip + limit);

    // Map to AdminCard format (using English translation)
    const adminCards: AdminCard[] = paginatedCards.map((card) => {
      const enTranslation = card.translations['en'];
      return {
        id: card.id,
        setCode: card.setCode,
        number: card.number,
        name: enTranslation?.name || 'Unknown',
        fullName: enTranslation?.fullName || 'Unknown',
        imageUrl: enTranslation?.imageUrl || card.imageUrl,
        thumbnailUrl: enTranslation?.thumbnailUrl || null,
        colors: card.colors,
        rarity: card.rarity,
        type: card.type,
        cost: card.cost,
        isCustom: card.isCustom,
      };
    });

    return {
      cards: adminCards,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get card by ID with all translations
   */
  static async getCardById(cardId: string): Promise<AdminCardDetail | null> {
    const card = await CardCacheService.getCardById(cardId);
    if (!card) {
      throw new Error('Card not found');
    }
    return card;
  }

  /**
   * Create a custom card with translations
   */
  static async createCard(data: CreateCardData) {
    // Generate negative globalId for custom cards
    const minGlobalId = await prisma.card.aggregate({
      _min: { globalId: true },
    });
    const newGlobalId = Math.min((minGlobalId._min.globalId ?? 0) - 1, -1);

    // Create the card
    const card = await prisma.card.create({
      data: {
        globalId: newGlobalId,
        setCode: data.setCode,
        number: data.number,
        variant: data.variant || null,
        type: data.type,
        cost: data.cost,
        inkwell: data.inkwell,
        colors: data.colors,
        rarity: data.rarity,
        strength: data.strength ?? null,
        willpower: data.willpower ?? null,
        lore: data.lore ?? null,
        moveCost: data.moveCost ?? null,
        artists: data.artists,
        coreAllowed: data.coreAllowed ?? true,
        hasNonFoil: data.hasNonFoil ?? true,
        hasFoil: data.hasFoil ?? false,
        cardMarketUrl: data.cardMarketUrl ?? null,
        cardMarketProductId: data.cardMarketProductId ?? null,
        imageUrl: '', // Will be set by image upload
        isCustom: true,
      },
      include: {
        translations: true,
        set: { select: { number: true, type: true } },
      },
    });

    // Create translations
    for (const [language, translation] of Object.entries(data.translations)) {
      await prisma.cardTranslation.create({
        data: {
          cardId: card.id,
          language,
          name: translation.name,
          version: translation.version || null,
          fullName: computeFullName(translation.name, translation.version),
          text: translation.text,
          flavorText: translation.flavorText || null,
          imageUrl: '', // Will be set by image upload
          story: translation.story || null,
          cardIdentifier: translation.cardIdentifier != null ? translation.cardIdentifier : buildCardIdentifier(data.number, data.setCode, language, data.variant),
          subtypes: translation.subtypes || [],
          keywordAbilities: translation.keywordAbilities || [],
          abilities: translation.abilities || [],
        },
      });
    }

    // Refresh cache
    await CardCacheService.refreshCardInCache(card.id);
    await CollectionService.invalidateSpecialCardsCache();

    return card;
  }

  /**
   * Update a custom card
   */
  static async updateCard(cardId: string, data: CreateCardData) {
    // Verify card exists and is custom
    const existing = await prisma.card.findUnique({ where: { id: cardId } });
    if (!existing) throw new Error('Card not found');
    if (!existing.isCustom) throw new Error('Cannot edit imported cards');

    // Update card fields
    const card = await prisma.card.update({
      where: { id: cardId },
      data: {
        setCode: data.setCode,
        number: data.number,
        variant: data.variant || null,
        type: data.type,
        cost: data.cost,
        inkwell: data.inkwell,
        colors: data.colors,
        rarity: data.rarity,
        strength: data.strength ?? null,
        willpower: data.willpower ?? null,
        lore: data.lore ?? null,
        moveCost: data.moveCost ?? null,
        coreAllowed: data.coreAllowed ?? true,
        hasNonFoil: data.hasNonFoil ?? true,
        hasFoil: data.hasFoil ?? false,
        cardMarketUrl: data.cardMarketUrl ?? null,
        cardMarketProductId: data.cardMarketProductId ?? null,
        artists: data.artists,
      },
      include: {
        translations: true,
        set: { select: { number: true, type: true } },
      },
    });

    // Upsert translations
    for (const [language, translation] of Object.entries(data.translations)) {
      await prisma.cardTranslation.upsert({
        where: {
          cardId_language: { cardId, language },
        },
        update: {
          name: translation.name,
          version: translation.version || null,
          fullName: computeFullName(translation.name, translation.version),
          text: translation.text,
          flavorText: translation.flavorText || null,
          story: translation.story || null,
          cardIdentifier: translation.cardIdentifier != null ? translation.cardIdentifier : buildCardIdentifier(data.number, data.setCode, language, data.variant),
          subtypes: translation.subtypes || [],
          keywordAbilities: translation.keywordAbilities || [],
          abilities: translation.abilities || [],
        },
        create: {
          cardId,
          language,
          name: translation.name,
          version: translation.version || null,
          fullName: computeFullName(translation.name, translation.version),
          text: translation.text,
          flavorText: translation.flavorText || null,
          imageUrl: '',
          story: translation.story || null,
          cardIdentifier: translation.cardIdentifier != null ? translation.cardIdentifier : buildCardIdentifier(data.number, data.setCode, language, data.variant),
          subtypes: translation.subtypes || [],
          keywordAbilities: translation.keywordAbilities || [],
          abilities: translation.abilities || [],
        },
      });
    }

    // Delete translations not in the update data
    const existingTranslations = await prisma.cardTranslation.findMany({
      where: { cardId },
      select: { language: true },
    });
    const translationLanguages = Object.keys(data.translations);
    const languagesToDelete = existingTranslations
      .map(t => t.language)
      .filter(lang => !translationLanguages.includes(lang));
    if (languagesToDelete.length > 0) {
      await prisma.cardTranslation.deleteMany({
        where: { cardId, language: { in: languagesToDelete } },
      });
    }

    // Refresh cache
    await CardCacheService.refreshCardInCache(card.id);
    await CollectionService.invalidateSpecialCardsCache();

    return card;
  }

  /**
   * Upload an image for a custom card
   */
  static async uploadCardImage(cardId: string, language: string, buffer: Buffer) {
    const card = await prisma.card.findUnique({
      where: { id: cardId },
      include: { translations: true },
    });
    if (!card) throw new Error('Card not found');
    if (!card.isCustom) throw new Error('Cannot upload images for imported cards');

    const b2Storage = new B2StorageService();
    const imageUrl = await b2Storage.uploadFromBuffer(
      buffer,
      language,
      card.setCode,
      card.number,
      card.variant
    );

    // Update translation imageUrl
    await prisma.cardTranslation.updateMany({
      where: { cardId, language },
      data: { imageUrl },
    });

    // If English, also update main Card imageUrl
    if (language === 'en') {
      await prisma.card.update({
        where: { id: cardId },
        data: { imageUrl },
      });
    }

    // Refresh cache
    await CardCacheService.refreshCardInCache(cardId);

    return imageUrl;
  }

  /**
   * Delete a custom card.
   *
   * If `targetCardId` (an official, non-custom card) is provided, all user
   * collection/wishlist/trade entries and deck references pointing at the custom
   * card are migrated to the target card first. Without a target, deletion is
   * blocked (CardStillReferencedError) if the card is still referenced anywhere,
   * since UserCardCollection cascades on delete (silent data loss) while
   * DeckCard/TournamentDeckCard restrict it (raw FK violation) - neither is
   * an acceptable outcome for an admin action.
   */
  static async deleteCard(cardId: string, targetCardId?: string) {
    const card = await prisma.card.findUnique({ where: { id: cardId } });
    if (!card) throw new Error('Card not found');
    if (!card.isCustom) throw new Error('Cannot delete imported cards');

    let targetCard = null;
    if (targetCardId) {
      if (targetCardId === cardId) {
        throw new Error('Replacement card must be different from the card being deleted');
      }
      targetCard = await prisma.card.findUnique({ where: { id: targetCardId } });
      if (!targetCard) throw new Error('Replacement card not found');
      if (targetCard.isCustom) throw new Error('Replacement card must be an official (non-custom) card');
    }

    const affectedUserIds = new Set<string>();

    await prisma.$transaction(async (tx) => {
      if (targetCard) {
        await AdminCardService.migrateUserCardCollections(tx, cardId, targetCard.id, affectedUserIds);
        await AdminCardService.migrateDeckCards(tx, cardId, targetCard.id);
        await AdminCardService.migrateTournamentDeckCards(tx, cardId, targetCard.id);
      } else {
        // Re-check inside the transaction to close the race window between the
        // initial lookup above and the delete below.
        const [collections, decks, tournamentDecks] = await Promise.all([
          tx.userCardCollection.count({ where: { cardId } }),
          tx.deckCard.count({ where: { cardId } }),
          tx.tournamentDeckCard.count({ where: { cardId } }),
        ]);
        if (collections > 0 || decks > 0 || tournamentDecks > 0) {
          throw new CardStillReferencedError({ collections, decks, tournamentDecks });
        }
      }

      // Delete card (translations/prices/cardmarket-url-changes cascade via Prisma)
      await tx.card.delete({ where: { id: cardId } });
    }, { timeout: 20000, maxWait: 5000 });

    // Remove from cache
    await CardCacheService.removeCardFromCache(cardId, card.setCode, card.globalId);
    await CollectionService.invalidateSpecialCardsCache();
    if (targetCard) {
      await PopularCardsService.invalidateCache();
      if (affectedUserIds.size > 0) {
        await CollectionService.invalidateStatsCacheForUsers([...affectedUserIds]);
      }
    }

    return { success: true, migratedTo: targetCard ? targetCard.id : null };
  }

  /**
   * Migrate UserCardCollection rows (collection + wishlist + trade quantities) from
   * the source card to the target card, summing quantities where the user already
   * has a row for the target card.
   */
  private static async migrateUserCardCollections(
    tx: Prisma.TransactionClient,
    sourceCardId: string,
    targetCardId: string,
    affectedUserIds: Set<string>
  ): Promise<void> {
    const sourceRows = await tx.userCardCollection.findMany({ where: { cardId: sourceCardId } });

    for (const row of sourceRows) {
      affectedUserIds.add(row.userId);
      const targetRow = await tx.userCardCollection.findUnique({
        where: { userId_cardId: { userId: row.userId, cardId: targetCardId } },
      });

      if (targetRow) {
        await tx.userCardCollection.update({
          where: { id: targetRow.id },
          data: {
            quantity: targetRow.quantity + row.quantity,
            foilQuantity: targetRow.foilQuantity + row.foilQuantity,
            wishQuantity: targetRow.wishQuantity + row.wishQuantity,
            wishFoilQuantity: targetRow.wishFoilQuantity + row.wishFoilQuantity,
            tradeQuantity: targetRow.tradeQuantity + row.tradeQuantity,
            tradeFoilQuantity: targetRow.tradeFoilQuantity + row.tradeFoilQuantity,
          },
        });
        await tx.userCardCollection.delete({ where: { id: row.id } });
      } else {
        await tx.userCardCollection.update({
          where: { id: row.id },
          data: { cardId: targetCardId },
        });
      }
    }
  }

  /**
   * Migrate DeckCard rows from the source card to the target card, merging main-deck
   * and sideboard slots independently and summing quantity (clamped to the 99 max
   * allowed by the deck routes, e.g. for Dalmatian Puppy-style unlimited cards).
   */
  private static async migrateDeckCards(
    tx: Prisma.TransactionClient,
    sourceCardId: string,
    targetCardId: string
  ): Promise<void> {
    const sourceRows = await tx.deckCard.findMany({ where: { cardId: sourceCardId } });

    for (const row of sourceRows) {
      const targetRow = await tx.deckCard.findUnique({
        where: {
          deckId_cardId_isSideboard: {
            deckId: row.deckId,
            cardId: targetCardId,
            isSideboard: row.isSideboard,
          },
        },
      });

      if (targetRow) {
        await tx.deckCard.update({
          where: { id: targetRow.id },
          data: { quantity: Math.min(99, targetRow.quantity + row.quantity) },
        });
        await tx.deckCard.delete({ where: { id: row.id } });
      } else {
        await tx.deckCard.update({
          where: { id: row.id },
          data: { cardId: targetCardId },
        });
      }
    }
  }

  /**
   * Migrate TournamentDeckCard rows from the source card to the target card, same
   * merge logic as DeckCard (no `position` field on this model).
   */
  private static async migrateTournamentDeckCards(
    tx: Prisma.TransactionClient,
    sourceCardId: string,
    targetCardId: string
  ): Promise<void> {
    const sourceRows = await tx.tournamentDeckCard.findMany({ where: { cardId: sourceCardId } });

    for (const row of sourceRows) {
      const targetRow = await tx.tournamentDeckCard.findUnique({
        where: {
          tournamentDeckId_cardId_isSideboard: {
            tournamentDeckId: row.tournamentDeckId,
            cardId: targetCardId,
            isSideboard: row.isSideboard,
          },
        },
      });

      if (targetRow) {
        await tx.tournamentDeckCard.update({
          where: { id: targetRow.id },
          data: { quantity: Math.min(99, targetRow.quantity + row.quantity) },
        });
        await tx.tournamentDeckCard.delete({ where: { id: row.id } });
      } else {
        await tx.tournamentDeckCard.update({
          where: { id: row.id },
          data: { cardId: targetCardId },
        });
      }
    }
  }

  /**
   * Get all unique artist names from card cache (sorted)
   */
  static async getUniqueArtists(): Promise<string[]> {
    const cards = await CardCacheService.getAllCards();
    const artistSet = new Set<string>();
    for (const card of cards) {
      for (const artist of card.artists) {
        if (artist) artistSet.add(artist);
      }
    }
    return [...artistSet].sort((a, b) => a.localeCompare(b));
  }

  /**
   * Get all unique story/license names from card cache for a language (sorted)
   */
  static async getUniqueStories(language: string = 'en'): Promise<string[]> {
    const cards = await CardCacheService.getAllCards();
    const storySet = new Set<string>();
    for (const card of cards) {
      const translation = card.translations[language] || card.translations['en'];
      if (translation?.story) {
        storySet.add(translation.story);
      }
    }
    return [...storySet].sort((a, b) => a.localeCompare(b));
  }
}
