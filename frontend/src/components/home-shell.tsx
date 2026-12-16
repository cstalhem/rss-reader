"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { AppSidebar } from "@/components/app-sidebar";
import { ArticleList } from "@/components/article-list";
import { ArticleReader } from "@/components/article-reader";
import { BlockedView } from "@/components/blocked-view";
import { ReadFilterToggle } from "@/components/read-filter-toggle";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { useFeeds } from "@/hooks/useFeeds";
import { useFeedFolders } from "@/hooks/useFeedFolders";
import {
  resolveSelection,
  selectionFromSearch,
  selectionName,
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
  const header = selectionName(selection, feeds, folders);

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
    <SidebarProvider>
      <AppSidebar selection={selection} onSelect={select} />
      {/* The h-svh/min-h-0 constrained-height chain is the #93 shell decision. */}
      <SidebarInset className="h-svh overflow-hidden">
        <header className="gap-space-xs px-space-md flex h-14 shrink-0 items-center border-b">
          <SidebarTrigger />
          <h1 className="font-medium">{header}</h1>
          {selection.type !== "blocked" && (
            <ReadFilterToggle
              value={readFilter}
              onChange={setReadFilter}
              className={cn(
                "md:static md:ml-auto",
                // Mobile: hide the floating bar behind the full-screen reader.
                openArticle !== null && "max-md:hidden",
                // Floating segmented surface on mobile — the bg-tint track plus
                // border marks it as a bar over the scrolling list.
                "max-md:fixed max-md:bottom-6 max-md:left-1/2 max-md:z-30 max-md:-translate-x-1/2 max-md:border",
              )}
            />
          )}
        </header>
        <main className="flex min-h-0 flex-1 flex-col overflow-hidden md:flex-row">
          {/* List column: full width by default; animates to a fixed 380px
              column at md: when the reader is open (phone stays full-bleed).
              cn keeps the width classes readable. */}
          <div
            className={cn(
              "min-h-0 flex-1 transition-[width] duration-300 md:flex-none",
              openArticle !== null
                ? "md:w-[380px] md:shrink-0 md:border-r"
                : "md:w-full",
            )}
          >
            {selection.type === "blocked" ? (
              <BlockedView onOpen={setOpenArticle} />
            ) : (
              <ArticleList
                selection={selection}
                filter={readFilter}
                onOpen={setOpenArticle}
                readerOpen={openArticle !== null}
              />
            )}
          </div>
          {openArticle !== null && (
            <ArticleReader
              article={openArticle}
              onClose={() => setOpenArticle(null)}
            />
          )}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
