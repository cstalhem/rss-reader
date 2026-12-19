---
name: design-system
description: Design system vocabulary: colour roles and their jobs, corner, spacing steps, opacity, typefaces, text roles, layout names, article container, motion. Use to pick a token name or rework a shadcn component.
when_to_use: When writing or changing any frontend styling, adding a component with `shadcn add`, or choosing a colour, radius, typeface, text size, spacing or transition.
---

# Design system

The tokens are in `frontend/src/app/globals.css`, and `/dev/specimen` (dev server only) shows every role in use. The palette is Espresso & Orange, in a light and a dark theme.

## Colour roles (utilities: `bg-paper`, `text-ink`, `border-rule`, …)

| Role | Job |
|---|---|
| `paper` | Page background |
| `raised` | Menus, dialogs, popovers, cards: a surface above the page |
| `tint` | Hovered and selected background |
| `tint-soft` | `tint` at 50%: tinted panels and the strip of a text field |
| `ink` | Primary text |
| `ink-soft` | Secondary text |
| `rule` | Borders and dividers (the default border colour) |
| `rule-soft` | `rule` at 60%: dividers between rows and inside panels |
| `accent` | What can be pressed (links, text buttons) and where focus is |
| `accent-strong` | Brand orange, used as a fill (the light theme's `checked`, a tinted selected field), not as a text colour |
| `checked` | Fill of a switch or checkbox that is on: `accent-strong` in the light theme, `ink` in the dark |
| `note` | Editorial labels |
| `highlight` | Selected text |
| `success`, `warning`, `info`, `danger` | Messages about an outcome only; each has a `-wash` background (`success-wash`, …) |

Everything else is ink, soft ink and rules. shadcn's names (`background`, `card`, `muted`, `primary`, `destructive`, `border`, `ring`, …) and `chart-*`/`sidebar-*` do not exist.

## Corner and shadow

- `rounded-corner` (1 px) is the only radius; `rounded-full` stays. Tailwind's `rounded-sm`/`md`/`lg`/`xl` do not exist.
- No shadows. A raised surface is the `raised` colour plus a `rule` border.

## Spacing

`space-2xs` 4, `space-xs` 8, `space-sm` 12, `space-md` 16, `space-lg` 24, `space-xl` 32, `space-2xl` 48, `space-3xl` 64 px (rem). Use as `p-space-md`, `gap-space-sm`. `gutter` is a layout name beside the two widths under Layout names: `space-md` below 640 px, `space-xl` from 640 px. Breakpoints are Tailwind's.

## Opacity and alpha

- `opacity-disabled` (0.5) dims every disabled control, in `components/ui/` and in page code.
- A dimmed row (a read article, a blocked article, a rejected auto-group) takes `ink-soft` for its text and no opacity, so its buttons keep their own colours.
- A softer divider or panel is `rule-soft` or `tint-soft`, never `border-rule/60` or `bg-tint/40`.
- Raw opacity and alpha live only in `components/ui/`: the button's hover, the dialog's scrim and the checked field's wash. Outside it the lint fails on `opacity-<n>` and on a colour with an `/<n>` alpha.

## Primitives

Primitives live in `components/ui/`. Page code does not restyle a primitive with named utilities, such as `rounded-full` or padding on a `Button`: a look the page needs is a variant or size of the primitive. No check enforces this.

**Button variants** (`variant`):

| Variant | Look | Use for |
|---|---|---|
| default | `ink` fill, `paper` label | The main action |
| secondary | no fill, `ink` outline (dark theme: `raised` fill, `ink-soft` outline) | Other actions |
| ghost | no fill or outline, `ink` label | Cancel |
| destructive | `danger` outline and label | Only an action that deletes something |

Labels are sentence case in `type-control` at weight 500. A red Cancel is wrong: status colours are for outcomes only.

**Button sizes** (`size`): `default` and `icon` are 44 px tall. `sm` and `icon-sm` look 32 px tall and keep a 44 px hit area from a pseudo-element, so neighbours' areas never overlap. There is no `xs`, `lg` or `link`.

**Badge variants**: all use the `kicker` role and the 1 px corner. `default` is plain `ink-soft` text, `secondary` a `tint` fill, `outline` an `ink-soft` edge, and `count` is the count: `paper` text on an `ink` box 20 px tall and at least 20 px wide, with tabular figures. There is no `link`, `ghost` or `destructive`.

**Labels**: a field's `Label` is `kicker` in `ink-soft` (uppercase). Beside a switch or checkbox (a horizontal `Field`) the label is sentence case in `type-control`.

**Switch and checkbox**: a switch is 48 × 26 px with an 18 px square thumb (`sm`: 28 × 16 px); a checkbox is 18 px. Both have a 1 px corner, an `ink-soft` edge, and the `checked` fill with a check mark when on. Both keep a 44 px hit area.

**Fields**: input, textarea and select trigger are a strip of `tint-soft` with an `ink-soft` line under it, at least 44 px tall, with `type-control` text at every width. An invalid field turns the line `danger`; there is no ring.

**Focus**: one rule in `globals.css` draws a 2 px `accent` outline with a 2 px offset on `:focus-visible`. Primitives carry no `outline-none` or focus-ring classes. Rows of menus, search lists and open selects, the panels of dialogs and drawers, and the command input keep `outline-hidden`; rows show the `tint` highlight instead.

## Typefaces

- `font-display`: Newsreader, for nameplate, headlines, headings and titles.
- `font-masthead`: Libre Caslon Display, for the masthead's name only.
- `font-text`: Source Serif 4, for reading text.
- `font-label`: Public Sans, for the interface and the app's base face.
- `font-code`: the system monospace, for code.

Tailwind's `font-sans`, `font-serif` and `font-mono` do not exist.

## Text roles

One class each: `type-<role>` sets typeface, size, line height, weight and letter spacing. Sizes that change scale between 382 px and 900 px of window width.

| Role | Face | Size (phone → wide) | Notes |
|---|---|---|---|
| `nameplate` | display | 40 → 64 px | weight 500 |
| `masthead` | masthead | 40 → 64 px | the nameplate's size, weight 400 |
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

### Raw text sizes to roles

| Raw size | Role |
|---|---|
| 16 px (`text-base`) | `control` |
| 14 px (`text-sm`) | `meta` |
| 12 px or smaller (`text-xs`) | `meta`, or `kicker` when it is a label |

There is no 12 px role for plain text.

No global styles by tag outside the article container; a heading's level and its look differ by page. No role components.

## Article container

Put `article-container` on the reader's content wrapper. It applies the roles to feed HTML by tag (headings, paragraphs, lists, quotes, code, tables, captions, links) with zero-specificity selectors, so no per-element class is needed and a utility can override. Column is at most 66ch. Spacing is relative to the text size: paragraph gap 0.75 em, no indent, about twice the space above a heading as below.

## Layout names

The layout names are `gutter` (under Spacing) and two widths that have names because two places must agree on them: `max-w-reading` (the reading column, 66ch, shared by the Reader and the article container) and `w-list` (the Spread's list column, 240 px). Other widths and heights are stated where they are used.

## Motion

`duration-quick` (100 ms, feedback), `duration-settle` (200 ms, opening and closing), `ease-standard`. Reduced motion turns every transition and animation off globally; move things only where it helps the reader follow a change.

## Reworking a component from `shadcn add`

1. Replace every shadcn colour name using this map: `background` → `paper`; `card`, `popover` → `raised`; `muted`, `accent`, `secondary`, `sidebar-accent` → `tint`; `foreground` → `ink`; `muted-foreground` → `ink-soft`; `border`, `input` → `rule`; `primary` as text and `ring` → `accent`; `primary` as a fill → `ink` (the default button) or `checked` (a switch or checkbox); `destructive` → `danger`.
2. Replace `rounded-*` steps with `rounded-corner` (or `rounded-full`) and delete `shadow-*`.
3. Replace `font-sans`/`serif`/`mono` with a typeface name.
4. Run `cd frontend && bun run lint`. In every file it fails on shadcn's colour names (except `accent`), Tailwind's radius steps, `font-sans`, `font-serif`, `font-mono` and `font-heading`, and `shadow` and `drop-shadow` utilities. In files outside `components/ui/` it also fails on a raw Tailwind text size, on a numeric padding, margin, gap or space (`p-4`, `gap-1.5`, `space-y-2`; `0`, `px` and `auto` pass), and on a size in brackets. In every file it fails on a stylesheet import other than `layout.tsx`'s import of `globals.css`, and in files outside `components/ui/` on an inline style, a style element, a colour in brackets such as `bg-[#...]`, an `opacity-<n>` and a colour with an `/<n>` alpha. It does not fail on raw colours such as `text-zinc-500`, and not on widths and heights.
5. Search the component for `accent`: lint lets it through because it is a project colour role, but in shadcn it meant a hover background and here it means the orange accent. Hover and selected backgrounds are `tint`.

## Anti-patterns

- WRONG: `bg-[#f9f8f7]`, `text-zinc-500`, `rounded-lg`, `shadow-md`, `font-sans` outside the names above. RIGHT: `bg-paper`, `text-ink-soft`, `rounded-corner`, a `raised` surface with `border-rule`, `font-label`.
- WRONG: a status colour as decoration. RIGHT: status colours only in messages about an outcome.
- WRONG: `text-sm`, `p-4` or `gap-[10px]` outside `components/ui/`. RIGHT: `type-meta`, `p-space-md`, `gap-space-sm`.
- WRONG: `opacity-60` on a read row, or `border-rule/50` between rows. RIGHT: `text-ink-soft` on the row, `border-rule-soft`.
- WRONG: an inline `font-size` for a heading. RIGHT: `type-heading`, or the container's tag styles inside an article.
