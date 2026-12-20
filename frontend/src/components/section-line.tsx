"use client";

import { X } from "lucide-react";
import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";

import { ReadFilterToggle } from "@/components/read-filter-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  isBlockedSelected,
  isFeedSelected,
  isFolderSelected,
  selectionToHref,
} from "@/lib/selection";
import type { Feed, FeedFolder, FeedSelection, ReadFilter } from "@/lib/types";
import { ALL_ARTICLES_SELECTION } from "@/lib/types";

interface SectionLineProps {
  selection: FeedSelection;
  onSelect: (selection: FeedSelection) => void;
  /** Folders in display order. */
  folders: FeedFolder[];
  feeds: Feed[];
  filter: ReadFilter;
  onFilterChange: (filter: ReadFilter) => void;
  /** The open article, kept in the index page's address so "← Contents" returns to it. */
  articleId?: number | null;
  /** The way back to the list: shown as "← Contents" from 768 px, when given. */
  onClose?: () => void;
  /**
   * Renders the list. The second line is handed in to be placed as the first
   * thing in the list, so it scrolls away with the page.
   */
  children: (secondLine: ReactNode) => ReactNode;
}

/** Which section's feeds the second line shows: a folder's, or Other's. */
type OpenSection = { type: "folder"; id: number } | { type: "other" };

/** Display order, then id: the backend's own ordering. */
function byDisplayOrder(
  a: { display_order: number; id: number },
  b: { display_order: number; id: number },
): number {
  return a.display_order - b.display_order || a.id - b.id;
}

/**
 * The line that names the scopes (All, each folder), marks the current one and
 * ends with the Unread/Read filter, "Index", which opens the index page, and
 * "← Contents" when an article is open beside the list (the Spread). The
 * sections scroll sideways inside the line; the marked one is kept in view.
 * With Blocked as the scope it shows "Blocked" and a ×, and no filter. Under it, a second
 * line lists the feeds of the opened folder, or of Other (the feeds outside
 * folders), which is no scope and never takes the mark.
 */
