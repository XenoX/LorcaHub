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

// ============================================
// SHARED HELPERS (used by import scripts and routes)
// ============================================

/**
 * Mapping des noms de cartes officiels vers les noms CardMarket
 */
export const CARD_NAME_MAPPINGS: Record<string, string> = {
  'miss bianca - rescue aid society agent': 'miss bianca - international rescue aid society agent',
};

/**
 * Mapping des setCode LorcaHub vers les idExpansion CardMarket
 */
export const SET_TO_EXPANSION_MAP: Record<string, number> = {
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
  '11': 6412,     // Winterspell
  'gateway1': 5823, // Gateway Set
};

/**
 * Mapping des variants promo vers les idExpansion CardMarket Promos
 */
export const PROMO_VARIANT_TO_EXPANSION: Record<string, number> = {
  'p1': 5853,     // Promos Year 1
  'p2': 5844,     // Promos Year 2
  'p3': 6208,     // Promos Year 3
  'c1': 5823,     // Challenge Promos (same as Gateway Set)
  'c2': 5823,     // Challenge Promos (same as Gateway Set)
  'd23': 5853,    // D23 Expo 2024 Collectors Set
};

/**
 * Détermine l'expansion CardMarket pour une carte
 */
export function getExpansionForCard(card: { setCode: string; variant?: string | null }): number | undefined {
  if (card.variant && PROMO_VARIANT_TO_EXPANSION[card.variant]) {
    return PROMO_VARIANT_TO_EXPANSION[card.variant];
  }
  return SET_TO_EXPANSION_MAP[card.setCode];
}

/**
 * Vérifie si l'URL CardMarket correspond à une variante V2 ou plus
 */
export function isVariantUrl(url: string): boolean {
  const match = url.match(/-V(\d+)/);
  if (!match) return false;
  const version = parseInt(match[1], 10);
  return version >= 2;
}

/**
 * Normalise un nom de carte pour la comparaison CardMarket
 */
export function normalizeCardNameForMatching(name: string): string {
  return name
    .replace(/[\u2010\u2011\u2012\u2013\u2014\u2015\u2212]/g, '-')
    .replace(/[\u2018\u2019\u201A\u201B\u2032\u2035]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F\u2033\u2036]/g, '"')
    .replace(/""/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/!+$/g, '')
    .toLowerCase();
}

// ============================================
// RESOLVE PRODUCT ID (for community URL submissions)
// ============================================

// In-memory catalog cache (short TTL)
let catalogCache: { data: CardMarketProduct[]; fetchedAt: number } | null = null;
const CATALOG_CACHE_TTL = 10 * 60 * 1000; // 10 minutes

async function getCachedCatalog(): Promise<CardMarketProduct[]> {
  if (catalogCache && Date.now() - catalogCache.fetchedAt < CATALOG_CACHE_TTL) {
    return catalogCache.data;
  }
  const data = await downloadCatalog();
  catalogCache = { data, fetchedAt: Date.now() };
  return data;
}

/**
 * Résout l'idProduct CardMarket à partir du nom de la carte et de son URL
 * Utilise la même logique que le script d'import
 */
export async function resolveProductId(params: {
  fullNameEn: string;
  setCode: string;
  variant: string | null;
  cardMarketUrl: string;
}): Promise<number | null> {
  const { fullNameEn, setCode, variant, cardMarketUrl } = params;

  const catalog = await getCachedCatalog();

  const normalizedName = normalizeCardNameForMatching(fullNameEn);
  const mappedName = CARD_NAME_MAPPINGS[normalizedName] || normalizedName;

  // Find all products matching by normalized name
  const matchingProducts = catalog.filter(
    p => normalizeCardNameForMatching(p.name) === mappedName
  );

  if (matchingProducts.length === 0) return null;

  if (matchingProducts.length === 1) {
    return matchingProducts[0].idProduct;
  }

  // Multiple matches — filter by expansion
  const expectedExpansion = getExpansionForCard({ setCode, variant });

  if (expectedExpansion) {
    const expansionMatches = matchingProducts.filter(p => p.idExpansion === expectedExpansion);

    if (expansionMatches.length === 1) {
      return expansionMatches[0].idProduct;
    }

    if (expansionMatches.length > 1) {
      expansionMatches.sort((a, b) => a.idProduct - b.idProduct);
      const isVariant = isVariantUrl(cardMarketUrl);
      return isVariant
        ? expansionMatches[expansionMatches.length - 1].idProduct
        : expansionMatches[0].idProduct;
    }
  }

  // Fallback: use URL variant logic
  matchingProducts.sort((a, b) => a.idProduct - b.idProduct);
  const isVariant = isVariantUrl(cardMarketUrl);
  return isVariant
    ? matchingProducts[matchingProducts.length - 1].idProduct
    : matchingProducts[0].idProduct;
}

// ============================================
// FETCH PRICES FOR A SINGLE PRODUCT (on-demand)
// ============================================

// In-memory price guide cache (short TTL)
let priceGuideCache: { data: CardMarketPriceGuide; fetchedAt: number } | null = null;
const PRICE_GUIDE_CACHE_TTL = 10 * 60 * 1000; // 10 minutes

async function getCachedPriceGuide(): Promise<CardMarketPriceGuide> {
  if (priceGuideCache && Date.now() - priceGuideCache.fetchedAt < PRICE_GUIDE_CACHE_TTL) {
    return priceGuideCache.data;
  }
  const data = await downloadPriceGuide();
  priceGuideCache = { data, fetchedAt: Date.now() };
  return data;
}

/**
 * Récupère les prix pour un productId depuis le price guide CardMarket
 * et les retourne sous forme mappée (sans les stocker en DB)
 */
export async function fetchPricesForProduct(productId: number): Promise<MappedCardMarketPrices | null> {
  const priceGuide = await getCachedPriceGuide();
  const priceMap = createPriceMap(priceGuide);
  return getPricesForProduct(productId, priceMap);
}
