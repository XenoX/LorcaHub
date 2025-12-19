import { api } from './api';
import type {
  DeckWithCards,
  CreateDeckRequest,
  UpdateDeckRequest,
  AddCardToDeckRequest,
  DeckValidationResult,
  DeckFormat,
  DeckCollectionStats,
} from '../types/deck.types';

export interface DecksResponse {
  decks: DeckWithCards[];
  total: number;
  hasMore: boolean;
}

export interface GetDecksParams {
  format?: DeckFormat;
  colors?: string[];
  archetypes?: string[];
  showOnlyLiked?: boolean;
  offset?: number;
  limit?: number;
  sortBy?: 'createdAt' | 'updatedAt';
  sortOrder?: 'asc' | 'desc';
}

export const deckService = {
  /**
   * Get all decks for the authenticated user
   */
  async getAllDecks(params: GetDecksParams): Promise<DecksResponse> {
    const response = await api.get<DecksResponse>('/decks', { params });
    return response.data;
  },

  /**
   * Get all public decks
   */
  async getPublicDecks(params: GetDecksParams): Promise<DecksResponse> {
    const response = await api.get<DecksResponse>('/decks/public', { params });
    return response.data;
  },

  /**
   * Get public decks created by a specific user
   */
  async getUserPublicDecks(userId: string, params?: { format?: DeckFormat; offset?: number; limit?: number }): Promise<DecksResponse> {
    const response = await api.get<DecksResponse>(`/decks/user/${userId}/public`, { params });
    return response.data;
  },

  /**
   * Get public decks liked by a specific user
   */
  async getUserLikedDecks(userId: string, params?: { format?: DeckFormat; offset?: number; limit?: number }): Promise<DecksResponse> {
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
   * Add a card to a deck
   */
  async addCardToDeck(deckId: string, data: AddCardToDeckRequest): Promise<DeckWithCards> {
    const response = await api.post<DeckWithCards>(`/decks/${deckId}/cards`, data);
    return response.data;
  },

  /**
   * Batch add cards to a deck
   * Used for deck import to add multiple cards in a single request
   */
  async addCardsToDeckBatch(
    deckId: string,
    cards: Array<{ cardId: string; quantity: number; isSideboard?: boolean }>
  ): Promise<DeckWithCards> {
    const response = await api.post<DeckWithCards>(`/decks/${deckId}/cards/batch`, { cards });
    return response.data;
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
   * Get all decks shared within a team
   */
  async getTeamDecks(teamId: string, language?: string): Promise<DeckWithCards[]> {
    const response = await api.get<DeckWithCards[]>(`/teams/${teamId}/decks`, {
      params: { language },
    });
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
