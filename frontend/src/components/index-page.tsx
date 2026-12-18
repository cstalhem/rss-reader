"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useTheme } from "next-themes";
import { useState, type ReactNode } from "react";

import { ScoringStatusChip } from "@/components/scoring-status-chip";
import { AddFeedForm, FeedManagementModal } from "@/components/feed-management";
import { Badge } from "@/components/ui/badge";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Button } from "@/components/ui/button";
import { useArticleCounts } from "@/hooks/useArticleCounts";
import { useFeedFolders } from "@/hooks/useFeedFolders";
import { useFeeds } from "@/hooks/useFeeds";
import {
  articleFromSearch,
  selectionFromSearch,
  selectionToHref,
} from "@/lib/selection";
import type { Feed } from "@/lib/types";
import { formatAge } from "@/lib/utils";

/** Display order, then id: the backend's own ordering. */
function byDisplayOrder(
  a: { display_order: number; id: number },
  b: { display_order: number; id: number },
): number {
  return a.display_order - b.display_order || a.id - b.id;
}

/** One 44 px row that opens a scope: its name, an optional note, a count at the end. */
function ScopeRow({
  href,
  name,
  note,
  count,
  indent = false,
}: {
  href: string;
  name: string;
  note?: ReactNode;
  count: number;
  indent?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`gap-space-sm px-space-md py-space-xs hover:bg-tint flex min-h-11 items-center border-b ${indent ? "pl-space-xl" : ""}`}
    >
      <span className="type-control min-w-0 flex-1 truncate">{name}</span>
      {note && <span className="type-meta text-ink-soft">{note}</span>}
      {count > 0 && <Badge variant="count">{count}</Badge>}
    </Link>
  );
}

function FeedRow({ feed, indent }: { feed: Feed; indent?: boolean }) {
  const age = formatAge(feed.last_fetched_at);
  return (
    <ScopeRow
      href={selectionToHref({ type: "feed", id: feed.id })}
      name={feed.title}
      note={age && `${age} ago`}
      count={feed.unread_count}
      indent={indent}
    />
  );
}

/** Light, System or Dark. Radix fires "" when the active item is pressed again, so that is ignored. */
function ThemeSwitch() {
  const { theme, setTheme } = useTheme();
  return (
    <div className="gap-space-sm px-space-md py-space-xs flex min-h-11 items-center border-b">
      <span className="type-control flex-1">Theme</span>
      <ToggleGroup
        type="single"
        value={theme ?? "system"}
        onValueChange={(next) => next && setTheme(next)}
        aria-label="Theme"
      >
        <ToggleGroupItem value="light">Light</ToggleGroupItem>
        <ToggleGroupItem value="system">System</ToggleGroupItem>
        <ToggleGroupItem value="dark">Dark</ToggleGroupItem>
      </ToggleGroup>
    </div>
  );
}

/**
 * The index page: every scope the list can open on, each with its count, then the
 * theme switch, the way to settings and the scoring status.
 * "← Contents" returns to the scope and article the page was opened from,
 * which the address carries.
 */
export function IndexPage() {
  const params = useSearchParams();
  const back = selectionToHref(
    selectionFromSearch(params),
    articleFromSearch(params),
  );
  const feeds = [...(useFeeds().data ?? [])].sort(byDisplayOrder);
  const folders = [...(useFeedFolders().data ?? [])].sort(byDisplayOrder);
  const counts = useArticleCounts().data;
  const [folderModalOpen, setFolderModalOpen] = useState(false);
  // Bumped after each added feed so the form remounts empty.
  const [formKey, setFormKey] = useState(0);

  return (
    <main className="bg-paper min-h-svh">
      <Link
        href={back}
        className="type-control px-space-md py-space-xs text-accent flex min-h-11 items-center border-b"
      >
        ← Contents
      </Link>
      <div className="sm:flex sm:items-start">
        <div className="min-w-0 sm:flex-1">
          <ScopeRow
            href={selectionToHref({ type: "all" })}
            name="All articles"
            count={counts?.unread ?? 0}
          />
          {feeds
            .filter((feed) => feed.folder_id === null)
            .map((feed) => (
              <FeedRow key={feed.id} feed={feed} />
            ))}
          {folders.map((folder) => (
            <section key={folder.id}>
              <ScopeRow
                href={selectionToHref({ type: "folder", id: folder.id })}
                name={folder.name}
                count={folder.unread_count}
              />
              {feeds
                .filter((feed) => feed.folder_id === folder.id)
                .map((feed) => (
                  <FeedRow key={feed.id} feed={feed} indent />
                ))}
            </section>
          ))}
          <ScopeRow
            href={selectionToHref({ type: "blocked" })}
            name="Blocked"
            count={counts?.blocked ?? 0}
          />
        </div>
        <aside className="gap-space-md p-space-md flex flex-col sm:w-80 sm:border-l">
          <AddFeedForm key={formKey} onClose={() => setFormKey((k) => k + 1)} />
          <Button
            type="button"
            variant="secondary"
            onClick={() => setFolderModalOpen(true)}
          >
            New folder
          </Button>
        </aside>
      </div>
      <FeedManagementModal
        modal={folderModalOpen ? { kind: "new-folder" } : null}
        folders={folders}
        onClose={() => setFolderModalOpen(false)}
      />
      <ThemeSwitch />
      <Link
        href="/settings"
        className="type-control px-space-md py-space-xs hover:bg-tint flex min-h-11 items-center border-b"
      >
        Settings
      </Link>
      <ScoringStatusChip />
    </main>
  );
}
