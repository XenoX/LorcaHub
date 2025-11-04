"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const bcrypt_1 = __importDefault(require("bcrypt"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const database_1 = require("../../config/database");
const env_1 = require("../../config/env");
class AuthService {
    static SALT_ROUNDS = 10;
    static async register(username, email, password) {
        // Check if user already exists
        const existingUser = await database_1.prisma.user.findFirst({
            where: {
                OR: [{ username }, { email }],
            },
        });
        if (existingUser) {
            throw new Error('Username or email already exists');
        }
        // Hash password
        const hashedPassword = await bcrypt_1.default.hash(password, this.SALT_ROUNDS);
        // Create user
        const user = await database_1.prisma.user.create({
            data: {
                username,
                email,
                password: hashedPassword,
            },
            select: {
                id: true,
                username: true,
                email: true,
                discordId: true,
                discordUsername: true,
                avatar: true,
                preferredLanguage: true,
                isPublicCollection: true,
                role: true,
                createdAt: true,
            },
        });
        // Create initial rankings for both formats
        await database_1.prisma.userRanking.createMany({
            data: [
                { userId: user.id, format: 'INFINITY' },
                { userId: user.id, format: 'CORE' },
            ],
        });
        // Generate token
        const token = this.generateToken(user.id, this.getDisplayName(user), user.email, user.role);
        return { user, token };
    }
    static async login(usernameOrEmail, password) {
        // Find user by username or email
        const user = await database_1.prisma.user.findFirst({
            where: {
                OR: [{ username: usernameOrEmail }, { email: usernameOrEmail }],
            },
        });
        if (!user || !user.password) {
            throw new Error('Invalid credentials');
        }
        // Verify password
        const isValidPassword = await bcrypt_1.default.compare(password, user.password);
        if (!isValidPassword) {
            throw new Error('Invalid credentials');
        }
        // Generate token
        const token = this.generateToken(user.id, this.getDisplayName(user), user.email, user.role);
        return {
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                discordId: user.discordId,
                discordUsername: user.discordUsername,
                avatar: user.avatar,
                preferredLanguage: user.preferredLanguage,
                isPublicCollection: user.isPublicCollection,
                role: user.role,
                createdAt: user.createdAt,
                displayName: this.getDisplayName(user),
            },
            token,
        };
    }
    /**
     * Connexion ou inscription via Discord OAuth2
     * @param discordData - Informations utilisateur Discord
     */
    static async loginOrRegisterWithDiscord(discordData) {
        // Chercher un utilisateur avec ce discordId
        let user = await database_1.prisma.user.findUnique({
            where: { discordId: discordData.discordId },
        });
        if (user) {
            // Utilisateur existant : mise à jour de l'avatar et du discordUsername
            user = await database_1.prisma.user.update({
                where: { id: user.id },
                data: {
                    discordUsername: discordData.discordUsername,
                    avatar: discordData.avatar,
                    // Mettre à jour l'email s'il est fourni et qu'il n'était pas déjà renseigné
                    ...(discordData.email && !user.email && { email: discordData.email }),
                },
            });
        }
        else {
            // Nouvel utilisateur : création
            user = await database_1.prisma.user.create({
                data: {
                    discordId: discordData.discordId,
                    discordUsername: discordData.discordUsername,
                    email: discordData.email,
                    avatar: discordData.avatar,
                    // password reste null pour les comptes Discord
                },
            });
            // Créer les rankings initiaux
            await database_1.prisma.userRanking.createMany({
                data: [
                    { userId: user.id, format: 'INFINITY' },
                    { userId: user.id, format: 'CORE' },
                ],
            });
        }
        // Générer le token JWT
        const token = this.generateToken(user.id, this.getDisplayName(user), user.email, user.role);
        return {
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                discordId: user.discordId,
                discordUsername: user.discordUsername,
                avatar: user.avatar,
                preferredLanguage: user.preferredLanguage,
                isPublicCollection: user.isPublicCollection,
                role: user.role,
                createdAt: user.createdAt,
                displayName: this.getDisplayName(user),
            },
            token,
        };
    }
    /**
     * Mettre à jour le username personnalisé de l'utilisateur
     * @param userId - ID de l'utilisateur
     * @param newUsername - Nouveau username personnalisé
     */
    static async updateUsername(userId, newUsername) {
        // Si newUsername est fourni, vérifier qu'il n'est pas déjà pris
        if (newUsername) {
            const existingUser = await database_1.prisma.user.findUnique({
                where: { username: newUsername },
            });
            if (existingUser && existingUser.id !== userId) {
                throw new Error('Username already taken');
            }
        }
        const user = await database_1.prisma.user.update({
            where: { id: userId },
            data: { username: newUsername },
            select: {
                id: true,
                username: true,
                email: true,
                discordId: true,
                discordUsername: true,
                avatar: true,
                preferredLanguage: true,
                isPublicCollection: true,
                role: true,
                createdAt: true,
            },
        });
        return {
            ...user,
            displayName: this.getDisplayName(user),
        };
    }
    /**
     * Mettre à jour la langue préférée de l'utilisateur
     * @param userId - ID de l'utilisateur
     * @param language - Nouvelle langue préférée
     */
    static async updatePreferredLanguage(userId, language) {
        const user = await database_1.prisma.user.update({
            where: { id: userId },
            data: { preferredLanguage: language },
            select: {
                id: true,
                username: true,
                email: true,
                discordId: true,
                discordUsername: true,
                avatar: true,
                preferredLanguage: true,
                isPublicCollection: true,
                role: true,
                createdAt: true,
            },
        });
        return {
            ...user,
            displayName: this.getDisplayName(user),
        };
    }
    /**
     * Toggle la visibilité publique de la collection utilisateur
     * @param userId - ID de l'utilisateur
     * @param isPublic - Nouvelle valeur de visibilité
     */
    static async toggleCollectionVisibility(userId, isPublic) {
        const user = await database_1.prisma.user.update({
            where: { id: userId },
            data: { isPublicCollection: isPublic },
            select: {
                id: true,
                username: true,
                email: true,
                discordId: true,
                discordUsername: true,
                avatar: true,
                preferredLanguage: true,
                isPublicCollection: true,
                role: true,
                createdAt: true,
            },
        });
        return {
            ...user,
            displayName: this.getDisplayName(user),
        };
    }
    /**
     * Récupère le nom d'affichage de l'utilisateur
     * Logique : username > discordUsername > "User"
     */
    static getDisplayName(user) {
        return user.username || user.discordUsername || 'User';
    }
    static generateToken(userId, displayName, email, role) {
        const secret = env_1.env.JWT_SECRET;
        const expiresIn = env_1.env.JWT_EXPIRES_IN;
        if (!secret || !expiresIn) {
            throw new Error('JWT_SECRET and JWT_EXPIRES_IN must be defined');
        }
        return jsonwebtoken_1.default.sign({
            userId,
            username: displayName,
            email: email || '',
            role
        }, secret, { expiresIn });
    }
    static async getUserById(userId) {
        const user = await database_1.prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                username: true,
                email: true,
                discordId: true,
                discordUsername: true,
                avatar: true,
                preferredLanguage: true,
                isPublicCollection: true,
                role: true,
                createdAt: true,
            },
        });
        if (!user) {
            return null;
        }
        return {
            ...user,
            displayName: this.getDisplayName(user),
        };
    }
    /**
     * Get all users (development only)
     */
    static async getAllUsers() {
        const users = await database_1.prisma.user.findMany({
            select: {
                id: true,
                username: true,
                email: true,
                discordId: true,
                discordUsername: true,
                avatar: true,
                role: true,
                createdAt: true,
            },
            orderBy: {
                createdAt: 'desc',
            },
        });
        return users.map((user) => ({
            ...user,
            displayName: this.getDisplayName(user),
        }));
    }
    /**
     * Impersonate a user (development only)
     * @param identifier - User ID, email, or username
     */
    static async impersonateUser(identifier) {
        // Find user by ID, email, or username
        const user = await database_1.prisma.user.findFirst({
            where: {
                OR: [
                    { id: identifier },
                    { email: identifier },
                    { username: identifier },
                    { discordUsername: identifier },
                ],
            },
        });
        if (!user) {
            throw new Error('User not found');
        }
        // Generate token
        const token = this.generateToken(user.id, this.getDisplayName(user), user.email, user.role);
        return {
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                discordId: user.discordId,
                discordUsername: user.discordUsername,
                avatar: user.avatar,
                preferredLanguage: user.preferredLanguage,
                isPublicCollection: user.isPublicCollection,
                role: user.role,
                createdAt: user.createdAt,
                displayName: this.getDisplayName(user),
            },
            token,
        };
    }
}
exports.AuthService = AuthService;
//# sourceMappingURL=AuthService.js.map