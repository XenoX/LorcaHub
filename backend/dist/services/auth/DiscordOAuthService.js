"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DiscordOAuthService = void 0;
const axios_1 = __importDefault(require("axios"));
const env_1 = require("../../config/env");
class DiscordOAuthService {
    static DISCORD_API_URL = 'https://discord.com/api/v10';
    static DISCORD_OAUTH_URL = 'https://discord.com/oauth2/authorize';
    static DISCORD_TOKEN_URL = 'https://discord.com/api/v10/oauth2/token';
    /**
     * Génère l'URL d'autorisation Discord
     * @param state - Token CSRF pour sécuriser la requête
     */
    static getAuthorizationUrl(state) {
        const params = new URLSearchParams({
            client_id: env_1.env.DISCORD_CLIENT_ID,
            redirect_uri: env_1.env.DISCORD_REDIRECT_URI,
            response_type: 'code',
            scope: 'identify email', // Permissions demandées
            state, // Protection CSRF
        });
        return `${this.DISCORD_OAUTH_URL}?${params.toString()}`;
    }
    /**
     * Échange le code d'autorisation contre un access token
     * @param code - Code reçu de Discord après autorisation
     */
    static async exchangeCodeForToken(code) {
        try {
            // Debug logs (masking sensitive data)
            console.log('Discord OAuth exchange attempt:');
            console.log('  - CLIENT_ID:', env_1.env.DISCORD_CLIENT_ID ? `${env_1.env.DISCORD_CLIENT_ID.slice(0, 8)}...` : 'MISSING');
            console.log('  - CLIENT_SECRET:', env_1.env.DISCORD_CLIENT_SECRET ? 'SET (length: ' + env_1.env.DISCORD_CLIENT_SECRET.length + ')' : 'MISSING');
            console.log('  - REDIRECT_URI:', env_1.env.DISCORD_REDIRECT_URI);
            console.log('  - CODE:', code ? `${code.slice(0, 10)}...` : 'MISSING');
            const response = await axios_1.default.post(this.DISCORD_TOKEN_URL, new URLSearchParams({
                client_id: env_1.env.DISCORD_CLIENT_ID,
                client_secret: env_1.env.DISCORD_CLIENT_SECRET,
                grant_type: 'authorization_code',
                code,
                redirect_uri: env_1.env.DISCORD_REDIRECT_URI,
            }), {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
            });
            return response.data.access_token;
        }
        catch (error) {
            console.error('Error exchanging Discord code for token:', error.response?.data || error.message);
            throw new Error('Failed to exchange Discord authorization code');
        }
    }
    /**
     * Récupère les informations de l'utilisateur Discord
     * @param accessToken - Token d'accès Discord
     */
    static async getUserInfo(accessToken) {
        try {
            const response = await axios_1.default.get(`${this.DISCORD_API_URL}/users/@me`, {
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                },
            });
            const user = response.data;
            // Construire l'URL de l'avatar
            let avatarUrl = null;
            if (user.avatar) {
                const extension = user.avatar.startsWith('a_') ? 'gif' : 'png';
                avatarUrl = `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${extension}`;
            }
            // Utiliser global_name si disponible, sinon username
            const displayName = user.global_name || user.username;
            return {
                discordId: user.id,
                discordUsername: displayName,
                email: user.verified ? user.email || null : null, // Uniquement si vérifié
                avatar: avatarUrl,
            };
        }
        catch (error) {
            console.error('Error fetching Discord user info:', error.response?.data || error.message);
            throw new Error('Failed to fetch Discord user information');
        }
    }
    /**
     * Flow complet OAuth2 : échange du code et récupération des infos utilisateur
     * @param code - Code d'autorisation Discord
     */
    static async handleCallback(code) {
        const accessToken = await this.exchangeCodeForToken(code);
        const userInfo = await this.getUserInfo(accessToken);
        return userInfo;
    }
    /**
     * Génère un state token aléatoire pour la protection CSRF
     */
    static generateState() {
        return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    }
}
exports.DiscordOAuthService = DiscordOAuthService;
//# sourceMappingURL=DiscordOAuthService.js.map