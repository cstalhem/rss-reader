# Glossary

**Group**: A display-only shelf in the sidebar that organizes categories, assigned manually or by LLM auto-grouping. It carries no scoring semantics and never enters the categorization vocabulary, so regrouping can never change what gets filtered.
_Avoid_: parent category, hierarchy

**Weight**: The user's per-category stance on how much a category counts toward relevance: block, reduce, normal, boost, or max. It is the only suppression mechanism; there is no separate "hidden" state.
_Avoid_: hidden, category priority

**Blocked**: The absolute weight: an article carrying any blocked category scores zero, skips the scoring LLM, and stays inspectable in the blocked view. Blocking suppresses articles, never labels, so blocked categories stay in the vocabulary.
_Avoid_: hidden, banned, excluded

**Alias**: A remembered former category name that deterministically resolves future LLM proposals to a surviving category or to discard; it is created when categories are merged, renamed or deleted. Explicitly creating a category with an aliased name overrides the memory.
_Avoid_: synonym list, tombstone

**Proposal**: The single channel, at most one per article, by which the categorization LLM nominates a category name when nothing in the vocabulary fits. It resolves through aliases first, and a surviving proposal becomes a live category flagged for triage.
_Avoid_: suggestion, suggested category

**Category triage**: Reviewing LLM-created categories after the fact: keep, rename, merge, or block. New categories are usable from creation, so triage is cleanup, never an approval gate.
_Avoid_: category approval, moderation queue

**Interests**: Free prose in which the reader describes what they want to read, fed to the scoring LLM to steer relevance. It carries nuance that a keyword list can't.
_Avoid_: keywords, filters, rules

**Anti-interests**: The counterpart prose describing what the reader wants to see less of, steering the scoring LLM toward a lower score. Unlike Weight and Blocked, which act on categories, it acts on prose.
_Avoid_: blocklist, mute list, exclusions

**Reader**: The article reading surface: it takes the whole window when the window is narrow and sits beside the list in the Spread. It is one component tree across breakpoints, never parallel layouts.
_Avoid_: detail view, drawer, article page

**Unread**: The state of a scored, non-blocked article that the reader hasn't read yet. Articles awaiting scoring aren't unread yet and blocked articles never are, and every unread count shares this one backend-computed definition.
_Avoid_: new, unseen, not-read (for anything still in the pipeline)

**Read**: The state of a visible (scored or rescued) article that the reader has marked read, the exact counterpart of Unread. Blocked articles are never read, and it is surfaced by an opt-in filter layered on the current scope, never a scope of its own.
_Avoid_: seen, archived, done

**Scope**: Where the reader is looking: All articles, a single feed, a folder, or the blocked view, one choice at a time, kept in the address so that Back and a reload return to it. Blocked is a scope because blocking is system-wide, while the Unread/Read filter only qualifies a scope already chosen.
_Avoid_: view, section, selection (in prose)

**Rating**: The explicit feedback signal: a single thumbs up or down on an article, given in the Reader. It is binary by design, with no stars or scales.
_Avoid_: stars, score (that's the LLM's number)

**Feedback event**: An append-only, timestamped record of a fact about user behavior, emitted on each genuine state transition: rated, marked read, or rescued. Events record facts only; interpreting them into preference signals is the learning layer's job.
_Avoid_: engagement metric, analytics

**Rescue**: Retrieving an article from the blocked view back into visibility, the strongest available signal that filtering was wrong.
_Avoid_: unblock, restore

**Aggregator feed**: A feed whose entries point at external articles instead of carrying their own content (e.g., Hacker News, Lobsters). The user declares it when adding the feed; it is never auto-detected.
_Avoid_: linker feed, link feed

**Fetch-through**: Resolving an aggregator feed entry to its linked article's extracted content, so categorization and scoring see the real substance instead of bare RSS metadata.
_Avoid_: reach-through, link resolution, linked-content fetching

**Design system**: The repo's own visual rules in three layers: foundations (colour, type, spacing and motion tokens in `globals.css`), primitives (the components in `components/ui/`) and composition patterns (how pages arrange primitives). It is code and rules in this repo, never an external design file.
_Avoid_: theme, style guide, UI kit

**Section line**: The line under the masthead that names the scopes at the top level (All and each folder), marks the current one, and ends with the Unread/Read filter and the word that opens the index page. Choosing a folder opens its feeds on a second line, and "Other" opens the feeds outside folders without being a scope itself. With a single feed or Blocked as the scope it shows that name and a ×, and Blocked has no filter; beside an open article it spans both columns and carries the way back to the list.
_Avoid_: navigation bar, tab bar, menu, sidebar

**Index page**: The page that lists every feed under its folder with its unread count and last fetch, and holds adding and managing feeds and folders, the way to the Blocked scope, the scoring status, the theme choice and the way to settings.
_Avoid_: feeds page, feed management, sidebar

**Match band**: An article's composite score shown as words (strong, good or loose match) in the list and the Reader; the number itself is never shown, and a blocked article has no band.
_Avoid_: score chip, relevance number, rating

**Lead group**: The first three articles of the list, set across the full width above the rows on a window of 640 px or more when no article is open. It is a way of showing the top of the list, never a selection of its own.
_Avoid_: featured, hero, top stories

**Spread**: The layout from 768 px wide with an article open: a narrow list of titles beside the Reader, each scrolling by itself.
_Avoid_: split view, two-pane, master-detail
