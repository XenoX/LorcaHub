import { CardCacheService, CachedCard } from '../cards/CardCacheService';

export interface CardListFilters {
  query?: string;
  setCode?: string;
  colors?: string[];
  rarity?: string;
  type?: string;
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
}

export interface AdminCardDetail extends CachedCard {
  // CachedCard already has all fields including translations
}

export class AdminCardService {
  /**
   * Search cards with filters (uses English translations for display)
   */
  static async searchCards(filters: CardListFilters = {}) {
    const { query, setCode, colors, rarity, type, page = 1, limit = 20 } = filters;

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
}
