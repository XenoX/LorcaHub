"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const cardMarketScraper_1 = require("../utils/cardMarketScraper");
const redis_1 = require("../config/redis");
const prisma = new client_1.PrismaClient();
/**
 * Attendre X millisecondes (pour rate limiting)
 */
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}
/**
 * Génère un délai aléatoire entre min et max secondes
 * Rend le scraping plus "humain" et moins détectable
 */
function getRandomDelay(minSeconds, maxSeconds) {
    return (minSeconds + Math.random() * (maxSeconds - minSeconds)) * 1000;
}
/**
 * Met à jour ou crée les prix CardMarket pour une carte et une langue
 */
async function upsertCardMarketPrice(cardId, language, prices) {
    await prisma.cardMarketPrice.upsert({
        where: {
            cardId_language: {
                cardId,
                language
            }
        },
        create: {
            cardId,
            language,
            productId: 0, // ProductId non utilisé avec le scraping
            sell: prices.sell,
            low: prices.low,
            lowExPlus: prices.lowExPlus,
            lowFoil: prices.lowFoil,
            avg: prices.avg,
            trend: prices.trend,
            trendFoil: prices.trendFoil,
            lastUpdated: new Date()
        },
        update: {
            sell: prices.sell,
            low: prices.low,
            lowExPlus: prices.lowExPlus,
            lowFoil: prices.lowFoil,
            avg: prices.avg,
            trend: prices.trend,
            trendFoil: prices.trendFoil,
            lastUpdated: new Date()
        }
    });
}
/**
 * Script principal d'importation des prix CardMarket via Web Scraping
 *
 * ⚠️ AVERTISSEMENT: Ce script utilise le web scraping comme solution temporaire.
 * - Peut violer les conditions d'utilisation de CardMarket
 * - Votre IP peut être bannie si vous abusez
 * - La structure HTML peut changer à tout moment
 * - Performances lentes (rate limiting important)
 *
 * OPTIMISATIONS ACTUELLES:
 * - Import uniquement des prix en ANGLAIS (réduit les requêtes de 75%)
 * - Skip des cartes mises à jour il y a moins de 6 heures
 * - Rate limiting: délai aléatoire de 5-7 secondes par carte (simule comportement humain)
 * - Durée estimée: ~1.7 heures pour 1000 cartes (première exécution)
 *
 * RECOMMANDATIONS:
 * - Exécuter uniquement en dehors des heures de pointe
 * - Ne pas exécuter trop fréquemment (max 1 fois par jour)
 * - Surveiller les logs pour détecter les changements de structure
 * - Migrer vers l'API dès qu'elle devient disponible
 */
async function main() {
    try {
        console.log('🚀 Starting CardMarket prices import (WEB SCRAPING)\n');
        console.log('📝 Importing ENGLISH prices only (to reduce requests)');
        console.log('⏭️  Skipping cards updated in the last 6 hours\n');
        console.log('⚠️  Please use responsibly - see warnings in script comments\n');
        // Récupérer toutes les cartes avec une URL CardMarket
        const cards = await prisma.card.findMany({
            where: {
                cardMarketUrl: {
                    not: null
                }
            },
            select: {
                id: true,
                cardMarketUrl: true,
                translations: {
                    select: {
                        language: true,
                        fullName: true
                    }
                },
                cardMarketPrices: {
                    where: {
                        language: 'en'
                    },
                    select: {
                        lastUpdated: true
                    }
                }
            }
        });
        console.log(`Found ${cards.length} cards with CardMarket URLs\n`);
        let processedCount = 0;
        let errorCount = 0;
        let skippedCount = 0;
        for (const card of cards) {
            try {
                console.log(`[${processedCount + 1}/${cards.length}] Processing card...`);
                if (!card.cardMarketUrl) {
                    console.log(`  ⚠ No CardMarket URL, skipping`);
                    skippedCount++;
                    continue;
                }
                // Scraper uniquement les prix en ANGLAIS pour réduire les requêtes
                // Les autres langues seront importées quand l'API sera disponible
                const language = 'en';
                // Vérifier si les prix ont été mis à jour récemment (moins de 6 heures)
                if (card.cardMarketPrices.length > 0) {
                    const lastUpdated = card.cardMarketPrices[0].lastUpdated;
                    const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
                    if (lastUpdated > sixHoursAgo) {
                        const hoursSinceUpdate = ((Date.now() - lastUpdated.getTime()) / (60 * 60 * 1000)).toFixed(1);
                        console.log(`  ⏭️  Prices updated ${hoursSinceUpdate}h ago, skipping`);
                        skippedCount++;
                        continue;
                    }
                }
                console.log(`  Scraping English prices...`);
                // Construire l'URL en anglais
                const langUrl = card.cardMarketUrl.replace(/\/(en|fr|de|it)\//, `/${language}/`);
                // Scraper les prix
                const prices = await (0, cardMarketScraper_1.scrapeCardMarketPrices)(langUrl, language);
                if (prices) {
                    // Sauvegarder dans la base de données
                    await upsertCardMarketPrice(card.id, language, prices);
                    console.log(`  ✓ Prices saved for ${language.toUpperCase()}`);
                }
                else {
                    console.log(`  ⚠ No prices found for ${language.toUpperCase()}`);
                }
                // Rate limiting IMPORTANT: délai aléatoire pour simuler un comportement humain
                const delay = getRandomDelay(5, 7);
                const delaySeconds = (delay / 1000).toFixed(1);
                console.log(`  ⏳ Waiting ${delaySeconds} seconds (rate limiting)...`);
                await sleep(delay);
                processedCount++;
                console.log('');
            }
            catch (error) {
                console.error(`  ✗ Error processing card:`, error);
                errorCount++;
                console.log('');
            }
        }
        console.log('\n' + '='.repeat(50));
        console.log('📊 Import Summary:');
        console.log(`  Total cards: ${cards.length}`);
        console.log(`  Successfully processed: ${processedCount}`);
        console.log(`  Skipped: ${skippedCount}`);
        console.log(`  Errors: ${errorCount}`);
        console.log('='.repeat(50));
        // Clear Redis cache to ensure fresh data is served
        console.log('\n🗑️  Clearing Redis cache...');
        await redis_1.redisClient.flushAll();
        console.log('✅ Redis cache cleared');
    }
    catch (error) {
        console.error('Fatal error during import:', error);
        process.exit(1);
    }
    finally {
        await (0, cardMarketScraper_1.closeBrowser)();
        await prisma.$disconnect();
        await redis_1.redisClient.quit();
    }
}
// Exécuter le script
main();
//# sourceMappingURL=importCardMarketPrices.js.map