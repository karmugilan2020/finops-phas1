/**
 * Clear Redis cache script
 */
const Redis = require('ioredis');

const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

async function clearCache() {
  try {
    const result = await redis.flushall();
    console.log('✅ Redis cache cleared:', result);
    await redis.quit();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error clearing cache:', error.message);
    await redis.quit();
    process.exit(1);
  }
}

clearCache();
