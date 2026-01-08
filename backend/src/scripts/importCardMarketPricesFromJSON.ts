import { PrismaClient, Prisma } from '@prisma/client';
import {
  downloadCatalog,
  downloadPriceGuide,
  createPriceMap,
  getPricesForProduct,
  createProductNameMap,
  MappedCardMarketPrices,
} from '../services/cardmarket/CardMarketJSONService';
import { CardPriceCacheService } from '../services/cards/CardPriceCacheService';
import { connectRedis, redisClient } from '../config/redis';

const prisma = new PrismaClient();

/**
 * Mapping des noms de cartes officiels vers les noms CardMarket
 * Pour les cas où CardMarket utilise un nom différent du nom officiel
 */
const CARD_NAME_MAPPINGS: Record<string, string> = {
  'miss bianca - rescue aid society agent': 'miss bianca - international rescue aid society agent',
};

/**
 * Mapping des setCode LorcaHub vers les idExpansion CardMarket
 * Ceci permet d'éviter de confondre les cartes standards avec les promos
 */
const SET_TO_EXPANSION_MAP: Record<string, number> = {
  '1': 5434,      // The First Chapter
  '2': 5502,      // Rise of the Floodborn
  '3': 5567,      // Into the Inklands
  '4': 5697,      // Ursula's Return
  '5': 5792,      // Shimmering Skies
  '6': 5895,      // Azurite Sea
  '7': 6013,      // Archazia's Island
  '8': 6087,      // Return of the Jester
  '9': 6170,      // Fabled
  '10': 6339,     // World Wonders
  'gateway1': 5823, // Gateway Set
};

/**
 * Mapping des variants promo vers les idExpansion CardMarket Promos
 * Les cartes promo ont un variant (p1, p2, p3, c1, c2, d23) qui indique le type de promo
 */
const PROMO_VARIANT_TO_EXPANSION: Record<string, number> = {
  'p1': 5853,     // Promos Year 1
  'p2': 5844,     // Promos Year 2
  'p3': 6208,     // Promos Year 3
  'c1': 5823,     // Challenge Promos (same as Gateway Set)
  'c2': 5823,     // Challenge Promos (same as Gateway Set)
  'd23': 5853,    // D23 Expo 2024 Collectors Set (same expansion as Promos Year 1)
};

/**
 * Détermine l'expansion CardMarket pour une carte
 * Priorité: variant promo > setCode standard
 */
function getExpansionForCard(card: { setCode: string; variant?: string | null }): number | undefined {
  // Si c'est une carte promo (variant p1, p2, p3, c1, c2, d23...), utiliser l'expansion promo
  if (card.variant && PROMO_VARIANT_TO_EXPANSION[card.variant]) {
    return PROMO_VARIANT_TO_EXPANSION[card.variant];
  }
  // Sinon, utiliser l'expansion standard basée sur setCode
  return SET_TO_EXPANSION_MAP[card.setCode];
}

/**
 * Vérifie si l'URL CardMarket correspond à une variante V2 ou plus (Enchanted, Iconic, Epic)
 * V1 = version de base (Legendary, Rare), V2+ = versions spéciales
 */
