import { prisma } from '../../config/database';
import { redisClient } from '../../config/redis';

// Types for statistics
export interface BiColorStats {
  colors: string[];       // ["Amber", "Steel"]
  colorKey: string;       // "Amber/Steel"
  count: number;
  percentage: number;
  coreCount: number;
  infinityCount: number;
}

export interface ColorCardStats {
  color: string;
  keywordAbilities: Record<string, number>;  // {"Bodyguard": 42}
  subtypes: Record<string, number>;
  averageInkCost: number;
  typeDistribution: Record<string, number>;
  // Character-specific stats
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
  period: string;  // "2025-W01" or "2025-01" for month
  periodStart: string; // ISO date for period start
  periodType: 'week' | 'month'; // Type of period
  deckCount: number;
  Amber: number;
  Amethyst: number;
  Emerald: number;
  Ruby: number;
  Sapphire: number;
  Steel: number;
}

export interface ArchetypeTrendStats {
  period: string;  // "2025-W01" or "2025-01" for month
  periodStart: string; // ISO date for period start
  periodType: 'week' | 'month'; // Type of period
  archetypes: Record<string, number>; // { "Aggro": 10, "Control": 5, ... }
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

// Cache configuration
const CACHE_PREFIX = 'statistics:';
const CACHE_TTL = 43200; // 12 hours (in seconds)

// Date range type
export type DateRange = '3_MONTHS' | 'ALL_TIME';

// Color order for bi-color combinations
const COLOR_ORDER = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];

// All possible bi-color combinations (15 combinations)
const BI_COLOR_COMBINATIONS = [
  ['Amber', 'Amethyst'],
  ['Amber', 'Emerald'],
  ['Amber', 'Ruby'],
  ['Amber', 'Sapphire'],
  ['Amber', 'Steel'],
  ['Amethyst', 'Emerald'],
  ['Amethyst', 'Ruby'],
  ['Amethyst', 'Sapphire'],
  ['Amethyst', 'Steel'],
  ['Emerald', 'Ruby'],
  ['Emerald', 'Sapphire'],
  ['Emerald', 'Steel'],
  ['Ruby', 'Sapphire'],
  ['Ruby', 'Steel'],
  ['Sapphire', 'Steel'],
];

export class StatisticsService {
  /**
   * Generate a cache key based on format and date range
   */
  private static getCacheKey(format: string, dateRange: DateRange): string {
    return `${CACHE_PREFIX}summary:${format}:${dateRange}`;
  }

  /**
   * Expected top-level keys in StatisticsSummary.
   * Update this list when adding new fields to keep the cache auto-healing.
   */
  private static readonly SUMMARY_KEYS: (keyof StatisticsSummary)[] = [
    'biColorPopularity',
    'cardStatsByColor',
    'archetypesByColor',
    'winRates',
    'deckTrends',
    'archetypeTrends',
    'matchupMatrix',
  ];

  /**
   * Check if a cached summary has all expected fields
   */
  private static isSummaryComplete(data: unknown): boolean {
    if (!data || typeof data !== 'object') return false;
    return this.SUMMARY_KEYS.every((key) => key in (data as Record<string, unknown>));
  }

  /**
   * Calculate the start date based on date range
   */
  private static getStartDate(dateRange: DateRange): Date | null {
    if (dateRange === 'ALL_TIME') return null;
    const date = new Date();
    date.setMonth(date.getMonth() - 3);
    date.setHours(0, 0, 0, 0);
    return date;
  }

