# Commands

| Task | Command |
|---|---|
| Frontend lint (pre-PR check) | `cd frontend && bun run lint` |
| Frontend format check (pre-PR check) | `cd frontend && bun run format:check` |
| Frontend type check (pre-PR check) | `cd frontend && bunx tsc --noEmit` |
| Frontend tests (pre-PR check) | `cd frontend && bun run test` |
| Backend lint (pre-PR check) | `cd backend && uv run ruff check .` |
| Backend format check (pre-PR check) | `cd backend && uv run ruff format --check .` |
| Backend type check (pre-PR check) | `cd backend && uv run pyright` |
| Backend tests (pre-PR check) | `cd backend && uv run pytest` |
