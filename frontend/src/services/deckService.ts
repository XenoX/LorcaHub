import { api } from './api';
import type {
  DeckWithCards,
  DeckSummary,
  CreateDeckRequest,
  UpdateDeckRequest,
  AddCardToDeckRequest,
  DeckValidationResult,
  DeckListFormat,
  DeckKind,
  DeckCollectionStats,
  TeamDecksResponse,
  TeamDecksSummaryResponse,
} from '../types/deck.types';

export interface DecksResponse {
  decks: DeckWithCards[];
  total: number;
  hasMore: boolean;
}

export interface DecksSummaryResponse {
  decks: DeckSummary[];
  total: number;
  hasMore: boolean;
}

export interface CardSearchFilter {
  type: 'name' | 'ability' | 'subtype' | 'license' | 'text' | 'color' | 'bicolor' | 'rarity' | 'cost' | 'inkwell' | 'cardType' | 'format' | 'chapter' | 'strength' | 'willpower' | 'lore';
  value: string;
  displayLabel: string;
}

export interface GetDecksParams {
  format?: DeckListFormat;
  colors?: string[];
  archetypes?: string[];
  showOnlyLiked?: boolean;
  showOnlyOfficial?: boolean;
  offset?: number;
  limit?: number;
  sortBy?: 'createdAt' | 'updatedAt' | 'likes';
  sortOrder?: 'asc' | 'desc';
  cardSearch?: CardSearchFilter[];
  language?: string;
  /** Folder id, or 'none' (my decks only) for decks in no folder */
  folderId?: string;
  /** Only decks or only lists (undefined = both) */
  kind?: DeckKind;
}

export interface DeckWithCardEntry {
  cardId: string;
  isSideboard: boolean;
  quantity: number;
}

export interface DeckWithCardSummary {
  id: string;
  name: string;
  colors: string[];
  kind?: DeckKind;
  format: string;
  // Total copies (main deck + sideboard, all printings)
  quantity: number;
  // Breakdown per printing and location
  entries?: DeckWithCardEntry[];
}

export interface MyDecksWithCardResponse {
  decks: DeckWithCardSummary[];
}