  /**
   * Get all statistics summary
   */
  static async getSummary(
    format: 'CORE' | 'INFINITY' | 'ALL' = 'ALL',
    dateRange: DateRange = '3_MONTHS'
  ): Promise<StatisticsSummary> {
    const cacheKey = this.getCacheKey(format, dateRange);

    // Try to get from cache
    try {
      const cached = await redisClient.get(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (this.isSummaryComplete(parsed)) {
          return parsed;
        }
        // Cache is stale (missing fields), delete and recalculate
        console.log(`[Statistics] Cache ${cacheKey} is missing fields, recalculating...`);
        await redisClient.del(cacheKey);
      }
    } catch (error) {
      console.error('Redis cache read error:', error);
    }

    const startDate = this.getStartDate(dateRange);

    // Calculate all statistics
    const [biColorPopularity, cardStatsByColor, archetypesByColor, winRates, deckTrends, archetypeTrends, matchupMatrix] =
      await Promise.all([
        this.getBiColorPopularity(format, startDate),
        this.getCardStatsByColor(),
        this.getArchetypesByColor(format, startDate),
        this.getWinRates(format, startDate),
        this.getDeckTrends(dateRange),
        this.getArchetypeTrends(dateRange),
        this.getMatchupMatrix(format, startDate),
      ]);

    const summary: StatisticsSummary = {
      biColorPopularity,
      cardStatsByColor,
      archetypesByColor,
      winRates,
      deckTrends,
      archetypeTrends,
      matchupMatrix,
    };

    // Cache the result
    try {
      await redisClient.setEx(cacheKey, CACHE_TTL, JSON.stringify(summary));
    } catch (error) {
      console.error('Redis cache write error:', error);
    }

    return summary;
  }

  /**
   * Get bi-color popularity statistics
   */
  private static async getBiColorPopularity(
    format: 'CORE' | 'INFINITY' | 'ALL',
    startDate: Date | null
  ): Promise<BiColorStats[]> {
    // Get deck counts per bi-color combination
    const decks = await prisma.deck.findMany({
      where: {
        isOfficial: false,
        kind: 'DECK',
        isValid: true,
        ...(format !== 'ALL' && { format }),
        ...(startDate && { createdAt: { gte: startDate } }),
      },
      select: {
        colors: true,
        format: true,
      },
    });

    // Count decks by color combination
    const colorCounts = new Map<string, { total: number; core: number; infinity: number }>();

    // Initialize all bi-color combinations
    for (const combo of BI_COLOR_COMBINATIONS) {
      const key = combo.join('/');
      colorCounts.set(key, { total: 0, core: 0, infinity: 0 });
    }

    // Count decks
    for (const deck of decks) {
      // Only count bi-color decks (exactly 2 colors)
      if (deck.colors.length !== 2) continue;

      // Sort colors according to the defined order
      const sortedColors = [...deck.colors].sort(
        (a, b) => COLOR_ORDER.indexOf(a) - COLOR_ORDER.indexOf(b)
      );
      const key = sortedColors.join('/');

      const counts = colorCounts.get(key);
      if (counts) {
        counts.total++;
        if (deck.format === 'CORE') {
          counts.core++;
        } else {
          counts.infinity++;
        }
      }
    }

    // Calculate total bi-color decks for percentage
    const totalBiColorDecks = Array.from(colorCounts.values()).reduce(
      (sum, c) => sum + c.total,
      0
    );

    // Convert to array and sort by count
    const stats: BiColorStats[] = Array.from(colorCounts.entries())
      .map(([key, counts]) => {
        const colors = key.split('/');
        return {
          colors,
          colorKey: key,
          count: counts.total,
          percentage: totalBiColorDecks > 0 ? Math.round((counts.total / totalBiColorDecks) * 100) : 0,
          coreCount: counts.core,
          infinityCount: counts.infinity,
        };
      })
      .sort((a, b) => b.count - a.count);

    return stats;
  }

