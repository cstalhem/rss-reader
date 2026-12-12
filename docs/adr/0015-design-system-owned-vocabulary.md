---
adr: 0015
title: The design system is owned code with its own vocabulary, not a stock shadcn preset
status: active
---

# ADR-0015: The design system is owned code with its own vocabulary, not a stock shadcn preset

- **Decision:** Foundations are hand-written tokens in `globals.css` under the project's own names, and the primitives in `components/ui/` are edited to the Blend direction.
- **Source:** [#181](https://github.com/cstalhem/rss-reader/issues/181)

## Details
- Colour, corner and typeface use the project's names everywhere, `components/ui/` included. Raw Tailwind sizes and spacing are allowed inside `components/ui/` only.
- shadcn's colour names, Tailwind's radius steps and Tailwind's typeface names are removed with no aliases; an ESLint guard (`no-restricted-syntax`) fails on any of them.
- One palette (Espresso & Orange), one corner, no shadows, Public Sans as the label face.
- The vocabulary and its jobs are documented in `.claude/skills/design-system/SKILL.md`.

## Rejected alternatives
- **Stock shadcn with a preset:** a preset sets colour, radius and fonts only.
- **shadcn's colour names kept:** `accent` there means a hover background and `primary` means the accent, which misleads.
- **A mapping layer between two vocabularies:** both must be kept in sync.
- **An external design artifact:** a second source of truth that drifts from the code.

## Consequences
- A component added with `shadcn add` is reworked to the project's names before it is committed.
- Re-theming means editing tokens by hand; a preset would overwrite the names.
