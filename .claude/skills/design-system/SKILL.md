---
name: design-system
description: The project's design system vocabulary: the 18 colour roles and their jobs, corner, spacing steps and gutter, typeface names, the 11 type-<role> text roles, the article container, and motion names. Use to pick a token name or rework a shadcn component.
when_to_use: When writing or changing any frontend styling, adding a component with `shadcn add`, or choosing a colour, radius, typeface, text size, spacing or transition.
---

# Design system

The tokens are in `frontend/src/app/globals.css`, and `/dev/specimen` (dev server only) shows every role in use. The palette is Espresso & Orange, one design, no switch.

## Colour roles (utilities: `bg-paper`, `text-ink`, `border-rule`, …)

| Role | Job |
|---|---|
| `paper` | Page background |
| `raised` | Menus, dialogs, popovers, cards: a surface above the page |
| `tint` | Hovered and selected background |
| `ink` | Primary text |
| `ink-soft` | Secondary text |
| `rule` | Borders and dividers (the default border colour) |
| `accent` | What can be pressed (links, text buttons) and where focus is |
| `accent-strong` | Fill of a primary button; text on it is `paper` |
| `note` | Editorial labels |
| `highlight` | Selected text |
| `success`, `warning`, `info`, `danger` | Messages about an outcome only; each has a `-wash` background (`success-wash`, …) |

Everything else is ink, soft ink and rules. shadcn's names (`background`, `card`, `muted`, `primary`, `destructive`, `border`, `ring`, …) and `chart-*`/`sidebar-*` do not exist.

## Corner and shadow

- `rounded-corner` (4 px) is the only radius; `rounded-full` stays. Tailwind's `rounded-sm`/`md`/`lg`/`xl` do not exist.
- No shadows. A raised surface is the `raised` colour plus a `rule` border.

## Spacing

`space-2xs` 4, `space-xs` 8, `space-sm` 12, `space-md` 16, `space-lg` 24, `space-xl` 32, `space-2xl` 48, `space-3xl` 64 px (rem). Use as `p-space-md`, `gap-space-sm`. `gutter` is the one layout name: `space-md` below 640 px, `space-xl` from 640 px. Breakpoints are Tailwind's.

## Typefaces

- `font-display`: Newsreader, for nameplate, headlines, headings and titles.
- `font-text`: Source Serif 4, for reading text.
- `font-label`: Public Sans, for the interface and the app's base face.
- `font-code`: the system monospace, for code.

Tailwind's `font-sans`, `font-serif` and `font-mono` do not exist.

## Text roles

One class each: `type-<role>` sets typeface, size, line height, weight and letter spacing. Sizes that change scale between 382 px and 900 px of window width.

| Role | Face | Size (phone → wide) | Notes |
|---|---|---|---|
| `nameplate` | display | 40 → 64 px | weight 500 |
| `headline` | display | 31 → 47 px | weight 500 |
| `heading` | display | 26 → 28 px | weight 500 |
| `title` | display | 22 → 24 px | weight 500 |
| `standfirst` | text | 20 → 22 px | 400, dark theme 350 |
| `body` | text | 18 → 20 px | 400, dark theme 350 |
| `excerpt` | text | 16 → 18 px | 400, dark theme 350 |
| `control` | label | 16 px | buttons 500 |
| `meta` | label | 14 px | tabular figures |
| `kicker` | label | 12 px | 600, uppercase, 0.08 em tracking |
| `code` | code | 0.89 em | |

No global styles by tag outside the article container; a heading's level and its look differ by page. No role components.

## Article container

Put `article-container` on the reader's content wrapper. It applies the roles to feed HTML by tag (headings, paragraphs, lists, quotes, code, tables, captions, links) with zero-specificity selectors, so no per-element class is needed and a utility can override. Column is at most 66ch. Spacing is relative to the text size: paragraph gap 0.75 em, no indent, about twice the space above a heading as below.

## Motion

`duration-quick` (100 ms, feedback), `duration-settle` (200 ms, opening and closing), `ease-standard`. Reduced motion turns every transition and animation off globally; move things only where it helps the reader follow a change.

## Reworking a component from `shadcn add`

1. Replace every shadcn colour name using this map: `background` → `paper`; `card`, `popover` → `raised`; `muted`, `accent`, `secondary`, `sidebar-accent` → `tint`; `foreground` → `ink`; `muted-foreground` → `ink-soft`; `border`, `input` → `rule`; `primary` as text and `ring` → `accent`; `primary` as a fill → `accent-strong`; `destructive` → `danger`.
2. Replace `rounded-*` steps with `rounded-corner` (or `rounded-full`) and delete `shadow-*`.
3. Replace `font-sans`/`serif`/`mono` with a typeface name.
4. Run `cd frontend && bun run lint`. It fails on shadcn's colour names (except `accent`), Tailwind's radius steps, `font-sans`, `font-serif`, `font-mono` and `font-heading`, and `shadow` and `drop-shadow` utilities. It does not fail on raw colours such as `text-zinc-500` or `bg-[#...]`.
5. Search the component for `accent`: lint lets it through because it is a project colour role, but in shadcn it meant a hover background and here it means the orange accent. Hover and selected backgrounds are `tint`.

## Anti-patterns

- WRONG: `bg-[#f9f8f7]`, `text-zinc-500`, `rounded-lg`, `shadow-md`, `font-sans` outside the names above. RIGHT: `bg-paper`, `text-ink-soft`, `rounded-corner`, a `raised` surface with `border-rule`, `font-label`.
- WRONG: a status colour as decoration. RIGHT: status colours only in messages about an outcome.
- WRONG: an inline `font-size` for a heading. RIGHT: `type-heading`, or the container's tag styles inside an article.
