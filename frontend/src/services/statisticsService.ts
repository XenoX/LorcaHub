import { api } from './api';

export interface BiColorStats {
  colors: string[];
  colorKey: string;
  count: number;
  percentage: number;
  coreCount: number;
  infinityCount: number;
}

export interface ColorCardStats {
  color: string;
  keywordAbilities: Record<string, number>;
  subtypes: Record<string, number>;
  averageInkCost: number;
  typeDistribution: Record<string, number>;
  averageStrength: number;
  averageWillpower: number;
  averageLore: number;
  costDistribution: { cost: number; count: number; percentage: number }[];
}

export interface ArchetypeByColorStats {
  colorKey: string;
  archetypes: { name: string; count: number; percentage: number }[];
}

export interface WinRateByColorStats {
  colorKey: string;
  totalMatches: number;
  wins: number;
  winRate: number;
}

export interface DeckTrendStats {
  period: string;
  periodStart: string;
  periodType: 'week' | 'month';
  deckCount: number;
  Amber: number;
  Amethyst: number;
  Emerald: number;
  Ruby: number;
  Sapphire: number;
  Steel: number;
}

export interface ArchetypeTrendStats {
  period: string;
  periodStart: string;
  periodType: 'week' | 'month';
  archetypes: Record<string, number>;
}

export interface MatchupMatrixEntry {
  playerColorKey: string;
  opponentColorKey: string;
  wins: number;
  losses: number;
  total: number;
  winRate: number;
}

export interface StatisticsSummary {
  biColorPopularity: BiColorStats[];
  cardStatsByColor: ColorCardStats[];
  archetypesByColor: ArchetypeByColorStats[];
  winRates: WinRateByColorStats[];
  deckTrends: DeckTrendStats[];
  archetypeTrends: ArchetypeTrendStats[];
  matchupMatrix: MatchupMatrixEntry[];
}

export interface CachedAbility {
  id: string;
  keyEn: string;
  translations: Record<string, string>;
}

export interface CachedSubtype {
  id: string;
  keyEn: string;
  translations: Record<string, string>;
}

export interface StatisticsRefData {
  abilities: CachedAbility[];
  subtypes: CachedSubtype[];
}

export type StatisticsFormat = 'CORE' | 'INFINITY' | 'ALL';
export type DateRange = '3_MONTHS' | 'ALL_TIME';

export const statisticsService = {
  /**
   * Get statistics summary
   */
  async getSummary(
    format: StatisticsFormat = 'ALL',
    dateRange: DateRange = '3_MONTHS'
  ): Promise<StatisticsSummary> {
    const params = new URLSearchParams();
    params.set('format', format);
    params.set('dateRange', dateRange);

    const response = await api.get<StatisticsSummary>(`/statistics/summary?${params.toString()}`);
    return response.data;
  },

  /**
   * Get reference data for statistics (abilities and subtypes with translations)
   */
  async getRefData(): Promise<StatisticsRefData> {
    const response = await api.get<StatisticsRefData>('/statistics/refdata');
    return response.data;
  },
};
