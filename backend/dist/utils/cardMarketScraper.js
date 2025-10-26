"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.closeBrowser = closeBrowser;
exports.scrapeCardMarketPrices = scrapeCardMarketPrices;
exports.scrapeMultiLanguagePrices = scrapeMultiLanguagePrices;
// @ts-nocheck
const puppeteer_1 = __importDefault(require("puppeteer"));
let browserInstance = null;
/**
 * Initialise le navigateur Puppeteer (réutilisable pour plusieurs requêtes)
 */
async function getBrowser() {
    if (!browserInstance) {
        browserInstance = await puppeteer_1.default.launch({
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
async function closeBrowser() {
    if (browserInstance) {
        await browserInstance.close();
        browserInstance = null;
    }
}
/**
 * Attendre X millisecondes
 */
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}
/**
 * Parse un prix depuis le texte (ex: "€12.50" -> 12.50)
 */
function parsePrice(priceText) {
    if (!priceText)
        return null;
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
async function scrapeCardMarketPrices(url, language = 'en') {
    let page = null;
    try {
        const browser = await getBrowser();
        page = await browser.newPage();
        // Configuration du user agent réaliste
        await page.setUserAgent('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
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
            const result = {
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
                        }
                        else if (label.includes('price trend')) {
                            result.trend = value;
                        }
                        else if (label.includes('30-day') || label.includes('30 day')) {
                            result.avg = value; // Utiliser 30-day comme average
                        }
                        else if (label.includes('7-day') || label.includes('7 day')) {
                            // 7-day average (optionnel, peut être ignoré)
                        }
                        else if (label.includes('1-day') || label.includes('1 day')) {
                            // 1-day average (optionnel, peut être ignoré)
                        }
                    });
                });
            }
            catch (error) {
                console.error('Error parsing prices:', error);
            }
            return result;
        });
        // Parser les prix (convertir les strings en numbers)
        const parsedPrices = {
            sell: parsePrice(prices.sell),
            low: parsePrice(prices.low),
            lowExPlus: parsePrice(prices.lowExPlus),
            lowFoil: parsePrice(prices.lowFoil),
            avg: parsePrice(prices.avg),
            trend: parsePrice(prices.trend),
            trendFoil: parsePrice(prices.trendFoil),
        };
        console.log(`  ✓ Prices scraped successfully`);
        return parsedPrices;
    }
    catch (error) {
        console.error(`  ✗ Error scraping ${url}:`, error.message);
        return null;
    }
    finally {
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
async function scrapeMultiLanguagePrices(baseUrl, languages = ['en', 'fr', 'de', 'it']) {
    const results = new Map();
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
//# sourceMappingURL=cardMarketScraper.js.map