import { api } from './api';
import {
  UserCardCollection,
  SetCollectionStats,
  CollectionFilters,
  CardWithCollectionInfo,
  ChapterCardsResponse,
  SpecialCardsSection,
} from '../types/collection.types';

export interface BulkAddOptions {
  threshold: number;
  setCodes?: string[];
  rarities?: string[];
  colors?: string[];
  foilMode: 'all' | 'foil' | 'non-foil';
  considerReprints?: boolean;
  includeAlternateVersions?: boolean;
}

export interface BulkPreviewResult {
  uniqueCards: number;
  totalQuantity: number;
}

export interface BulkExecuteResult {
  added: number;
  updated: number;
  totalQuantity: number;
}

class CollectionService {
  /**
   * Get user's collection
   */
  async getUserCollection(): Promise<UserCardCollection[]> {
    const response = await api.get<UserCardCollection[]>('/collection');
    return response.data;
  }

  /**
   * Get collection statistics by set with filters
   */
  async getCollectionStats(
    filters: CollectionFilters,
    language: string = 'fr'
  ): Promise<SetCollectionStats[]> {
    const params: Record<string, string> = {
      foilMode: filters.foilMode,
      collectionMode: filters.collectionMode,
      playsetQuantity: filters.playsetQuantity.toString(),
      language,
    };

    if (filters.query) {
      params.query = filters.query;
    }

    if (filters.colors && filters.colors.length > 0) {
      params.colors = filters.colors.join(',');
    }

    if (filters.rarities && filters.rarities.length > 0) {
      params.rarities = filters.rarities.join(',');
    }

    if (filters.types && filters.types.length > 0) {
      params.types = filters.types.join(',');
    }

    if (filters.costs && filters.costs.length > 0) {
      params.costs = filters.costs.join(',');
    }

    if (filters.inkwell !== undefined) {
      params.inkwell = String(filters.inkwell);
    }

    if (filters.considerReprints) {
      params.considerReprints = 'true';
      if (filters.includeAlternateVersions) {
        params.includeAlternateVersions = 'true';
      }
    }

    const response = await api.get<SetCollectionStats[]>('/collection/stats', { params });
    return response.data;
  }

  /**
   * Update card quantity in collection
   */
  async updateCardQuantity(
    cardId: string,
    quantity: number,
    foilQuantity: number
  ): Promise<{ success: boolean }> {
    const response = await api.put<{ success: boolean }>(
      `/collection/${cardId}`,
      { quantity, foilQuantity }
    );
    return response.data;
  }

  /**
   * Batch update multiple cards quantities using deltas
   * Used for +1/-1 buttons on all filtered cards
   */
  async batchUpdateQuantities(
    updates: Array<{ cardId: string; delta: number; foilDelta: number }>
  ): Promise<{ success: boolean; updatedCount: number }> {
    const response = await api.put<{ success: boolean; updatedCount: number }>(
      '/collection/batch',
      { updates }
    );
    return response.data;
  }

  /**
   * Get card with user's collection info
   */
  async getCardWithCollectionInfo(cardId: string): Promise<CardWithCollectionInfo> {
    const response = await api.get<CardWithCollectionInfo>(`/collection/card/${cardId}`);
    return response.data;
  }

  // ============================================
  // WISHLIST
  // ============================================

  /**
   * Get user's wishlist
   */
  async getUserWishlist(): Promise<UserCardCollection[]> {
    const response = await api.get<UserCardCollection[]>('/collection/wishlist');
    return response.data;
  }

  /**
   * Update wishlist quantities for a card
   */
  async updateWishlistQuantity(
    cardId: string,
    wishQuantity: number,
    wishFoilQuantity: number
  ): Promise<{ success: boolean }> {
    const response = await api.put<{ success: boolean }>(
      `/collection/wishlist/${cardId}`,
      { wishQuantity, wishFoilQuantity }
    );
    return response.data;
  }

