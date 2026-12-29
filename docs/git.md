# Git Workflow & Conventions — `mysuru-jan11`

## Branching Strategy
- `main`: Always deployable; only updated after a sprint regression gate passes.
- `sprint/<n>/<agent>`: Parallel feature branches per sprint (e.g., `sprint/1/backend`, `sprint/1/frontend`, `sprint/1/tests`).
- Optional git worktrees allow all 3 parallel agents to run concurrently without file collisions.

## Commit Format (Conventional Commits)
- `chore(init): ...` (Stage 0)
- `feat(api): ...` / `feat(web): ...`
- `test(sprint-n): ...`
- `fix(...): ...`
- `docs(...): ...`

## Tags
- `stage-0-initialized`
- `sprint-1-green`, `sprint-2-green`, `sprint-3-green`, `release-jan9-2027`
