import axios from 'axios';
import { env } from '../../config/env';

// Types pour les réponses Discord
interface DiscordTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token: string;
  scope: string;
}

interface DiscordUser {
  id: string; // Discord ID
  username: string; // Pseudo Discord
  discriminator: string; // #0000 (deprecated mais peut exister)
  global_name?: string | null; // Nouveau nom d'affichage Discord
  avatar: string | null; // Hash de l'avatar
  email?: string; // Email (nécessite scope email)
  verified?: boolean; // Email vérifié ou non
}

export interface DiscordUserInfo {
  discordId: string;
  discordUsername: string;
  email: string | null;
  avatar: string | null; // URL complète de l'avatar
}

export class DiscordOAuthService {
  private static readonly DISCORD_API_URL = 'https://discord.com/api/v10';
  private static readonly DISCORD_OAUTH_URL = 'https://discord.com/oauth2/authorize';
  private static readonly DISCORD_TOKEN_URL = 'https://discord.com/api/v10/oauth2/token';

  /**
   * Génère l'URL d'autorisation Discord
   * @param state - Token CSRF pour sécuriser la requête
   */
  static getAuthorizationUrl(state: string): string {
    const params = new URLSearchParams({
      client_id: env.DISCORD_CLIENT_ID,
      redirect_uri: env.DISCORD_REDIRECT_URI,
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
  static async exchangeCodeForToken(code: string): Promise<string> {
    try {
      const response = await axios.post<DiscordTokenResponse>(
        this.DISCORD_TOKEN_URL,
        new URLSearchParams({
          client_id: env.DISCORD_CLIENT_ID,
          client_secret: env.DISCORD_CLIENT_SECRET,
          grant_type: 'authorization_code',
          code,
          redirect_uri: env.DISCORD_REDIRECT_URI,
        }),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        }
      );

      return response.data.access_token;
    } catch (error: any) {
      console.error('Error exchanging Discord code for token:', error.response?.data || error.message);
      throw new Error('Failed to exchange Discord authorization code');
    }
  }

  /**
   * Récupère les informations de l'utilisateur Discord
   * @param accessToken - Token d'accès Discord
   */
  static async getUserInfo(accessToken: string): Promise<DiscordUserInfo> {
    try {
      const response = await axios.get<DiscordUser>(`${this.DISCORD_API_URL}/users/@me`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      const user = response.data;

      // Construire l'URL de l'avatar
      let avatarUrl: string | null = null;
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
    } catch (error: any) {
      console.error('Error fetching Discord user info:', error.response?.data || error.message);
      throw new Error('Failed to fetch Discord user information');
    }
  }

  /**
   * Flow complet OAuth2 : échange du code et récupération des infos utilisateur
   * @param code - Code d'autorisation Discord
   */
  static async handleCallback(code: string): Promise<DiscordUserInfo> {
    const accessToken = await this.exchangeCodeForToken(code);
    const userInfo = await this.getUserInfo(accessToken);
    return userInfo;
  }

  /**
   * Génère un state token aléatoire pour la protection CSRF
   */
  static generateState(): string {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  }
}
