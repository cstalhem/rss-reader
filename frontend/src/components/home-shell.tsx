"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { ArticleList } from "@/components/article-list";
import { ArticleReader } from "@/components/article-reader";
import { BlockedView } from "@/components/blocked-view";
import { SectionLine } from "@/components/section-line";
import { useFeeds } from "@/hooks/useFeeds";
import { useFeedFolders } from "@/hooks/useFeedFolders";
import {
  resolveSelection,
  selectionFromSearch,
  selectionToHref,
} from "@/lib/selection";
import {
  type ArticleListItem,
  type FeedSelection,
  type ReadFilter,
} from "@/lib/types";
import { cn } from "@/lib/utils";

export function HomeShell() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const addressed = selectionFromSearch(searchParams);

  const feedsQuery = useFeeds();
  const foldersQuery = useFeedFolders();
  const feeds = feedsQuery.data ?? [];
  const folders = foldersQuery.data ?? [];

  // The open article is shell-level UI state (URL state is a later milestone).
  const [openArticle, setOpenArticle] = useState<ArticleListItem | null>(null);

  // Ephemeral read-state filter — resets to "unread" on every fresh load
  // (never persisted) and deliberately carries across scope switches within
  // a session, so no effect resets it on selection change.
  const [readFilter, setReadFilter] = useState<ReadFilter>("unread");

  // Fall back to All articles if the address names a feed/folder that does not
  // exist (validated once data has loaded).
  const selection = resolveSelection(addressed, feeds, folders, {
    feedsLoaded: feedsQuery.isSuccess,
    foldersLoaded: foldersQuery.isSuccess,
  });

  // Replace (not push) an address that is not the canonical one for the scope
  // shown (a missing feed or folder, a malformed value), so it is not a step in
  // Back. Legitimate external-system sync (the router); guarded on inequality
  // so it runs once per heal, never in a loop.
  const query = searchParams.toString();
  const currentHref = query ? `/?${query}` : "/";
  const canonicalHref = selectionToHref(selection);
  useEffect(() => {
    if (currentHref !== canonicalHref) {
      router.replace(canonicalHref);
    }
  }, [currentHref, canonicalHref, router]);

  // A change of scope is a new step in Back.
  const select = (next: FeedSelection) => router.push(selectionToHref(next));

  return (
    // The h-svh/min-h-0 constrained-height chain is the #93 shell decision.
    <div className="bg-paper flex h-svh overflow-hidden">
      <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden md:flex-row">
        {/* List column: the section line over the list, full width by default;
            a fixed 380px column at md: when the reader is open (the phone's
            reader is full-bleed and covers it). The line sits outside the
            list's scrolling box, so it stays in place. */}
        <div
          className={cn(
            "flex min-h-0 flex-1 flex-col transition-[width] duration-300 md:flex-none",
            openArticle !== null
              ? "md:w-[380px] md:shrink-0 md:border-r"
              : "md:w-full",
          )}
        >
          <SectionLine
            selection={selection}
            onSelect={select}
            folders={folders}
            feeds={feeds}
            filter={readFilter}
            onFilterChange={setReadFilter}
          >
            {(secondLine) => (
              <div className="min-h-0 flex-1">
                {selection.type === "blocked" ? (
                  <BlockedView
                    onOpen={setOpenArticle}
                    secondLine={secondLine}
                  />
                ) : (
                  <ArticleList
                    selection={selection}
                    filter={readFilter}
                    onOpen={setOpenArticle}
                    readerOpen={openArticle !== null}
                    secondLine={secondLine}
                  />
                )}
              </div>
            )}
          </SectionLine>
        </div>
        {openArticle !== null && (
          <ArticleReader
            article={openArticle}
            onClose={() => setOpenArticle(null)}
          />
        )}
      </main>
    </div>
  );
}
