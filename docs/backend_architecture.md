# Backend Architecture & Layering Rules — `mysuru-jan11`

Applies to `apps/api` (Hono on Cloudflare Workers + PostgreSQL / D1).

## 1. Core Pattern: Thin Controllers → Single-Responsibility Service Classes
```text
Route (Hono)  →  Controller (Orchestrator)  →  Service Class (Single-Purpose Methods)
```

* **Routes (`src/routes/`):** Map HTTP method + path to middleware and a controller method. Zero logic.
* **Controllers (`src/controllers/`):** Pure orchestrators. Read validated inputs, call service methods in sequence, attach cookies, and return typed JSON matching `docs/api_contract.md`. **No SQL, no hashing, no coordinate math, and no business rules inside controllers.**
* **Services (`src/services/`):** Contain all business logic grouped into domain classes. Every method does **exactly one single thing**.

## 2. Folder Structure (`apps/api/src/`)

```text
apps/api/src/
├── routes/
│   ├── traveler.routes.ts
│   ├── friend.routes.ts
│   └── update.routes.ts
├── controllers/
│   ├── TravelerController.ts
│   ├── FriendController.ts
│   └── UpdateController.ts
├── adapters/
│   ├── DbAdapter.ts            # Interface for swappable DB engines
│   ├── D1Adapter.ts            # Cloudflare D1 implementation
│   └── PostgresAdapter.ts      # Local PostgreSQL implementation
├── services/
│   ├── DatabaseService.ts      # All SQL queries across the 7 normalized tables
│   ├── SessionService.ts       # Token generation, SHA-256 hashing, HttpOnly cookie helper
│   ├── GeoService.ts           # Origin city → lat/lng resolution
│   ├── ValidationService.ts    # Sanitization, honeypot & length checks
│   └── FeedSortService.ts      # Friend-first sorting & status → progress % mapping
├── middleware/
│   ├── requireSession.ts       # Requires valid mysuru_sid cookie, sets userId
│   └── optionalSession.ts      # Sets userId if valid cookie exists, else null
└── lib/
    └── errors.ts               # Typed AppError classes
```

## 3. Strict Service & Abstraction Rules

1. All SQL lives **only** in `DatabaseService`.
2. Each method performs one responsibility (e.g., `insertUser`, `insertProfile`, `insertTimeline`, `insertLiveState`, `upsertContacts`, `addFriendship`).
3. Services are stateless and dependency-injected (`new DatabaseService(dbAdapter)`).
4. **Interfaces only for changeable resources:** Define an interface wherever an external/infrastructure resource can be swapped (e.g., `DbAdapter` implemented by `D1Adapter` for Cloudflare D1 and `PostgresAdapter` for local PostgreSQL, or `RateLimiter` if backing storage changes). **Do not overengineer** with unnecessary interfaces or factories for concrete domain services (`SessionService`, `GeoService`, `ValidationService`, `FeedSortService`) or controllers.
5. Services never accept Hono `Context` (`c`)—only `SessionService.attachCookie(c, rawToken)` is called by the controller to set the response header.
6. **Mandatory Documentation Comments:** Every class and every function/method must have a concise JSDoc comment describing its purpose, behavior, parameters, and return value.
