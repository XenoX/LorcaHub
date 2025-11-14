import axios from 'axios';

/**
 * CardMarket JSON Service
 *
 * Utilise les fichiers JSON publics de CardMarket au lieu du web scraping.
 * Sources officielles :
 * - Catalogue produits : https://downloads.s3.cardmarket.com/productCatalog/productList/products_singles_19.json
 * - Price guide : https://downloads.s3.cardmarket.com/productCatalog/priceGuide/price_guide_19.json
 *
 * Avantages :
 * - Rapide (~1 minute vs 1.7 heures)
 * - Fiable (pas de changement HTML)
 * - Officiel (pas de risque de ban)
 * - Pas de rate limiting
 */

const CARDMARKET_CATALOG_URL = 'https://downloads.s3.cardmarket.com/productCatalog/productList/products_singles_19.json';
const CARDMARKET_PRICE_GUIDE_URL = 'https://downloads.s3.cardmarket.com/productCatalog/priceGuide/price_guide_19.json';

// Types pour le catalogue produits
export interface CardMarketProduct {
  idProduct: number;
  name: string;
  idCategory: number;
  categoryName: string;
  idExpansion: number;
  idMetacard: number;
  dateAdded: string;
}

export interface CardMarketCatalogResponse {
  version: number;
  createdAt: string;
  products: CardMarketProduct[];
}

// Types pour le price guide
export interface CardMarketPriceGuide {
  version: number;
  createdAt: string;
  priceGuides: CardMarketPriceEntry[];
}

export interface CardMarketPriceEntry {
  idProduct: number;
  idCategory: number;
  avg: number | null;
  low: number | null;
  trend: number | null;
  avg1: number | null;
  avg7: number | null;
  avg30: number | null;
  'avg-foil': number | null;
  'low-foil': number | null;
  'trend-foil': number | null;
  'avg1-foil': number | null;
  'avg7-foil': number | null;
  'avg30-foil': number | null;
}

// Type pour les prix mappés vers notre DB
export interface MappedCardMarketPrices {
  sell: number | null;      // Utilise avg30
  low: number | null;       // Prix le plus bas
  lowExPlus: number | null; // Non disponible dans JSON → null
  lowFoil: number | null;   // Prix le plus bas foil
  avg: number | null;       // Prix moyen actuel
  trend: number | null;     // Tendance prix
  trendFoil: number | null; // Tendance prix foil
}

/**
 * Télécharge le catalogue des produits CardMarket (noms de cartes)
 */
export async function downloadCatalog(): Promise<CardMarketProduct[]> {
  console.log('📥 Downloading CardMarket catalog...');

  try {
    const response = await axios.get<CardMarketCatalogResponse>(CARDMARKET_CATALOG_URL, {
      timeout: 30000,
      headers: {
        'User-Agent': 'LorcaHub/1.0 (Price Import Bot)',
      },
    });

    const products = response.data.products;
    console.log(`✅ Catalog downloaded: ${products.length} products`);
    return products;
  } catch (error: any) {
    console.error('❌ Error downloading catalog:', error.message);
    throw new Error(`Failed to download CardMarket catalog: ${error.message}`);
  }
}

/**
 * Télécharge le price guide CardMarket
 */
export async function downloadPriceGuide(): Promise<CardMarketPriceGuide> {
  console.log('📥 Downloading CardMarket price guide...');

  try {
    const response = await axios.get<CardMarketPriceGuide>(CARDMARKET_PRICE_GUIDE_URL, {
      timeout: 30000,
      headers: {
        'User-Agent': 'LorcaHub/1.0 (Price Import Bot)',
      },
    });

    console.log(`✅ Price guide downloaded: ${response.data.priceGuides.length} entries`);
    console.log(`   Created at: ${response.data.createdAt}`);
    return response.data;
  } catch (error: any) {
    console.error('❌ Error downloading price guide:', error.message);
    throw new Error(`Failed to download CardMarket price guide: ${error.message}`);
  }
}

/**
 * Crée une Map productId → prix pour un accès rapide
 */
export function createPriceMap(priceGuide: CardMarketPriceGuide): Map<number, CardMarketPriceEntry> {
  const priceMap = new Map<number, CardMarketPriceEntry>();

  for (const entry of priceGuide.priceGuides) {
    priceMap.set(entry.idProduct, entry);
  }

  console.log(`📊 Created price map with ${priceMap.size} entries`);
  return priceMap;
}

/**
 * Mappe les prix CardMarket JSON vers le format de notre DB
 */
export function mapPricesToDB(priceEntry: CardMarketPriceEntry): MappedCardMarketPrices {
  return {
    sell: priceEntry.avg30,       // Moyenne sur 30 jours comme "prix de vente"
    low: priceEntry.low,          // Prix le plus bas
    lowExPlus: null,              // Non disponible dans le JSON
    lowFoil: priceEntry['low-foil'], // Prix le plus bas foil
    avg: priceEntry.avg,          // Prix moyen actuel
    trend: priceEntry.trend,      // Tendance prix
    trendFoil: priceEntry['trend-foil'], // Tendance prix foil
  };
}

/**
 * Trouve les prix pour un productId donné
 */
export function getPricesForProduct(
  productId: number,
  priceMap: Map<number, CardMarketPriceEntry>
): MappedCardMarketPrices | null {
  const priceEntry = priceMap.get(productId);

  if (!priceEntry) {
    return null;
  }

  return mapPricesToDB(priceEntry);
}

/**
 * Crée une Map productId → nom pour debugging/logging
 */
export function createProductNameMap(catalog: CardMarketProduct[]): Map<number, string> {
  const nameMap = new Map<number, string>();

  for (const product of catalog) {
    nameMap.set(product.idProduct, product.name);
  }

  return nameMap;
}

/**
 * Fonction helper pour matcher une carte par nom
 * Utile si certaines cartes n'ont pas encore de cardMarketProductId
 */
export function findProductByName(
  cardName: string,
  catalog: CardMarketProduct[]
): CardMarketProduct | null {
  // Recherche exacte d'abord
  const exactMatch = catalog.find(p => p.name.toLowerCase() === cardName.toLowerCase());
  if (exactMatch) {
    return exactMatch;
  }

  // Recherche partielle si pas de match exact
  // Permet de gérer les variations de nom
  const partialMatch = catalog.find(p =>
    p.name.toLowerCase().includes(cardName.toLowerCase()) ||
    cardName.toLowerCase().includes(p.name.toLowerCase())
  );

  return partialMatch || null;
}
