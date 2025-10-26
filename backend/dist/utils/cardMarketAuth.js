"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateAuthHeader = generateAuthHeader;
exports.getCardMarketCredentials = getCardMarketCredentials;
exports.cardMarketRequest = cardMarketRequest;
// @ts-nocheck
const crypto_1 = __importDefault(require("crypto"));
/**
 * Génère un nonce aléatoire pour les requêtes OAuth
 */
function generateNonce() {
    return crypto_1.default.randomBytes(16).toString('hex');
}
/**
 * Génère un timestamp Unix pour les requêtes OAuth
 */
function generateTimestamp() {
    return Math.floor(Date.now() / 1000).toString();
}
/**
 * Encode une chaîne selon la norme RFC 3986 (OAuth 1.0)
 */
function percentEncode(str) {
    return encodeURIComponent(str)
        .replace(/!/g, '%21')
        .replace(/\*/g, '%2A')
        .replace(/\(/g, '%28')
        .replace(/\)/g, '%29')
        .replace(/'/g, '%27');
}
/**
 * Génère la signature OAuth 1.0 HMAC-SHA1
 */
function generateSignature(method, url, params, credentials) {
    // 1. Trier les paramètres par ordre alphabétique
    const sortedParams = Object.keys(params)
        .sort()
        .map((key) => `${percentEncode(key)}=${percentEncode(params[key])}`)
        .join('&');
    // 2. Créer la base string
    const baseString = [
        method.toUpperCase(),
        percentEncode(url),
        percentEncode(sortedParams)
    ].join('&');
    // 3. Créer la clé de signature
    const signingKey = [
        percentEncode(credentials.consumerSecret),
        percentEncode(credentials.accessTokenSecret)
    ].join('&');
    // 4. Générer la signature HMAC-SHA1
    const hmac = crypto_1.default.createHmac('sha1', signingKey);
    hmac.update(baseString);
    return hmac.digest('base64');
}
/**
 * Génère l'en-tête Authorization OAuth 1.0 pour CardMarket API
 */
function generateAuthHeader(method, url, credentials) {
    const oauthParams = {
        oauth_consumer_key: credentials.consumerKey,
        oauth_token: credentials.accessToken,
        oauth_nonce: generateNonce(),
        oauth_timestamp: generateTimestamp(),
        oauth_signature_method: 'HMAC-SHA1',
        oauth_version: '1.0'
    };
    // Générer la signature
    const signature = generateSignature(method, url, oauthParams, credentials);
    oauthParams.oauth_signature = signature;
    // Construire l'en-tête Authorization
    const authHeader = Object.keys(oauthParams)
        .sort()
        .map((key) => `${percentEncode(key)}="${percentEncode(oauthParams[key])}"`)
        .join(', ');
    return `OAuth ${authHeader}`;
}
/**
 * Récupère les credentials CardMarket depuis les variables d'environnement
 */
function getCardMarketCredentials() {
    const consumerKey = process.env.CARDMARKET_CONSUMER_KEY;
    const consumerSecret = process.env.CARDMARKET_CONSUMER_SECRET;
    const accessToken = process.env.CARDMARKET_ACCESS_TOKEN;
    const accessTokenSecret = process.env.CARDMARKET_ACCESS_TOKEN_SECRET;
    if (!consumerKey || !consumerSecret || !accessToken || !accessTokenSecret) {
        throw new Error('Missing CardMarket credentials. Please set CARDMARKET_CONSUMER_KEY, CARDMARKET_CONSUMER_SECRET, CARDMARKET_ACCESS_TOKEN, and CARDMARKET_ACCESS_TOKEN_SECRET in .env');
    }
    return {
        consumerKey,
        consumerSecret,
        accessToken,
        accessTokenSecret
    };
}
/**
 * Effectue une requête GET authentifiée à l'API CardMarket
 */
async function cardMarketRequest(endpoint) {
    const credentials = getCardMarketCredentials();
    const url = `https://api.cardmarket.com/ws/v2.0${endpoint}`;
    const authHeader = generateAuthHeader('GET', url, credentials);
    const response = await fetch(url, {
        method: 'GET',
        headers: {
            'Authorization': authHeader,
            'Accept': 'application/json'
        }
    });
    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`CardMarket API error (${response.status}): ${errorText}`);
    }
    return response.json();
}
//# sourceMappingURL=cardMarketAuth.js.map