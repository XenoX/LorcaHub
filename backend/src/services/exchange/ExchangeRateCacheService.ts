import { redisClient } from '../../config/redis';

// Types
export interface ExchangeRates {
  USD: number;
  GBP: number;
}

export interface CachedExchangeRates {
  rates: ExchangeRates;
  lastUpdated: string;
}

// Redis keys
const KEYS = {
  EXCHANGE_RATES: 'exchange-rates:eur',
} as const;

// TTL: 4 hours in seconds
const CACHE_TTL = 4 * 60 * 60;

// External API URL
const EXCHANGE_API_URL = 'https://api.exchangerate-api.com/v4/latest/EUR';

export class ExchangeRateCacheService {
  /**
   * Get exchange rates from cache or fetch from external API
   */
  static async getExchangeRates(): Promise<CachedExchangeRates> {
    // Try to get from cache first
    try {
      const cached = await redisClient.get(KEYS.EXCHANGE_RATES);
      if (cached) {
        console.log('[ExchangeRates] Returning cached rates');
        return JSON.parse(cached);
      }
    } catch (error) {
      console.error('[ExchangeRates] Error reading from cache:', error);
    }

    // Fetch from external API
    console.log('[ExchangeRates] Fetching from external API...');
    return this.fetchAndCacheRates();
  }

  /**
   * Fetch rates from external API and cache them
   */
  private static async fetchAndCacheRates(): Promise<CachedExchangeRates> {
    try {
      const response = await fetch(EXCHANGE_API_URL);

      if (!response.ok) {
        throw new Error(`API returned ${response.status}`);
      }

      const data = await response.json() as { rates: { USD: number; GBP: number } };

      const cachedData: CachedExchangeRates = {
        rates: {
          USD: data.rates.USD,
          GBP: data.rates.GBP,
        },
        lastUpdated: new Date().toISOString(),
      };

      // Cache the rates
      try {
        await redisClient.setEx(
          KEYS.EXCHANGE_RATES,
          CACHE_TTL,
          JSON.stringify(cachedData)
        );
        console.log('[ExchangeRates] Rates cached successfully');
      } catch (cacheError) {
        console.error('[ExchangeRates] Error caching rates:', cacheError);
      }

      return cachedData;
    } catch (error) {
      console.error('[ExchangeRates] Error fetching from API:', error);

      // Return fallback rates if API fails
      return {
        rates: {
          USD: 1.08,
          GBP: 0.85,
        },
        lastUpdated: new Date().toISOString(),
      };
    }
  }

  /**
   * Force refresh the cache (useful for admin)
   */
  static async refreshCache(): Promise<CachedExchangeRates> {
    // Clear existing cache
    try {
      await redisClient.del(KEYS.EXCHANGE_RATES);
    } catch (error) {
      console.error('[ExchangeRates] Error clearing cache:', error);
    }

    return this.fetchAndCacheRates();
  }

  /**
   * Get cache status
   */
  static async getCacheStatus(): Promise<{ isCached: boolean; ttl: number; lastUpdated: string | null }> {
    try {
      const ttl = await redisClient.ttl(KEYS.EXCHANGE_RATES);
      const cached = await redisClient.get(KEYS.EXCHANGE_RATES);

      if (cached) {
        const data: CachedExchangeRates = JSON.parse(cached);
        return {
          isCached: true,
          ttl,
          lastUpdated: data.lastUpdated,
        };
      }
    } catch (error) {
      console.error('[ExchangeRates] Error getting cache status:', error);
    }

    return {
      isCached: false,
      ttl: 0,
      lastUpdated: null,
    };
  }
}
