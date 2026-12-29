# Session Cookie & Security Spec — `mysuru-jan11`

## 1. Cookie Configuration (`mysuru_sid`)
- Attributes: `HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=7776000` (90 days).
- Local dev only (`http://localhost`): `Secure` may be set to `false`.
- Storage: Zero `localStorage` / `sessionStorage` usage for auth or friendships. Database stores **only** the SHA-256 hex digest in `users.session_token_hash`.
- Same-domain production routing: Serve frontend and `/api/*` under the same origin so `SameSite=Lax` cookies work reliably on mobile Safari and Chrome.

## 2. Guardrails
- Read vs. write split: `GET /api/travelers` and `GET /api/updates` are public; all mutations and `GET /api/me` require a valid `mysuru_sid` cookie.
- Never select or return `session_token_hash`.
- Parameterized SQL queries only via `DatabaseService`.
- Honeypot field + optional Cloudflare Turnstile + per-IP rate limiting on write endpoints.
- Strict Zod string length caps (`name` ≤ 60, `location_note` ≤ 140, `message` ≤ 160).
