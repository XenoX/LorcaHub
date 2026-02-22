import { Request, Response, NextFunction } from 'express';

/**
 * CSRF protection via custom header verification.
 *
 * Requires `X-Requested-With: XMLHttpRequest` on mutation requests (POST, PATCH, DELETE).
 * Custom headers trigger a CORS preflight, which the browser blocks if the origin
 * is not in ALLOWED_ORIGINS — effectively preventing cross-origin mutations.
 *
 * GET/HEAD/OPTIONS requests are exempt (read-only / preflight).
 */
export function csrfProtection(req: Request, res: Response, next: NextFunction) {
  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];

  if (safeMethods.includes(req.method)) {
    return next();
  }

  const requestedWith = req.headers['x-requested-with'];

  if (requestedWith !== 'XMLHttpRequest') {
    return res.status(403).json({ error: 'Forbidden: missing or invalid X-Requested-With header' });
  }

  next();
}

/**
 * Strict CSRF protection — requires `X-Requested-With: XMLHttpRequest` on ALL methods,
 * including GET. Use this on routes that should only be accessible from the frontend.
 *
 * OPTIONS is still exempt to allow CORS preflight.
 */
export function strictCsrfProtection(req: Request, res: Response, next: NextFunction) {
  if (req.method === 'OPTIONS') {
    return next();
  }

  const requestedWith = req.headers['x-requested-with'];

  if (requestedWith !== 'XMLHttpRequest') {
    return res.status(403).json({ error: 'Forbidden: missing or invalid X-Requested-With header' });
  }

  next();
}
