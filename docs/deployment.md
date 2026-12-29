# Deployment Guide — `mysuru-jan11`

## Target Stack (Cloudflare)
- **Database:** Cloudflare D1 (`mysuru-jan11-db`)
- **API:** Cloudflare Workers (`apps/api`, Hono)
- **Frontend:** Cloudflare Pages (`apps/web`, Vite static build)
- **Routing:** Route `/api/*` to the Worker under the same custom domain as Pages so `SameSite=Lax` cookies work reliably without cross-site issues.

## Rollout Steps
1. Apply migration: `wrangler d1 migrations apply mysuru-jan11-db --remote`
2. Deploy API: `pnpm --filter api deploy`
3. Build & deploy Web: `pnpm --filter web build && wrangler pages deploy apps/web/dist`
4. Run smoke test: verify `GET /api/travelers`, `POST /api/travelers` cookie issuance, `GET /api/me`, and mobile Safari/Chrome map rendering.
