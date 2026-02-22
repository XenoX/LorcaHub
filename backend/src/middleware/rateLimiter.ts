import rateLimit from 'express-rate-limit';
import { RequestHandler } from 'express';
import { env } from '../config/env';

const isDev = env.NODE_ENV === 'development';

// No-op middleware for development
const noopMiddleware: RequestHandler = (_req, _res, next) => next();

// Global API rate limiter: 500 requests per 15 minutes per IP
export const apiLimiter: RequestHandler = isDev ? noopMiddleware : rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later' },
});

// Auth rate limiter: 500 requests per 15 minutes per IP (login/register)
export const authLimiter: RequestHandler = isDev ? noopMiddleware : rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts, please try again later' },
});

// Stricter rate limiter for mutation routes: 500 requests per 15 minutes per IP
export const mutationLimiter: RequestHandler = isDev ? noopMiddleware : rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later' },
});
