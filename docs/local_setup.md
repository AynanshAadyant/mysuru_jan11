# Local Development & Environment Setup — `mysuru-jan11`

## 1. Prerequisites
- `node` >= 20, `pnpm` >= 9
- **Local PostgreSQL** (for local API dev & integration/E2E tests)
- `wrangler` CLI (for Cloudflare D1 local parity and deployment)

## 2. Environment Files

### `apps/api/.dev.vars` (Gitignored — Never Commit)
Used by `wrangler dev` and local Node/Postgres runners. Uses individual credentials (`DB_*`) in local/dev and `DATABASE_URL` in production:
```ini
# Local / Dev PostgreSQL credentials
DB_HOST="localhost"
DB_PORT="5432"
DB_USER="postgres"
DB_PASSWORD="your_local_password"
DB_NAME="mysuru_jan11"
DB_SSL="false"

# Production PostgreSQL URL (used when APP_ENV=production)
# DATABASE_URL="postgres://user:password@host:5432/mysuru_jan11"

# Cookie & environment flags
COOKIE_SECURE="false"
APP_ENV="development"
RATE_LIMIT_MAX="30"
```

### `apps/api/wrangler.toml`
```toml
name = "mysuru-jan11-api"
main = "src/index.ts"
compatibility_date = "2026-12-01"

[[d1_databases]]
binding = "DB"
database_name = "mysuru-jan11-db"
database_id = "<your-d1-database-id>"
migrations_dir = "migrations"
```

## 3. Database Adapter (Local PostgreSQL + Production D1)
- `0001_init.sql` uses standard ANSI SQL (`TEXT`, `REAL`, `INTEGER`, `PRIMARY KEY`, `REFERENCES`, `CHECK`) compatible with both **PostgreSQL** and **Cloudflare D1 (SQLite)**.
- `DatabaseService` accepts a lightweight `DbAdapter`:
  - **Local Dev / Tests:** When `DATABASE_URL` is present, `PostgresAdapter` connects to your local PostgreSQL instance and translates `?` parameters to `$1, $2, ...` inside standard `BEGIN / COMMIT` transactions.
  - **Cloudflare Workers / Staging / Prod:** Uses `D1Adapter` wrapping `c.env.DB` (`prepare().bind()` and `db.batch()`).

## 4. Same-Origin Vite Dev Proxy (`apps/web/vite.config.ts`)
To ensure `HttpOnly; SameSite=Lax` cookies (`mysuru_sid`) work on `localhost` without cross-origin issues, proxy `/api` from Vite (`localhost:5173`) to the API server (`localhost:8787`):
```ts
server: {
  proxy: {
    '/api': {
      target: 'http://localhost:8787',
      changeOrigin: true,
    },
  },
}
```

## 5. Quick Start Commands
```bash
pnpm install
# Apply schema to local PostgreSQL
psql "$DATABASE_URL" -f apps/api/migrations/0001_init.sql
# Start API + Web concurrently
pnpm dev
```
