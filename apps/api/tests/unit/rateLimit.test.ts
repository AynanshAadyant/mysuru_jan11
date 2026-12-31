import { describe, expect, it, vi } from 'vitest';
import { InMemoryRateLimiter } from '../../src/middleware/rateLimit.js';

describe('InMemoryRateLimiter', () => {
  it('tracks remaining quota, reset timestamp, and retryAfterSeconds', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2027-01-10T00:00:00Z'));

    const limiter = new InMemoryRateLimiter(2, 60_000);

    const first = await limiter.check('1.2.3.4');
    expect(first.allowed).toBe(true);
    expect(first.limit).toBe(2);
    expect(first.remaining).toBe(1);

    const second = await limiter.check('1.2.3.4');
    expect(second.allowed).toBe(true);
    expect(second.remaining).toBe(0);

    const third = await limiter.check('1.2.3.4');
    expect(third.allowed).toBe(false);
    expect(third.remaining).toBe(0);
    expect(third.retryAfterSeconds).toBe(60);

    vi.advanceTimersByTime(60_001);

    const afterWindow = await limiter.check('1.2.3.4');
    expect(afterWindow.allowed).toBe(true);
    expect(afterWindow.remaining).toBe(1);

    vi.useRealTimers();
  });

  it('prunes expired keys to keep memory bounded', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2027-01-10T00:00:00Z'));

    const limiter = new InMemoryRateLimiter(5, 1_000);
    for (let i = 0; i < 199; i++) {
      await limiter.consume(`ip-${i}`);
    }
    expect(limiter.trackedKeyCount()).toBe(199);

    // Advance past window so all 199 keys expire, then trigger prune on 200th op
    vi.advanceTimersByTime(2_000);
    await limiter.consume('ip-fresh');
    expect(limiter.trackedKeyCount()).toBe(1);

    vi.useRealTimers();
  });
});
