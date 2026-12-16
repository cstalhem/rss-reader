"use client";

import { useEffect, useRef } from "react";

import { ReadFilterToggle } from "@/components/read-filter-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  isBlockedSelected,
  isFolderSelected,
  selectionToHref,
} from "@/lib/selection";
import type { FeedFolder, FeedSelection, ReadFilter } from "@/lib/types";
import { ALL_ARTICLES_SELECTION } from "@/lib/types";

interface SectionLineProps {
  selection: FeedSelection;
  onSelect: (selection: FeedSelection) => void;
  /** Folders in display order. */
  folders: FeedFolder[];
  filter: ReadFilter;
  onFilterChange: (filter: ReadFilter) => void;
}

/** Display order, then id: the backend's own ordering. */
function byDisplayOrder(a: FeedFolder, b: FeedFolder): number {
  return a.display_order - b.display_order || a.id - b.id;
}

/**
 * The line that names the scopes (All, each folder, Blocked), marks the
 * current one and holds the Unread/Read filter at its end. The sections scroll
 * sideways inside the line; the marked one is kept in view.
 */
export function SectionLine({
  selection,
  onSelect,
  folders,
  filter,
  onFilterChange,
}: SectionLineProps) {
  const navRef = useRef<HTMLElement>(null);
  const markedRef = useRef<HTMLButtonElement>(null);
  const markedKey = selectionToHref(selection);

  const sections: {
    key: string;
    name: string;
    count: number;
    marked: boolean;
    scope: FeedSelection;
  }[] = [
    {
      key: "all",
      name: "All",
      count: 0,
      marked: selection.type === "all",
      scope: ALL_ARTICLES_SELECTION,
    },
    ...[...folders].sort(byDisplayOrder).map((folder) => ({
      key: `folder-${folder.id}`,
      name: folder.name,
      count: folder.unread_count,
      marked: isFolderSelected(selection, folder.id),
      scope: { type: "folder", id: folder.id } as FeedSelection,
    })),
    {
      key: "blocked",
      name: "Blocked",
      count: 0,
      marked: isBlockedSelected(selection),
      scope: { type: "blocked" } as FeedSelection,
    },
  ];

  const hasMarked = sections.some((section) => section.marked);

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
  }, [markedKey, hasMarked]);

  return (
    <div className="gap-space-xs px-space-md flex shrink-0 items-center border-b">
      <nav
        ref={navRef}
        aria-label="Sections"
        className="gap-space-xs py-space-xs flex min-w-0 flex-1 items-center overflow-x-auto"
      >
        {sections.map((section) => (
          <Button
            key={section.key}
            ref={section.marked ? markedRef : undefined}
            variant="ghost"
            size="sm"
            aria-current={section.marked ? "true" : undefined}
            className="aria-[current=true]:bg-tint max-w-32 aria-[current=true]:font-semibold"
            onClick={() => onSelect(section.scope)}
          >
            <span className="truncate">{section.name}</span>
            {section.count > 0 && (
              <Badge variant="count">{section.count}</Badge>
            )}
          </Button>
        ))}
      </nav>
      {!isBlockedSelected(selection) && (
        <ReadFilterToggle
          value={filter}
          onChange={onFilterChange}
          className="shrink-0"
        />
      )}
    </div>
  );
}