  /**
   * Get card statistics by color (uses English canonical names - keyEn)
   */
  private static async getCardStatsByColor(): Promise<ColorCardStats[]> {
    const stats: ColorCardStats[] = [];

    // Load abilities and subtypes to create reverse mapping (English name -> keyEn)
    const [abilities, subtypesRef] = await Promise.all([
      prisma.ability.findMany({
        include: { translations: { where: { language: 'en' } } },
      }),
      prisma.subtype.findMany({
        include: { translations: { where: { language: 'en' } } },
      }),
    ]);

    // Create reverse mappings: English name -> keyEn
    const abilityNameToKey: Record<string, string> = {};
    for (const ability of abilities) {
      const enName = ability.translations[0]?.name;
      if (enName) {
        abilityNameToKey[enName] = ability.keyEn;
      }
    }

    const subtypeNameToKey: Record<string, string> = {};
    for (const subtype of subtypesRef) {
      const enName = subtype.translations[0]?.name;
      if (enName) {
        subtypeNameToKey[enName] = subtype.keyEn;
      }
    }

    for (const color of COLOR_ORDER) {
      // Get all cards with this color (use English translations)
      const cards = await prisma.card.findMany({
        where: {
          colors: { has: color },
          // Only consider main cards (not promos/specials)
          rarity: { in: ['COMMON', 'UNCOMMON', 'RARE', 'SUPER_RARE', 'LEGENDARY'] },
        },
        include: {
          translations: {
            where: { language: 'en' },
            select: {
              keywordAbilities: true,
              subtypes: true,
            },
          },
        },
      });

      // Count keyword abilities
      const keywordAbilities: Record<string, number> = {};
      const subtypes: Record<string, number> = {};
      const typeDistribution: Record<string, number> = {};
      const costCounts: Record<number, number> = {};
      let totalInkCost = 0;
      let cardCount = 0;

      // Character-specific stats
      let totalStrength = 0;
      let totalWillpower = 0;
      let totalLore = 0;
      let characterCount = 0;

      for (const card of cards) {
        // Get translation data first to check for Song subtype
        const translation = card.translations[0];
        const isSong = translation?.subtypes.includes('Song') || false;

        // Count type (Songs are counted separately from Actions)
        if (card.type === 'ACTION' && isSong) {
          typeDistribution['SONG'] = (typeDistribution['SONG'] || 0) + 1;
        } else {
          typeDistribution[card.type] = (typeDistribution[card.type] || 0) + 1;
        }

        // Sum ink cost for average
        totalInkCost += card.cost;
        cardCount++;

        // Count cost distribution (group 10+)
        const costBucket = Math.min(card.cost, 10);
        costCounts[costBucket] = (costCounts[costBucket] || 0) + 1;

        // Character-specific stats
        if (card.type === 'CHARACTER') {
          if (card.strength !== null) totalStrength += card.strength;
          if (card.willpower !== null) totalWillpower += card.willpower;
          if (card.lore !== null) totalLore += card.lore;
          characterCount++;
        }

        // Get translation data
        if (translation) {
          // Count keyword abilities (using keyEn)
          for (const abilityName of translation.keywordAbilities) {
            const keyEn = abilityNameToKey[abilityName] || abilityName;
            keywordAbilities[keyEn] = (keywordAbilities[keyEn] || 0) + 1;
          }

          // Count subtypes (using keyEn)
          for (const subtypeName of translation.subtypes) {
            const keyEn = subtypeNameToKey[subtypeName] || subtypeName;
            subtypes[keyEn] = (subtypes[keyEn] || 0) + 1;
          }
        }
      }

      // Build cost distribution sorted by cost
      const costDistribution = Object.entries(costCounts)
        .map(([cost, count]) => ({
          cost: Number(cost),
          count,
          percentage: cardCount > 0 ? Math.round((count / cardCount) * 1000) / 10 : 0,
        }))
        .sort((a, b) => a.cost - b.cost);

      stats.push({
        color,
        keywordAbilities,
        subtypes,
        averageInkCost: cardCount > 0 ? Math.round((totalInkCost / cardCount) * 10) / 10 : 0,
        typeDistribution,
        averageStrength: characterCount > 0 ? Math.round((totalStrength / characterCount) * 10) / 10 : 0,
        averageWillpower: characterCount > 0 ? Math.round((totalWillpower / characterCount) * 10) / 10 : 0,
        averageLore: characterCount > 0 ? Math.round((totalLore / characterCount) * 10) / 10 : 0,
        costDistribution,
      });
    }

    return stats;
  }

