import type { MiddlewareHandler } from 'hono';
import { AppError } from '../lib/errors.js';

export interface RateLimitCheckResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAtMs: number;
  retryAfterSeconds: number;
}

/**
 * Swappable rate limiter interface for endpoint abuse protection.
 */
export interface RateLimiter {
  /**
   * Checks and increments the request count for a client key within the active window.
   *
   * @param key Client identifier (e.g., IP address or `bucket:ip`)
   * @returns `true` if the request is allowed, `false` if rate limit is exceeded
   */
  consume(key: string): Promise<boolean>;

  /**
   * Optional detailed check returning quota metadata for `X-RateLimit-*` and `Retry-After` headers.
   */
  check?(key: string): Promise<RateLimitCheckResult>;
}

/**
 * Sliding-window in-memory `RateLimiter` implementation with bounded-memory pruning.
 */
export class InMemoryRateLimiter implements RateLimiter {
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private readonly hits = new Map<string, number[]>();
  private opsSincePrune = 0;

  /**
   * Creates an in-memory rate limiter.
   *
   * @param maxRequests Maximum allowed requests per window
   * @param windowMs Window duration in milliseconds (default 60s)
   */
  constructor(maxRequests = 30, windowMs = 60_000) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  /**
   * Records a hit for `key` and returns quota metadata.
   *
   * @param key Client identifier
   * @returns Detailed rate-limit check result
   */
  public async check(key: string): Promise<RateLimitCheckResult> {
    const now = Date.now();
    const cutoff = now - this.windowMs;
    const recent = (this.hits.get(key) ?? []).filter((ts) => ts > cutoff);

    this.opsSincePrune += 1;
    if (this.opsSincePrune >= 200 || this.hits.size > 2000) {
      this.pruneExpired(cutoff);
      this.opsSincePrune = 0;
    }

    if (recent.length >= this.maxRequests) {
      this.hits.set(key, recent);
      const oldest = recent[0] ?? now;
      const resetAtMs = oldest + this.windowMs;
      return {
        allowed: false,
        limit: this.maxRequests,
        remaining: 0,
        resetAtMs,
        retryAfterSeconds: Math.max(1, Math.ceil((resetAtMs - now) / 1000)),
      };
    }

    recent.push(now);
    this.hits.set(key, recent);
    const oldest = recent[0] ?? now;
    const resetAtMs = oldest + this.windowMs;
    return {
      allowed: true,
      limit: this.maxRequests,
      remaining: Math.max(0, this.maxRequests - recent.length),
      resetAtMs,
      retryAfterSeconds: 0,
    };
  }

  /**
   * Records a hit for `key` and returns whether the request is within `maxRequests`.
   *
   * @param key Client identifier
   * @returns `true` if allowed, `false` if rate-limited
   */
  public async consume(key: string): Promise<boolean> {
    const res = await this.check(key);
    return res.allowed;
  }

  /**
   * Returns the number of currently tracked keys (useful for testing memory bounds).
   */
  public trackedKeyCount(): number {
    return this.hits.size;
  }

  private pruneExpired(cutoff: number): void {
    for (const [k, timestamps] of this.hits.entries()) {
      const valid = timestamps.filter((ts) => ts > cutoff);
      if (valid.length === 0) {
        this.hits.delete(k);
      } else {
        this.hits.set(k, valid);
      }
    }
  }
}

export interface RateLimitMiddlewareOptions {
  /** Optional bucket prefix so independent routes don't share keys when using a shared limiter. */
  keyPrefix?: string;
}

/**
 * Hono middleware enforcing per-IP rate limiting and emitting standard rate-limit headers.
 *
 * @param limiter Swappable `RateLimiter` implementation
 * @param options Optional middleware configuration
 * @returns Hono middleware handler
 */
export function rateLimitMiddleware(
  limiter: RateLimiter,
  options: RateLimitMiddlewareOptions = {},
): MiddlewareHandler {
  return async (c, next) => {
    const ip =
      c.req.header('cf-connecting-ip') ??
      c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ??
      'local';
    const key = options.keyPrefix ? `${options.keyPrefix}:${ip}` : ip;

    if (limiter.check) {
      const result = await limiter.check(key);
      c.header('X-RateLimit-Limit', String(result.limit));
      c.header('X-RateLimit-Remaining', String(result.remaining));
      c.header('X-RateLimit-Reset', String(Math.ceil(result.resetAtMs / 1000)));
      if (!result.allowed) {
        c.header('Retry-After', String(result.retryAfterSeconds));
        throw new AppError('RATE_LIMITED', 429, 'Too many requests, please wait a moment.');
      }
    } else {
      const allowed = await limiter.consume(key);
      if (!allowed) {
        c.header('Retry-After', '60');
        throw new AppError('RATE_LIMITED', 429, 'Too many requests, please wait a moment.');
      }
    }

    await next();
  };
}
