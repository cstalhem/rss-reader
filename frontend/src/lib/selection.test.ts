import { describe, expect, it } from "vitest";
import {
  articleFromSearch,
  resolveSelection,
  selectionFromSearch,
  selectionToHref,
} from "@/lib/selection";
import {
  ALL_ARTICLES_SELECTION,
  type Feed,
  type FeedFolder,
  type FeedSelection,
} from "@/lib/types";

function feed(overrides: Partial<Feed> & Pick<Feed, "id">): Feed {
  return {
    url: `https://example.com/${overrides.id}.xml`,
    title: `Feed ${overrides.id}`,
    display_order: 0,
    last_fetched_at: null,
    unread_count: 0,
    folder_id: null,
    folder_name: null,
    is_aggregator: false,
    ...overrides,
  };
}

function folder(
  overrides: Partial<FeedFolder> & Pick<FeedFolder, "id">,
): FeedFolder {
  return {
    name: `Folder ${overrides.id}`,
    display_order: 0,
    created_at: "2026-02-20T00:00:00",
    unread_count: 0,
    ...overrides,
  };
}

const LOADED = { feedsLoaded: true, foldersLoaded: true };
const NOT_LOADED = { feedsLoaded: false, foldersLoaded: false };

describe("selectionFromSearch / selectionToHref", () => {
  it.each<[string, FeedSelection]>([
    ["", { type: "all" }],
    ["scope=all", { type: "all" }],
    ["scope=feed-3", { type: "feed", id: 3 }],
    ["scope=folder-7", { type: "folder", id: 7 }],
    ["scope=blocked", { type: "blocked" }],
    ["scope=feed-abc", { type: "all" }],
    ["feed=3", { type: "all" }],
  ])("reads %j", (search, expected) => {
    expect(selectionFromSearch(new URLSearchParams(search))).toEqual(expected);
  });

  it("writes an address that reads back to the same scope", () => {
    const scopes: FeedSelection[] = [
      { type: "all" },
      { type: "feed", id: 3 },
      { type: "folder", id: 7 },
      { type: "blocked" },
    ];
    for (const scope of scopes) {
      const search = selectionToHref(scope).split("?")[1] ?? "";
      expect(selectionFromSearch(new URLSearchParams(search))).toEqual(scope);
    }
    expect(selectionToHref(ALL_ARTICLES_SELECTION)).toBe("/");
  });
});

describe("articleFromSearch / selectionToHref with an article", () => {
  it.each<[string, number | null]>([
    ["", null],
    ["article=12", 12],
    ["scope=feed-3&article=12", 12],
    ["article=abc", null],
    ["article=", null],
  ])("reads %j", (search, expected) => {
    expect(articleFromSearch(new URLSearchParams(search))).toBe(expected);
  });

  it("writes the article beside the scope", () => {
    expect(selectionToHref({ type: "feed", id: 3 }, 12)).toBe(
      "/?scope=feed-3&article=12",
    );
    expect(selectionToHref(ALL_ARTICLES_SELECTION, 12)).toBe("/?article=12");
    expect(selectionToHref({ type: "blocked" }, null)).toBe("/?scope=blocked");
  });
});

describe("resolveSelection", () => {
  it("falls back to All when a stale feed id is absent and feeds are loaded", () => {
    const selection: FeedSelection = { type: "feed", id: 99 };
    const result = resolveSelection(selection, [feed({ id: 10 })], [], LOADED);
    expect(result).toBe(ALL_ARTICLES_SELECTION);
  });

  it("falls back to All when the last feed was deleted (loaded + empty)", () => {
    const selection: FeedSelection = { type: "feed", id: 10 };
    const result = resolveSelection(selection, [], [], LOADED);
    expect(result).toBe(ALL_ARTICLES_SELECTION);
  });

  it("keeps a stale feed selection while feeds are NOT loaded", () => {
    const selection: FeedSelection = { type: "feed", id: 99 };
    const result = resolveSelection(selection, [], [], NOT_LOADED);
    expect(result).toBe(selection);
  });

  it("keeps a valid feed selection when the id is present", () => {
    const selection: FeedSelection = { type: "feed", id: 10 };
    const result = resolveSelection(selection, [feed({ id: 10 })], [], LOADED);
    expect(result).toBe(selection);
  });

  it("falls back to All for a dead folder once folders are loaded", () => {
    const selection: FeedSelection = { type: "folder", id: 99 };
    const result = resolveSelection(selection, [], [folder({ id: 1 })], LOADED);
    expect(result).toBe(ALL_ARTICLES_SELECTION);
  });

  it("keeps a stale folder selection during the not-loaded window", () => {
    const selection: FeedSelection = { type: "folder", id: 99 };
    const result = resolveSelection(selection, [], [], NOT_LOADED);
    expect(result).toBe(selection);
  });

  it("leaves the All selection untouched", () => {
    const result = resolveSelection(ALL_ARTICLES_SELECTION, [], [], LOADED);
    expect(result).toBe(ALL_ARTICLES_SELECTION);
  });
});
