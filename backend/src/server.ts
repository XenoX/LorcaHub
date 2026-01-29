import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import path from 'path';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { env } from './config/env';
import { connectRedis, createSocketRedisClients } from './config/redis';
import { createAdapter } from '@socket.io/redis-adapter';
import { setSocketInstance } from './config/socketInstance';
import { setupSocketAuth, setupSocketHandlers } from './config/socket';
import { setupLoreCounterSocketHandlers } from './config/loreCounterSocket';
import { setupDuelSocketHandlers } from './config/duelSocket';
import { setupUpdatesSocketHandlers } from './config/updatesSocket';
import { errorHandler } from './middleware/errorHandler';
import { performanceLogger, startMemoryMonitoring, logMemoryUsage } from './middleware/performanceLogger';
import { UploadService } from './services/upload/UploadService';
import { CardCacheService } from './services/cards/CardCacheService';
import { CardPriceCacheService } from './services/cards/CardPriceCacheService';
import { ReferenceDataCacheService } from './services/cards/ReferenceDataCacheService';

// Routes
import authRoutes from './routes/auth.routes';
import cardsRoutes from './routes/cards.routes';
import decksRoutes from './routes/decks.routes';
import sessionRoutes from './routes/sessionRoutes';
import matchRoutes from './routes/matchRoutes';
import gameRoutes from './routes/gameRoutes';
import rankingsRoutes from './routes/rankings.routes';
import setsRoutes from './routes/sets.routes';
import proxyRoutes from './routes/proxy.routes';
import collectionRoutes from './routes/collection.routes';
import usersRoutes from './routes/users.routes';
import teamsRoutes from './routes/teams.routes';
import tournamentsRoutes from './routes/tournaments.routes';
import adminRoutes from './routes/admin.routes';
import reportRoutes from './routes/reports.routes';
import duelRoutes from './routes/duel.routes';
import sitemapRoutes from './routes/sitemap.routes';
import popularCardsRoutes from './routes/popular-cards.routes';
import exchangeRatesRoutes from './routes/exchange-rates.routes';
import statisticsRoutes from './routes/statistics.routes';

const app = express();
const httpServer = createServer(app);

// Socket.io setup
const io = new Server(httpServer, {
  cors: {
    origin: env.ALLOWED_ORIGINS,
    methods: ['GET', 'POST'],
  },
});

// Set socket instance for services to use
setSocketInstance(io);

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

// Performance logging middleware
app.use(performanceLogger);

// Serve static uploads
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Sitemap (must be before API routes, served at root)
app.use('/sitemap.xml', sitemapRoutes);

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/cards', cardsRoutes);
app.use('/api/decks', decksRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/matches', matchRoutes);
app.use('/api/games', gameRoutes);
app.use('/api/rankings', rankingsRoutes);
app.use('/api/sets', setsRoutes);
app.use('/api/proxy', proxyRoutes);
app.use('/api/collection', collectionRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/teams', teamsRoutes);
app.use('/api/tournaments', tournamentsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/duels', duelRoutes);
app.use('/api/popular-cards', popularCardsRoutes);
app.use('/api/exchange-rates', exchangeRatesRoutes);
app.use('/api/statistics', statisticsRoutes);

// Error handling
app.use(errorHandler);

// Socket.io setup
setupSocketAuth(io);
setupSocketHandlers(io);
setupLoreCounterSocketHandlers(io);
setupDuelSocketHandlers(io);
setupUpdatesSocketHandlers(io);

// Start server
async function startServer() {
  try {
    // Ensure upload directories exist
    await UploadService.ensureDirectories();
    console.log('✅ Upload directories ready');

    // Connect to Redis
    await connectRedis();
    console.log('✅ Redis connected');

    // Setup Socket.io Redis adapter for cluster mode
    const { pubClient, subClient } = await createSocketRedisClients();
    io.adapter(createAdapter(pubClient, subClient));
    console.log('✅ Socket.io Redis adapter ready');

    // Log memory before cache warmup
    logMemoryUsage('Before cache warmup');

    // Warm up caches in parallel
    console.log('🔄 Warming up caches...');
    await Promise.all([
      CardCacheService.warmupCache(),
      CardPriceCacheService.warmupCache(),
      ReferenceDataCacheService.warmupCache(),
    ]);
    console.log('✅ All caches ready');

    // Log memory after cache warmup
    logMemoryUsage('After cache warmup');

    // Start memory monitoring (logs every minute if memory is high)
    startMemoryMonitoring(60000);

    // Start HTTP server
    httpServer.listen(env.PORT, () => {
      console.log(`✅ Server running on port ${env.PORT}`);
      console.log(`🌍 Environment: ${env.NODE_ENV}`);
      console.log(`🔗 API: http://localhost:${env.PORT}/api`);
      logMemoryUsage('Server started');
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

startServer();

export { io };
