import { prisma } from '../../config/database';
import { redisClient } from '../../config/redis';

// Supported languages
const LANGUAGES = ['en', 'fr', 'de', 'it'] as const;
type Language = (typeof LANGUAGES)[number];

// Types for cached data
export interface CachedSetTranslation {
  language: string;
  name: string;
}

export interface CachedSet {
  id: string;
  number: number;
  setCode: string;
  type: string;
  releaseDate: string | null;
  prereleaseDate: string | null;
  hasAllCards: boolean;
  coreAllowed: boolean;
  infinityAllowed: boolean;
  translations: Record<string, CachedSetTranslation>;
}

export interface CachedAbility {
  id: string;
  keyEn: string;
  translations: Record<string, string>; // language -> name
}

export interface CachedSubtype {
  id: string;
  keyEn: string;
  translations: Record<string, string>; // language -> name
}

export interface ReferenceDataStats {
  setCount: number;
  abilityCount: number;
  subtypeCount: number;
  lastReload: string | null;
  isWarmedUp: boolean;
}

// Redis key prefixes
const KEYS = {
  SETS_ALL: 'refdata:sets:all',
  SET_BY_CODE: 'refdata:sets:code:',
  ABILITIES_ALL: 'refdata:abilities:all',
  ABILITIES_BY_LANG: 'refdata:abilities:lang:',
  SUBTYPES_ALL: 'refdata:subtypes:all',
  SUBTYPES_BY_LANG: 'refdata:subtypes:lang:',
  META: 'refdata:meta',
} as const;

// TTL for cache entries (7 days - reference data rarely changes)
const CACHE_TTL = 604800; // 7 days in seconds

export class ReferenceDataCacheService {
  private static isWarmedUp = false;

  /**
   * Warm up the cache by loading all reference data from the database
   * Should be called on server startup
   * Skips loading if cache already exists in Redis
   */
  static async warmupCache(): Promise<void> {
    console.log('[RefDataCache] Checking cache status...');
    const startTime = Date.now();

    try {
      // Check if cache already exists in Redis
      const existingSets = await redisClient.exists(KEYS.SETS_ALL);

      if (existingSets) {
        console.log('[RefDataCache] Cache already exists, skipping warmup');
        this.isWarmedUp = true;
        return;
      }

      console.log('[RefDataCache] Cache empty, loading from database...');
      await Promise.all([
        this.loadSetsToCache(),
        this.loadAbilitiesToCache(),
        this.loadSubtypesToCache(),
      ]);

      // Store metadata
      await redisClient.hSet(KEYS.META, {
        lastReload: new Date().toISOString(),
      });
      await redisClient.expire(KEYS.META, CACHE_TTL);

      this.isWarmedUp = true;

      const duration = Date.now() - startTime;
      console.log(`[RefDataCache] Cache warmup completed in ${duration}ms`);
    } catch (error) {
      console.error('[RefDataCache] Cache warmup failed:', error);
      // Don't throw - allow server to start in DB-only mode
    }
  }

  /**
   * Reload the cache (clear and reload all reference data)
   */
  static async reloadCache(): Promise<{ success: boolean; stats: ReferenceDataStats }> {
    console.log('[RefDataCache] Starting cache reload...');
    const startTime = Date.now();

    try {
      // Clear existing cache keys
      await this.clearCache();

      // Reload all data
      await Promise.all([
        this.loadSetsToCache(),
        this.loadAbilitiesToCache(),
        this.loadSubtypesToCache(),
      ]);

      // Store metadata
      await redisClient.hSet(KEYS.META, {
        lastReload: new Date().toISOString(),
      });
      await redisClient.expire(KEYS.META, CACHE_TTL);

      this.isWarmedUp = true;

      const duration = Date.now() - startTime;
      console.log(`[RefDataCache] Cache reload completed in ${duration}ms`);

      const stats = await this.getCacheStats();
      return { success: true, stats };
    } catch (error) {
      console.error('[RefDataCache] Cache reload failed:', error);
      return {
        success: false,
        stats: { setCount: 0, abilityCount: 0, subtypeCount: 0, lastReload: null, isWarmedUp: false },
      };
    }
  }

