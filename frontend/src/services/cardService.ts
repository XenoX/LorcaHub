import { api } from './api';
import type { Card, CardFilters, CardSearchResponse, PopularCardFilters, PopularCardsResponse, PopularCardsWithCollectionResponse } from '../types/card.types';

export const cardService = {
  /**
   * Search cards with filters
   */
  async searchCards(filters: CardFilters): Promise<CardSearchResponse> {
    const params = new URLSearchParams();

    // Recherche texte
    if (filters.query) {
      params.append('query', filters.query);
    }

    if (filters.keyword) {
      params.append('keyword', filters.keyword);
    }

    if (filters.language) {
      params.append('language', filters.language);
    }

    // Filtres simples
    if (filters.colors && filters.colors.length > 0) {
      // Pour chaque couleur, on fait une requête séparée ou on utilise une logique OR côté backend
      // Pour simplifier, on envoie toutes les couleurs et le backend devra gérer la logique OR
      filters.colors.forEach((color) => params.append('color', color));
    }

    if (filters.bicolorOnly) {
      params.append('bicolorOnly', 'true');
    }

    if (filters.rarities && filters.rarities.length > 0) {
      filters.rarities.forEach((rarity) => params.append('rarity', rarity));
    }

    if (filters.costs && filters.costs.length > 0) {
      filters.costs.forEach((cost) => params.append('cost', cost.toString()));
    }

    if (filters.inkwell !== undefined) {
      params.append('inkwell', filters.inkwell.toString());
    }

    if (filters.setCodes && filters.setCodes.length > 0) {
      filters.setCodes.forEach((setCode) => params.append('setCode', setCode));
    }

    if (filters.setType && filters.setType.length > 0) {
      filters.setType.forEach((setType) => params.append('setType', setType));
    }

    if (filters.types && filters.types.length > 0) {
      filters.types.forEach((type) => params.append('type', type));
    }

    if (filters.format) {
      params.append('format', filters.format);
    }

    if (filters.subtypes && filters.subtypes.length > 0) {
      filters.subtypes.forEach((subtype) => params.append('subtype', subtype));
    }

    if (filters.licenses && filters.licenses.length > 0) {
      filters.licenses.forEach((license) => params.append('license', license));
    }

    if (filters.includeSongs) {
      params.append('includeSongs', 'true');
    }

    // Filtres numériques
    if (filters.strength) {
      params.append('strengthOperator', filters.strength.operator);
      params.append('strengthValue', filters.strength.value.toString());
    }

    if (filters.willpower) {
      params.append('willpowerOperator', filters.willpower.operator);
      params.append('willpowerValue', filters.willpower.value.toString());
    }

    if (filters.lore) {
      params.append('loreOperator', filters.lore.operator);
      params.append('loreValue', filters.lore.value.toString());
    }

    // Pagination
    if (filters.limit) {
      params.append('limit', filters.limit.toString());
    }

    if (filters.offset) {
      params.append('offset', filters.offset.toString());
    }

    // Tri
    if (filters.sortOrder) {
      params.append('sortOrder', filters.sortOrder);
    }

    if (filters.sortBy) {
      params.append('sortBy', filters.sortBy);
    }

    // Search mode
    if (filters.searchMode) {
      params.append('searchMode', filters.searchMode);
    }

    // Deduplication
    if (filters.deduplicate) {
      params.append('deduplicate', 'true');
    }

    // Minimal response (only id, colors, imageUrl, fullName)
    if (filters.minimal) {
      params.append('minimal', 'true');
    }

    // Show only cards the user owns (requires authentication)
    if (filters.showOnlyOwned) {
      params.append('showOnlyOwned', 'true');
    }

    const response = await api.get<CardSearchResponse>('/cards/search', { params });
    return response.data;
  },

  /**
   * Get all cards (without filters)
   */
  async getAllCards(language = 'en'): Promise<Card[]> {
    const response = await api.get<Card[]>('/cards', {
      params: { language },
    });
    return response.data;
  },

  /**
   * Get card by ID
   * If no language provided, returns all translations and availableLanguages
   */
  async getCardById(id: string, language?: string): Promise<Card & { availableLanguages?: string[] }> {
    const response = await api.get<Card & { availableLanguages?: string[] }>(`/cards/${id}`, {
      params: language ? { language } : undefined,
    });
    return response.data;
  },

  /**
   * Get all reprints of a card (cards with the same fullName)
   */
  async getCardReprints(cardId: string, language = 'en'): Promise<Array<{
    id: string;
    setCode: string;
    number: number;
    variant: string | null;
    hasNonFoil: boolean;
    hasFoil: boolean;
    imageUrl: string;
    fullName: string;
  }>> {
    const response = await api.get<Array<{
      id: string;
      setCode: string;
      number: number;
      variant: string | null;
      hasNonFoil: boolean;
      hasFoil: boolean;
      imageUrl: string;
      fullName: string;
    }>>(`/cards/${cardId}/reprints`, {
      params: { language },
    });
    return response.data;
  },

  /**
   * Autocomplete search for cards, abilities, subtypes, and licenses
   */
  async autocomplete(query: string, language = 'en'): Promise<{ cards: string[]; abilities: string[]; subtypes: string[]; licenses: string[] }> {
    const response = await api.get<{ cards: string[]; abilities: string[]; subtypes: string[]; licenses: string[] }>('/cards/autocomplete', {
      params: { query, language },
    });
    return response.data;
  },

  /**
   * Get card popularity (how many decks contain this card)
   */
  async getCardPopularity(cardId: string): Promise<{ deckCount: number; totalDecks: number; percentage: number; format: 'CORE' | 'INFINITY' }> {
    const response = await api.get<{ deckCount: number; totalDecks: number; percentage: number; format: 'CORE' | 'INFINITY' }>(`/cards/${cardId}/popularity`);
    return response.data;
  },

  /**
   * Get total card count in the database
   */
  async getTotalCardCount(): Promise<number> {
    const response = await api.get<{ count: number }>('/cards/count');
    return response.data.count;
  },

  /**
   * Get multiple cards by IDs in a single request
   * Used for bulk card fetching (e.g., decklist display)
   */
  async getCardsByIds(ids: string[], language = 'en'): Promise<Card[]> {
    const response = await api.post<Card[]>('/cards/batch', { ids, language });
    return response.data;
  },

  /**
   * Batch search cards by full name
   * Used for deck import to search multiple cards in a single request
   */
  async searchCardsByFullName(
    cards: Array<{ fullName: string; quantity: number }>,
    language = 'en'
  ): Promise<{
    results: Array<{
      fullName: string;
      quantity: number;
      card: Card | null;
      found: boolean;
    }>;
  }> {
    const response = await api.post<{
      results: Array<{
        fullName: string;
        quantity: number;
        card: Card | null;
        found: boolean;
      }>;
    }>('/cards/search/batch', { cards, language });
    return response.data;
  },

  /**
   * Batch search cards by setCode and number
   * Used for deck import from external sites using the setCode-number format
   */
  async searchCardsBySetCodeAndNumber(
    cards: Array<{ setCode: string; number: number; quantity: number }>,
    language = 'en'
  ): Promise<{
    results: Array<{
      setCode: string;
      number: number;
      quantity: number;
      card: Card | null;
      found: boolean;
    }>;
  }> {
    const response = await api.post<{
      results: Array<{
        setCode: string;
        number: number;
        quantity: number;
        card: Card | null;
        found: boolean;
      }>;
    }>('/cards/search/batch-by-id', { cards, language });
    return response.data;
  },

  /**
   * Get popular cards with optional filters
   */
  async getPopularCards(filters: PopularCardFilters): Promise<PopularCardsResponse> {
    const params = new URLSearchParams();

    if (filters.format) {
      params.append('format', filters.format);
    }

    if (filters.colors && filters.colors.length > 0) {
      params.append('colors', filters.colors.join(','));
    }

    if (filters.rarities && filters.rarities.length > 0) {
      params.append('rarities', filters.rarities.join(','));
    }

    if (filters.limit) {
      params.append('limit', filters.limit.toString());
    }

    if (filters.offset) {
      params.append('offset', filters.offset.toString());
    }

    if (filters.language) {
      params.append('language', filters.language);
    }

    const response = await api.get<PopularCardsResponse>('/popular-cards', { params });
    return response.data;
  },

  /**
   * Get popular cards with user's collection information
   * Requires authentication
   */
  async getPopularCardsWithCollection(filters: PopularCardFilters): Promise<PopularCardsWithCollectionResponse> {
    const params = new URLSearchParams();

    if (filters.format) {
      params.append('format', filters.format);
    }

    if (filters.colors && filters.colors.length > 0) {
      params.append('colors', filters.colors.join(','));
    }

    if (filters.rarities && filters.rarities.length > 0) {
      params.append('rarities', filters.rarities.join(','));
    }

    if (filters.limit) {
      params.append('limit', filters.limit.toString());
    }

    if (filters.offset) {
      params.append('offset', filters.offset.toString());
    }

    if (filters.language) {
      params.append('language', filters.language);
    }

    const response = await api.get<PopularCardsWithCollectionResponse>('/popular-cards/with-collection', { params });
    return response.data;
  },

  /**
   * Update CardMarket URL for a card (community feature)
   */
  async updateCardMarketUrl(cardId: string, cardMarketUrl: string | null): Promise<{ id: string; cardMarketUrl: string | null; cardMarketProductId: number | null }> {
    const response = await api.patch<{ id: string; cardMarketUrl: string | null; cardMarketProductId: number | null }>(
      `/cards/${cardId}/cardmarket-url`,
      { cardMarketUrl }
    );
    return response.data;
  },

  /**
   * Get all individually banned cards
   */
  async getBannedCards(language = 'en'): Promise<Array<{
    id: string;
    number: number;
    setCode: string;
    rarity: string;
    imageUrl: string;
    coreAllowed: boolean;
    coreBannedSince: string | null;
    infinityAllowed: boolean;
    infinityBannedSince: string | null;
    name: string;
    version: string | null;
    fullName: string;
  }>> {
    const response = await api.get('/cards/banned', {
      params: { language },
    });
    return response.data;
  },

  /**
   * Get alter-compatible cards (CHARACTER cards with the same base name)
   * Only applicable for cards with Alter keyword ability
   */
  async getAlterTargets(
    cardId: string,
    language = 'en'
  ): Promise<{
    coreCards: Array<{ id: string; setCode: string; number: number; variant: string | null }>;
    otherCards: Array<{ id: string; setCode: string; number: number; variant: string | null }>;
  }> {
    const response = await api.get<{
      coreCards: Array<{ id: string; setCode: string; number: number; variant: string | null }>;
      otherCards: Array<{ id: string; setCode: string; number: number; variant: string | null }>;
    }>(`/cards/${cardId}/alter-targets`, {
      params: { language },
    });
    return response.data;
  },
};
