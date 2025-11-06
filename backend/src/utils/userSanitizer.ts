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
  // email and password are explicitly excluded
}

/**
 * Sanitize a single user object
 * Removes password and email fields
 */
export function sanitizeUser<T extends Record<string, any>>(user: T | null | undefined): Omit<T, 'password' | 'email'> | null {
  if (!user) return null;

  const { password, email, ...sanitizedUser } = user;
  return sanitizedUser as Omit<T, 'password' | 'email'>;
}

/**
 * Sanitize an array of user objects
 */
export function sanitizeUsers<T extends Record<string, any>>(users: T[]): Omit<T, 'password' | 'email'>[] {
  return users.map(user => sanitizeUser(user)!);
}

/**
 * Sanitize nested user objects in complex structures
 * Handles common patterns like participant.user, match.player1, etc.
 */
export function sanitizeNestedUsers<T extends Record<string, any>>(obj: T): T;
export function sanitizeNestedUsers<T extends any[]>(obj: T): T;
export function sanitizeNestedUsers<T>(obj: T): T {
  if (!obj || typeof obj !== 'object') return obj;

  // Handle arrays
  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeNestedUsers(item)) as any;
  }

  const sanitized: any = {};

  for (const key in obj) {
    const value = obj[key];

    // Skip Date objects - they should pass through unchanged
    if (value instanceof Date) {
      sanitized[key] = value;
    }
    // If the key is 'user' and it's an object with password or email, sanitize it
    else if (key === 'user' && value && typeof value === 'object' && !Array.isArray(value)) {
      sanitized[key] = sanitizeUser(value);
    }
    // Common user field patterns in tournaments
    else if ((key === 'player1' || key === 'player2' || key === 'winner' || key === 'reportedBy' ||
              key === 'creator' || key === 'tournamentOrganizer' || key === 'headJudge') &&
              value && typeof value === 'object' && !Array.isArray(value)) {
      sanitized[key] = sanitizeUser(value);
    }
    // Recursively handle nested objects and arrays
    else if (value && typeof value === 'object') {
      sanitized[key] = sanitizeNestedUsers(value);
    }
    else {
      sanitized[key] = value;
    }
  }

  return sanitized;
}
