import { PrismaClient, Prisma } from '@prisma/client';
import {
  downloadCatalog,
  downloadPriceGuide,
  createPriceMap,
  getPricesForProduct,
  createProductNameMap,
  MappedCardMarketPrices,
} from '../services/cardmarket/CardMarketJSONService';

const prisma = new PrismaClient();

/**
 * Mapping des noms de cartes officiels vers les noms CardMarket
 * Pour les cas où CardMarket utilise un nom différent du nom officiel
 */
const CARD_NAME_MAPPINGS: Record<string, string> = {
  'miss bianca - rescue aid society agent': 'miss bianca - international rescue aid society agent',
};

/**
 * Normalise un nom de carte pour la comparaison
 * - Remplace les différents types de tirets par le tiret standard
 * - Remplace les différents types d'apostrophes par l'apostrophe standard
 * - Remplace les différents types de guillemets par les guillemets standards
 */
function normalizeCardName(name: string): string {
  return name
    // Différents types de tirets → tiret standard (U+002D)
    .replace(/[\u2010\u2011\u2012\u2013\u2014\u2015\u2212]/g, '-')
    // Différents types d'apostrophes → apostrophe standard (U+0027)
    .replace(/[\u2018\u2019\u201A\u201B\u2032\u2035]/g, "'")
    // Différents types de guillemets → guillemets standards (U+0022)
    .replace(/[\u201C\u201D\u201E\u201F\u2033\u2036]/g, '"')
    // Guillemets doublés → guillemets simples (CardMarket utilise "" au lieu de ")
    .replace(/""/g, '"')
    // Ellipsis → trois points
    .replace(/\u2026/g, '...')
    // Supprimer les points d'exclamation en fin (CardMarket ne les a pas toujours)
    .replace(/!+$/g, '')
    .toLowerCase();
}

/**
 * Format timestamp pour les logs
 */
function getTimestamp(): string {
  return new Date().toISOString();
}

/**
 * Log avec timestamp
 */
function log(message: string) {
  console.log(`[${getTimestamp()}] ${message}`);
}

/**
 * Log error avec timestamp
 */
function logError(message: string, error?: any) {
  console.error(`[${getTimestamp()}] ❌ ${message}`);
  if (error) {
    console.error(error);
  }
}

/**
 * Met à jour ou crée les prix CardMarket pour une carte et une langue
 */
async function upsertCardMarketPrice(
  cardId: string,
  language: string,
  productId: number,
  prices: MappedCardMarketPrices
) {
  await prisma.cardMarketPrice.upsert({
    where: {
      cardId_language: {
        cardId,
        language,
      },
    },
    create: {
      cardId,
      language,
      productId,
      sell: prices.sell !== null ? new Prisma.Decimal(prices.sell) : null,
      low: prices.low !== null ? new Prisma.Decimal(prices.low) : null,
      lowExPlus: prices.lowExPlus !== null ? new Prisma.Decimal(prices.lowExPlus) : null,
      lowFoil: prices.lowFoil !== null ? new Prisma.Decimal(prices.lowFoil) : null,
      avg: prices.avg !== null ? new Prisma.Decimal(prices.avg) : null,
      trend: prices.trend !== null ? new Prisma.Decimal(prices.trend) : null,
      trendFoil: prices.trendFoil !== null ? new Prisma.Decimal(prices.trendFoil) : null,
      lastUpdated: new Date(),
    },
    update: {
      productId,
      sell: prices.sell !== null ? new Prisma.Decimal(prices.sell) : null,
      low: prices.low !== null ? new Prisma.Decimal(prices.low) : null,
      lowExPlus: prices.lowExPlus !== null ? new Prisma.Decimal(prices.lowExPlus) : null,
      lowFoil: prices.lowFoil !== null ? new Prisma.Decimal(prices.lowFoil) : null,
      avg: prices.avg !== null ? new Prisma.Decimal(prices.avg) : null,
      trend: prices.trend !== null ? new Prisma.Decimal(prices.trend) : null,
      trendFoil: prices.trendFoil !== null ? new Prisma.Decimal(prices.trendFoil) : null,
      lastUpdated: new Date(),
    },
  });
}

/**
 * Script principal d'importation des prix CardMarket via JSON public
 *
 * Utilise les fichiers JSON officiels de CardMarket :
 * - Catalogue produits (pour les noms)
 * - Price guide (pour les prix)
 *
 * Avantages par rapport au scraping :
 * - Rapide : ~1 minute pour toutes les cartes (vs 1.7 heures avec scraping)
 * - Fiable : structure JSON stable
 * - Officiel : fourni par CardMarket
 * - Pas de rate limiting
 * - Support multi-langue (EN, FR, DE, IT)
 */
