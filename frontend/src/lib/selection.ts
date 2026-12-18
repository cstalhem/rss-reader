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

/** Read the open article's id from the address's `article` search param; anything but digits is none. */
export function articleFromSearch(params: URLSearchParams): number | null {
  const article = params.get("article");
  return article !== null && /^\d+$/.test(article) ? Number(article) : null;
}

/**
 * The address (path and query) that names `selection` and, when given, the
 * open article beside it; All articles with no article is the bare `/`.
 */
export function selectionToHref(
  selection: FeedSelection,
  articleId: number | null = null,
): string {
  const parts: string[] = [];
  if (selection.type === "feed" || selection.type === "folder")
    parts.push(`scope=${selection.type}-${selection.id}`);
  else if (selection.type === "blocked") parts.push("scope=blocked");
  if (articleId !== null) parts.push(`article=${articleId}`);
  return parts.length ? `/?${parts.join("&")}` : "/";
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
