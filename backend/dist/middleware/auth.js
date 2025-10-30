"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.optionalAuthenticate = exports.authenticate = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const env_1 = require("../config/env");
const authenticate = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ error: 'No token provided' });
        }
        const token = authHeader.substring(7);
        try {
            const decoded = jsonwebtoken_1.default.verify(token, env_1.env.JWT_SECRET);
            req.userId = decoded.userId;
            req.user = {
                id: decoded.userId,
                username: decoded.username,
                email: decoded.email,
                role: decoded.role || 'USER', // Default to USER if not in token (backward compatibility)
            };
            next();
        }
        catch (error) {
            return res.status(401).json({ error: 'Invalid token' });
        }
    }
    catch (error) {
        console.error('Authentication error:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
};
exports.authenticate = authenticate;
// Optional authentication middleware - doesn't fail if no token is provided
const optionalAuthenticate = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        // If no auth header, continue without user
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return next();
        }
        const token = authHeader.substring(7);
        try {
            const decoded = jsonwebtoken_1.default.verify(token, env_1.env.JWT_SECRET);
            req.userId = decoded.userId;
            req.user = {
                id: decoded.userId,
                username: decoded.username,
                email: decoded.email,
                role: decoded.role || 'USER', // Default to USER if not in token
            };
        }
        catch (error) {
            // Invalid token, but we continue anyway
            console.warn('Optional authentication failed:', error);
        }
        next();
    }
    catch (error) {
        console.error('Optional authentication error:', error);
        next();
    }
};
exports.optionalAuthenticate = optionalAuthenticate;
//# sourceMappingURL=auth.js.map