async function main() {
  try {
    log('═══════════════════════════════════════════════════════════════');
    log('🚀 CARDMARKET PRICES IMPORT (JSON)');
    log('═══════════════════════════════════════════════════════════════');
    log('');

    // Étape 1 : Télécharger les fichiers JSON
    log('📥 Step 1/4: Downloading CardMarket data files...');
    log('');

    const [catalog, priceGuide] = await Promise.all([
      downloadCatalog(),
      downloadPriceGuide(),
    ]);

    log('');
    log(`   ✓ Catalog: ${catalog.length} products`);
    log(`   ✓ Price guide: ${priceGuide.priceGuides.length} entries`);
    log(`   ✓ Price guide version: ${priceGuide.version}`);
    log(`   ✓ Created at: ${priceGuide.createdAt}`);
    log('');

    // Étape 2 : Créer les maps pour un accès rapide
    log('🗺️  Step 2/5: Building price maps...');
    const priceMap = createPriceMap(priceGuide);
    const productNameMap = createProductNameMap(catalog);
    log(`   ✓ Price map ready with ${priceMap.size} entries`);
    log('');

    // Étape 3 : Matcher les cartes sans productId avec le catalogue
    log('🔗 Step 3/5: Matching cards with CardMarket catalog...');
    log('   Finding cards without productId...');

    const cardsWithoutProductId = await prisma.card.findMany({
      where: {
        cardMarketUrl: { not: null },
        cardMarketProductId: null,
      },
      select: {
        id: true,
        translations: {
          where: { language: 'en' },
          select: { fullName: true },
        },
      },
    });

    log(`   ✓ Found ${cardsWithoutProductId.length} cards without productId`);

    if (cardsWithoutProductId.length > 0) {
      log('   Matching cards with catalog by name...');

      let matchedCount = 0;
      let unmatchedCount = 0;
      const unmatchedCards: { id: string; name: string }[] = [];

      for (const card of cardsWithoutProductId) {
        const cardName = card.translations[0]?.fullName;
        if (!cardName) {
          unmatchedCount++;
          unmatchedCards.push({ id: card.id, name: '(no English translation)' });
          continue;
        }

        // Chercher dans le catalogue par nom exact (normalisé)
        const normalizedCardName = normalizeCardName(cardName);
        // Vérifier si un mapping existe pour ce nom
        const mappedName = CARD_NAME_MAPPINGS[normalizedCardName] || normalizedCardName;
        const catalogProduct = catalog.find(p =>
          normalizeCardName(p.name) === mappedName
        );

        if (catalogProduct) {
          // Mettre à jour le productId
          await prisma.card.update({
            where: { id: card.id },
            data: { cardMarketProductId: catalogProduct.idProduct },
          });
          matchedCount++;
        } else {
          unmatchedCount++;
          unmatchedCards.push({ id: card.id, name: cardName });
        }
      }

      log(`   ✓ Matched ${matchedCount} cards with catalog`);
      if (unmatchedCount > 0) {
        log(`   ⚠ Could not match ${unmatchedCount} cards (name mismatch)`);
        log('');
        log('   Unmatched cards:');
        for (const card of unmatchedCards) {
          log(`     - ${card.name} (${card.id})`);
        }
      }
    }
    log('');

    // Étape 4 : Récupérer toutes les cartes avec un productId
    log('🔍 Step 4/5: Fetching cards from database...');
    const cards = await prisma.card.findMany({
      where: {
        cardMarketProductId: {
          not: null,
        },
      },
      select: {
        id: true,
        cardMarketProductId: true,
        translations: {
          where: {
            language: 'en',
          },
          select: {
            fullName: true,
          },
        },
      },
    });

    log(`   ✓ Found ${cards.length} cards with CardMarket productId`);
    log('');

    // Étape 5 : Importer les prix
    log('💰 Step 5/5: Importing prices...');
    log('   Languages: EN, FR, DE, IT');
    log('');

    let processedCount = 0;
    let skippedCount = 0;
    let errorCount = 0;
    const languages = ['en', 'fr', 'de', 'it'];

    for (const card of cards) {
      try {
        const productId = card.cardMarketProductId!;
        const cardName = card.translations[0]?.fullName || 'Unknown';
        const productName = productNameMap.get(productId) || 'Unknown';

        // Récupérer les prix pour ce productId
        const prices = getPricesForProduct(productId, priceMap);

        if (!prices) {
          skippedCount++;
          continue;
        }

        // Importer pour toutes les langues
        // Note : Le price guide ne contient qu'un seul prix par produit,
        // on le duplique pour toutes les langues (comme avec le scraping)
        for (const language of languages) {
          await upsertCardMarketPrice(card.id, language, productId, prices);
        }

        processedCount++;

        // Log de progression tous les 50 cartes
        if (processedCount % 50 === 0) {
          log(`   📊 Progress: ${processedCount}/${cards.length} cards processed`);
        }

      } catch (error) {
        errorCount++;
        logError(`Error processing card ${card.id}:`, error instanceof Error ? error.message : error);
      }
    }

    // Summary
    log('');
    log('═══════════════════════════════════════════════════════════════');
    log('📊 IMPORT SUMMARY');
    log('═══════════════════════════════════════════════════════════════');
    log('');
    log(`  Total cards with productId: ${cards.length}`);
    log(`  Successfully processed: ${processedCount}`);
    log(`  Prices imported per language: ${processedCount * languages.length}`);
    log(`  Skipped (no prices found): ${skippedCount}`);
    log(`  Errors: ${errorCount}`);
    log('');

    if (processedCount > 0) {
      const totalPricesImported = processedCount * languages.length;
      log(`✅ Import completed successfully!`);
      log(`   ${totalPricesImported} price entries updated (${processedCount} cards × ${languages.length} languages)`);
    } else {
      log('⚠️  No prices were imported. Check if cards have cardMarketProductId set.');
    }

    log('');
    log('═══════════════════════════════════════════════════════════════');

  } catch (error) {
    logError('Fatal error during import:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Exécuter le script
main();
