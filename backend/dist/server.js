"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.io = void 0;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const helmet_1 = __importDefault(require("helmet"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const http_1 = require("http");
const socket_io_1 = require("socket.io");
const env_1 = require("./config/env");
const redis_1 = require("./config/redis");
const errorHandler_1 = require("./middleware/errorHandler");
// Routes
const auth_routes_1 = __importDefault(require("./routes/auth.routes"));
const cards_routes_1 = __importDefault(require("./routes/cards.routes"));
const decks_routes_1 = __importDefault(require("./routes/decks.routes"));
const rankings_routes_1 = __importDefault(require("./routes/rankings.routes"));
const sets_routes_1 = __importDefault(require("./routes/sets.routes"));
const proxy_routes_1 = __importDefault(require("./routes/proxy.routes"));
const collection_routes_1 = __importDefault(require("./routes/collection.routes"));
const users_routes_1 = __importDefault(require("./routes/users.routes"));
const app = (0, express_1.default)();
const httpServer = (0, http_1.createServer)(app);
// Socket.io setup
const io = new socket_io_1.Server(httpServer, {
    cors: {
        origin: env_1.env.ALLOWED_ORIGINS,
        methods: ['GET', 'POST'],
    },
});
exports.io = io;
// Security Middleware - Helmet
app.use((0, helmet_1.default)({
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
const authLimiter = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: env_1.env.NODE_ENV === 'production' ? 5 : 100, // 5 in prod, 100 in dev
    message: 'Too many authentication attempts, please try again later.',
    standardHeaders: true,
    legacyHeaders: false,
});
// Trust proxy - Required when behind Nginx reverse proxy
// This allows Express to trust X-Forwarded-* headers from Nginx
app.set('trust proxy', 1);
// Middleware
app.use((0, cors_1.default)({
    origin: env_1.env.ALLOWED_ORIGINS,
    credentials: true,
}));
// Increase body size limit for collection import (up to 10MB)
app.use(express_1.default.json({ limit: '10mb' }));
app.use(express_1.default.urlencoded({ limit: '10mb', extended: true }));
app.use((0, cookie_parser_1.default)());
// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});
// API Routes
app.use('/api/auth', authLimiter, auth_routes_1.default);
app.use('/api/cards', cards_routes_1.default);
app.use('/api/decks', decks_routes_1.default);
app.use('/api/rankings', rankings_routes_1.default);
app.use('/api/sets', sets_routes_1.default);
app.use('/api/proxy', proxy_routes_1.default);
app.use('/api/collection', collection_routes_1.default);
app.use('/api/users', users_routes_1.default);
// Error handling
app.use(errorHandler_1.errorHandler);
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
        await (0, redis_1.connectRedis)();
        console.log('✅ Database connected');
        // Start HTTP server
        httpServer.listen(env_1.env.PORT, () => {
            console.log(`✅ Server running on port ${env_1.env.PORT}`);
            console.log(`🌍 Environment: ${env_1.env.NODE_ENV}`);
            console.log(`🔗 API: http://localhost:${env_1.env.PORT}/api`);
        });
    }
    catch (error) {
        console.error('❌ Failed to start server:', error);
        process.exit(1);
    }
}
startServer();
//# sourceMappingURL=server.js.map