import {
  ALL_ARTICLES_SELECTION,
  type Feed,
  type FeedFolder,
  type FeedSelection,
} from "@/lib/types";

/**
 * Read the scope from the address's `scope` search param: `feed-<id>`,
 * `folder-<id>`, `blocked` or `all`. Anything else, including a bare address
 * or a non-numeric id, is All articles.
 */
export function selectionFromSearch(params: URLSearchParams): FeedSelection {
  const scope = params.get("scope");
  if (scope === "blocked") return { type: "blocked" };
  const match = scope?.match(/^(feed|folder)-(\d+)$/);
  if (match)
    return { type: match[1] as "feed" | "folder", id: Number(match[2]) };
  return ALL_ARTICLES_SELECTION;
}

/** The address (path and query) that names `selection`; All articles is the bare `/`. */
export function selectionToHref(selection: FeedSelection): string {
  switch (selection.type) {
    case "feed":
    case "folder":
      return `/?scope=${selection.type}-${selection.id}`;
    case "blocked":
      return "/?scope=blocked";
    default:
      return "/";
  }
}

/** True when `selection` targets this feed. */
export function isFeedSelected(
  selection: FeedSelection,
  feedId: number,
): boolean {
  return selection.type === "feed" && selection.id === feedId;
}

/** True when `selection` targets this folder. */
export function isFolderSelected(
  selection: FeedSelection,
  folderId: number,
): boolean {
  return selection.type === "folder" && selection.id === folderId;
}

/** True when `selection` targets the blocked view. */
export function isBlockedSelected(selection: FeedSelection): boolean {
  return selection.type === "blocked";
}

/** Whether the feed/folder lists have finished loading (query `isSuccess`). */
export interface SelectionDataStatus {
  feedsLoaded: boolean;
  foldersLoaded: boolean;
}

/**
 * Fall back to "All articles" when the addressed selection points at a feed or
 * folder that no longer exists. Loading is passed in explicitly (not inferred
 * from empty arrays): while the relevant list is not loaded the selection is
 * kept to avoid clobbering it during fetch; once loaded, an absent
 * id — including when the list is genuinely empty — falls back to All articles.
 */
export function resolveSelection(
  selection: FeedSelection,
  feeds: Feed[],
  folders: FeedFolder[],
  { feedsLoaded, foldersLoaded }: SelectionDataStatus,
): FeedSelection {
  if (selection.type === "feed") {
    if (feedsLoaded && !feeds.some((f) => f.id === selection.id)) {
      return ALL_ARTICLES_SELECTION;
    }
  } else if (selection.type === "folder") {
    if (foldersLoaded && !folders.some((f) => f.id === selection.id)) {
      return ALL_ARTICLES_SELECTION;
    }
  }
  return selection;
}

/** Human-readable name of the selected scope, for the main-pane header. */
export function selectionName(
  selection: FeedSelection,
  feeds: Feed[],
  folders: FeedFolder[],
): string {
  switch (selection.type) {
    case "all":
      return "All articles";
    case "feed":
      return feeds.find((f) => f.id === selection.id)?.title ?? "All articles";
    case "folder":
      return folders.find((f) => f.id === selection.id)?.name ?? "All articles";
    case "blocked":
      return "Blocked";
    default:
      // Defense in depth: any unexpected discriminant reads as All articles.
      return "All articles";
  }
}
