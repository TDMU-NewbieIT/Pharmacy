import { Redis } from '@upstash/redis'

// Initialize Redis conditionally to prevent build errors
const redisUrl = process.env.UPSTASH_REDIS_REST_URL
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN

export const redis = (redisUrl && redisToken)
  ? new Redis({
    url: redisUrl,
    token: redisToken,
  })
  : new Redis({
    url: 'https://mock-url.upstash.io',
    token: 'mock-token',
  }) // Mock client for build time / missing envs

// Cache helper functions
export class CacheManager {
  static async get<T>(key: string): Promise<T | null> {
    try {
      const data = await redis.get(key)
      return data as T
    } catch (error) {
      console.error('Cache get error:', error)
      return null
    }
  }

  static async set(key: string, value: any, ttlSeconds: number = 3600): Promise<boolean> {
    try {
      await redis.setex(key, ttlSeconds, JSON.stringify(value))
      return true
    } catch (error) {
      console.error('Cache set error:', error)
      return false
    }
  }

  static async invalidate(pattern: string): Promise<void> {
    try {
      const keys = await redis.keys(pattern)
      if (keys.length > 0) {
        await redis.del(...keys)
      }
    } catch (error) {
      console.error('Cache invalidation error:', error)
    }
  }
}

// Cache keys
export const CACHE_KEYS = {
  DRUG_SEARCH: (query: string) => `drug:search:${query}`,
  HOSPITAL_SEARCH: (query: string) => `hospital:search:${query}`,
  DRUG_PRICE: (name: string, location: string) => `drug:price:${name}:${location}`,
  MEDICAL_NEWS: (category: string) => `news:${category}`,
}