import { api } from './api';
import type { Card, CardFilters, CardSearchResponse } from '../types/card.types';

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

    if (filters.types && filters.types.length > 0) {
      filters.types.forEach((type) => params.append('type', type));
    }

    if (filters.format) {
      params.append('format', filters.format);
    }

    if (filters.subtypes && filters.subtypes.length > 0) {
      filters.subtypes.forEach((subtype) => params.append('subtype', subtype));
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
   */
  async getCardById(id: string, language = 'en'): Promise<Card> {
    const response = await api.get<Card>(`/cards/${id}`, {
      params: { language },
    });
    return response.data;
  },

  /**
   * Get card by globalId (stable identifier from LorcanaJSON)
   */
  async getCardByGlobalId(globalId: number, language = 'en'): Promise<Card> {
    const response = await api.get<Card>(`/cards/global/${globalId}`, {
      params: { language },
    });
    return response.data;
  },

  /**
   * Get all reprints of a card (cards with the same fullName)
   */
  async getCardReprints(cardId: string, language = 'en'): Promise<Array<{ setCode: string; number: number; variant: string | null }>> {
    const response = await api.get<Array<{ setCode: string; number: number; variant: string | null }>>(`/cards/${cardId}/reprints`, {
      params: { language },
    });
    return response.data;
  },
};
