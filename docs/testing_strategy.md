# Testing Strategy — `mysuru-jan11`

Complete multi-layer verification pyramid covering **Unit**, **Integration**, **E2E**, **System**, and **Post-Build Browser Tests (Playwright)**.

## 1. Test Stack
| Layer | Tooling | Target |
| :--- | :--- | :--- |
| **Unit Tests** | `vitest` | `packages/shared` (Zod schemas, city lookup), `SessionService`, `GeoService`, `FeedSortService`, `ValidationService`, pure UI helpers |
| **Integration Tests** | `vitest` + Hono `app.request()` + **Local PostgreSQL** (or D1/Miniflare) | Full HTTP route → controller → `DatabaseService` → DB round-trips, `Set-Cookie: mysuru_sid`, `401`/`400`/`404`/`409` guards, pagination (`limit` & `offset`) |
| **Component / UI Tests** | `vitest` + `@testing-library/react` | `JourneyToastCard`, `DottedJourneyTrack` tooltips, `Show Contacts` toggle & empty state, `OnboardingModal`, `DirectoryDrawer` |
| **E2E & Post-Build Browser Tests** | `@playwright/test` | Built `apps/web/dist` (`vite preview`) + live local API + Local PostgreSQL across **Mobile (`390×844`)** and **PC (`1280×800`)** viewports |
| **System & Load Tests** | Playwright + `k6` / Node smoke script | Staging Cloudflare D1 + Workers + Pages, `SameSite=Lax` cookie persistence, batch rollback safety, WhatsApp spike simulation |

## 2. Database Strategy for Tests
- **Local PostgreSQL (`TEST_DATABASE_URL`):** Integration, E2E, and post-build Playwright suites run against a dedicated local PostgreSQL test database (truncated/reset between suites) using the `PostgresAdapter` in `DatabaseService`.
- **D1 Parity Check:** Pre-deployment system tests run against `wrangler d1 execute --local` / staging D1 to verify SQLite-specific behavior (`db.batch` and `0001_init.sql`).

## 3. Playwright Post-Build Browser Suite (`apps/web/e2e/`)
Runs against the **production build** (`pnpm --filter web build && pnpm --filter web preview`) backed by the local API:
1. **Mobile (`390×844`):** Map occupies top ~60% `vh`; bottom tray shows ≤ 10 cards; **Show More** opens `DirectoryDrawer` with search, filter pills, and paginated scrolling.
2. **PC (`1280×800`):** Map occupies `100vw × 100vh`; hovering cards sit on the left; **expand arrow** toggles full-height scrolling panel with pagination.
3. **Auth-by-Status Cookie Flow:** Unauthenticated click on `+ Add Friend` → `OnboardingModal` → submits `POST /api/travelers` → `mysuru_sid` `HttpOnly` cookie set → friend pinned to top → persists across page reload (zero `localStorage`).
4. **Card Expand & `Show Contacts`:** Clicking a card zooms the Leaflet map and expands journey details without showing contacts; clicking **`Show Contacts`** reveals shared contacts or shows the empty-state message when none exist.
5. **Map Auto-Zoom State Machine:** Verifies camera transitions for `IN_TRANSIT`, `REACHED_CITY`, `EN_ROUTE_CAMPUS`, and `ON_CAMPUS`.

## 4. Sprint Gate Commands
```bash
pnpm typecheck          # TypeScript across web, api, shared
pnpm test:unit          # Unit + component tests
pnpm test:integration   # API integration tests against local PostgreSQL
pnpm build              # Production bundle verification
pnpm test:e2e           # Playwright post-build browser suite (Mobile + PC)
```
