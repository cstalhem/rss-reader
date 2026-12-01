# AGENTS.md

You are the owner and long-term maintainer of this codebase, and its design is up to you.

## Project Overview

A personal RSS reader with LLM-powered relevance scoring. Self-hosted, simple, maintainable.

**Stack (v2 target):** FastAPI + SQLModel (backend) | Next.js + shadcn/ui (frontend) | SQLite | Azure AI Foundry

> **v2 rewrite in progress** — plan of record: [issue #87](https://github.com/cstalhem/rss-reader/issues/87). The v1 Chakra frontend has been replaced by the v2 stack (Next.js App Router + Tailwind v4 + shadcn/ui + TanStack Query). v1 is preserved at tag `v1.1.2`.

---

## Directory Structure

| Directory            | Contents                                                     |
| -------------------- | ------------------------------------------------------------ |
| `backend/`           | Python/FastAPI API server with SQLModel models               |
| `frontend/`          | Next.js App Router frontend (v2: shadcn/ui + Tailwind v4 + TanStack Query) |
| `config/`            | Production YAML configuration (`app.yaml`)                   |
| `spec/`              | PRD and milestone implementation plans                       |
| `docs/agents/`       | Agent process config: issue tracker, triage labels, domain docs |
| `.claude/rules/`     | Concise do/don't rules, loaded by file path context          |
| `.claude/skills/`    | Deep reference: examples, anti-patterns, decision aids       |
| `.github/workflows/` | CI/CD: Docker image builds pushed to GHCR                    |
| `data/`              | SQLite database (gitignored)                                 |

---

## Commands

### Backend (`cd backend`)

```bash
uv run dev                                             # Dev server
uv run pytest                                          # Tests
uv run ruff check .                                    # Lint
uv run ruff format .                                   # Format (--check to verify only)
uv run pyright                                         # Type check
```

### Frontend (`cd frontend`)

```bash
bun dev               # Dev server (next dev -p 3210 -H 0.0.0.0, Turbopack)
bun run test          # Vitest
bun run lint          # ESLint
bun run format        # Prettier write (format:check to verify only)
bunx tsc --noEmit     # Type check
bun run build         # Production build
```

---

## Code Quality Gates (Git Hooks + CI)

Quality is enforced at three points. All three run the same checks so a commit can never pass locally yet fail CI.

**Install once per clone/worktree:**

```bash
bash scripts/install-hooks.sh
```

This is also run automatically by `bun install` in `frontend/` (its `prepare` script). It sets `core.hooksPath=.githooks` and drops forwarding shims in the shared hooks dir — the shim layer keeps the gate alive even after Conductor/Claude Code worktree creation resets `core.hooksPath` (a known upstream bug).

| Stage | Scope | Backend (if `backend/` changed) | Frontend (if `frontend/` changed) |
| --- | --- | --- | --- |
| **pre-commit** (`.githooks/pre-commit`) | staged files, auto-fix | `ruff format` + `ruff check --fix` | `lint-staged`: `eslint --fix` + `prettier --write` |
| **pre-push** (`.githooks/pre-push`) | whole project, per changed stack | `ruff check` + `ruff format --check` + `pyright` + `pytest` | `lint` + `tsc --noEmit` + `prettier --check` + `vitest` |
| **CI** (`.github/workflows/docker-publish.yml`) | every PR, and pushes to `main` | same as pre-push | same as pre-push |

Plus two stack-agnostic pre-commit guards: rejects merge-conflict markers / trailing whitespace, and blocks staged files > 1 MB.

**Hook files in `.githooks/` must be committed mode 100755** (`git add --chmod=+x`) — git silently skips non-executable hooks, so CI has a `verify-hooks` job that fails if the exec bit is missing.

Frontend Prettier uses `prettier-plugin-tailwindcss` to auto-sort Tailwind classes — already wired in `.prettierrc`.

---

## Design Assumptions

- **Single-user app** — No authentication, no multi-tenancy. One UserPreferences row, one SQLite database.
- **Self-hosted, cloud LLM** — All data lives on the user's machine (SQLite, Docker volume). LLM scoring/categorization calls Azure AI Foundry (v2 decision — supersedes v1's "no external APIs" rule). No telemetry.

---

## Branching

- **`main`** — Production. Always deployable. Docker images are built and pushed to GHCR on every push here.
- Day-to-day work happens on `<n>-<slug>` branches based on `main`, with PRs back into `main`.
- A rewrite is an umbrella issue: its feature branch `<n>-<slug>` is based on `main`, sub-issue PRs target it, and its final PR merges to `main` when 2.0 reaches parity-plus.
- **Always use "Squash and merge"** for every PR (never a merge commit or rebase), so each PR is one commit and `main` stays linear. A feature branch takes `main` in by merge, never by rebase.

## Pull Requests

When creating PRs, use this body template:

```
# <Short title, max 72 chars>

## What is this PR about?

1-2 sentences. What changed in plain language.

## Why is this change needed?

1-2 sentences. Problem/user impact.

## How is this change implemented?

3-5 bullets max. High-level only, no deep technical details.

## How to test this change?

Non-technical, step-by-step.

1. ...
2. ...
3. ...

## Screenshots

Required when the change affects presentation: screenshots from the agent's own browser check, at a phone width and a wide width. Otherwise write "None: no presentation change".

## Notes

For example:
- Reviewer focus/risk areas
- Any migration/seed/env prerequisite
- Known limitation (if any)
```

