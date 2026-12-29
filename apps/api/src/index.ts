import { D1Adapter } from './adapters/D1Adapter.js';
import { createApp } from './app.js';

export interface Env {
  DB: D1Database;
  COOKIE_SECURE?: string;
}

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
    const app = createApp(new D1Adapter(env.DB), { cookieSecure });
    return app.fetch(request);
  },
};
