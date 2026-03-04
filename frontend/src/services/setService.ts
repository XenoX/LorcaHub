import { api } from './api';

export interface Set {
  id: string;
  number: number;
  setCode: string;
  type: string;
  name: string;
  releaseDate: string | null;
  prereleaseDate: string | null;
  hasAllCards: boolean;
  coreAllowed: boolean;
  infinityAllowed: boolean;
  cardCount: number;
}

export const setService = {
  async getAllSets(language: string = 'en'): Promise<Set[]> {
    const response = await api.get('/sets', {
      params: { language },
    });
    return response.data;
  },

  async getSetByCode(setCode: string, language: string = 'en'): Promise<Set> {
    const response = await api.get(`/sets/${setCode}`, {
      params: { language },
    });
    return response.data;
  },

  async getComprehensiveRulesUrl(language: string = 'en'): Promise<{ url: string; name: string } | null> {
    const response = await api.get('/sets/rules', {
      params: { language },
    });
    return response.data;
  },
};
