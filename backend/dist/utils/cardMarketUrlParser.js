"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.extractProductIdFromUrl = extractProductIdFromUrl;
exports.extractCardNameFromUrl = extractCardNameFromUrl;
exports.isValidCardMarketUrl = isValidCardMarketUrl;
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
function extractProductIdFromUrl(url) {
    try {
        const parsedUrl = new URL(url);
        // Vérifier si l'ID du produit est dans les paramètres de requête
        const idProduct = parsedUrl.searchParams.get('idProduct');
        if (idProduct) {
            return parseInt(idProduct, 10);
        }
        // Vérifier si l'ID est dans le chemin (certaines URLs CardMarket)
        const pathMatch = parsedUrl.pathname.match(/\/Products\/Singles\/.*?\/(\d+)/);
        if (pathMatch && pathMatch[1]) {
            return parseInt(pathMatch[1], 10);
        }
        // Si aucun ID n'est trouvé dans l'URL, retourner null
        // Il faudra alors rechercher le produit via l'API
        return null;
    }
    catch (error) {
        console.error('Error parsing CardMarket URL:', error);
        return null;
    }
}
/**
 * Extrait le nom de la carte depuis une URL CardMarket
 * Utilisé pour rechercher le produit si l'ID n'est pas dans l'URL
 */
function extractCardNameFromUrl(url) {
    try {
        const parsedUrl = new URL(url);
        const pathParts = parsedUrl.pathname.split('/');
        // Format typique: /en/Disney-Lorcana/Products/Singles/Set-Name/Card-Name
        // On prend la dernière partie du chemin
        const cardName = pathParts[pathParts.length - 1];
        if (cardName) {
            // Remplacer les tirets par des espaces
            return cardName.replace(/-/g, ' ');
        }
        return null;
    }
    catch (error) {
        console.error('Error extracting card name from URL:', error);
        return null;
    }
}
/**
 * Vérifie si une URL est une URL CardMarket valide
 */
function isValidCardMarketUrl(url) {
    try {
        const parsedUrl = new URL(url);
        return parsedUrl.hostname.includes('cardmarket.com');
    }
    catch (error) {
        return false;
    }
}
//# sourceMappingURL=cardMarketUrlParser.js.map