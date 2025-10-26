/**
 * ⚠️ AVERTISSEMENT - Web Scraping
 *
 * Ce scraper est une solution TEMPORAIRE en attendant l'accès à l'API CardMarket.
 *
 * RISQUES:
 * - Peut violer les conditions d'utilisation de CardMarket
 * - Votre IP peut être bannie
 * - La structure HTML peut changer à tout moment
 * - Performances lentes (rate limiting important)
 *
 * RECOMMANDATIONS:
 * - Utiliser uniquement en développement/test
 * - Ne PAS exécuter en production
 * - Respecter le rate limiting (10+ secondes entre requêtes)
 * - Surveiller les changements de structure HTML
 * - Migrer vers l'API dès qu'elle devient disponible
 */
interface ScrapedPrices {
    sell: number | null;
    low: number | null;
    lowExPlus: number | null;
    lowFoil: number | null;
    avg: number | null;
    trend: number | null;
    trendFoil: number | null;
}
/**
 * Ferme le navigateur (à appeler en fin d'import)
 */
export declare function closeBrowser(): Promise<void>;
/**
 * Scrape les prix d'une carte depuis CardMarket
 *
 * @param url URL de la page produit CardMarket
 * @param language Code de langue ('en', 'fr', 'de', 'it')
 * @returns Prix scrapés ou null en cas d'erreur
 */
export declare function scrapeCardMarketPrices(url: string, language?: string): Promise<ScrapedPrices | null>;
/**
 * Scrape les prix pour plusieurs langues
 *
 * @param baseUrl URL de base CardMarket
 * @param languages Langues à scraper
 * @returns Map de langue -> prix
 */
export declare function scrapeMultiLanguagePrices(baseUrl: string, languages?: string[]): Promise<Map<string, ScrapedPrices | null>>;
export {};
//# sourceMappingURL=cardMarketScraper.d.ts.map