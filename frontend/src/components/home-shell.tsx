"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { ArticleList } from "@/components/article-list";
import { ArticleReader, ArticleReaderError } from "@/components/article-reader";
import { BlockedView } from "@/components/blocked-view";
import { Masthead } from "@/components/masthead";
import { SectionLine } from "@/components/section-line";
import { useFeeds } from "@/hooks/useFeeds";
import { useFeedFolders } from "@/hooks/useFeedFolders";
import { useArticle } from "@/hooks/useArticle";
import { ApiError } from "@/lib/api";
import {
  articleFromSearch,
  resolveSelection,
  selectionFromSearch,
  selectionToHref,
} from "@/lib/selection";
import {
  type Article,
  type ArticleListItem,
  type FeedSelection,
  type ReadFilter,
} from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * The reader wants a list item (it carries the feed's name); the detail
 * supplies the rest, so a reload has no list to take it from. The item is
 * taken once, when the article first shows, because the reader's dwell
 * auto-mark relies on its read state at open time; only the feed name stays
 * live, as the feeds can load after the article.
 */
function OpenReader({
  detail,
  feedTitle,
  onClose,
}: {
  detail: Article;
  feedTitle: string;
  onClose: () => void;
}) {
  const [opened] = useState<ArticleListItem>(() => ({
    ...detail,
    feed_title: "",
    summary_preview: null,
  }));
  return (
    <ArticleReader
      article={{ ...opened, feed_title: feedTitle }}
      onClose={onClose}
    />
  );
}

export function HomeShell() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const addressed = selectionFromSearch(searchParams);

  const feedsQuery = useFeeds();
  const foldersQuery = useFeedFolders();
  const feeds = feedsQuery.data ?? [];
  const folders = foldersQuery.data ?? [];

  // The open article lives in the address as `article=<id>` and nowhere else.
  const articleId = articleFromSearch(searchParams);
  const detailQuery = useArticle(articleId);
  const openDetail = detailQuery.data ?? null;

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
  // An article that is not found is dropped from the address, the same way.
  // Any other error keeps it, so a reload tries again.
  const articleMissing =
    detailQuery.error instanceof ApiError && detailQuery.error.status === 404;
  const articleFailed = detailQuery.isError && !articleMissing;
  const canonicalHref = selectionToHref(
    selection,
    articleMissing ? null : articleId,
  );
  useEffect(() => {
    if (currentHref !== canonicalHref) {
      router.replace(canonicalHref);
    }
  }, [currentHref, canonicalHref, router]);

  // A change of scope is a new step in Back, and the open article stays open.
  const select = (next: FeedSelection) =>
    router.push(selectionToHref(next, articleId));
  // Opening an article is a step in Back; choosing another beside it replaces
  // it. Closing adds no step.
  const open = (article: ArticleListItem) => {
    const href = selectionToHref(selection, article.id);
    if (articleId === null) {
      listScroll.current = window.scrollY;
      router.push(href, { scroll: false });
    } else router.replace(href, { scroll: false });
  };
  // No scroll: the page behind the reader keeps its place, so the list is
  // where it was left (Next scrolls to the top on a navigation otherwise).
  const close = () =>
    router.replace(selectionToHref(selection), { scroll: false });

  // The Spread: from 768 px an open article sits beside the list, each column
  // scrolling by itself under one line across both; below 768 px the Reader
  // covers the window, so none of these classes apply.
  const spread = openDetail !== null || articleFailed;

  // The Spread is one screen tall, so the browser drops the window's scroll
  // while it shows. The list's place is taken when an article is opened and
  // given back once the list has the window again (external system sync).
  const listScroll = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (spread || listScroll.current === null) return;
    window.scrollTo(0, listScroll.current);
    listScroll.current = null;
  }, [spread]);

  return (
    <div
      className={cn(
        "bg-paper min-h-svh",
        spread && "md:flex md:h-svh md:flex-col",
      )}
    >
      <div className={cn(spread && "md:hidden")}>
        <Masthead />
      </div>
      <main
        className={cn(
          "flex min-w-0 flex-col",
          spread && "md:min-h-0 md:flex-1",
        )}
      >
        <SectionLine
          selection={selection}
          onSelect={select}
          folders={folders}
          feeds={feeds}
          filter={readFilter}
          onFilterChange={setReadFilter}
          articleId={articleMissing ? null : articleId}
          onClose={spread ? close : undefined}
        >
          {(secondLine) => (
            <div
              className={cn(
                "flex min-w-0 flex-col md:flex-row md:items-start",
                spread && "md:min-h-0 md:flex-1 md:items-stretch",
              )}
            >
              {/* List column: full width by default; the narrow list at md:
                  when the Reader is open (the phone's Reader is full-bleed
                  and covers it). */}
              <div
                className={cn(
                  "duration-settle flex min-w-0 flex-1 flex-col transition-[width] md:flex-none",
                  spread
                    ? "md:w-list md:shrink-0 md:overflow-y-auto md:border-r"
                    : "md:w-full",
                )}
              >
                {selection.type === "blocked" ? (
                  <BlockedView onOpen={open} secondLine={secondLine} />
                ) : (
                  <ArticleList
                    selection={selection}
                    filter={readFilter}
                    onOpen={open}
                    readerOpen={spread}
                    openArticleId={openDetail?.id ?? null}
                    secondLine={secondLine}
                  />
                )}
              </div>
              {articleFailed && <ArticleReaderError onClose={close} />}
              {openDetail !== null && (
                <OpenReader
                  key={openDetail.id}
                  detail={openDetail}
                  feedTitle={
                    feeds.find((f) => f.id === openDetail.feed_id)?.title ?? ""
                  }
                  onClose={close}
                />
              )}
            </div>
          )}
        </SectionLine>
      </main>
    </div>
  );
}
