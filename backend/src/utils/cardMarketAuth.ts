// @ts-nocheck
import crypto from 'crypto';

interface CardMarketCredentials {
  consumerKey: string;
  consumerSecret: string;
  accessToken: string;
  accessTokenSecret: string;
}

interface OAuthParams {
  oauth_consumer_key: string;
  oauth_token: string;
  oauth_nonce: string;
  oauth_timestamp: string;
  oauth_signature_method: string;
  oauth_version: string;
  oauth_signature: string;
}

/**
 * Génère un nonce aléatoire pour les requêtes OAuth
 */
function generateNonce(): string {
  return crypto.randomBytes(16).toString('hex');
}

/**
 * Génère un timestamp Unix pour les requêtes OAuth
 */
function generateTimestamp(): string {
  return Math.floor(Date.now() / 1000).toString();
}

/**
 * Encode une chaîne selon la norme RFC 3986 (OAuth 1.0)
 */
function percentEncode(str: string): string {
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
function generateSignature(
  method: string,
  url: string,
  params: Record<string, string>,
  credentials: CardMarketCredentials
): string {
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
  const hmac = crypto.createHmac('sha1', signingKey);
  hmac.update(baseString);
  return hmac.digest('base64');
}

/**
 * Génère l'en-tête Authorization OAuth 1.0 pour CardMarket API
 */
export function generateAuthHeader(
  method: string,
  url: string,
  credentials: CardMarketCredentials
): string {
  const oauthParams: Record<string, string> = {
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
export function getCardMarketCredentials(): CardMarketCredentials {
  const consumerKey = process.env.CARDMARKET_CONSUMER_KEY;
  const consumerSecret = process.env.CARDMARKET_CONSUMER_SECRET;
  const accessToken = process.env.CARDMARKET_ACCESS_TOKEN;
  const accessTokenSecret = process.env.CARDMARKET_ACCESS_TOKEN_SECRET;

  if (!consumerKey || !consumerSecret || !accessToken || !accessTokenSecret) {
    throw new Error(
      'Missing CardMarket credentials. Please set CARDMARKET_CONSUMER_KEY, CARDMARKET_CONSUMER_SECRET, CARDMARKET_ACCESS_TOKEN, and CARDMARKET_ACCESS_TOKEN_SECRET in .env'
    );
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
export async function cardMarketRequest<T>(
  endpoint: string
): Promise<T> {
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
    throw new Error(
      `CardMarket API error (${response.status}): ${errorText}`
    );
  }

  return response.json();
}
