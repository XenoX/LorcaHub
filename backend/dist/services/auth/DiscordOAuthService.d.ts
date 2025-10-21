export interface DiscordUserInfo {
    discordId: string;
    discordUsername: string;
    email: string | null;
    avatar: string | null;
}
export declare class DiscordOAuthService {
    private static readonly DISCORD_API_URL;
    private static readonly DISCORD_OAUTH_URL;
    private static readonly DISCORD_TOKEN_URL;
    /**
     * Génère l'URL d'autorisation Discord
     * @param state - Token CSRF pour sécuriser la requête
     */
    static getAuthorizationUrl(state: string): string;
    /**
     * Échange le code d'autorisation contre un access token
     * @param code - Code reçu de Discord après autorisation
     */
    static exchangeCodeForToken(code: string): Promise<string>;
    /**
     * Récupère les informations de l'utilisateur Discord
     * @param accessToken - Token d'accès Discord
     */
    static getUserInfo(accessToken: string): Promise<DiscordUserInfo>;
    /**
     * Flow complet OAuth2 : échange du code et récupération des infos utilisateur
     * @param code - Code d'autorisation Discord
     */
    static handleCallback(code: string): Promise<DiscordUserInfo>;
    /**
     * Génère un state token aléatoire pour la protection CSRF
     */
    static generateState(): string;
}
//# sourceMappingURL=DiscordOAuthService.d.ts.map