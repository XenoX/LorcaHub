import { api } from './api';
import { cardService } from './cardService';
import { teamService } from './teamService';

export interface HomepageStats {
  cards: number;
  decks: number;
  tournaments: number;
  teams: number;
}

/**
 * Round down to nearest ten
 */
function roundDownToTen(num: number): number {
  return Math.floor(num / 10) * 10;
}

export const statsService = {
  /**
   * Get homepage statistics
   */
  async getHomepageStats(): Promise<HomepageStats> {
    try {
      const [cardCount, decksCountResponse, tournamentsCountResponse, teamsResponse] = await Promise.all([
        cardService.getTotalCardCount(),
        api.get<{ count: number }>('/decks/count'),
        api.get<{ count: number }>('/tournaments/count'),
        teamService.getTeams({ limit: 1 }),
      ]);

      return {
        cards: cardCount,
        decks: roundDownToTen(decksCountResponse.data.count),
        tournaments: tournamentsCountResponse.data.count,
        teams: teamsResponse.total,
      };
    } catch (error) {
      console.error('Failed to fetch homepage stats:', error);
      // Return zeros on error
      return {
        cards: 0,
        decks: 0,
        tournaments: 0,
        teams: 0,
      };
    }
  },
};
