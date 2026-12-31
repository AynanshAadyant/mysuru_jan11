import { D1Adapter } from './adapters/D1Adapter.js';
import { createApp } from './app.js';
import { InMemoryRateLimiter } from './middleware/rateLimit.js';

export interface Env {
  DB: D1Database;
  COOKIE_SECURE?: string;
}

const createRateLimiter = new InMemoryRateLimiter(5, 15 * 60_000);
const writeRateLimiter = new InMemoryRateLimiter(30, 60_000);
const readRateLimiter = new InMemoryRateLimiter(120, 60_000);

/**
 * Cloudflare Workers fetch entrypoint binding D1 to `createApp`.
 */
export default {
  /**
   * Handles incoming HTTP requests on Cloudflare Workers.
   *
   * @param request Incoming Fetch API Request
   * @param env Cloudflare Worker environment bindings
   * @returns HTTP Response
   */
  async fetch(request: Request, env: Env): Promise<Response> {
    const cookieSecure = env.COOKIE_SECURE !== 'false';
    const app = createApp(new D1Adapter(env.DB), {
      cookieSecure,
      createRateLimiter,
      rateLimiter: writeRateLimiter,
      readRateLimiter,
    });
    return app.fetch(request);
  },
};
