import { Request, Response, NextFunction } from 'express';

// Threshold for slow requests (ms)
const SLOW_REQUEST_THRESHOLD = 500;

// Threshold for very slow requests (ms)
const VERY_SLOW_REQUEST_THRESHOLD = 2000;

// Memory increase threshold to log (MB)
const MEMORY_INCREASE_THRESHOLD = 50;

interface RequestMetrics {
  startTime: number;
  startMemory: number;
}

declare global {
  namespace Express {
    interface Request {
      metrics?: RequestMetrics;
    }
  }
}

/**
 * Performance logging middleware
 * Tracks request duration and memory usage
 */
export function performanceLogger(req: Request, res: Response, next: NextFunction) {
  // Skip health checks and static files
  if (req.path === '/health' || req.path.startsWith('/uploads')) {
    return next();
  }

  const startTime = Date.now();
  const startMemory = process.memoryUsage().heapUsed;

  // Store metrics on request
  req.metrics = { startTime, startMemory };

  // Hook into response finish
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const endMemory = process.memoryUsage().heapUsed;
    const memoryDelta = (endMemory - startMemory) / 1024 / 1024; // MB

    const method = req.method;
    const path = req.originalUrl || req.path;
    const status = res.statusCode;

    // Log slow requests
    if (duration >= VERY_SLOW_REQUEST_THRESHOLD) {
      console.warn(`[PERF] 🐢🐢 VERY SLOW: ${method} ${path} - ${duration}ms - Status: ${status} - Memory: ${memoryDelta.toFixed(2)}MB`);
    } else if (duration >= SLOW_REQUEST_THRESHOLD) {
      console.warn(`[PERF] 🐢 SLOW: ${method} ${path} - ${duration}ms - Status: ${status}`);
    }

    // Log high memory requests
    if (memoryDelta >= MEMORY_INCREASE_THRESHOLD) {
      console.warn(`[PERF] 💾 HIGH MEMORY: ${method} ${path} - Memory increase: ${memoryDelta.toFixed(2)}MB - Duration: ${duration}ms`);
    }

    // Always log getAllCards since it's a known heavy endpoint
    if (path === '/api/cards' || path.startsWith('/api/cards?')) {
      console.log(`[PERF] 📊 getAllCards called: ${method} ${path} - ${duration}ms - Memory: ${memoryDelta.toFixed(2)}MB`);
    }
  });

  next();
}

/**
 * Log current memory usage (can be called from anywhere)
 */
export function logMemoryUsage(context: string) {
  const usage = process.memoryUsage();
  console.log(`[MEMORY] ${context}:`, {
    heapUsed: `${(usage.heapUsed / 1024 / 1024).toFixed(2)}MB`,
    heapTotal: `${(usage.heapTotal / 1024 / 1024).toFixed(2)}MB`,
    rss: `${(usage.rss / 1024 / 1024).toFixed(2)}MB`,
    external: `${(usage.external / 1024 / 1024).toFixed(2)}MB`,
  });
}

/**
 * Periodic memory logging (call once at startup)
 */
export function startMemoryMonitoring(intervalMs = 60000) {
  setInterval(() => {
    const usage = process.memoryUsage();
    const heapUsedMB = usage.heapUsed / 1024 / 1024;
    const heapTotalMB = usage.heapTotal / 1024 / 1024;
    const rssMB = usage.rss / 1024 / 1024;

    // Only log if memory is getting high (>300MB heap)
    if (heapUsedMB > 300) {
      console.warn(`[MEMORY] ⚠️ High memory usage: Heap ${heapUsedMB.toFixed(0)}MB / ${heapTotalMB.toFixed(0)}MB, RSS: ${rssMB.toFixed(0)}MB`);
    }

    // Log every 5 minutes regardless
    const now = new Date();
    if (now.getMinutes() % 5 === 0 && now.getSeconds() < 60) {
      console.log(`[MEMORY] Heap: ${heapUsedMB.toFixed(0)}MB / ${heapTotalMB.toFixed(0)}MB, RSS: ${rssMB.toFixed(0)}MB`);
    }
  }, intervalMs);
}
