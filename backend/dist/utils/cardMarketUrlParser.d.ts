/**
 * Extrait l'ID du produit CardMarket depuis une URL
 *
 * Format d'URL CardMarket:
 * https://www.cardmarket.com/en/Disney-Lorcana/Products/Singles/Set-Name/Card-Name
 * ou
 * https://www.cardmarket.com/en/Disney-Lorcana/Products/Singles/Set-Name/Card-Name?idProduct=123456
 *
 * Note: Si l'URL ne contient pas l'ID du produit en paramètre, il faudra le récupérer
 * en faisant une recherche par nom de carte via l'API CardMarket.
 */
export declare function extractProductIdFromUrl(url: string): number | null;
/**
 * Extrait le nom de la carte depuis une URL CardMarket
 * Utilisé pour rechercher le produit si l'ID n'est pas dans l'URL
 */
export declare function extractCardNameFromUrl(url: string): string | null;
/**
 * Vérifie si une URL est une URL CardMarket valide
 */
export declare function isValidCardMarketUrl(url: string): boolean;
//# sourceMappingURL=cardMarketUrlParser.d.ts.map