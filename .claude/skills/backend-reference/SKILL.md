---
name: backend-reference
description: Backend architecture reference — router modules, scoring pipeline, article lifecycle, SQLite pragmas, config system, schema versioning, and shared deps
---

# Backend Reference

Architecture and implementation reference for the backend. For concise rules, see `.claude/rules/backend.md`.

## Code Organization

| Module | Purpose |
|--------|---------|
| `main.py` | App entry point: FastAPI creation, CORS, lifespan, router registration, health endpoint |
| `routers/` | 6 APIRouter modules: articles, feeds, feed_folders, categories, preferences, scoring |
| `models.py` | SQLModel table definitions (FeedFolder, Feed, Article, Category, CategoryAlias, ArticleCategoryLink, FeedbackEvent, UserPreferences) |
| `schemas.py` | Pydantic request/response models — dual schemas: `ArticleListItem` (lightweight, no content) for list endpoints, `ArticleResponse` (full) for detail |
| `deps.py` | Shared FastAPI dependencies: get_session, get_or_create_preferences, article-state conditions (visible, unread, read, blocked, scoring pending), task names |
| `database.py` | Engine, SQLite pragmas, Alembic startup migrations, stuck-state recovery |
| `scoring.py` | Pure scoring helpers (compute_composite_score, is_blocked, should_block) and category lookups |
| `scoring_queue.py` | CategorizationWorker and ScoringWorker, each with a process_next_batch pipeline |
| `scheduler.py` | APScheduler setup: feed refresh + queue processing jobs |
| `llm_client.py` | Azure OpenAI wrapper: structured-output `complete()`, per-task deployment routing, typed LLM errors |
| `config.py` | Pydantic Settings with @lru_cache |
| `feeds.py` | Feed fetching and article saving logic |
| `prompts/` | LLM prompt templates: categorization, content, grouping, scoring |

## Scoring Pipeline (Two-Step)

Articles go through two queued tasks, each run by its own worker in `scoring_queue.py` and each calling the Azure wrapper in `llm_client.py` under its own task route (`TASK_CATEGORIZATION`, `TASK_SCORING`):

1. **Categorization** (`CategorizationWorker`) -- assigns kebab-case English categories
2. **Scoring** (`ScoringWorker`) -- evaluates interest and quality

Workers are rate-limit-ignorant (ADR-0004): the wrapper owns pause state and raises typed errors; `LLMUnavailable` leaves work queued without counting an attempt, `LLMCallFailed` counts toward `MAX_TASK_RETRIES`. The scheduler calls each worker's `process_next_batch()` on an interval. The per-article loop uses three short atomic commits to avoid holding SQLite write locks across LLM calls:

- **Phase A**: Resolve/create categories under `session.no_autoflush`, then commit (~1ms)
- **Phase B**: Write `ArticleCategoryLink` rows + unhide mutations, then commit (~1ms)
- **Phase C**: `score_article()` LLM call (no write lock), then commit final scores (~1ms)

The session uses `expire_on_commit=False` (set in `scheduler.py`) so Category objects remain populated across intermediate commits.

## Article Lifecycle (Scoring States)

```
unscored -> queued -> scoring -> scored (or failed)
```

- Articles only appear in Unread/All views after reaching `scored` state with `composite_score != 0`
- Articles with score 0 (all categories blocked) appear only in the Blocked tab
- `database.py` resets articles stuck in `scoring_state='scoring'` back to `queued` on startup, handling cases where the process was killed mid-scoring

## Schema Migrations

Migrations run during `create_db_and_tables()` in `database.py`, through Alembic (`_run_alembic_migrations()`). The function locates `alembic.ini` via `Path(__file__).resolve().parents[2]` (project root) and runs `alembic upgrade head`.

**Docker caveat:** The Dockerfile runtime stage must explicitly COPY `alembic.ini` and `alembic/` from the builder — if missing, `_run_alembic_migrations()` logs a warning and silently skips, leaving the database schema behind the ORM models.

## SQLite Configuration

Pragmas set on every connection via SQLAlchemy `connect` event in `database.py`:

| Pragma         | Value  | Why                                                                |
| -------------- | ------ | ------------------------------------------------------------------ |
| `journal_mode` | WAL    | Prevents "database is locked" during concurrent scoring/API access |
| `busy_timeout` | 5000ms | Wait instead of failing on lock contention                         |
| `foreign_keys` | ON     | Enforce referential integrity                                      |
| `cache_size`   | 64MB   | Larger cache for better read performance                           |

## Pydantic Settings Config Priority

Config loads in order (first match wins):

1. Environment variables
2. `.env` file
3. YAML config file (`CONFIG_FILE` env var)
4. Defaults in `config.py`

Nested env vars use double-underscore notation: `DATABASE__PATH` maps to `settings.database.path`.

Settings are cached via `@lru_cache` -- requires process restart to pick up changes.
