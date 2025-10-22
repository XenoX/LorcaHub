import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { env } from './config/env';
import { connectRedis } from './config/redis';
import { errorHandler } from './middleware/errorHandler';

// Routes
import authRoutes from './routes/auth.routes';
import cardsRoutes from './routes/cards.routes';
import decksRoutes from './routes/decks.routes';
import rankingsRoutes from './routes/rankings.routes';
import setsRoutes from './routes/sets.routes';
import proxyRoutes from './routes/proxy.routes';
import collectionRoutes from './routes/collection.routes';
import usersRoutes from './routes/users.routes';

const app = express();
const httpServer = createServer(app);

// Socket.io setup
const io = new Server(httpServer, {
  cors: {
    origin: env.ALLOWED_ORIGINS,
    methods: ['GET', 'POST'],
  },
});

// Security Middleware - Helmet
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: [
        "'self'",
        "data:",
        "https://cdn.ravensburger.com",
        "https://www.disneylorcana.com",
        "https://api.lorcana.ravensburger.com"
      ],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
    },
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  },
  // Disable COOP and CORP to allow OAuth redirects to external domains
  crossOriginOpenerPolicy: false,
  crossOriginResourcePolicy: false,
}));

// Rate limiting for authentication endpoints
// More permissive in development, stricter in production
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: env.NODE_ENV === 'production' ? 5 : 100, // 5 in prod, 100 in dev
  message: 'Too many authentication attempts, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

// Trust proxy - Required when behind Nginx reverse proxy
// This allows Express to trust X-Forwarded-* headers from Nginx
app.set('trust proxy', 1);

// Middleware
app.use(
  cors({
    origin: env.ALLOWED_ORIGINS,
    credentials: true,
  })
);
// Increase body size limit for collection import (up to 10MB)
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));
app.use(cookieParser());

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/cards', cardsRoutes);
app.use('/api/decks', decksRoutes);
app.use('/api/rankings', rankingsRoutes);
app.use('/api/sets', setsRoutes);
app.use('/api/proxy', proxyRoutes);
app.use('/api/collection', collectionRoutes);
app.use('/api/users', usersRoutes);

// Error handling
app.use(errorHandler);

// Socket.io handlers (to be implemented in Phase 2)
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// Start server
async function startServer() {
  try {
    // Connect to Redis
    await connectRedis();
    console.log('✅ Database connected');

    // Start HTTP server
    httpServer.listen(env.PORT, () => {
      console.log(`✅ Server running on port ${env.PORT}`);
      console.log(`🌍 Environment: ${env.NODE_ENV}`);
      console.log(`🔗 API: http://localhost:${env.PORT}/api`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

startServer();

export { io };