export const deckService = {
  /**
   * Get all decks for the authenticated user (returns lightweight DeckSummary)
   */
  async getAllDecks(params: GetDecksParams): Promise<DecksSummaryResponse> {
    const { cardSearch, ...restParams } = params;
    const apiParams = {
      ...restParams,
      cardSearch: cardSearch && cardSearch.length > 0 ? JSON.stringify(cardSearch) : undefined,
    };
    const response = await api.get<DecksSummaryResponse>('/decks', { params: apiParams });
    return response.data;
  },

  /**
   * Get all public decks (returns lightweight DeckSummary)
   */
  async getPublicDecks(params: GetDecksParams): Promise<DecksSummaryResponse> {
    const { cardSearch, ...restParams } = params;
    const apiParams = {
      ...restParams,
      cardSearch: cardSearch && cardSearch.length > 0 ? JSON.stringify(cardSearch) : undefined,
    };
    const response = await api.get<DecksSummaryResponse>('/decks/public', { params: apiParams });
    return response.data;
  },

  /**
   * Get public decks created by a specific user
   */
  async getUserPublicDecks(userId: string, params?: GetDecksParams): Promise<DecksResponse> {
    if (!params) {
      const response = await api.get<DecksResponse>(`/decks/user/${userId}/public`);
      return response.data;
    }
    const { cardSearch, ...restParams } = params;
    const apiParams = {
      ...restParams,
      cardSearch: cardSearch && cardSearch.length > 0 ? JSON.stringify(cardSearch) : undefined,
    };
    const response = await api.get<DecksResponse>(`/decks/user/${userId}/public`, { params: apiParams });
    return response.data;
  },

  /**
   * Get public decks liked by a specific user
   */
  async getUserLikedDecks(userId: string, params?: { format?: DeckListFormat; offset?: number; limit?: number; kind?: DeckKind }): Promise<DecksResponse> {
    const response = await api.get<DecksResponse>(`/decks/user/${userId}/likes`, { params });
    return response.data;
  },

  /**
   * Get a specific deck by ID with all its cards
   */
  async getDeckById(deckId: string, language = 'en'): Promise<DeckWithCards> {
    const response = await api.get<DeckWithCards>(`/decks/${deckId}`, {
      params: { language },
    });
    return response.data;
  },

  /**
   * Create a new deck
   */
  async createDeck(data: CreateDeckRequest): Promise<DeckWithCards> {
    const response = await api.post<DeckWithCards>('/decks', data);
    return response.data;
  },

  /**
   * Set the card highlighted in deck lists (null = automatic choice)
   */
  async setCoconut(deckId: string, coconutKey: string | null): Promise<{ coconutKey: string | null }> {
    const response = await api.put<{ coconutKey: string | null }>(`/decks/${deckId}/coconut`, { coconutKey });
    return response.data;
  },

  async setKeyCard(deckId: string, cardId: string | null): Promise<{ keyCardId: string | null }> {
    const response = await api.put<{ keyCardId: string | null }>(`/decks/${deckId}/key-card`, { cardId });
    return response.data;
  },

  /**
   * Update deck metadata (name, etc.)
   */
  async updateDeck(deckId: string, data: UpdateDeckRequest): Promise<DeckWithCards> {
    const response = await api.patch<DeckWithCards>(`/decks/${deckId}`, data);
    return response.data;
  },

  /**
   * Delete a deck
   */
  async deleteDeck(deckId: string): Promise<void> {
    await api.delete(`/decks/${deckId}`);
  },

  /**
   * Delete all decks for the current user
   */
  async deleteAllMyDecks(): Promise<void> {
    await api.delete('/decks');
  },

  /**
   * Add a card to a deck
   */
  async addCardToDeck(deckId: string, data: AddCardToDeckRequest): Promise<DeckWithCards> {
    const response = await api.post<DeckWithCards>(`/decks/${deckId}/cards`, data);
    return response.data;
  },

  /**
   * Batch add cards to a deck
   * Used for deck import to add multiple cards in a single request
   * Handles batches larger than 100 cards by splitting into multiple requests
   */
  async addCardsToDeckBatch(
    deckId: string,
    cards: Array<{ cardId: string; quantity: number; isSideboard?: boolean }>
  ): Promise<DeckWithCards> {
    const BATCH_SIZE = 100;

    // If cards fit in one batch, make a single request
    if (cards.length <= BATCH_SIZE) {
      const response = await api.post<DeckWithCards>(`/decks/${deckId}/cards/batch`, { cards });
      return response.data;
    }

    // Split into multiple batches
    for (let i = 0; i < cards.length; i += BATCH_SIZE) {
      const batch = cards.slice(i, i + BATCH_SIZE);
      await api.post<DeckWithCards>(`/decks/${deckId}/cards/batch`, { cards: batch });
    }

    // Return the final deck state
    return this.getDeckById(deckId);
  },

  /**
   * Remove a card from a deck
   */
  async removeCardFromDeck(
    deckId: string,
    cardId: string,
    quantity?: number,
    isSideboard?: boolean
  ): Promise<DeckWithCards> {
    const params: any = {};
    if (quantity) params.quantity = quantity.toString();
    if (isSideboard !== undefined) params.isSideboard = isSideboard.toString();
    const response = await api.delete<DeckWithCards>(`/decks/${deckId}/cards/${cardId}`, {
      params,
    });
    return response.data;
  },

  /**
   * Move a card from main deck to sideboard
   */
  async moveCardToSideboard(
    deckId: string,
    cardId: string,
    quantity: number = 1
  ): Promise<DeckWithCards> {
    const response = await api.post<DeckWithCards>(
      `/decks/${deckId}/cards/${cardId}/move-to-sideboard`,
      { quantity }
    );
    return response.data;
  },

  /**
   * Move a card from sideboard to main deck
   */
  async moveCardToDeck(
    deckId: string,
    cardId: string,
    quantity: number = 1
  ): Promise<DeckWithCards> {
    const response = await api.post<DeckWithCards>(
      `/decks/${deckId}/cards/${cardId}/move-to-deck`,
      { quantity }
    );
    return response.data;
  },

  /**
   * Validate a deck according to format rules
   */
  async validateDeck(deckId: string): Promise<DeckValidationResult> {
    const response = await api.get<DeckValidationResult>(`/decks/${deckId}/validate`);
    return response.data;
  },

  /**
   * Duplicate a deck
   */
  async duplicateDeck(deckId: string): Promise<DeckWithCards> {
    const response = await api.post<DeckWithCards>(`/decks/${deckId}/duplicate`);
    return response.data;
  },

  /**
   * Toggle like on a deck (like if not liked, unlike if already liked)
   */
  async toggleLike(deckId: string): Promise<{ liked: boolean }> {
    const response = await api.post<{ liked: boolean }>(`/decks/${deckId}/like`);
    return response.data;
  },

  /**
   * Get the number of likes for a deck
   */
  async getLikesCount(deckId: string): Promise<number> {
    const response = await api.get<{ count: number }>(`/decks/${deckId}/likes/count`);
    return response.data.count;
  },

  /**
   * Get collection stats for a specific deck
   * Shows how many cards the user owns vs how many the deck requires
   */
  async getDeckCollectionStats(deckId: string): Promise<DeckCollectionStats> {
    const response = await api.get<DeckCollectionStats>(`/decks/${deckId}/collection-stats`);
    return response.data;
  },

  /**
   * Get a tournament deck snapshot by ID (for judges/admins)
   */
  async getTournamentDeck(tournamentDeckId: string, language?: string): Promise<DeckWithCards> {
    const response = await api.get<DeckWithCards>(`/decks/tournament/${tournamentDeckId}`, {
      params: { language },
    });
    return response.data;
  },

  /**
   * Get all decks shared within a team (paginated)
   */
  async getTeamDecks(
    teamId: string,
    params: {
      page?: number;
      limit?: number;
      search?: string;
      colors?: string[];
      folderId?: string;
      kind?: DeckKind;
    } = {}
  ): Promise<TeamDecksResponse> {
    const { page = 1, limit = 12, search, colors, folderId, kind } = params;
    const response = await api.get<TeamDecksResponse>(`/teams/${teamId}/decks`, {
      params: {
        page,
        limit,
        search: search || undefined,
        colors: colors?.length ? colors.join(',') : undefined,
        folderId: folderId || undefined,
        kind: kind || undefined,
      },
    });
    return response.data;
  },

  /**
   * Get ALL decks shared within a team (no pagination - for DecksPage aggregation)
   * @deprecated Use getTeamDecksForUser instead
   */
  async getAllTeamDecks(teamId: string): Promise<DeckWithCards[]> {
    // Request with high limit to get all decks
    const response = await api.get<TeamDecksResponse>(`/teams/${teamId}/decks`, {
      params: { limit: 1000 },
    });
    // Map DeckSummary to DeckWithCards-compatible format
    return response.data.decks.map(deck => ({
      ...deck,
      userId: deck.user.id,
      description: null,
      archetypes: [],
      isValid: deck.isValidInfinity,
      sharedWithTeam: true,
      createdAt: deck.updatedAt,
      deckCards: [],
    })) as DeckWithCards[];
  },

  /**
   * Get all decks shared with any team the user is a member of (with pagination for infinite scroll)
   */
  async getTeamDecksForUser(params: GetDecksParams = {}): Promise<TeamDecksSummaryResponse> {
    const { cardSearch, ...restParams } = params;
    const apiParams = {
      ...restParams,
      cardSearch: cardSearch && cardSearch.length > 0 ? JSON.stringify(cardSearch) : undefined,
    };
    const response = await api.get<TeamDecksSummaryResponse>('/decks/team-decks', { params: apiParams });
    return response.data;
  },

  /**
   * Get user's decks containing a specific card
   */
  async getMyDecksWithCard(cardId: string): Promise<MyDecksWithCardResponse> {
    const response = await api.get<MyDecksWithCardResponse>(`/decks/by-card/${cardId}`);
    return response.data;
  },

  /**
   * Reorder deck cards (custom sort)
   */
  async reorderDeckCards(
    deckId: string,
    cardOrders: Array<{ deckCardId: string; position: number }>
  ): Promise<DeckWithCards> {
    const response = await api.patch<DeckWithCards>(`/decks/${deckId}/reorder`, {
      cardOrders,
    });
    return response.data;
  },

  /**
   * Clear custom positions for deck cards
   */
  async clearDeckCardPositions(deckId: string): Promise<DeckWithCards> {
    const response = await api.delete<DeckWithCards>(`/decks/${deckId}/positions`);
    return response.data;
  },
};
