/**
 * Redis Client Utility
 * Singleton Redis instance for caching
 */

import Redis from 'ioredis';

const globalForRedis = global as unknown as {
  redis: Redis | undefined;
};

let redisInstance: Redis | null = null;
let redisErrorLogged = false;

try {
  redisInstance =
    globalForRedis.redis ??
    new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
      maxRetriesPerRequest: 1,
      retryStrategy: (times: number) => {
        // Stop retrying after first failure
        if (times > 1) {
          return null;
        }
        return Math.min(times * 200, 1000);
      },
      enableReadyCheck: true,
      lazyConnect: true,
      enableOfflineQueue: false,
    });

  if (process.env.NODE_ENV !== 'production') {
    globalForRedis.redis = redisInstance;
  }

  // Connect on first use
  redisInstance.connect().catch((err) => {
    if (!redisErrorLogged) {
      console.log('📌 Redis not available - running without cache (this is OK for development)');
      redisErrorLogged = true;
    }
    redisInstance = null;
  });

  // Suppress error events to avoid spamming logs
  redisInstance.on('error', (err) => {
    // Only log once
    if (!redisErrorLogged) {
      console.log('📌 Redis not available - running without cache (this is OK for development)');
      redisErrorLogged = true;
    }
  });
} catch (error) {
  if (!redisErrorLogged) {
    console.log('📌 Redis not available - running without cache (this is OK for development)');
    redisErrorLogged = true;
  }
  redisInstance = null;
}

export const redis = redisInstance!;

export default redis;