  /**
   * Load all sets to cache
   */
  private static async loadSetsToCache(): Promise<void> {
    const sets = await prisma.set.findMany({
      include: {
        translations: true,
      },
      orderBy: { number: 'asc' },
    });

    console.log(`[RefDataCache] Loading ${sets.length} sets to cache...`);

    const pipeline = redisClient.multi();
    const cachedSets: CachedSet[] = [];

    for (const set of sets) {
      const translations: Record<string, CachedSetTranslation> = {};
      for (const t of set.translations) {
        translations[t.language] = {
          language: t.language,
          name: t.name,
        };
      }

      const cachedSet: CachedSet = {
        id: set.id,
        number: set.number,
        setCode: set.setCode,
        type: set.type,
        releaseDate: set.releaseDate?.toISOString() || null,
        prereleaseDate: set.prereleaseDate?.toISOString() || null,
        hasAllCards: set.hasAllCards,
        coreAllowed: set.coreAllowed,
        infinityAllowed: set.infinityAllowed,
        translations,
      };

      cachedSets.push(cachedSet);

      // Store individual set by code
      pipeline.setEx(`${KEYS.SET_BY_CODE}${set.setCode}`, CACHE_TTL, JSON.stringify(cachedSet));
    }

    // Store all sets
    pipeline.setEx(KEYS.SETS_ALL, CACHE_TTL, JSON.stringify(cachedSets));

    await pipeline.exec();
  }

  /**
   * Load all abilities to cache
   */
  private static async loadAbilitiesToCache(): Promise<void> {
    const abilities = await prisma.ability.findMany({
      include: {
        translations: true,
      },
      orderBy: { keyEn: 'asc' },
    });

    console.log(`[RefDataCache] Loading ${abilities.length} abilities to cache...`);

    const pipeline = redisClient.multi();
    const cachedAbilities: CachedAbility[] = [];

    // Also prepare abilities grouped by language for autocomplete
    const abilitiesByLang: Record<Language, string[]> = {
      en: [],
      fr: [],
      de: [],
      it: [],
    };

    for (const ability of abilities) {
      const translations: Record<string, string> = {};
      for (const t of ability.translations) {
        translations[t.language] = t.name;
        if (LANGUAGES.includes(t.language as Language)) {
          abilitiesByLang[t.language as Language].push(t.name);
        }
      }

      cachedAbilities.push({
        id: ability.id,
        keyEn: ability.keyEn,
        translations,
      });
    }

    // Store all abilities
    pipeline.setEx(KEYS.ABILITIES_ALL, CACHE_TTL, JSON.stringify(cachedAbilities));

    // Store abilities by language (sorted for autocomplete)
    for (const lang of LANGUAGES) {
      const sortedNames = abilitiesByLang[lang].sort((a, b) => a.localeCompare(b));
      pipeline.setEx(`${KEYS.ABILITIES_BY_LANG}${lang}`, CACHE_TTL, JSON.stringify(sortedNames));
    }

    await pipeline.exec();
  }

  /**
   * Load all subtypes to cache
   */
  private static async loadSubtypesToCache(): Promise<void> {
    const subtypes = await prisma.subtype.findMany({
      include: {
        translations: true,
      },
      orderBy: { keyEn: 'asc' },
    });

    console.log(`[RefDataCache] Loading ${subtypes.length} subtypes to cache...`);

    const pipeline = redisClient.multi();
    const cachedSubtypes: CachedSubtype[] = [];

    // Also prepare subtypes grouped by language for autocomplete
    const subtypesByLang: Record<Language, string[]> = {
      en: [],
      fr: [],
      de: [],
      it: [],
    };

    for (const subtype of subtypes) {
      const translations: Record<string, string> = {};
      for (const t of subtype.translations) {
        translations[t.language] = t.name;
        if (LANGUAGES.includes(t.language as Language)) {
          subtypesByLang[t.language as Language].push(t.name);
        }
      }

      cachedSubtypes.push({
        id: subtype.id,
        keyEn: subtype.keyEn,
        translations,
      });
    }

    // Store all subtypes
    pipeline.setEx(KEYS.SUBTYPES_ALL, CACHE_TTL, JSON.stringify(cachedSubtypes));

    // Store subtypes by language (sorted for autocomplete)
    for (const lang of LANGUAGES) {
      const sortedNames = subtypesByLang[lang].sort((a, b) => a.localeCompare(b));
      pipeline.setEx(`${KEYS.SUBTYPES_BY_LANG}${lang}`, CACHE_TTL, JSON.stringify(sortedNames));
    }

    await pipeline.exec();
  }

