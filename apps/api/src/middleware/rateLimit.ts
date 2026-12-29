import type { MiddlewareHandler } from 'hono';
import { AppError } from '../lib/errors.js';

/**
 * Swappable rate limiter interface for write-endpoint protection.
 */
export interface RateLimiter {
  /**
   * Checks and increments the request count for a client key within the active window.
   *
   * @param key Client identifier (e.g., IP address)
   * @returns `true` if the request is allowed, `false` if rate limit is exceeded
   */
  consume(key: string): Promise<boolean>;
}

/**
 * Sliding-window in-memory `RateLimiter` implementation for single-worker / local dev use.
 */
export class InMemoryRateLimiter implements RateLimiter {
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private readonly hits = new Map<string, number[]>();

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
   * Records a hit for `key` and returns whether the request is within `maxRequests`.
   *
   * @param key Client identifier
   * @returns `true` if allowed, `false` if rate-limited
   */
  public async consume(key: string): Promise<boolean> {
    const now = Date.now();
    const cutoff = now - this.windowMs;
    const recent = (this.hits.get(key) ?? []).filter((ts) => ts > cutoff);
    if (recent.length >= this.maxRequests) {
      this.hits.set(key, recent);
      return false;
    }
    recent.push(now);
    this.hits.set(key, recent);
    return true;
  }
}

/**
 * Hono middleware enforcing per-IP rate limiting on write endpoints.
 *
 * @param limiter Swappable `RateLimiter` implementation
 * @returns Hono middleware handler
 */
export function rateLimitMiddleware(limiter: RateLimiter): MiddlewareHandler {
  return async (c, next) => {
    const ip =
      c.req.header('cf-connecting-ip') ??
      c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ??
      'local';
    const allowed = await limiter.consume(ip);
    if (!allowed) {
      throw new AppError('RATE_LIMITED', 429, 'Too many requests, please wait a moment.');
    }
    await next();
  };
}
