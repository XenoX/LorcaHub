import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../../config/database';
import { env } from '../../config/env';
import type { DiscordUserInfo } from './DiscordOAuthService';

export class AuthService {
  private static readonly SALT_ROUNDS = 10;

  static async register(username: string, email: string, password: string) {
    // Check if user already exists
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ username }, { email }],
      },
    });

    if (existingUser) {
      throw new Error('Username or email already exists');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, this.SALT_ROUNDS);

    // Create user
    const user = await prisma.user.create({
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
        preferredCurrency: true,
        isPublicCollection: true,
        isPublicWishlist: true,
        isPublicForTrade: true,
        role: true,
        createdAt: true,
      },
    });

    // Create initial rankings for both formats
    await prisma.userRanking.createMany({
      data: [
        { userId: user.id, format: 'INFINITY' },
        { userId: user.id, format: 'CORE' },
      ],
    });

    // Generate token
    const token = this.generateToken(user.id, this.getDisplayName(user), user.email, user.role);

    return { user, token };
  }

  static async login(usernameOrEmail: string, password: string) {
    // Find user by username or email
    const user = await prisma.user.findFirst({
      where: {
        OR: [{ username: usernameOrEmail }, { email: usernameOrEmail }],
      },
    });

    if (!user || !user.password) {
      throw new Error('Invalid credentials');
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password);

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
        preferredCurrency: user.preferredCurrency,
        isPublicCollection: user.isPublicCollection,
        isPublicWishlist: user.isPublicWishlist,
        isPublicForTrade: user.isPublicForTrade,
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
  static async loginOrRegisterWithDiscord(discordData: DiscordUserInfo) {
    // Chercher un utilisateur avec ce discordId
    let user = await prisma.user.findUnique({
      where: { discordId: discordData.discordId },
    });

    // Track if this is a deleted account trying to log in
    let accountDeleted = false;
    let deletedAt: Date | null = null;

    if (user) {
      // Check if account was soft-deleted
      if (user.isDeleted) {
        accountDeleted = true;
        deletedAt = user.deletedAt;
      }

      // Always update Discord info (avatar, discordUsername, email) on login
      // This ensures deleted accounts have fresh Discord data when restored
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          discordUsername: discordData.discordUsername,
          avatar: discordData.avatar,
          // Update email if provided (for deleted accounts, always update; for active accounts, only if not set)
          ...(discordData.email && (user.isDeleted || !user.email) && { email: discordData.email }),
        },
      });
    } else {
      // Nouvel utilisateur : création
      user = await prisma.user.create({
        data: {
          discordId: discordData.discordId,
          discordUsername: discordData.discordUsername,
          email: discordData.email,
          avatar: discordData.avatar,
          // password reste null pour les comptes Discord
        },
      });

      // Créer les rankings initiaux
      await prisma.userRanking.createMany({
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
        preferredCurrency: user.preferredCurrency,
        isPublicCollection: user.isPublicCollection,
        isPublicWishlist: user.isPublicWishlist,
        isPublicForTrade: user.isPublicForTrade,
        role: user.role,
        createdAt: user.createdAt,
        displayName: this.getDisplayName(user),
        isDeleted: user.isDeleted,
      },
      token,
      accountDeleted,
      deletedAt,
    };
  }

  /**
   * Mettre à jour le username personnalisé de l'utilisateur
   * @param userId - ID de l'utilisateur
   * @param newUsername - Nouveau username personnalisé
   */
  static async updateUsername(userId: string, newUsername: string | null) {
    // Si newUsername est fourni, vérifier qu'il n'est pas déjà pris
    if (newUsername) {
      const existingUser = await prisma.user.findUnique({
        where: { username: newUsername },
      });

      if (existingUser && existingUser.id !== userId) {
        throw new Error('Username already taken');
      }
    }

    const user = await prisma.user.update({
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
        preferredCurrency: true,
        isPublicCollection: true,
        isPublicWishlist: true,
        isPublicForTrade: true,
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
  static async updatePreferredLanguage(userId: string, language: string) {
    const user = await prisma.user.update({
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
        preferredCurrency: true,
        isPublicCollection: true,
        isPublicWishlist: true,
        isPublicForTrade: true,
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
   * Met à jour la devise préférée de l'utilisateur
   * @param userId - ID de l'utilisateur
   * @param currency - Nouvelle devise préférée (EUR, USD, GBP)
   */
  static async updatePreferredCurrency(userId: string, currency: string) {
    const user = await prisma.user.update({
      where: { id: userId },
      data: { preferredCurrency: currency },
      select: {
        id: true,
        username: true,
        email: true,
        discordId: true,
        discordUsername: true,
        avatar: true,
        preferredLanguage: true,
        preferredCurrency: true,
        isPublicCollection: true,
        isPublicWishlist: true,
        isPublicForTrade: true,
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
  static async toggleCollectionVisibility(userId: string, isPublic: boolean) {
    const user = await prisma.user.update({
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
        preferredCurrency: true,
        isPublicCollection: true,
        isPublicWishlist: true,
        isPublicForTrade: true,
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
   * Toggle la visibilité publique de la wishlist
   * @param userId - ID de l'utilisateur
   * @param isPublic - Nouvelle valeur de visibilité
   */
  static async toggleWishlistVisibility(userId: string, isPublic: boolean) {
    const user = await prisma.user.update({
      where: { id: userId },
      data: { isPublicWishlist: isPublic },
      select: {
        id: true,
        username: true,
        email: true,
        discordId: true,
        discordUsername: true,
        avatar: true,
        preferredLanguage: true,
        preferredCurrency: true,
        isPublicCollection: true,
        isPublicWishlist: true,
        isPublicForTrade: true,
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
   * Toggle la visibilité publique de la liste d'échange
   * @param userId - ID de l'utilisateur
   * @param isPublic - Nouvelle valeur de visibilité
   */
  static async toggleTradeVisibility(userId: string, isPublic: boolean) {
    const user = await prisma.user.update({
      where: { id: userId },
      data: { isPublicForTrade: isPublic },
      select: {
        id: true,
        username: true,
        email: true,
        discordId: true,
        discordUsername: true,
        avatar: true,
        preferredLanguage: true,
        preferredCurrency: true,
        isPublicCollection: true,
        isPublicWishlist: true,
        isPublicForTrade: true,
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
  private static getDisplayName(user: {
    username: string | null;
    discordUsername: string | null;
  }): string {
    return user.username || user.discordUsername || 'User';
  }

  private static generateToken(
    userId: string,
    displayName: string,
    email: string | null,
    role: string
  ): string {
    const secret = env.JWT_SECRET;
    const expiresIn = env.JWT_EXPIRES_IN;

    if (!secret || !expiresIn) {
      throw new Error('JWT_SECRET and JWT_EXPIRES_IN must be defined');
    }

    return jwt.sign(
      {
        userId,
        username: displayName,
        email: email || '',
        role
      },
      secret as jwt.Secret,
      { expiresIn } as jwt.SignOptions
    );
  }

  static async getUserById(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        email: true,
        discordId: true,
        discordUsername: true,
        avatar: true,
        preferredLanguage: true,
        preferredCurrency: true,
        isPublicCollection: true,
        isPublicWishlist: true,
        isPublicForTrade: true,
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
    const users = await prisma.user.findMany({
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
      take: 100,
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
  static async impersonateUser(identifier: string) {
    // Find user by ID, email, or username
    const user = await prisma.user.findFirst({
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
        preferredCurrency: user.preferredCurrency,
        isPublicCollection: user.isPublicCollection,
        isPublicWishlist: user.isPublicWishlist,
        isPublicForTrade: user.isPublicForTrade,
        role: user.role,
        createdAt: user.createdAt,
        displayName: this.getDisplayName(user),
      },
      token,
    };
  }
}
