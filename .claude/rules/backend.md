---
paths: ["backend/**"]
---

# Backend Rules

## API & Models

- All API routes prefixed with `/api/`.
- List endpoints must use lightweight schemas — omit large fields (HTML content, summaries) only needed in detail views.
- SQLModel for models — not raw SQLAlchemy ORM classes. Models live in `models.py`.
- API request and response schemas are pydantic `BaseModel` classes in `schemas.py`, and table models are never returned directly.
- Categories are kebab-case, lowercase, English-only — normalized on storage.
- Timestamps are naive local datetimes from `datetime.now()`, never timezone-aware ones like `datetime.now(UTC)`.
- REST naming: nouns in URLs, HTTP methods as verbs. Action endpoints use POST with a noun (`POST /downloads` not `POST /pull`). Singleton resources skip IDs (`/api/preferences`, `/api/ollama/downloads`).
- Don't mix CRUD with actions — saving config and triggering rescore are separate endpoints, not one overloaded call.

## SQLAlchemy / SQLite

- SQLAlchemy does NOT detect in-place mutations to JSON columns. Reassign the entire value: `obj.field = {**obj.field, key: value}` — never mutate in place.
- State and vocabulary columns are plain `str` fields guarded by a `CheckConstraint` named `ck_<table>_<column>`, and changing their values needs a hand-written Alembic migration.
- Schema versioning via `schema_version` table in `database.py` — version-gated migrations run once per version bump, not every startup.
- Startup code that references DB columns must run AFTER `_run_alembic_migrations()` — never inside the pre-migration `engine.begin()` block.
- In Alembic migrations using `sa.text()` on SQLite, bind datetime params explicitly with `sa.bindparam(..., type_=sa.DateTime())` — never pass untyped Python datetime values.
- Don't use raw SQL to INSERT into ORM-modeled tables — bypasses Python-level defaults (`Field(default=...)`) and breaks when new NOT NULL columns are added. Use `Session(bind=conn)` + ORM objects instead.
- After merging branches with Alembic migrations, run `alembic heads` — if multiple heads exist, run `alembic merge heads -m "merge_<description>"` before committing.
- Never hold a write transaction open across slow I/O (LLM calls, network requests). Use short atomic commits and `session.no_autoflush` to prevent SELECTs from triggering implicit flushes.
- When modifying the Dockerfile runtime stage, ensure `alembic.ini` and `alembic/` are copied — migrations silently skip if missing (see skill: backend-reference).

## Dependencies & Background Jobs

- **feedparser** for RSS/Atom parsing. **APScheduler** for background jobs (feed refresh, scoring queue).
- Every LLM call goes through `llm_client.complete(task, system_prompt, user_message, response_schema)`, and no code builds another `AsyncOpenAI` client.
- The Azure wrapper must catch `openai.OpenAIError` as its last handler — `LengthFinishReasonError`/`ContentFilterFinishReasonError` subclass `OpenAIError` directly (not `APIError`) and otherwise escape untyped, stranding queue batches.
- Queue workers must keep the catch-all `except Exception` that requeues the in-flight batch — a batch committed to 'categorizing'/'scoring' with no handler is stuck until restart.
- `ollama.AsyncClient` is NOT an async context manager — use `client = AsyncClient(...)` directly, never `async with`.
- `httpx.Timeout` requires either a positional default or all four params (connect, read, write, pool) — use `httpx.Timeout(default, connect=override)` pattern.

## Formatting

- Ruff with `target-version = "py314"` strips parens from multi-exception `except` clauses (PEP 758) — add `# fmt: skip` to preserve them for readability and < 3.14 compat (see critical-patterns).

## Configuration

- Config priority: env vars > `.env` file > YAML config (`CONFIG_FILE`) > defaults in `config.py`.
- Nested env vars use double-underscore notation (e.g., `OLLAMA__HOST`).
- Settings cached via `@lru_cache` — requires restart to pick up changes.
- Values in `.env` populate Settings fields only — they are NEVER visible to `os.getenv()`. Anything read via `os.environ` (like `CONFIG_FILE`) must be a real environment variable.
- Dev config resolution is source-anchored: `config/app.yaml` and the root `.env` are found via `Path(__file__)`, not the CWD.

## Testing

- FastAPI `dependency_overrides` keys by function object — tests must import `get_session` from the same module as routers (`deps.py`).
- Use `test_session.expire_all()` after API writes to see fresh DB state in test assertions.
- Use `@pytest.mark.asyncio` only on `async def` test functions — not on sync functions using TestClient.
- Don't mock database calls — use real SQLite test databases via fixtures.
- Don't use `:memory:` SQLite without `StaticPool` — tables are invisible across connections without it.
- Factory fixtures (`make_feed`, `make_article`, `make_category`) go in `conftest.py` — per-file helpers only when no factory covers the need.
- A module that calls the LLM through the `llm_client` it imports by name is also added to the `monkeypatch.setattr` list in the `fake_llm` fixture in `tests/conftest.py`.
- Patch lifespan side-effects in `test_client` fixture — don't let TestClient hit production DB or start scheduler.