  /**
   * Get public wishlist
   */
  async getPublicWishlist(userId: string): Promise<UserCardCollection[]> {
    const response = await api.get<UserCardCollection[]>(`/collection/public/${userId}/wishlist`);
    return response.data;
  }

  /**
   * Preview bulk add to wishlist
   */
  async previewWishlistBulk(options: BulkAddOptions): Promise<BulkPreviewResult> {
    const response = await api.post<BulkPreviewResult>('/collection/wishlist/bulk/preview', options);
    return response.data;
  }

  /**
   * Execute bulk add to wishlist
   */
  async executeWishlistBulk(options: BulkAddOptions): Promise<BulkExecuteResult> {
    const response = await api.post<BulkExecuteResult>('/collection/wishlist/bulk', options);
    return response.data;
  }

  /**
   * Clear user's wishlist
   */
  async clearWishlist(): Promise<{ cleared: number }> {
    const response = await api.delete<{ cleared: number }>('/collection/wishlist');
    return response.data;
  }

  /**
   * Batch update wishlist quantities using deltas
   * Used for +1/-1 buttons on all filtered cards
   */
  async batchUpdateWishlistQuantities(
    updates: Array<{ cardId: string; delta: number; foilDelta: number }>
  ): Promise<{ success: boolean; updatedCount: number }> {
    const response = await api.put<{ success: boolean; updatedCount: number }>(
      '/collection/wishlist/batch',
      { updates }
    );
    return response.data;
  }

  // ============================================
  // TRADE LIST
  // ============================================

  /**
   * Get user's trade list
   */
  async getUserTradeList(): Promise<UserCardCollection[]> {
    const response = await api.get<UserCardCollection[]>('/collection/trade');
    return response.data;
  }

  /**
   * Update trade quantities for a card
   */
  async updateTradeQuantity(
    cardId: string,
    tradeQuantity: number,
    tradeFoilQuantity: number
  ): Promise<{ success: boolean }> {
    const response = await api.put<{ success: boolean }>(
      `/collection/trade/${cardId}`,
      { tradeQuantity, tradeFoilQuantity }
    );
    return response.data;
  }

  /**
   * Get public trade list
   */
  async getPublicTradeList(userId: string): Promise<UserCardCollection[]> {
    const response = await api.get<UserCardCollection[]>(`/collection/public/${userId}/trade`);
    return response.data;
  }

  /**
   * Preview bulk add to trade list
   */
  async previewTradeBulk(options: BulkAddOptions): Promise<BulkPreviewResult> {
    const response = await api.post<BulkPreviewResult>('/collection/trade/bulk/preview', options);
    return response.data;
  }

  /**
   * Execute bulk add to trade list
   */
  async executeTradeBulk(options: BulkAddOptions): Promise<BulkExecuteResult> {
    const response = await api.post<BulkExecuteResult>('/collection/trade/bulk', options);
    return response.data;
  }

  /**
   * Clear user's trade list
   */
  async clearTradeList(): Promise<{ cleared: number }> {
    const response = await api.delete<{ cleared: number }>('/collection/trade');
    return response.data;
  }

  /**
   * Batch update trade list quantities using deltas
   * Used for +1/-1 buttons on all filtered cards
   */
  async batchUpdateTradeQuantities(
    updates: Array<{ cardId: string; delta: number; foilDelta: number }>
  ): Promise<{ success: boolean; updatedCount: number }> {
    const response = await api.put<{ success: boolean; updatedCount: number }>(
      '/collection/trade/batch',
      { updates }
    );
    return response.data;
  }

  /**
   * Get all cards from a chapter with user's collection quantities
   */
  async getChapterCards(setCode: string, considerReprints: boolean = false, includeAlternateVersions: boolean = false): Promise<ChapterCardsResponse> {
    const params: Record<string, string> = {};
    if (considerReprints) {
      params.considerReprints = 'true';
      if (includeAlternateVersions) {
        params.includeAlternateVersions = 'true';
      }
    }
    const response = await api.get<ChapterCardsResponse>(`/collection/chapter/${setCode}`, { params });
    return response.data;
  }

