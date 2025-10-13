/**
 * Redis Client Utility
 * Singleton Redis instance for caching
 */

import Redis from 'ioredis';

const globalForRedis = global as unknown as {
  redis: Redis | undefined;
};

export const redis =
  globalForRedis.redis ??
  new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
    maxRetriesPerRequest: 3,
    enableReadyCheck: true,
    lazyConnect: true,
  });

if (process.env.NODE_ENV !== 'production') {
  globalForRedis.redis = redis;
}

// Connect on first use
redis.connect().catch((err) => {
  console.warn('Redis connection failed:', err.message);
  console.warn('Continuing without cache...');
});

export default redis;
