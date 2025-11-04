import type { DiscordUserInfo } from './DiscordOAuthService';
export declare class AuthService {
    private static readonly SALT_ROUNDS;
    static register(username: string, email: string, password: string): Promise<{
        user: {
            role: import(".prisma/client").$Enums.UserRole;
            discordId: string | null;
            discordUsername: string | null;
            avatar: string | null;
            email: string | null;
            id: string;
            username: string | null;
            preferredLanguage: string;
            isPublicCollection: boolean;
            createdAt: Date;
        };
        token: string;
    }>;
    static login(usernameOrEmail: string, password: string): Promise<{
        user: {
            id: string;
            username: string | null;
            email: string | null;
            discordId: string | null;
            discordUsername: string | null;
            avatar: string | null;
            preferredLanguage: string;
            isPublicCollection: boolean;
            role: import(".prisma/client").$Enums.UserRole;
            createdAt: Date;
            displayName: string;
        };
        token: string;
    }>;
    /**
     * Connexion ou inscription via Discord OAuth2
     * @param discordData - Informations utilisateur Discord
     */
    static loginOrRegisterWithDiscord(discordData: DiscordUserInfo): Promise<{
        user: {
            id: string;
            username: string | null;
            email: string | null;
            discordId: string | null;
            discordUsername: string | null;
            avatar: string | null;
            preferredLanguage: string;
            isPublicCollection: boolean;
            role: import(".prisma/client").$Enums.UserRole;
            createdAt: Date;
            displayName: string;
        };
        token: string;
    }>;
    /**
     * Mettre à jour le username personnalisé de l'utilisateur
     * @param userId - ID de l'utilisateur
     * @param newUsername - Nouveau username personnalisé
     */
    static updateUsername(userId: string, newUsername: string | null): Promise<{
        displayName: string;
        role: import(".prisma/client").$Enums.UserRole;
        discordId: string | null;
        discordUsername: string | null;
        avatar: string | null;
        email: string | null;
        id: string;
        username: string | null;
        preferredLanguage: string;
        isPublicCollection: boolean;
        createdAt: Date;
    }>;
    /**
     * Mettre à jour la langue préférée de l'utilisateur
     * @param userId - ID de l'utilisateur
     * @param language - Nouvelle langue préférée
     */
    static updatePreferredLanguage(userId: string, language: string): Promise<{
        displayName: string;
        role: import(".prisma/client").$Enums.UserRole;
        discordId: string | null;
        discordUsername: string | null;
        avatar: string | null;
        email: string | null;
        id: string;
        username: string | null;
        preferredLanguage: string;
        isPublicCollection: boolean;
        createdAt: Date;
    }>;
    /**
     * Toggle la visibilité publique de la collection utilisateur
     * @param userId - ID de l'utilisateur
     * @param isPublic - Nouvelle valeur de visibilité
     */
    static toggleCollectionVisibility(userId: string, isPublic: boolean): Promise<{
        displayName: string;
        role: import(".prisma/client").$Enums.UserRole;
        discordId: string | null;
        discordUsername: string | null;
        avatar: string | null;
        email: string | null;
        id: string;
        username: string | null;
        preferredLanguage: string;
        isPublicCollection: boolean;
        createdAt: Date;
    }>;
    /**
     * Récupère le nom d'affichage de l'utilisateur
     * Logique : username > discordUsername > "User"
     */
    private static getDisplayName;
    private static generateToken;
    static getUserById(userId: string): Promise<{
        displayName: string;
        role: import(".prisma/client").$Enums.UserRole;
        discordId: string | null;
        discordUsername: string | null;
        avatar: string | null;
        email: string | null;
        id: string;
        username: string | null;
        preferredLanguage: string;
        isPublicCollection: boolean;
        createdAt: Date;
    } | null>;
    /**
     * Get all users (development only)
     */
    static getAllUsers(): Promise<{
        displayName: string;
        role: import(".prisma/client").$Enums.UserRole;
        discordId: string | null;
        discordUsername: string | null;
        avatar: string | null;
        email: string | null;
        id: string;
        username: string | null;
        createdAt: Date;
    }[]>;
    /**
     * Impersonate a user (development only)
     * @param identifier - User ID, email, or username
     */
    static impersonateUser(identifier: string): Promise<{
        user: {
            id: string;
            username: string | null;
            email: string | null;
            discordId: string | null;
            discordUsername: string | null;
            avatar: string | null;
            preferredLanguage: string;
            isPublicCollection: boolean;
            role: import(".prisma/client").$Enums.UserRole;
            createdAt: Date;
            displayName: string;
        };
        token: string;
    }>;
}
//# sourceMappingURL=AuthService.d.ts.map