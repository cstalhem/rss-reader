---
paths: ["frontend/**"]
---

# Frontend Rules

## Next.js

- After creating a new worktree, run `cd frontend && bun install` — `node_modules` is not shared across worktrees.
- `suppressHydrationWarning` on `<html>` in `layout.tsx` is required (next-themes). Do NOT remove.
- Server Components cannot pass functions to Client Components. Only serializable data crosses the boundary.
- API URLs are relative everywhere (same-origin). Dev uses a phase-gated `rewrites()` proxy (`/api` → `localhost:8912`) in `next.config.ts`; prod uses the reverse proxy. No `NEXT_PUBLIC_*` API URL.
- `"use client"` on interactive components only. `layout.tsx` and `page.tsx` are Server Components.
- Builds and the dev server require network access for `next/font` (Google Fonts) — sandboxed/air-gapped runs fail; run unsandboxed.

## Data Layer

- TanStack Query for all server state. No `useEffect` + `useState` fetch patterns.
- Mutation error handling centralized via `MutationCache.onError`. Per-mutation `onError` only for overrides. No silent failures.
- Every `useMutation` sets `meta.errorTitle`, or `meta.handlesOwnErrors: true` when it shows its own error. (see skill: tanstack-query)
- Every fetch function in `lib/api.ts` checks `response.ok` and fails through `throwApiError`.
- A changed or new endpoint also updates its hand-written type in `lib/types.ts` and its MSW handler in `test/mocks/handlers/`.
- Return mutation objects directly from hooks. Do NOT wrap in thin functions that hide `isPending`/`mutateAsync`.
- Query keys centralized in `lib/queryKeys.ts`. No inline string literals.
- Use named interval constants per app state for polling. No bare numeric literals.
- No unnecessary `useEffect` — not for derived state, event responses, or prop-change resets.
- `useCallback` deps: use `mutation.mutate` not `mutation` — the object is a new reference each render, `.mutate` is stable.
- Custom hook helper functions with logic (not just delegation) must be `useCallback`-wrapped to maintain referential stability for consumers.
- Every `useQuery` must include `queryFn` — cache may be empty on first render regardless of other components writing to the same key.
- All read/unread/scoring/blocked counts come from the backend (single SQL definition). Never derive counts client-side from article data.
- Never invalidate a child key after its prefix — `["articles"]` already covers `["articles", "counts"]`; the duplicate cancels and re-issues the in-flight refetch.
- Shared invalidation sets live in `lib/invalidation.ts` — mutations that change the same data must invalidate through the same helper, not hand-copied key lists.
- Invalidate broad, mutate narrow: optimistic `setQueriesData` on a broad prefix (e.g. `categories.all`) hits sibling caches of other shapes (a `{count}` scalar) and crashes an array updater — guard with `Array.isArray` or scope to the list key (see skill: tanstack-query).

## File Organization

- Types → `lib/types.ts`. Fetch functions → `lib/api.ts`. Pure utilities → `lib/utils.ts`.
- Cross-file constants → `lib/constants.ts`. Single-use constants → named `const` at top of file.
- Query keys → `lib/queryKeys.ts`. Custom hooks → `hooks/use*.ts`. Shared UI → `components/ui/`.

## Forms

- Plain controlled `useState` + shadcn `Field` family (`Field`/`FieldLabel`/`FieldDescription`) — no form library (see `docs/adr/0008-no-form-library.md`).
- Validation: browser constraints (`type="url"`, `required`) plus backend rejection via the MutationCache toast — no client-side schema layer.
- Overlay forms mount fresh per open (state initializers capture the target); reset-by-remount, never by effect.

## Performance

- In lists: avoid per-row component instances that each own state machines, portals, or media-query listeners — hoist shared state/listeners out of the row and pass results as props. Use native `title` for row tooltips.
- Exception: closed portal-lazy Radix roots (e.g. DropdownMenu triggers) are fine at tens-of-rows scale — content mounts only on open; the rule targets eagerly-mounted per-row machinery.

