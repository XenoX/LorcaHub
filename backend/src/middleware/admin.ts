import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth';
import { PrismaClient, UserRole } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Middleware to check if the authenticated user has ADMIN role
 * Must be used after the authenticate middleware
 */
export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    // Check if user is authenticated
    if (!req.userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Fetch user from database to get fresh role data
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: { id: true, role: true },
    });

    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    // Check if user has ADMIN role
    if (user.role !== UserRole.ADMIN) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'Admin privileges required'
      });
    }

    // Update req.user with fresh role if needed
    if (req.user) {
      req.user.role = user.role;
    }

    next();
  } catch (error) {
    console.error('Admin authorization error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * Middleware to check if the authenticated user has MODERATOR or ADMIN role
 * Must be used after the authenticate middleware
 */
export const requireModerator = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    // Check if user is authenticated
    if (!req.userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Fetch user from database to get fresh role data
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: { id: true, role: true },
    });

    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    // Check if user has MODERATOR or ADMIN role
    if (user.role !== UserRole.MODERATOR && user.role !== UserRole.ADMIN) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'Moderator or Admin privileges required'
      });
    }

    // Update req.user with fresh role if needed
    if (req.user) {
      req.user.role = user.role;
    }

    next();
  } catch (error) {
    console.error('Moderator authorization error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};
