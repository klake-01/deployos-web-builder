import Redis from 'ioredis';

interface MemoryEntry {
  value: string;
  expiresAt: number;
}

export interface CacheLayer {
  readonly backend: 'redis' | 'memory';
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown, ttlSeconds: number): Promise<void>;
  del(key: string): Promise<void>;
  delByPrefix(prefix: string): Promise<void>;
  incrWithTtl(key: string, ttlSeconds: number): Promise<number>;
  close(): Promise<void>;
}

class MemoryTtlCache implements CacheLayer {
  public readonly backend = 'memory' as const;
  private readonly store = new Map<string, MemoryEntry>();

  private pruneIfExpired(key: string): MemoryEntry | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (Date.now() >= entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    return entry;
  }

  async get<T>(key: string): Promise<T | null> {
    const entry = this.pruneIfExpired(key);
    if (!entry) return null;
    try {
      return JSON.parse(entry.value) as T;
    } catch {
      return null;
    }
  }

  async set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    const ttlMs = Math.max(1, ttlSeconds) * 1000;
    this.store.set(key, {
      value: JSON.stringify(value),
      expiresAt: Date.now() + ttlMs,
    });
  }

  async del(key: string): Promise<void> {
    this.store.delete(key);
  }

  async delByPrefix(prefix: string): Promise<void> {
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
      }
    }
  }

  async incrWithTtl(key: string, ttlSeconds: number): Promise<number> {
    const existing = this.pruneIfExpired(key);
    if (!existing) {
      const ttlMs = Math.max(1, ttlSeconds) * 1000;
      this.store.set(key, { value: '1', expiresAt: Date.now() + ttlMs });
      return 1;
    }
    const next = (Number(existing.value) || 0) + 1;
    existing.value = String(next);
    return next;
  }

  async close(): Promise<void> {
    this.store.clear();
  }
}

class HybridRedisCache implements CacheLayer {
  private readonly fallback = new MemoryTtlCache();
  private readonly redis: Redis | null;
  private redisHealthy = false;

  constructor(redisUrl?: string) {
    const trimmed = redisUrl?.trim();
    if (!trimmed) {
      this.redis = null;
      return;
    }

    const client = new Redis(trimmed, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      connectTimeout: 1500,
      retryStrategy: () => null,
    });

    client.on('ready', () => {
      this.redisHealthy = true;
    });
    client.on('error', () => {
      this.redisHealthy = false;
    });
    client.on('close', () => {
      this.redisHealthy = false;
    });

    this.redis = client;
  }

  get backend(): 'redis' | 'memory' {
    return this.redis && this.redisHealthy ? 'redis' : 'memory';
  }

  private async ensureRedis(): Promise<Redis | null> {
    if (!this.redis) return null;
    if (this.redisHealthy) return this.redis;
    if (this.redis.status === 'wait') {
      try {
        await this.redis.connect();
        this.redisHealthy = true;
        return this.redis;
      } catch {
        this.redisHealthy = false;
        return null;
      }
    }
    return null;
  }

  async get<T>(key: string): Promise<T | null> {
    const client = await this.ensureRedis();
    if (client) {
      try {
        const raw = await client.get(key);
        return raw ? (JSON.parse(raw) as T) : null;
      } catch {
        this.redisHealthy = false;
      }
    }
    return this.fallback.get<T>(key);
  }

  async set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    const ttl = Math.max(1, Math.floor(ttlSeconds));
    const client = await this.ensureRedis();
    if (client) {
      try {
        await client.set(key, JSON.stringify(value), 'EX', ttl);
        return;
      } catch {
        this.redisHealthy = false;
      }
    }
    await this.fallback.set(key, value, ttl);
  }

  async del(key: string): Promise<void> {
    const client = await this.ensureRedis();
    if (client) {
      try {
        await client.del(key);
      } catch {
        this.redisHealthy = false;
      }
    }
    await this.fallback.del(key);
  }

  async delByPrefix(prefix: string): Promise<void> {
    const client = await this.ensureRedis();
    if (client) {
      try {
        let cursor = '0';
        do {
          const [nextCursor, keys] = await client.scan(
            cursor,
            'MATCH',
            `${prefix}*`,
            'COUNT',
            100
          );
          cursor = nextCursor;
          if (keys.length > 0) {
            await client.del(...keys);
          }
        } while (cursor !== '0');
      } catch {
        this.redisHealthy = false;
      }
    }
    await this.fallback.delByPrefix(prefix);
  }

  async incrWithTtl(key: string, ttlSeconds: number): Promise<number> {
    const ttl = Math.max(1, Math.floor(ttlSeconds));
    const client = await this.ensureRedis();
    if (client) {
      try {
        const count = await client.incr(key);
        if (count === 1) {
          await client.expire(key, ttl);
        }
        return count;
      } catch {
        this.redisHealthy = false;
      }
    }
    return this.fallback.incrWithTtl(key, ttl);
  }

  async close(): Promise<void> {
    if (this.redis) {
      try {
        await this.redis.quit();
      } catch {
        this.redis.disconnect();
      }
    }
    await this.fallback.close();
  }
}

export function createCacheLayer(redisUrl = process.env.REDIS_URL): CacheLayer {
  return new HybridRedisCache(redisUrl);
}
