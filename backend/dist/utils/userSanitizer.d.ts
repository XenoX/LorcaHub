/**
 * Utility functions to sanitize user objects before sending to client
 * Removes sensitive information like password and email
 */
export interface SanitizedUser {
    id: string;
    username: string | null;
    discordUsername?: string | null;
    avatar: string | null;
    role?: string;
    createdAt?: Date;
    updatedAt?: Date;
    bio?: string | null;
    location?: string | null;
    website?: string | null;
}
/**
 * Sanitize a single user object
 * Removes password and email fields
 */
export declare function sanitizeUser<T extends Record<string, any>>(user: T | null | undefined): Omit<T, 'password' | 'email'> | null;
/**
 * Sanitize an array of user objects
 */
export declare function sanitizeUsers<T extends Record<string, any>>(users: T[]): Omit<T, 'password' | 'email'>[];
/**
 * Sanitize nested user objects in complex structures
 * Handles common patterns like participant.user, match.player1, etc.
 */
export declare function sanitizeNestedUsers<T extends Record<string, any>>(obj: T): T;
export declare function sanitizeNestedUsers<T extends any[]>(obj: T): T;
//# sourceMappingURL=userSanitizer.d.ts.map