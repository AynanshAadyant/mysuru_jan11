# AGENTS.md — `mysuru-jan11`

Master source of truth for AI coding agents building the **Infosys Mysuru Jan 11, 2027 Travel Timeline & Peer Board**.

## Stack
- **Package Manager:** `pnpm` (workspaces: `apps/web`, `apps/api`, `packages/shared`)
- **Frontend:** React, TypeScript, Vite, Tailwind CSS, ShadCN/UI, Leaflet, Framer Motion, TanStack Query
- **Backend:** Hono on Cloudflare Workers (Thin Controllers → Single-Responsibility Service Classes)
- **Database:** Normalized PostgreSQL / Cloudflare D1 (7 tables)

## Directory Structure
```text
mysuru-jan11/
├── AGENTS.md
├── .agents/
│   └── agents/
│       ├── orchestrator_initializer.md
│       ├── frontend.md
│       ├── backend.md
│       ├── unit_integration_testing.md
│       ├── security_analyst.md
│       ├── qa_testing.md
│       └── system_testing.md
├── docs/
│   ├── project_spec.md
│   ├── project_features.md
│   ├── design_system.md
│   ├── responsiveness.md
│   ├── map_and_geo_spec.md
│   ├── backend_architecture.md
│   ├── database_schema.md
│   ├── api_contract.md
│   ├── error_codes.md
│   ├── session_and_security.md
│   ├── testing_strategy.md
│   ├── local_setup.md
│   ├── git.md
│   └── deployment.md
├── apps/
│   ├── api/
│   └── web/
└── packages/
    └── shared/
```

## Non-Negotiable Architecture Rules

1. **Zero `localStorage` auth or friend lists:** Authentication uses a single `HttpOnly` cookie (`mysuru_sid`) issued on `POST /api/travelers`. Friendships live strictly in the `friendships` DB table.
2. **Normalized 7-table schema:** `users`, `user_profiles`, `travel_timelines`, `live_states`, `user_contacts`, `friendships`, `status_updates`. Do not collapse them into a single monolithic table.
3. **Never expose `session_token_hash`** in any API response or public `SELECT`.
4. **All contact fields are strictly optional** and stored sparsely in `user_contacts`.
5. **Snapchat-style UI:** Dark map occupying top ~58–62% `vh`, bottom scrollable stack of up to 10 `JourneyToastCard` items (friends pinned first), and a full **See More** chat-style `DirectoryDrawer`.
6. **Backend Controller → Service Class Pattern:** Controllers are pure orchestrators calling single-purpose service methods grouped into domain classes (`DatabaseService`, `SessionService`, `GeoService`, `ValidationService`, `FeedSortService`). See `docs/backend_architecture.md`.
7. **Contract-First Parallelism (`docs/api_contract.md`):** Frontend, Backend, and Testing agents are strictly bound to `docs/api_contract.md`. Backend must serve exactly what the contract specifies; Frontend must call and expect only what the contract specifies. Shared Zod/TS types in `packages/shared` mirror the contract. Any schema change requires updating `docs/api_contract.md` first before sprint agents diverge.

---

## Execution Stages & Parallel Sprints

Every sprint executes **three agents in parallel** (`frontend`, `backend`, `unit_integration_testing`). At the end of each sprint, the **full test suite (current + all prior sprints)** must pass as a regression gate before advancing.

### Stage 0 — Initialization (`orchestrator_initializer`)

* `git init`, `.gitignore`, initial commit, `pnpm` workspace setup (`apps/web`, `apps/api`, `packages/shared`).
* Install approved libraries from `docs/design_system.md` and backend deps.
* Add `0001_init.sql` migration from `docs/database_schema.md` and shared Zod/TS types in `packages/shared`.
* **Gate:** `pnpm build` and `pnpm typecheck` succeed cleanly; tag `stage-0-initialized`.

### Sprint 1 — Core Schema, Cookie Session & App Shell

* **Backend:** Implement `SessionService`, `GeoService`, `DatabaseService` (`createTravelerAtomic`, `getMe`, `getPublicTravelers`), `POST /api/travelers`, `GET /api/me`, and `GET /api/travelers`.
* **Frontend:** Dark theme tokens, base layout split (~60% map / ~40% tray), Leaflet map canvas (`India Overview` → `Mysuru`), and TanStack Query provider with `credentials: 'include'`.
* **Unit & Integration Tester:** Tests for `SessionService` hashing/cookie attributes, `GeoService` lookups, `POST /api/travelers` atomic insert, `GET /api/travelers` friend-first sorting, and base frontend shell rendering.
* **Gate:** Sprint 1 unit + integration tests pass.

### Sprint 2 — Journey Toast Cards, Dotted Track & Map Auto-Zoom

* **Backend:** Implement `FeedSortService` (progress % mapping and query filtering by `origin`, `college`, `status`, `q`) and `PATCH /api/travelers/me` routing partial updates to the exact domain table.
* **Frontend:** Build `JourneyToastCard`, `DottedJourneyTrack` (with hover/tap milestone tooltips), inline card expansion, and the Leaflet auto-zoom state machine (`fitBounds` / `flyTo` for `IN_TRANSIT`, `REACHED_CITY`, `EN_ROUTE_CAMPUS`, `ON_CAMPUS`).
* **Unit & Integration Tester:** Tests for `PATCH /api/travelers/me` partial table updates, filter query edge cases, progress % mapping, and card expand / map camera transition state tests.
* **Gate:** Sprint 1 + Sprint 2 regression tests pass.

### Sprint 3 — Friendships, Auth-by-Status Modal & Chat-Style Directory

* **Backend:** Implement `FriendController` (`POST /api/friends/:friendId`, `DELETE /api/friends/:friendId`), `UpdateController` (`GET /api/updates`, `POST /api/updates`), and `initial_friend_id` handling inside `POST /api/travelers`.
* **Frontend:** Build `OnboardingModal` (triggered when clicking `+ Add Friend` without a cookie), optimistic friend pinning, `See More` trigger after 10 cards, and the Snapchat chat-style `DirectoryDrawer` with search & filter pills.
* **Unit & Integration Tester:** Tests for unauthenticated `401` guards on friend/update endpoints, atomic `POST /api/travelers` with `initial_friend_id`, duplicate/self-friend prevention, and drawer search/filter flows.
* **Gate:** Sprint 1 + 2 + 3 regression tests pass.

### Sprint 4 — Hardening, Security, QA & Deployment

* **Security Analyst:** Audit `mysuru_sid` cookie flags, SQL parameterization, absence of `session_token_hash` leaks, honeypot/rate limiting, and optional contact privacy.
* **QA & System Tester:** Verify mobile viewport layout, touch targets, error/empty states, slow-network recovery, and live Cloudflare D1 + Worker + Pages staging deployment.
* **Final Gate:** Full regression suite + security checklist + staging smoke test green.

---

## Documentation Index

* **Agent Personas:** `.agents/agents/` (`orchestrator_initializer.md`, `frontend.md`, `backend.md`, `unit_integration_testing.md`, `security_analyst.md`, `qa_testing.md`, `system_testing.md`)
* **Project Specs:** `docs/` (`project_spec.md`, `project_features.md`, `design_system.md`, `responsiveness.md`, `map_and_geo_spec.md`, `backend_architecture.md`, `database_schema.md`, `api_contract.md`, `error_codes.md`, `session_and_security.md`, `testing_strategy.md`, `local_setup.md`, `git.md`, `deployment.md`)
