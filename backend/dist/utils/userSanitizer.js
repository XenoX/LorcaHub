"use strict";
/**
 * Utility functions to sanitize user objects before sending to client
 * Removes sensitive information like password and email
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.sanitizeUser = sanitizeUser;
exports.sanitizeUsers = sanitizeUsers;
exports.sanitizeNestedUsers = sanitizeNestedUsers;
/**
 * Sanitize a single user object
 * Removes password and email fields
 */
function sanitizeUser(user) {
    if (!user)
        return null;
    const { password, email, ...sanitizedUser } = user;
    return sanitizedUser;
}
/**
 * Sanitize an array of user objects
 */
function sanitizeUsers(users) {
    return users.map(user => sanitizeUser(user));
}
function sanitizeNestedUsers(obj) {
    if (!obj || typeof obj !== 'object')
        return obj;
    // Handle arrays
    if (Array.isArray(obj)) {
        return obj.map(item => sanitizeNestedUsers(item));
    }
    const sanitized = {};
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
//# sourceMappingURL=userSanitizer.js.map