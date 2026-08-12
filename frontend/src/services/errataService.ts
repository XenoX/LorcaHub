import { api } from './api';
import type { Errata, ErrataFilters, ErrataSearchResponse } from '../types/errata.types';

export const errataService = {
  /**
   * Search/filter/paginate public errata entries.
   */
  async searchErrata(filters: ErrataFilters): Promise<ErrataSearchResponse> {
    const params = new URLSearchParams();

    if (filters.language) {
      params.append('language', filters.language);
    }

    if (filters.setCodes && filters.setCodes.length > 0) {
      filters.setCodes.forEach((setCode) => params.append('setCode', setCode));
    }

    if (filters.colors && filters.colors.length > 0) {
      filters.colors.forEach((color) => params.append('color', color));
    }

    if (filters.rarities && filters.rarities.length > 0) {
      filters.rarities.forEach((rarity) => params.append('rarity', rarity));
    }

    if (filters.types && filters.types.length > 0) {
      filters.types.forEach((type) => params.append('type', type));
    }

    if (filters.textTypes && filters.textTypes.length > 0) {
      filters.textTypes.forEach((textType) => params.append('textType', textType));
    }

    if (filters.isOfficial !== undefined) {
      params.append('isOfficial', filters.isOfficial.toString());
    }

    if (filters.gameplayImpact !== undefined) {
      params.append('gameplayImpact', filters.gameplayImpact.toString());
    }

    if (filters.sortOrder) {
      params.append('sortOrder', filters.sortOrder);
    }

    if (filters.limit !== undefined) {
      params.append('limit', filters.limit.toString());
    }

    if (filters.offset !== undefined) {
      params.append('offset', filters.offset.toString());
    }

    const response = await api.get<ErrataSearchResponse>('/errata', { params });
    return response.data;
  },

  /**
   * All errata entries linked to a given card, optionally filtered to one language.
   */
  async getErrataForCard(cardId: string, language?: string): Promise<Errata[]> {
    const response = await api.get<Errata[]>(`/errata/card/${cardId}`, {
      params: language ? { language } : undefined,
    });
    return response.data;
  },
};