  /**
   * Get archetypes by color combination
   */
  private static async getArchetypesByColor(
    format: 'CORE' | 'INFINITY' | 'ALL',
    startDate: Date | null
  ): Promise<ArchetypeByColorStats[]> {
    // Get all decks with archetypes
    const decks = await prisma.deck.findMany({
      where: {
        isOfficial: false,
        kind: 'DECK',
        isValid: true,
        archetypes: { isEmpty: false },
        ...(format !== 'ALL' && { format }),
        ...(startDate && { createdAt: { gte: startDate } }),
      },
      select: {
        colors: true,
        archetypes: true,
      },
    });

    // Group by color combination
    const archetypesByColor = new Map<string, Map<string, number>>();

    for (const deck of decks) {
      // Sort colors according to the defined order
      const sortedColors = [...deck.colors].sort(
        (a, b) => COLOR_ORDER.indexOf(a) - COLOR_ORDER.indexOf(b)
      );
      const colorKey = sortedColors.join('/');

      if (!archetypesByColor.has(colorKey)) {
        archetypesByColor.set(colorKey, new Map());
      }

      const archetypeCounts = archetypesByColor.get(colorKey)!;
      for (const archetype of deck.archetypes) {
        // Skip "Starter Deck" archetype
        if (archetype === 'Starter Deck') continue;
        archetypeCounts.set(archetype, (archetypeCounts.get(archetype) || 0) + 1);
      }
    }

    // Convert to stats array
    const stats: ArchetypeByColorStats[] = [];

    for (const [colorKey, archetypeCounts] of archetypesByColor.entries()) {
      const totalDecks = Array.from(archetypeCounts.values()).reduce((sum, c) => sum + c, 0);

      const archetypes = Array.from(archetypeCounts.entries())
        .map(([name, count]) => ({
          name,
          count,
          percentage: totalDecks > 0 ? Math.round((count / totalDecks) * 100) : 0,
        }))
        .sort((a, b) => b.count - a.count);

      stats.push({ colorKey, archetypes });
    }

    // Sort by total deck count
    stats.sort((a, b) => {
      const totalA = a.archetypes.reduce((sum, arch) => sum + arch.count, 0);
      const totalB = b.archetypes.reduce((sum, arch) => sum + arch.count, 0);
      return totalB - totalA;
    });

    return stats;
  }