  /**
   * Clear all cache keys
   */
  private static async clearCache(): Promise<void> {
    const patterns = [
      `${KEYS.SET_BY_CODE}*`,
      KEYS.SETS_ALL,
      KEYS.ABILITIES_ALL,
      `${KEYS.ABILITIES_BY_LANG}*`,
      KEYS.SUBTYPES_ALL,
      `${KEYS.SUBTYPES_BY_LANG}*`,
      KEYS.META,
    ];

    for (const pattern of patterns) {
      if (pattern.includes('*')) {
        const keys = await redisClient.keys(pattern);
        if (keys.length > 0) {
          await redisClient.del(keys);
        }
      } else {
        await redisClient.del(pattern);
      }
    }
  }

  // ============================================
  // SETS
  // ============================================

  /**
   * Get all sets with all translations (for admin data page)
   */
  static async getAllSetsWithAllTranslations(): Promise<CachedSet[]> {
    try {
      const cached = await redisClient.get(KEYS.SETS_ALL);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (error) {
      console.error('[RefDataCache] Error reading sets from cache:', error);
    }

    // Fallback to database
    const sets = await prisma.set.findMany({
      include: { translations: true },
      orderBy: { number: 'asc' },
    });

    return sets.map((set) => {
      const translations: Record<string, CachedSetTranslation> = {};
      for (const t of set.translations) {
        translations[t.language] = {
          language: t.language,
          name: t.name,
        };
      }
      return {
        id: set.id,
        number: set.number,
        setCode: set.setCode,
        type: set.type,
        releaseDate: set.releaseDate?.toISOString() || null,
        prereleaseDate: set.prereleaseDate?.toISOString() || null,
        hasAllCards: set.hasAllCards,
        coreAllowed: set.coreAllowed,
        infinityAllowed: set.infinityAllowed,
        translations,
      };
    });
  }

  /**
   * Get all sets from cache
   */
  static async getAllSets(language: string = 'en'): Promise<{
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
  }[]> {
    try {
      const cached = await redisClient.get(KEYS.SETS_ALL);
      if (cached) {
        const sets: CachedSet[] = JSON.parse(cached);
        return sets.map((set) => ({
          id: set.id,
          number: set.number,
          setCode: set.setCode,
          type: set.type,
          name: set.translations[language]?.name || set.translations['en']?.name || '',
          releaseDate: set.releaseDate,
          prereleaseDate: set.prereleaseDate,
          hasAllCards: set.hasAllCards,
          coreAllowed: set.coreAllowed,
          infinityAllowed: set.infinityAllowed,
        }));
      }
    } catch (error) {
      console.error('[RefDataCache] Error reading sets from cache:', error);
    }

    // Fallback to database
    return this.fetchSetsFromDb(language);
  }

  /**
   * Get a set by code from cache
   */
  static async getSetByCode(
    setCode: string,
    language: string = 'en'
  ): Promise<{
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
  } | null> {
    try {
      const cached = await redisClient.get(`${KEYS.SET_BY_CODE}${setCode}`);
      if (cached) {
        const set: CachedSet = JSON.parse(cached);
        return {
          id: set.id,
          number: set.number,
          setCode: set.setCode,
          type: set.type,
          name: set.translations[language]?.name || set.translations['en']?.name || '',
          releaseDate: set.releaseDate,
          prereleaseDate: set.prereleaseDate,
          hasAllCards: set.hasAllCards,
          coreAllowed: set.coreAllowed,
          infinityAllowed: set.infinityAllowed,
        };
      }
    } catch (error) {
      console.error('[RefDataCache] Error reading set from cache:', error);
    }

    // Fallback to database
    return this.fetchSetByCodeFromDb(setCode, language);
  }

  /**
   * Get a set by code from cache with all translations
   * Returns the full CachedSet with translations as array (for API responses)
   */
  static async getSetByCodeWithTranslations(
    setCode: string
  ): Promise<{
    id: string;
    number: number;
    setCode: string;
    type: string;
    releaseDate: string | null;
    prereleaseDate: string | null;
    hasAllCards: boolean;
    coreAllowed: boolean;
    infinityAllowed: boolean;
    translations: Array<{ language: string; name: string }>;
  } | null> {
    try {
      const cached = await redisClient.get(`${KEYS.SET_BY_CODE}${setCode}`);
      if (cached) {
        const set: CachedSet = JSON.parse(cached);
        return {
          id: set.id,
          number: set.number,
          setCode: set.setCode,
          type: set.type,
          releaseDate: set.releaseDate,
          prereleaseDate: set.prereleaseDate,
          hasAllCards: set.hasAllCards,
          coreAllowed: set.coreAllowed,
          infinityAllowed: set.infinityAllowed,
          translations: Object.values(set.translations).map(t => ({
            language: t.language,
            name: t.name,
          })),
        };
      }
    } catch (error) {
      console.error('[RefDataCache] Error reading set from cache:', error);
    }

    // Fallback to database
    const set = await prisma.set.findUnique({
      where: { setCode },
      include: { translations: true },
    });

    if (!set) return null;

    return {
      id: set.id,
      number: set.number,
      setCode: set.setCode,
      type: set.type,
      releaseDate: set.releaseDate?.toISOString() || null,
      prereleaseDate: set.prereleaseDate?.toISOString() || null,
      hasAllCards: set.hasAllCards,
      coreAllowed: set.coreAllowed,
      infinityAllowed: set.infinityAllowed,
      translations: set.translations.map(t => ({
        language: t.language,
        name: t.name,
      })),
    };
  }

  private static async fetchSetsFromDb(language: string) {
    const sets = await prisma.set.findMany({
      include: {
        translations: {
          where: { language },
        },
      },
      orderBy: { number: 'asc' },
    });

    return sets.map((set) => ({
      id: set.id,
      number: set.number,
      setCode: set.setCode,
      type: set.type,
      name: set.translations[0]?.name || '',
      releaseDate: set.releaseDate?.toISOString() || null,
      prereleaseDate: set.prereleaseDate?.toISOString() || null,
      hasAllCards: set.hasAllCards,
      coreAllowed: set.coreAllowed,
      infinityAllowed: set.infinityAllowed,
    }));
  }

  private static async fetchSetByCodeFromDb(setCode: string, language: string) {
    const set = await prisma.set.findUnique({
      where: { setCode },
      include: {
        translations: {
          where: { language },
        },
      },
    });

    if (!set) return null;

    return {
      id: set.id,
      number: set.number,
      setCode: set.setCode,
      type: set.type,
      name: set.translations[0]?.name || '',
      releaseDate: set.releaseDate?.toISOString() || null,
      prereleaseDate: set.prereleaseDate?.toISOString() || null,
      hasAllCards: set.hasAllCards,
      coreAllowed: set.coreAllowed,
      infinityAllowed: set.infinityAllowed,
    };
  }

  // ============================================
  // ABILITIES
  // ============================================

  /**
   * Get all abilities from cache
   */
  static async getAllAbilities(): Promise<CachedAbility[]> {
    try {
      const cached = await redisClient.get(KEYS.ABILITIES_ALL);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (error) {
      console.error('[RefDataCache] Error reading abilities from cache:', error);
    }

    // Fallback to database
    return this.fetchAbilitiesFromDb();
  }

  /**
   * Get ability names for a specific language (for autocomplete)
   */
  static async getAbilityNames(language: string = 'en'): Promise<string[]> {
    const lang = LANGUAGES.includes(language as Language) ? language : 'en';

    try {
      const cached = await redisClient.get(`${KEYS.ABILITIES_BY_LANG}${lang}`);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (error) {
      console.error('[RefDataCache] Error reading ability names from cache:', error);
    }

    // Fallback to database
    const abilities = await prisma.abilityTranslation.findMany({
      where: { language: lang },
      select: { name: true },
      orderBy: { name: 'asc' },
    });
    return abilities.map((a) => a.name);
  }

  /**
   * Search abilities by name (for autocomplete)
   */
  static async searchAbilities(query: string, language: string = 'en', limit: number = 3): Promise<string[]> {
    const names = await this.getAbilityNames(language);
    const searchPattern = query.toLowerCase();

    return names
      .filter((name) => name.toLowerCase().includes(searchPattern))
      .sort((a, b) => {
        // Prioritize names that start with the query
        const aStarts = a.toLowerCase().startsWith(searchPattern);
        const bStarts = b.toLowerCase().startsWith(searchPattern);
        if (aStarts && !bStarts) return -1;
        if (!aStarts && bStarts) return 1;
        return a.localeCompare(b);
      })
      .slice(0, limit);
  }

  private static async fetchAbilitiesFromDb(): Promise<CachedAbility[]> {
    const abilities = await prisma.ability.findMany({
      include: { translations: true },
      orderBy: { keyEn: 'asc' },
    });

    return abilities.map((ability) => {
      const translations: Record<string, string> = {};
      for (const t of ability.translations) {
        translations[t.language] = t.name;
      }
      return {
        id: ability.id,
        keyEn: ability.keyEn,
        translations,
      };
    });
  }

  // ============================================
  // SUBTYPES
  // ============================================

  /**
   * Get all subtypes from cache
   */
  static async getAllSubtypes(): Promise<CachedSubtype[]> {
    try {
      const cached = await redisClient.get(KEYS.SUBTYPES_ALL);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (error) {
      console.error('[RefDataCache] Error reading subtypes from cache:', error);
    }

    // Fallback to database
    return this.fetchSubtypesFromDb();
  }

  /**
   * Get subtype names for a specific language (for autocomplete)
   */
  static async getSubtypeNames(language: string = 'en'): Promise<string[]> {
    const lang = LANGUAGES.includes(language as Language) ? language : 'en';

    try {
      const cached = await redisClient.get(`${KEYS.SUBTYPES_BY_LANG}${lang}`);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (error) {
      console.error('[RefDataCache] Error reading subtype names from cache:', error);
    }

    // Fallback to database
    const subtypes = await prisma.subtypeTranslation.findMany({
      where: { language: lang },
      select: { name: true },
      orderBy: { name: 'asc' },
    });
    return subtypes.map((s) => s.name);
  }

  /**
   * Search subtypes by name (for autocomplete)
   */
  static async searchSubtypes(query: string, language: string = 'en', limit: number = 3): Promise<string[]> {
    const names = await this.getSubtypeNames(language);
    const searchPattern = query.toLowerCase();

    return names
      .filter((name) => name.toLowerCase().includes(searchPattern))
      .sort((a, b) => {
        // Prioritize names that start with the query
        const aStarts = a.toLowerCase().startsWith(searchPattern);
        const bStarts = b.toLowerCase().startsWith(searchPattern);
        if (aStarts && !bStarts) return -1;
        if (!aStarts && bStarts) return 1;
        return a.localeCompare(b);
      })
      .slice(0, limit);
  }

  private static async fetchSubtypesFromDb(): Promise<CachedSubtype[]> {
    const subtypes = await prisma.subtype.findMany({
      include: { translations: true },
      orderBy: { keyEn: 'asc' },
    });

    return subtypes.map((subtype) => {
      const translations: Record<string, string> = {};
      for (const t of subtype.translations) {
        translations[t.language] = t.name;
      }
      return {
        id: subtype.id,
        keyEn: subtype.keyEn,
        translations,
      };
    });
  }

  // ============================================
  // STATS
  // ============================================

  /**
   * Get cache statistics
   */
  static async getCacheStats(): Promise<ReferenceDataStats> {
    try {
      const meta = await redisClient.hGetAll(KEYS.META);

      const [setsJson, abilitiesJson, subtypesJson] = await Promise.all([
        redisClient.get(KEYS.SETS_ALL),
        redisClient.get(KEYS.ABILITIES_ALL),
        redisClient.get(KEYS.SUBTYPES_ALL),
      ]);

      const setCount = setsJson ? JSON.parse(setsJson).length : 0;
      const abilityCount = abilitiesJson ? JSON.parse(abilitiesJson).length : 0;
      const subtypeCount = subtypesJson ? JSON.parse(subtypesJson).length : 0;

      return {
        setCount,
        abilityCount,
        subtypeCount,
        lastReload: meta.lastReload || null,
        isWarmedUp: this.isWarmedUp,
      };
    } catch (error) {
      console.error('[RefDataCache] Error getting cache stats:', error);
      return {
        setCount: 0,
        abilityCount: 0,
        subtypeCount: 0,
        lastReload: null,
        isWarmedUp: this.isWarmedUp,
      };
    }
  }

  /**
   * Check if cache is warmed up
   */
  static isReady(): boolean {
    return this.isWarmedUp;
  }
}
