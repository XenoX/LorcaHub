import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';

export interface AuthRequest extends Request {
  userId?: string;
  user?: {
    id: string;
    username: string;
    email: string;
    role: 'USER' | 'MODERATOR' | 'ADMIN';
  };
}

export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.substring(7);

    try {
      const decoded = jwt.verify(token, env.JWT_SECRET) as {
        userId: string;
        username: string;
        email: string;
        role?: 'USER' | 'MODERATOR' | 'ADMIN';
      };

      req.userId = decoded.userId;
      req.user = {
        id: decoded.userId,
        username: decoded.username,
        email: decoded.email,
        role: decoded.role || 'USER', // Default to USER if not in token (backward compatibility)
      };

      next();
    } catch (error) {
      return res.status(401).json({ error: 'Invalid token' });
    }
  } catch (error) {
    console.error('Authentication error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// Optional authentication middleware - doesn't fail if no token is provided
export const optionalAuthenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization;

    // If no auth header, continue without user
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }

    const token = authHeader.substring(7);

    try {
      const decoded = jwt.verify(token, env.JWT_SECRET) as {
        userId: string;
        username: string;
        email: string;
        role?: 'USER' | 'MODERATOR' | 'ADMIN';
      };

      req.userId = decoded.userId;
      req.user = {
        id: decoded.userId,
        username: decoded.username,
        email: decoded.email,
        role: decoded.role || 'USER', // Default to USER if not in token
      };
    } catch (error) {
      // Invalid token, but we continue anyway
      console.warn('Optional authentication failed:', error);
    }

    next();
  } catch (error) {
    console.error('Optional authentication error:', error);
    next();
  }
};