## Theming

- Token → utility mapping uses `@theme inline` (not plain `@theme`) — plain `@theme` inlines values at parse time and breaks `var()` references.
- Every visual value has one home: a named token in `globals.css` or a primitive in `components/ui/`; code elsewhere picks from the names and never states a raw value, except widths and heights (below); a new kind of value gets its names before it is used outside primitives. (see skill: design-system)
- `globals.css` is the only stylesheet; only `layout.tsx` imports it, and outside `components/ui/` the lint also fails on an inline style, a style element and a colour in brackets. (see skill: design-system)
- The layout names are `gutter`, `max-w-reading` (the reading column) and `w-list` (the Spread's list column); a width or height gets a name only where two places must agree, and other layout sizes are stated where they are used. (see skill: design-system)
- Raw opacity and alpha live only in `components/ui/`; page code uses `rule-soft`, `tint-soft` and `opacity-disabled` instead, and dims a row with `ink-soft` text, never with opacity. (see skill: design-system)
- Page code does not restyle a primitive with named utilities (such as `rounded-full` or padding on a `Button`); a look the page needs is a variant or size of the primitive. No check enforces this. (see skill: design-system)
- A component added with `shadcn add` is reworked to the project's names before it is committed. (see skill: design-system)
- Tokens are hand-written in `globals.css`; never re-theme with a shadcn preset, which would overwrite the project's names (see `docs/adr/0015-design-system-owned-vocabulary.md`).

## UI Patterns

- Load-more pagination, not infinite scroll.
- Close overlays by flipping `open` to false, never by unmounting the open Radix/Vaul root — unmount skips the exit animation and Vaul's body-style restore (stuck `pointer-events` risk).
- Opening a Dialog from a `DropdownMenuItem`: `event.preventDefault()` in `onSelect` (the menu's focus-restore races the dialog's focus trap otherwise), then close the menu through its `open` state in the same handler so no menu stays open behind the dialog.
- Unread-first default view, sorted by composite score descending.
- Mark-as-read: dwell-based auto-mark, 5 s by default (the `mark_read_dwell_seconds` preference) after the reader's content loads — never auto-mark unread.
- Unread row: `ink` text, semibold title and a small filled accent dot; read row: `ink-soft` text, no opacity, and an `ink-soft` check-circle (CircleCheckBig). `ReadDot` in `article-badges.tsx` draws the dot, and only list rows show it.

## Testing

- Use `renderWithProviders` from `@/test/utils` for components, `createWrapper` for hooks.
- Fresh `QueryClient` per test — never import the singleton from `lib/queryClient.ts`.
- Use MSW handlers for API mocking — never mock `fetch` or hook internals directly.
- Use `waitFor` for all async assertions — never assert synchronously on query results.
- Add `next/navigation`, `next-themes`, and `matchMedia` (for `useIsMobile`) stubs per-file, not in global setup. MSW handlers are path-only (no API base URL exists).
- After any change that affects presentation, verify it yourself in a real browser on the running dev server (phone width and wide width) before opening the PR, and attach screenshots of the result to the PR — jsdom tests do not show a page that fails to hydrate or lay out.
- Co-locate tests as siblings (e.g. `Foo.test.tsx` next to `Foo.tsx`).
- No snapshot tests for styled components (dynamic class names make them noisy).
- Polyfill jsdom pointer-capture (`setPointerCapture`/`hasPointerCapture`/`releasePointerCapture`) + `scrollIntoView` in `src/test/setup.ts` — sonner/Radix/cmdk call them and throw unhandled errors that fail the run otherwise (see skill: frontend-testing).
- Restore `vi.spyOn` (`vi.restoreAllMocks()` in `afterEach`, or `mockClear()` after the spy) — an unrestored spy is re-wrapped by a later `spyOn` on the same target in the same file and inherits its stale call history.
