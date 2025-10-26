// @ts-nocheck
import puppeteer, { Browser, Page } from 'puppeteer';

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

let browserInstance: Browser | null = null;

/**
 * Initialise le navigateur Puppeteer (réutilisable pour plusieurs requêtes)
 */
async function getBrowser(): Promise<Browser> {
  if (!browserInstance) {
    browserInstance = await puppeteer.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--disable-gpu',
        '--window-size=1920x1080',
      ],
    });
  }
  return browserInstance;
}

/**
 * Ferme le navigateur (à appeler en fin d'import)
 */
export async function closeBrowser(): Promise<void> {
  if (browserInstance) {
    await browserInstance.close();
    browserInstance = null;
  }
}

/**
 * Attendre X millisecondes
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Parse un prix depuis le texte (ex: "€12.50" -> 12.50)
 */
function parsePrice(priceText: string | null): number | null {
  if (!priceText) return null;

  // Supprimer les espaces, symboles de devise, etc.
  const cleaned = priceText
    .replace(/[€$£\s]/g, '')
    .replace(',', '.')
    .trim();

  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? null : parsed;
}

/**
 * Scrape les prix d'une carte depuis CardMarket
 *
 * @param url URL de la page produit CardMarket
 * @param language Code de langue ('en', 'fr', 'de', 'it')
 * @returns Prix scrapés ou null en cas d'erreur
 */
export async function scrapeCardMarketPrices(
  url: string,
  language: string = 'en'
): Promise<ScrapedPrices | null> {
  let page: Page | null = null;

  try {
    const browser = await getBrowser();
    page = await browser.newPage();

    // Configuration du user agent réaliste
    await page.setUserAgent(
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    );

    // Définir la viewport
    await page.setViewport({ width: 1920, height: 1080 });

    // Accepter les cookies si nécessaire
    await page.setExtraHTTPHeaders({
      'Accept-Language': `${language},en;q=0.9`,
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
    });

    console.log(`  Navigating to ${url}...`);

    // Naviguer vers la page avec timeout
    await page.goto(url, {
      waitUntil: 'networkidle2',
      timeout: 30000,
    });

    // Attendre que la page charge (adapter selon la structure HTML)
    await sleep(2000);

    // Scraper les prix depuis la page
    // IMPORTANT: Ces sélecteurs sont basés sur la structure HTML actuelle de CardMarket (Oct 2024)
    // La structure utilise une <dl> (definition list) avec <dt> et <dd>
    const prices = await page.evaluate(() => {
      const result: ScrapedPrices = {
        sell: null,
        low: null,
        lowExPlus: null,
        lowFoil: null,
        avg: null,
        trend: null,
        trendFoil: null,
      };

      try {
        // Chercher la definition list qui contient les prix
        const dlElements = document.querySelectorAll('dl.labeled');

        dlElements.forEach(dl => {
          const dtElements = dl.querySelectorAll('dt');
          const ddElements = dl.querySelectorAll('dd');

          // Parcourir les paires dt/dd
          dtElements.forEach((dt, index) => {
            const label = dt.textContent?.trim().toLowerCase() || '';
            const value = ddElements[index]?.textContent?.trim() || '';

            // Mapper les labels aux champs de prix
            if (label.includes('from')) {
              result.low = value;
            } else if (label.includes('price trend')) {
              result.trend = value;
            } else if (label.includes('30-day') || label.includes('30 day')) {
              result.avg = value;  // Utiliser 30-day comme average
            } else if (label.includes('7-day') || label.includes('7 day')) {
              // 7-day average (optionnel, peut être ignoré)
            } else if (label.includes('1-day') || label.includes('1 day')) {
              // 1-day average (optionnel, peut être ignoré)
            }
          });
        });
      } catch (error) {
        console.error('Error parsing prices:', error);
      }

      return result;
    });

    // Parser les prix (convertir les strings en numbers)
    const parsedPrices: ScrapedPrices = {
      sell: parsePrice(prices.sell as any),
      low: parsePrice(prices.low as any),
      lowExPlus: parsePrice(prices.lowExPlus as any),
      lowFoil: parsePrice(prices.lowFoil as any),
      avg: parsePrice(prices.avg as any),
      trend: parsePrice(prices.trend as any),
      trendFoil: parsePrice(prices.trendFoil as any),
    };

    console.log(`  ✓ Prices scraped successfully`);

    return parsedPrices;

  } catch (error: any) {
    console.error(`  ✗ Error scraping ${url}:`, error.message);
    return null;
  } finally {
    if (page) {
      await page.close();
    }
  }
}

/**
 * Scrape les prix pour plusieurs langues
 *
 * @param baseUrl URL de base CardMarket
 * @param languages Langues à scraper
 * @returns Map de langue -> prix
 */
export async function scrapeMultiLanguagePrices(
  baseUrl: string,
  languages: string[] = ['en', 'fr', 'de', 'it']
): Promise<Map<string, ScrapedPrices | null>> {
  const results = new Map<string, ScrapedPrices | null>();

  for (const language of languages) {
    console.log(`\n  Scraping ${language.toUpperCase()} prices...`);

    // Construire l'URL avec la langue
    const langUrl = baseUrl.replace(/\/(en|fr|de|it)\//, `/${language}/`);

    const prices = await scrapeCardMarketPrices(langUrl, language);
    results.set(language, prices);

    // Rate limiting important: 10 secondes entre chaque langue
    if (languages.indexOf(language) < languages.length - 1) {
      console.log('  Waiting 10 seconds (rate limiting)...');
      await sleep(10000);
    }
  }

  return results;
}