function isVariantUrl(url: string): boolean {
  const match = url.match(/-V(\d+)/);
  if (!match) return false;
  const version = parseInt(match[1], 10);
  return version >= 2;
}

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

    // Connect to Redis for cache operations
    await connectRedis();

    // Étape 1 : Télécharger les fichiers JSON
    log('📥 Step 1/7: Downloading CardMarket data files...');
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
    log('🗺️  Step 2/7: Building price maps...');
    const priceMap = createPriceMap(priceGuide);
    const productNameMap = createProductNameMap(catalog);
    log(`   ✓ Price map ready with ${priceMap.size} entries`);
    log('');

    // Étape 3 : Vérifier et corriger les productIds existants pour les cartes avec variantes
    log('🔗 Step 3/7: Verifying existing productIds for variant cards...');

    // Créer une map des noms qui ont plusieurs produits
    const productsByName = new Map<string, typeof catalog>();
    for (const product of catalog) {
      const normalizedName = normalizeCardName(product.name);
      if (!productsByName.has(normalizedName)) {
        productsByName.set(normalizedName, []);
      }
      productsByName.get(normalizedName)!.push(product);
    }

    // Trouver les noms avec plusieurs produits (variantes)
    const namesWithVariants = new Set<string>();
    for (const [name, products] of productsByName) {
      if (products.length > 1) {
        namesWithVariants.add(name);
      }
    }
    log(`   ✓ Found ${namesWithVariants.size} card names with multiple versions`);

    // Vérifier les cartes existantes qui pourraient avoir un mauvais productId
    const cardsToRecheck = await prisma.card.findMany({
      where: {
        cardMarketUrl: { not: null },
        cardMarketProductId: { not: null },
      },
      select: {
        id: true,
        setCode: true,
        variant: true,
        cardMarketUrl: true,
        cardMarketProductId: true,
        translations: {
          where: { language: 'en' },
          select: { fullName: true },
        },
      },
    });

    let correctedCount = 0;
    for (const card of cardsToRecheck) {
      const cardName = card.translations[0]?.fullName;
      if (!cardName) continue;

      const normalizedName = normalizeCardName(cardName);
      const mappedName = CARD_NAME_MAPPINGS[normalizedName] || normalizedName;

      // Vérifier si ce nom a plusieurs versions
      if (!namesWithVariants.has(mappedName)) continue;

      const matchingProducts = productsByName.get(mappedName)!;

      // Priorité 1: Filtrer par expansion (promo ou standard) si on connaît le set/variant de la carte
      const expectedExpansion = getExpansionForCard(card);
      let correctProduct = null;

      if (expectedExpansion) {
        // Chercher TOUS les produits dans l'expansion correspondante
        const expansionMatches = matchingProducts.filter(p => p.idExpansion === expectedExpansion);

        if (expansionMatches.length === 1) {
          correctProduct = expansionMatches[0];
        } else if (expansionMatches.length > 1) {
          // Plusieurs produits dans la même expansion (ex: Rare + Enchanted)
          // Utiliser le pattern URL pour choisir le bon
          expansionMatches.sort((a, b) => a.idProduct - b.idProduct);
          const url = card.cardMarketUrl || '';
          const isVariant = isVariantUrl(url);
          correctProduct = isVariant
            ? expansionMatches[expansionMatches.length - 1]  // V2/V3 = productId le plus élevé
            : expansionMatches[0];  // V1 = productId le plus bas

          if (isVariant) {
            log(`   ℹ ${cardName}: variant V2/V3 in expansion ${expectedExpansion} → idProduct ${correctProduct.idProduct}`);
          }
        }

        if (correctProduct && card.variant && PROMO_VARIANT_TO_EXPANSION[card.variant]) {
          log(`   ℹ ${cardName}: promo variant ${card.variant} → expansion ${expectedExpansion}`);
        }
      }

      // Priorité 2: Fallback sur la logique URL si pas de match par expansion
      if (!correctProduct) {
        matchingProducts.sort((a, b) => a.idProduct - b.idProduct);
        const url = card.cardMarketUrl || '';
        const isVariant = isVariantUrl(url);
        correctProduct = isVariant
          ? matchingProducts[matchingProducts.length - 1]
          : matchingProducts[0];
      }

      const correctProductId = correctProduct.idProduct;

      if (card.cardMarketProductId !== correctProductId) {
        await prisma.card.update({
          where: { id: card.id },
          data: { cardMarketProductId: correctProductId },
        });
        log(`   ✓ Fixed ${cardName} (set ${card.setCode}): ${card.cardMarketProductId} → ${correctProductId}`);
        correctedCount++;
      }
    }

    if (correctedCount > 0) {
      log(`   ✓ Corrected ${correctedCount} mismatched productIds`);
    } else {
      log('   ✓ All existing productIds are correct');
    }
    log('');

    // Étape 4 : Matcher les cartes sans productId avec le catalogue
    log('🔗 Step 4/7: Matching cards with CardMarket catalog...');
    log('   Finding cards without productId...');

    const cardsWithoutProductId = await prisma.card.findMany({
      where: {
        cardMarketUrl: { not: null },
        cardMarketProductId: null,
      },
      select: {
        id: true,
        setCode: true,
        variant: true,
        cardMarketUrl: true,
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

        // Trouver TOUS les produits avec ce nom (il peut y avoir plusieurs versions)
        const matchingProducts = catalog.filter(p =>
          normalizeCardName(p.name) === mappedName
        );

        let catalogProduct = null;

        if (matchingProducts.length === 1) {
          // Un seul match, on le prend
          catalogProduct = matchingProducts[0];
        } else if (matchingProducts.length > 1) {
          // Plusieurs produits avec le même nom (ex: version normale + enchantée + promo)

          // Priorité 1: Filtrer par expansion (promo ou standard) si on connaît le set/variant de la carte
          const expectedExpansion = getExpansionForCard(card);
          if (expectedExpansion) {
            // Chercher TOUS les produits dans l'expansion correspondante
            const expansionMatches = matchingProducts.filter(p => p.idExpansion === expectedExpansion);

            if (expansionMatches.length === 1) {
              catalogProduct = expansionMatches[0];
              if (card.variant && PROMO_VARIANT_TO_EXPANSION[card.variant]) {
                log(`   ℹ ${cardName}: promo variant ${card.variant} → expansion ${expectedExpansion} → idProduct ${catalogProduct.idProduct}`);
              }
            } else if (expansionMatches.length > 1) {
              // Plusieurs produits dans la même expansion (ex: Rare + Enchanted)
              // Utiliser le pattern URL pour choisir le bon
              expansionMatches.sort((a, b) => a.idProduct - b.idProduct);
              const url = card.cardMarketUrl || '';
              const isVariant = isVariantUrl(url);
              catalogProduct = isVariant
                ? expansionMatches[expansionMatches.length - 1]  // V2/V3 = productId le plus élevé
                : expansionMatches[0];  // V1 = productId le plus bas

              if (isVariant) {
                log(`   ℹ ${cardName}: variant V2/V3 in expansion ${expectedExpansion} → idProduct ${catalogProduct.idProduct}`);
              }
            }
          }

          // Priorité 2: Fallback sur la logique URL si pas de match par expansion
          if (!catalogProduct) {
            const url = card.cardMarketUrl || '';
            const isVariant = isVariantUrl(url);

            // Trier par idProduct (croissant)
            matchingProducts.sort((a, b) => a.idProduct - b.idProduct);

            if (isVariant) {
              // C'est une version variante (V2, V3...), prendre le dernier (idProduct le plus élevé)
              catalogProduct = matchingProducts[matchingProducts.length - 1];
              log(`   ℹ ${cardName}: variant detected (${matchingProducts.length} versions), using idProduct ${catalogProduct.idProduct}`);
            } else {
              // Version de base, prendre le premier (idProduct le plus bas)
              catalogProduct = matchingProducts[0];
            }
          }
        }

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

    // Étape 5 : Récupérer toutes les cartes avec un productId
    log('🔍 Step 5/7: Fetching cards from database...');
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

    // Étape 6 : Importer les prix
    log('💰 Step 6/7: Importing prices...');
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

    // Étape 7 : Recharger le cache des prix Redis (sans toucher au cache des cartes)
    log('🔄 Step 7/7: Reloading price cache...');
    const cacheResult = await CardPriceCacheService.reloadCache();
    if (cacheResult.success) {
      log(`   ✓ Price cache reloaded: ${cacheResult.stats.cardCount} cards, ${cacheResult.stats.priceEntryCount} price entries`);
    } else {
      log('   ⚠ Price cache reload failed');
    }

    // Invalidate special cards sections cache (contains card prices)
    await redisClient.del('collection:special-cards-sections');
    log('   ✓ Special cards cache invalidated');
    log('');

    log('═══════════════════════════════════════════════════════════════');

  } catch (error) {
    logError('Fatal error during import:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
    await redisClient.quit();
  }
}

// Exécuter le script
main();