export function SectionLine({
  selection,
  onSelect,
  folders,
  feeds,
  filter,
  onFilterChange,
  articleId = null,
  onClose,
  children,
}: SectionLineProps) {
  const navRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const markedRef = useRef<HTMLButtonElement>(null);
  const markedKey = selectionToHref(selection);

  // Opening a section by hand is valid only for the scope it was made under:
  // once the scope changes, the second line follows the selection again.
  const [opened, setOpened] = useState<{
    section: OpenSection;
    forKey: string;
  } | null>(null);
  const selectedFeed =
    selection.type === "feed"
      ? feeds.find((feed) => isFeedSelected(selection, feed.id))
      : undefined;
  const followed: OpenSection | null =
    selection.type === "folder"
      ? { type: "folder", id: selection.id }
      : selectedFeed
        ? selectedFeed.folder_id === null
          ? { type: "other" }
          : { type: "folder", id: selectedFeed.folder_id }
        : null;
  const open = opened?.forKey === markedKey ? opened.section : followed;

  /** Select a scope; `section` is the one whose feeds the second line then shows. */
  const choose = (scope: FeedSelection, section: OpenSection | null) => {
    setOpened(section && { section, forKey: selectionToHref(scope) });
    onSelect(scope);
  };

  const sections: {
    key: string;
    name: string;
    count: number;
    marked: boolean;
    activate: () => void;
  }[] = [
    {
      key: "all",
      name: "All",
      count: 0,
      marked: selection.type === "all",
      activate: () => choose(ALL_ARTICLES_SELECTION, null),
    },
    ...[...folders].sort(byDisplayOrder).map((folder) => {
      const scope: FeedSelection = { type: "folder", id: folder.id };
      return {
        key: `folder-${folder.id}`,
        name: folder.name,
        count: folder.unread_count,
        marked:
          isFolderSelected(selection, folder.id) ||
          (selectedFeed !== undefined && selectedFeed.folder_id === folder.id),
        activate: () => choose(scope, { type: "folder", id: folder.id }),
      };
    }),
    ...(feeds.some((feed) => feed.folder_id === null)
      ? [
          {
            key: "other",
            name: "Other",
            count: 0,
            marked: false,
            activate: () =>
              setOpened({ section: { type: "other" }, forKey: markedKey }),
          },
        ]
      : []),
  ];

  const openFeeds =
    open === null
      ? []
      : feeds
          .filter((feed) =>
            open.type === "folder"
              ? feed.folder_id === open.id
              : feed.folder_id === null,
          )
          .sort(byDisplayOrder);

  const hasMarked = sections.some((section) => section.marked);

  // Whether the second line is in view, reported by its own observer. With a
  // single feed as the scope and the second line out of view, the line names
  // that feed instead of the sections.
  const [secondLineInView, setSecondLineInView] = useState(true);
  const showFeed = selectedFeed !== undefined && !secondLineInView;
  const blocked = isBlockedSelected(selection);

  // Keep the marked section in view, also when the line's width changes
  // (external system sync: layout). Re-runs when the mark moves or its
  // button first exists (the folders load after the first render).
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const reveal = () =>
      markedRef.current?.scrollIntoView({
        inline: "nearest",
        block: "nearest",
      });
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [markedKey, hasMarked, showFeed]);

  const secondLine =
    open === null ? null : (
      <SecondLine barRef={barRef} onInViewChange={setSecondLineInView}>
        {open.type === "folder" && (
          <Button
            variant="ghost"
            size="sm"
            aria-current={
              isFolderSelected(selection, open.id) ? "true" : undefined
            }
            className="aria-[current=true]:bg-tint max-w-32"
            onClick={() => onSelect({ type: "folder", id: open.id })}
          >
            All
          </Button>
        )}
        {openFeeds.map((feed) => (
          <Button
            key={feed.id}
            variant="ghost"
            size="sm"
            aria-current={
              isFeedSelected(selection, feed.id) ? "true" : undefined
            }
            className="aria-[current=true]:bg-tint max-w-32"
            onClick={() => onSelect({ type: "feed", id: feed.id })}
          >
            <span className="truncate">{feed.title}</span>
            {feed.unread_count > 0 && (
              <Badge variant="count">{feed.unread_count}</Badge>
            )}
          </Button>
        ))}
      </SecondLine>
    );

  return (
    <>
      <div ref={barRef} className="bg-paper sticky top-0 z-10 border-b">
        <div className="gap-space-2xs px-space-md flex items-center">
          {showFeed || blocked ? (
            // The end padding keeps the ×'s 44 px hit area off the next
            // control's when a long name pushes the × to the end.
            <div className="gap-space-xs py-space-xs pr-space-2xs flex min-w-0 flex-1 items-center">
              <span className="type-control px-space-sm truncate">
                {blocked ? "Blocked" : selectedFeed?.title}
              </span>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={blocked ? "Clear blocked" : "Clear feed"}
                onClick={() =>
                  blocked || selectedFeed?.folder_id == null
                    ? choose(ALL_ARTICLES_SELECTION, null)
                    : choose(
                        { type: "folder", id: selectedFeed.folder_id },
                        { type: "folder", id: selectedFeed.folder_id },
                      )
                }
              >
                <X />
              </Button>
            </div>
          ) : (
            <nav
              ref={navRef}
              aria-label="Sections"
              className="gap-space-xs py-space-xs scrollbar-line flex min-w-0 flex-1 items-center overflow-x-auto"
            >
              {sections.map((section) => (
                <Button
                  key={section.key}
                  ref={section.marked ? markedRef : undefined}
                  variant="ghost"
                  size="sm"
                  aria-current={section.marked ? "true" : undefined}
                  className="aria-[current=true]:bg-tint max-w-32"
                  onClick={section.activate}
                >
                  <span className="truncate">{section.name}</span>
                  {section.count > 0 && (
                    <Badge variant="count">{section.count}</Badge>
                  )}
                </Button>
              ))}
            </nav>
          )}
          {!blocked && (
            <ReadFilterToggle
              value={filter}
              onChange={onFilterChange}
              className="shrink-0"
            />
          )}
          <Button
            variant="ghost"
            size="sm"
            asChild
            className="px-space-2xs! shrink-0"
          >
            <Link
              href={selectionToHref(selection, articleId).replace(
                /^\//,
                "/index",
              )}
            >
              Index
            </Link>
          </Button>
          {onClose && (
            <Button
              variant="ghost"
              size="sm"
              className="px-space-2xs! shrink-0 max-md:hidden"
              onClick={onClose}
            >
              ← Contents
            </Button>
          )}
        </div>
      </div>
      {children(secondLine)}
    </>
  );
}

/**
 * The second line: the feeds of the opened section. It reports whether it is
 * in view, so the line above can name the single feed once it scrolls away.
 */
function SecondLine({
  barRef,
  onInViewChange,
  children,
}: {
  /** The pinned line: the second line counts as out of view behind it. */
  barRef: RefObject<HTMLElement | null>;
  onInViewChange: (inView: boolean) => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);

  // External system sync: the browser's intersection state. Without a scroll
  // box the line is always in view, which is how it starts.
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const pinned = barRef.current?.offsetHeight ?? 0;
    const observer = new IntersectionObserver(
      ([entry]) => onInViewChange(entry.isIntersecting),
      { rootMargin: `-${pinned}px 0px 0px 0px` },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      onInViewChange(true);
    };
  }, [barRef, onInViewChange]);

  return (
    <nav
      ref={ref}
      aria-label="Feeds"
      className="gap-space-xs px-space-md py-space-xs scrollbar-line flex items-center overflow-x-auto border-b"
    >
      {children}
    </nav>
  );
}