  /**
   * Get win rates by color combination
   */
  private static async getWinRates(
    format: 'CORE' | 'INFINITY' | 'ALL',
    startDate: Date | null
  ): Promise<WinRateByColorStats[]> {
    // Get all games with results
    const games = await prisma.deckPlayGame.findMany({
      where: {
        result: { in: ['WIN', 'LOSS'] },
        ...(startDate && { createdAt: { gte: startDate } }),
      },
      include: {
        match: {
          include: {
            session: {
              include: {
                deck: {
                  select: {
                    colors: true,
                    format: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    // Count wins and total matches by color combination
    const winRatesByColor = new Map<string, { wins: number; total: number }>();

    for (const game of games) {
      const deck = game.match.session.deck;

      // Filter by format if specified
      if (format !== 'ALL' && deck.format !== format) continue;

      // Sort colors according to the defined order
      const sortedColors = [...deck.colors].sort(
        (a, b) => COLOR_ORDER.indexOf(a) - COLOR_ORDER.indexOf(b)
      );
      const colorKey = sortedColors.join('/');

      if (!winRatesByColor.has(colorKey)) {
        winRatesByColor.set(colorKey, { wins: 0, total: 0 });
      }

      const stats = winRatesByColor.get(colorKey)!;
      stats.total++;
      if (game.result === 'WIN') {
        stats.wins++;
      }
    }

    // Convert to stats array
    const stats: WinRateByColorStats[] = Array.from(winRatesByColor.entries())
      .map(([colorKey, { wins, total }]) => ({
        colorKey,
        totalMatches: total,
        wins,
        winRate: total > 0 ? Math.round((wins / total) * 1000) / 10 : 0,
      }))
      .filter((s) => s.totalMatches >= 10) // Only include combinations with enough data
      .sort((a, b) => b.winRate - a.winRate);

    return stats;
  }

  /**
   * Get matchup matrix: win rates of each bi-color vs each other bi-color
   */
  private static async getMatchupMatrix(
    format: 'CORE' | 'INFINITY' | 'ALL',
    startDate: Date | null
  ): Promise<MatchupMatrixEntry[]> {
    // Get all games with results (same query as getWinRates but we also need opponentColors)
    const games = await prisma.deckPlayGame.findMany({
      where: {
        result: { in: ['WIN', 'LOSS'] },
        ...(startDate && { createdAt: { gte: startDate } }),
      },
      include: {
        match: {
          include: {
            session: {
              include: {
                deck: {
                  select: {
                    colors: true,
                    format: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    // Aggregate by player color key + opponent color key
    const matchups = new Map<string, { wins: number; losses: number }>();

    for (const game of games) {
      const deck = game.match.session.deck;

      // Filter by format if specified
      if (format !== 'ALL' && deck.format !== format) continue;

      // Only bi-color decks
      if (deck.colors.length !== 2) continue;

      // Only bi-color opponents
      const opponentColors = game.match.opponentColors;
      if (!opponentColors || opponentColors.length !== 2) continue;

      // Sort colors according to the defined order
      const playerColors = [...deck.colors].sort(
        (a, b) => COLOR_ORDER.indexOf(a) - COLOR_ORDER.indexOf(b)
      );
      const sortedOpponentColors = [...opponentColors].sort(
        (a, b) => COLOR_ORDER.indexOf(a) - COLOR_ORDER.indexOf(b)
      );

      const playerColorKey = playerColors.join('/');
      const opponentColorKey = sortedOpponentColors.join('/');

      const key = `${playerColorKey}|${opponentColorKey}`;

      if (!matchups.has(key)) {
        matchups.set(key, { wins: 0, losses: 0 });
      }

      const stats = matchups.get(key)!;
      if (game.result === 'WIN') {
        stats.wins++;
      } else {
        stats.losses++;
      }
    }

    // Convert to array, filter by minimum matches
    const result: MatchupMatrixEntry[] = [];

    for (const [key, { wins, losses }] of matchups.entries()) {
      const [playerColorKey, opponentColorKey] = key.split('|');
      const total = wins + losses;

      if (total < 5) continue; // Minimum 5 matches per matchup pair

      result.push({
        playerColorKey,
        opponentColorKey,
        wins,
        losses,
        total,
        winRate: Math.round((wins / total) * 1000) / 10,
      });
    }

    return result;
  }

  /**
   * Get deck creation trends by color
   * For 3_MONTHS: returns last 12 weeks
   * For ALL_TIME: returns data by month since first deck
   */
  private static async getDeckTrends(dateRange: DateRange): Promise<DeckTrendStats[]> {
    const now = new Date();
    const trends: DeckTrendStats[] = [];

    if (dateRange === '3_MONTHS') {
      // Weekly data for last 12 weeks
      const currentWeekStart = new Date(now);
      const dayOfWeek = currentWeekStart.getDay();
      const diff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      currentWeekStart.setDate(currentWeekStart.getDate() + diff);
      currentWeekStart.setHours(0, 0, 0, 0);

      for (let i = 11; i >= 0; i--) {
        const weekStart = new Date(currentWeekStart);
        weekStart.setDate(weekStart.getDate() - i * 7);

        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekEnd.getDate() + 6);
        weekEnd.setHours(23, 59, 59, 999);

        const decks = await prisma.deck.findMany({
          where: {
            isOfficial: false,
            kind: 'DECK',
            createdAt: {
              gte: weekStart,
              lte: weekEnd,
            },
          },
          select: {
            colors: true,
          },
        });

        const colorCounts = this.countDeckColors(decks);
        const weekNumber = this.getWeekNumber(weekStart);
        const period = `${weekStart.getFullYear()}-W${String(weekNumber).padStart(2, '0')}`;

        trends.push({
          period,
          periodStart: weekStart.toISOString().split('T')[0],
          periodType: 'week',
          deckCount: decks.length,
          ...colorCounts,
        });
      }
    } else {
      // Monthly data for ALL_TIME
      const firstDeck = await prisma.deck.findFirst({
        where: { isOfficial: false, kind: 'DECK' },
        orderBy: { createdAt: 'asc' },
        select: { createdAt: true },
      });

      if (!firstDeck) return trends;

      const startDate = new Date(firstDeck.createdAt);
      startDate.setDate(1);
      startDate.setHours(0, 0, 0, 0);

      const currentMonth = new Date(now.getFullYear(), now.getMonth(), 1);

      let monthDate = new Date(startDate);
      while (monthDate <= currentMonth) {
        const monthStart = new Date(monthDate);
        const monthEnd = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0, 23, 59, 59, 999);

        const decks = await prisma.deck.findMany({
          where: {
            isOfficial: false,
            kind: 'DECK',
            createdAt: {
              gte: monthStart,
              lte: monthEnd,
            },
          },
          select: {
            colors: true,
          },
        });

        const colorCounts = this.countDeckColors(decks);
        const period = `${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, '0')}`;

        trends.push({
          period,
          periodStart: monthStart.toISOString().split('T')[0],
          periodType: 'month',
          deckCount: decks.length,
          ...colorCounts,
        });

        monthDate.setMonth(monthDate.getMonth() + 1);
      }
    }

    return trends;
  }

  /**
   * Count decks by color
   */
  private static countDeckColors(decks: { colors: string[] }[]): {
    Amber: number;
    Amethyst: number;
    Emerald: number;
    Ruby: number;
    Sapphire: number;
    Steel: number;
  } {
    const colorCounts = {
      Amber: 0,
      Amethyst: 0,
      Emerald: 0,
      Ruby: 0,
      Sapphire: 0,
      Steel: 0,
    };

    for (const deck of decks) {
      for (const color of deck.colors) {
        if (color in colorCounts) {
          colorCounts[color as keyof typeof colorCounts]++;
        }
      }
    }

    return colorCounts;
  }

  /**
   * Get ISO week number for a date
   */
  private static getWeekNumber(date: Date): number {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  }

  /**
   * Get archetype trends
   * For 3_MONTHS: returns last 12 weeks
   * For ALL_TIME: returns data by month since first deck
   */
  private static async getArchetypeTrends(dateRange: DateRange): Promise<ArchetypeTrendStats[]> {
    const now = new Date();
    const trends: ArchetypeTrendStats[] = [];

    if (dateRange === '3_MONTHS') {
      // Weekly data for last 12 weeks
      const currentWeekStart = new Date(now);
      const dayOfWeek = currentWeekStart.getDay();
      const diff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      currentWeekStart.setDate(currentWeekStart.getDate() + diff);
      currentWeekStart.setHours(0, 0, 0, 0);

      for (let i = 11; i >= 0; i--) {
        const weekStart = new Date(currentWeekStart);
        weekStart.setDate(weekStart.getDate() - i * 7);

        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekEnd.getDate() + 6);
        weekEnd.setHours(23, 59, 59, 999);

        const decks = await prisma.deck.findMany({
          where: {
            isOfficial: false,
            kind: 'DECK',
            createdAt: {
              gte: weekStart,
              lte: weekEnd,
            },
            archetypes: { isEmpty: false },
          },
          select: {
            archetypes: true,
          },
        });

        const archetypeCounts = this.countArchetypes(decks);
        const weekNumber = this.getWeekNumber(weekStart);
        const period = `${weekStart.getFullYear()}-W${String(weekNumber).padStart(2, '0')}`;

        trends.push({
          period,
          periodStart: weekStart.toISOString().split('T')[0],
          periodType: 'week',
          archetypes: archetypeCounts,
        });
      }
    } else {
      // Monthly data for ALL_TIME
      const firstDeck = await prisma.deck.findFirst({
        where: { isOfficial: false, kind: 'DECK', archetypes: { isEmpty: false } },
        orderBy: { createdAt: 'asc' },
        select: { createdAt: true },
      });

      if (!firstDeck) return trends;

      const startDate = new Date(firstDeck.createdAt);
      startDate.setDate(1);
      startDate.setHours(0, 0, 0, 0);

      const currentMonth = new Date(now.getFullYear(), now.getMonth(), 1);

      let monthDate = new Date(startDate);
      while (monthDate <= currentMonth) {
        const monthStart = new Date(monthDate);
        const monthEnd = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0, 23, 59, 59, 999);

        const decks = await prisma.deck.findMany({
          where: {
            isOfficial: false,
            kind: 'DECK',
            createdAt: {
              gte: monthStart,
              lte: monthEnd,
            },
            archetypes: { isEmpty: false },
          },
          select: {
            archetypes: true,
          },
        });

        const archetypeCounts = this.countArchetypes(decks);
        const period = `${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, '0')}`;

        trends.push({
          period,
          periodStart: monthStart.toISOString().split('T')[0],
          periodType: 'month',
          archetypes: archetypeCounts,
        });

        monthDate.setMonth(monthDate.getMonth() + 1);
      }
    }

    return trends;
  }

  /**
   * Count archetypes from decks
   */
  private static countArchetypes(decks: { archetypes: string[] }[]): Record<string, number> {
    const archetypeCounts: Record<string, number> = {};

    for (const deck of decks) {
      for (const archetype of deck.archetypes) {
        // Skip "Starter Deck" archetype
        if (archetype === 'Starter Deck') continue;
        archetypeCounts[archetype] = (archetypeCounts[archetype] || 0) + 1;
      }
    }

    return archetypeCounts;
  }

  /**
   * Invalidate statistics cache
   */
  static async invalidateCache(): Promise<{ keysDeleted: number }> {
    try {
      const keys = await redisClient.keys(`${CACHE_PREFIX}*`);
      if (keys.length > 0) {
        await redisClient.del(keys);
      }
      return { keysDeleted: keys.length };
    } catch (error) {
      console.error('Failed to invalidate statistics cache:', error);
      return { keysDeleted: 0 };
    }
  }

  /**
   * Reload statistics cache (invalidate and regenerate all combinations)
   */
  static async reloadCache(): Promise<{
    success: boolean;
    keysDeleted: number;
    keysCreated: number;
  }> {
    try {
      // First invalidate the cache
      const { keysDeleted } = await this.invalidateCache();
      console.log(`[Statistics] Invalidated ${keysDeleted} cache keys`);

      // Regenerate all combinations
      const formats: Array<'CORE' | 'INFINITY' | 'ALL'> = ['ALL', 'CORE', 'INFINITY'];
      const dateRanges: DateRange[] = ['3_MONTHS', 'ALL_TIME'];

      let keysCreated = 0;
      for (const format of formats) {
        for (const dateRange of dateRanges) {
          console.log(`[Statistics] Regenerating cache for ${format}:${dateRange}...`);
          await this.getSummary(format, dateRange);
          keysCreated++;
        }
      }

      console.log(`[Statistics] Cache reload complete: ${keysCreated} keys created`);
      return { success: true, keysDeleted, keysCreated };
    } catch (error) {
      console.error('Failed to reload statistics cache:', error);
      return { success: false, keysDeleted: 0, keysCreated: 0 };
    }
  }

  /**
   * Get cache statistics for admin dashboard
   */
  static async getCacheStats(): Promise<{
    keyCount: number;
    keys: string[];
    ttl: number;
  }> {
    try {
      const keys = await redisClient.keys(`${CACHE_PREFIX}*`);
      return {
        keyCount: keys.length,
        keys: keys.map((k) => k.replace(CACHE_PREFIX, '')),
        ttl: CACHE_TTL,
      };
    } catch (error) {
      console.error('Failed to get statistics cache stats:', error);
      return { keyCount: 0, keys: [], ttl: CACHE_TTL };
    }
  }
}
