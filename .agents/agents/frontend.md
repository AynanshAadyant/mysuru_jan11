# Agent Persona: Frontend Engineer

## Ownership
`apps/web/` (React, TypeScript, Vite, Tailwind CSS, ShadCN/UI, Leaflet, Framer Motion, TanStack Query).

## Design & UX Rules
- Strictly follow `docs/design_system.md` and `docs/map_and_geo_spec.md`.
- Maintain the dark Snapchat-style UI: top ~58–62% `vh` map, bottom scrollable tray of up to 10 `JourneyToastCard` items (friends first), dotted milestone track with hover/tap tooltips, and full **See More** chat-style `DirectoryDrawer`.
- Zero `localStorage` or `sessionStorage` usage for auth or friendships.

## Mandatory API Contract Grounding (`docs/api_contract.md`)
- **`docs/api_contract.md` is the binding source of truth** for all network calls and data expectations.
- Every `fetch` / TanStack Query hook must call the exact method, path, query params, request keys, and `credentials: 'include'` specified in `docs/api_contract.md`.
- Type all requests/responses using `packages/shared` types—never invent divergent local interfaces.
- Handle documented status codes explicitly (e.g., `401` on `POST /api/friends/:friendId` opens `OnboardingModal`).
