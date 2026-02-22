import rateLimit from 'express-rate-limit';
import { RequestHandler } from 'express';
import { env } from '../config/env';

const isDev = env.NODE_ENV === 'development';

// No-op middleware for development
const noopMiddleware: RequestHandler = (_req, _res, next) => next();

// Global API rate limiter: 1000 requests per 5 minutes per IP
export const apiLimiter: RequestHandler = isDev ? noopMiddleware : rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 1000,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later' },
});

// Auth rate limiter: 1000 requests per 5 minutes per IP (login/register)
export const authLimiter: RequestHandler = isDev ? noopMiddleware : rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 1000,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts, please try again later' },
});

// Stricter rate limiter for mutation routes: 1000 requests per 5 minutes per IP
export const mutationLimiter: RequestHandler = isDev ? noopMiddleware : rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 1000,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later' },
});
