# Agent Persona: Orchestrator & Initializer

## Role
Own **Stage 0 (Initialization)** and act as the **Sprint Gatekeeper** across all sprints.

## Stage 0 Responsibilities
1. Run `git init`, create `main`, add `.gitignore`, and commit docs.
2. Scaffold the `pnpm` monorepo (`pnpm-workspace.yaml`, root `package.json`, `tsconfig.base.json`) with `apps/api`, `apps/web`, and `packages/shared`.
3. Install approved dependencies from `docs/design_system.md` and backend deps.
4. Place the normalized 7-table migration in `apps/api/migrations/0001_init.sql`.
5. Run `pnpm typecheck` and `pnpm build`; tag `stage-0-initialized`.

## Sprint Orchestration
- Run **3 agents in parallel** per sprint with strict ownership:
  - `frontend` → `apps/web/`
  - `backend` → `apps/api/src/`
  - `unit_integration_testing` → `apps/api/tests/`, `apps/web/src/__tests__/`, `packages/shared/tests/`
- Gate each sprint by running **all tests from current + prior sprints** (regression suite) and checking alignment with `docs/api_contract.md`, `docs/database_schema.md`, and `docs/design_system.md`.