## Deployment

Two Docker images published to GHCR via GitHub Actions (`.github/workflows/docker-publish.yml`):
- `ghcr.io/cstalhem/rss-reader/backend:latest`
- `ghcr.io/cstalhem/rss-reader/frontend:latest`

Images are only pushed on merges to `main` or version tags. PRs run the build for validation without publishing.

The frontend image is built with relative API URLs — a reverse proxy routes `PathPrefix('/api')` to the backend, all other requests to the frontend. See `README.md` for an example Docker Compose setup.

---

## Testing Principles

1. **Use red/green testing** - Always follow this convention when working
2. **Integration over unit tests** — Test real workflows, not implementation details
3. **Real databases** — Use SQLite test databases via fixtures, avoid mocking
4. **Async-first** — Use `pytest-asyncio` for FastAPI endpoints
5. **Test important paths** — Feed fetching, article display, read/unread state
6. **Don't over-invest** — Skip exhaustive CRUD unit tests and UI snapshots
7. **Verify UI in a browser before the PR** — After any change that affects presentation, the agent that built it opens the result in a real browser on the running dev server, at a phone width and a wide width, and attaches screenshots of what it saw to the PR. The user then reviews from the screenshots and on their own device (phone over LAN via `-H 0.0.0.0`). Passing tests are not a substitute.

---

## Knowledge System

The purpose of this system is to make each change to the code simpler than the last, by continually capturing gotchas, patterns, and decisions as they're discovered.

Project knowledge lives in three tiers. Each has a distinct purpose and update trigger.

| Tier        | Location                | Loads                | Contains                                               |
| ----------- | ----------------------- | -------------------- | ------------------------------------------------------ |
| Orientation | `{L1_FILE}` (this file) | Always               | Project structure, commands, design assumptions        |
| Rules       | `.claude/rules/`        | Always (path-scoped) | Concise do/don't rules                                 |
| Skills      | `.claude/skills/`       | On demand            | Deep reference: examples, anti-patterns, decision aids |

**Staging area** — the project-specific `MEMORY.md` (at `.claude/projects/<project-hash>/MEMORY.md`) holds unvalidated learnings discovered during work. This file is stable regardless of git worktree, so always use it even when working from a worktree.

**Critical patterns** — `.claude/rules/critical-patterns.md` captures high-impact WRONG/CORRECT patterns for mistakes that break builds, cause data loss, or create security issues.

### Workflow checkpoints

- **Before non-trivial tasks:** Scan `.claude/rules/` (including `critical-patterns.md`) and `.claude/skills/` for knowledge relevant to the task at hand. Skip for trivial changes (typos, copy edits, color tweaks, one-line fixes).
- **After completing tasks:** Check if anything discovered during the task should be staged in `MEMORY.md`.

### Updating the knowledge system

When you discover something worth capturing during work:

1. **Caused by a mistake or gotcha?** → Add a one-line rule to the relevant file in `.claude/rules/`. Update the matching skill's Anti-Patterns section with the full context (what went wrong, why, the fix).
2. **High-impact mistake (build-breaking, data loss, security)?** → Add a WRONG/CORRECT entry to `.claude/rules/critical-patterns.md`.
3. **New pattern, example, or decision aid?** → Update the relevant skill in `.claude/skills/`.
4. **New topic not covered by any existing skill?** → Create a new skill directory with `SKILL.md`. Keep description under 200 chars.
5. **Not validated yet?** → Add an entry to the project's `MEMORY.md` with date, context, and structured tags: `[type:gotcha|pattern|decision]`, `[area:<project-area>]`. Add `[promotion-candidate]` when the pattern recurs across 2+ sessions.

### Cross-referencing

- Rules reference backing skills: `(see skill: skill-name)` for deeper context.
- Skills reference the rules they support for quick lookup.

### Proactive maintenance

- After fixing a bug caused by a missing rule, suggest adding the rule.
- After a session where a skill would have prevented confusion, suggest updating it.
- When `MEMORY.md` staging entries have been validated across 2+ sessions, suggest promotion.
- When a rule or skill leads to incorrect behavior, flag it: critical issues → propose a direct fix (with user approval), minor issues → stage the correction in `MEMORY.md` with `[type:gotcha]` and `[promotion-candidate]` tags.
- Keep rules to one line each — no code examples, no rationale (that belongs in skills).
- Keep skill content timeless — no phase numbers, plan numbers, or session-specific context.
- Surface lint/type/test errors immediately rather than deferring them.

---

## Available MCP Tools

1. **Context7 MCP** — Look up documentation for libraries (TanStack Query, Next.js, shadcn/ui, etc.)

---

## Agent skills

### Issue tracker

Issues and PRDs are tracked in this repo's GitHub Issues via the `gh` CLI. External PRs are not a triage surface. See `docs/agents/issue-tracker.md`.

### Triage labels

Canonical triage roles map 1:1 to same-named GitHub labels (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `docs/glossary.md` + `docs/adr/`, created lazily by `/domain-modeling`. See `docs/agents/domain.md`.
