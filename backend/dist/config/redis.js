"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.redisClient = void 0;
exports.connectRedis = connectRedis;
const redis_1 = require("redis");
const env_1 = require("./env");
exports.redisClient = (0, redis_1.createClient)({
    url: env_1.env.REDIS_URL,
});
exports.redisClient.on('error', (err) => {
    console.error('Redis Client Error:', err);
});
exports.redisClient.on('connect', () => {
    console.log('✅ Redis connected');
});
async function connectRedis() {
    if (!exports.redisClient.isOpen) {
        await exports.redisClient.connect();
    }
}
// Graceful shutdown
process.on('SIGINT', async () => {
    await exports.redisClient.quit();
    process.exit(0);
});
process.on('SIGTERM', async () => {
    await exports.redisClient.quit();
    process.exit(0);
});
//# sourceMappingURL=redis.js.map