  /**
   * Get every card (all chapters, quests and promos) with user's collection quantities
   */
  async getAllCollectionCards(): Promise<ChapterCardsResponse> {
    const response = await api.get<ChapterCardsResponse>('/collection/all-cards');
    return response.data;
  }

  /**
   * Get public collection statistics by set with filters
   */
  async getPublicCollectionStats(
    userId: string,
    filters: CollectionFilters,
    language: string = 'fr'
  ): Promise<SetCollectionStats[]> {
    const params: Record<string, string> = {
      foilMode: filters.foilMode,
      collectionMode: filters.collectionMode,
      playsetQuantity: filters.playsetQuantity.toString(),
      language,
    };

    if (filters.query) {
      params.query = filters.query;
    }

    if (filters.colors && filters.colors.length > 0) {
      params.colors = filters.colors.join(',');
    }

    if (filters.rarities && filters.rarities.length > 0) {
      params.rarities = filters.rarities.join(',');
    }

    if (filters.types && filters.types.length > 0) {
      params.types = filters.types.join(',');
    }

    if (filters.costs && filters.costs.length > 0) {
      params.costs = filters.costs.join(',');
    }

    if (filters.considerReprints) {
      params.considerReprints = 'true';
      if (filters.includeAlternateVersions) {
        params.includeAlternateVersions = 'true';
      }
    }

    const response = await api.get<SetCollectionStats[]>(`/collection/public/${userId}/stats`, { params });
    return response.data;
  }

  /**
   * Get all cards from a public chapter with user's collection quantities
   */
  async getPublicChapterCards(userId: string, setCode: string, considerReprints: boolean = false, includeAlternateVersions: boolean = false): Promise<ChapterCardsResponse> {
    const params: Record<string, string> = {};
    if (considerReprints) {
      params.considerReprints = 'true';
      if (includeAlternateVersions) {
        params.includeAlternateVersions = 'true';
      }
    }
    const response = await api.get<ChapterCardsResponse>(`/collection/public/${userId}/chapter/${setCode}`, { params });
    return response.data;
  }

  /**
   * Get every card (all chapters) with a public collection's quantities
   */
  async getPublicAllCollectionCards(userId: string): Promise<ChapterCardsResponse> {
    const response = await api.get<ChapterCardsResponse>(`/collection/public/${userId}/all-cards`);
    return response.data;
  }

  /**
   * Get public user's collection
   */
  async getPublicUserCollection(userId: string): Promise<UserCardCollection[]> {
    const response = await api.get<UserCardCollection[]>(`/collection/public/${userId}`);
    return response.data;
  }

  /**
   * Get all special cards grouped by section
   */
  async getSpecialCards(language: string = 'fr'): Promise<SpecialCardsSection[]> {
    const response = await api.get<SpecialCardsSection[]>('/collection/special', {
      params: { language }
    });
    return response.data;
  }

  /**
   * Get public special cards grouped by section
   */
  async getPublicSpecialCards(userId: string, language: string = 'fr'): Promise<SpecialCardsSection[]> {
    const response = await api.get<SpecialCardsSection[]>(`/collection/public/${userId}/special`, {
      params: { language }
    });
    return response.data;
  }

  /**
   * Preview collection import
   * Sends data to backend for validation and card search
   * Returns success count and IDs of failed cards
   */
  async previewImport(format: 'json' | 'csv', data: any[]): Promise<{
    totalSuccess: number;
    totalQuantity: number;
    failedIds: string[];
  }> {
    const response = await api.post('/collection/import/preview', {
      format,
      data,
    });
    return response.data;
  }

  /**
   * Confirm and execute collection import
   * Sends the raw data again for the backend to search and import
   */
  async confirmImport(mode: 'merge' | 'replace', format: 'json' | 'csv', data: any[]): Promise<{
    success: boolean;
    imported: number;
  }> {
    const response = await api.post('/collection/import/confirm', {
      mode,
      format,
      data,
    });
    return response.data;
  }
}

export const collectionService = new CollectionService();
