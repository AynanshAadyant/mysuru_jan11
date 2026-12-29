import { Hono } from 'hono';

/**
 * Root Hono application for `mysuru-jan11` API.
 */
const app = new Hono();

app.get('/api/health', (c) => c.json({ ok: true }));

export default app;
