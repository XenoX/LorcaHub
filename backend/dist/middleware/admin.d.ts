import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth';
/**
 * Middleware to check if the authenticated user has ADMIN role
 * Must be used after the authenticate middleware
 */
export declare const requireAdmin: (req: AuthRequest, res: Response, next: NextFunction) => Promise<Response<any, Record<string, any>> | undefined>;
/**
 * Middleware to check if the authenticated user has MODERATOR or ADMIN role
 * Must be used after the authenticate middleware
 */
export declare const requireModerator: (req: AuthRequest, res: Response, next: NextFunction) => Promise<Response<any, Record<string, any>> | undefined>;
//# sourceMappingURL=admin.d.ts.map