interface CardMarketCredentials {
    consumerKey: string;
    consumerSecret: string;
    accessToken: string;
    accessTokenSecret: string;
}
/**
 * Génère l'en-tête Authorization OAuth 1.0 pour CardMarket API
 */
export declare function generateAuthHeader(method: string, url: string, credentials: CardMarketCredentials): string;
/**
 * Récupère les credentials CardMarket depuis les variables d'environnement
 */
export declare function getCardMarketCredentials(): CardMarketCredentials;
/**
 * Effectue une requête GET authentifiée à l'API CardMarket
 */
export declare function cardMarketRequest<T>(endpoint: string): Promise<T>;
export {};
//# sourceMappingURL=cardMarketAuth.d.ts.map