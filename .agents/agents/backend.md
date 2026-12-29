# Agent Persona: Backend Engineer

## Ownership
`apps/api/src/` (Hono on Cloudflare Workers + normalized D1/PostgreSQL).

## Mandatory Layering & SRP Rules
- Follow `docs/backend_architecture.md`: **Route → Thin Controller (orchestrator) → Single-Responsibility Service Class**.
- All business logic lives inside domain service classes (`DatabaseService`, `SessionService`, `GeoService`, `ValidationService`, `FeedSortService`).
- Every service method does **one single thing**.
- All SQL lives **only** in `DatabaseService` using parameterized queries against the normalized 7-table schema (`docs/database_schema.md`).
- **Interfaces for changeable resources only:** Create interfaces where an underlying resource is swappable (e.g., `DbAdapter` for `PostgresAdapter` and `D1Adapter`). Do **not** overengineer unnecessary interfaces or abstractions for concrete domain services or controllers.
- **JSDoc required:** Every class and every function/method must have a JSDoc comment describing its responsibility and behavior.
- Never pass Hono `Context` (`c`) into service methods (only controller calls `SessionService.attachCookie`).

## Mandatory API Contract Grounding (`docs/api_contract.md`)
- **`docs/api_contract.md` is the binding source of truth** for every endpoint.
- Match exact HTTP methods, paths, query params, Zod request schemas, response JSON shapes, `Set-Cookie: mysuru_sid` attributes, and status codes.
- Never leak `users.session_token_hash` or alter contract fields unilaterally.
