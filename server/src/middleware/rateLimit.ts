import type { Request, Response, NextFunction } from 'express';

export interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
}

interface BucketEntry {
  timestamps: number[];
}

export function createRateLimiter(options: RateLimitOptions) {
  const { windowMs, maxRequests } = options;
  const buckets = new Map<string, BucketEntry>();
  const MAX_BUCKETS = 5000;

  const prune = (now: number) => {
    const cutoff = now - windowMs;
    for (const [key, entry] of buckets) {
      const kept = entry.timestamps.filter((t) => t > cutoff);
      if (kept.length === 0) {
        buckets.delete(key);
      } else {
        entry.timestamps = kept;
      }
    }
    if (buckets.size > MAX_BUCKETS) {
      const overflow = buckets.size - MAX_BUCKETS;
      let removed = 0;
      for (const key of buckets.keys()) {
        buckets.delete(key);
        removed++;
        if (removed >= overflow) break;
      }
    }
  };

  let requestCount = 0;

  return (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    requestCount++;
    if (requestCount % 100 === 0 || buckets.size > MAX_BUCKETS) {
      prune(now);
    }

    const clientKey = req.ip || req.socket.remoteAddress || 'unknown';
    const cutoff = now - windowMs;
    const entry = buckets.get(clientKey);
    const active = entry ? entry.timestamps.filter((t) => t > cutoff) : [];

    if (active.length >= maxRequests) {
      const oldest = active[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({
        error: 'Too many requests. Please wait a moment and try again.',
      });
      return;
    }

    active.push(now);
    buckets.set(clientKey, { timestamps: active });
    next();
  };
}
