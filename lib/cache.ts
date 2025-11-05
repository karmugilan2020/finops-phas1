/**
 * Cache Utilities
 * Helper functions for Redis caching with tenant isolation
 */

import redis from './redis';

export class CacheService {
  /**
   * Generate tenant-specific cache key
   */
  static getTenantKey(tenantId: string, key: string): string {
    return `tenant:${tenantId}:${key}`;
  }

  /**
   * Get cached data
   */
  static async get<T>(tenantId: string, key: string): Promise<T | null> {
    try {
      // Check if Redis is available
      if (!redis || redis.status !== 'ready') {
        return null;
      }

      const cacheKey = this.getTenantKey(tenantId, key);
      const cached = await redis.get(cacheKey);

      if (!cached) return null;

      return JSON.parse(cached) as T;
    } catch (error) {
      // Silently fail - cache is optional
      return null;
    }
  }

  /**
   * Set cached data with TTL (in seconds)
   */
  static async set(tenantId: string, key: string, data: any, ttl: number = 3600): Promise<void> {
    try {
      // Check if Redis is available
      if (!redis || redis.status !== 'ready') {
        return;
      }

      const cacheKey = this.getTenantKey(tenantId, key);
      await redis.setex(cacheKey, ttl, JSON.stringify(data));
    } catch (error) {
      // Silently fail - cache is optional
    }
  }

  /**
   * Delete cached data
   */
  static async delete(tenantId: string, key: string): Promise<void> {
    try {
      const cacheKey = this.getTenantKey(tenantId, key);
      await redis.del(cacheKey);
    } catch (error) {
      console.error('Cache delete error:', error);
    }
  }

  /**
   * Delete all cached data for a tenant
   */
  static async deleteTenantCache(tenantId: string): Promise<void> {
    try {
      const pattern = `tenant:${tenantId}:*`;
      const keys = await redis.keys(pattern);

      if (keys.length > 0) {
        await redis.del(...keys);
      }
    } catch (error) {
      console.error('Cache delete tenant error:', error);
    }
  }

  /**
   * Check if cache exists
   */
  static async exists(tenantId: string, key: string): Promise<boolean> {
    try {
      const cacheKey = this.getTenantKey(tenantId, key);
      const result = await redis.exists(cacheKey);
      return result === 1;
    } catch (error) {
      console.error('Cache exists error:', error);
      return false;
    }
  }
}

export default CacheService;
