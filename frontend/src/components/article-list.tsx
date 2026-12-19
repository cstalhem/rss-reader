"use client";

import { Inbox } from "lucide-react";
import type { ReactNode } from "react";

import { CategoryLabel, MatchBand, ReadDot } from "@/components/article-badges";
import { LoadMoreButton } from "@/components/load-more-button";
import { ErrorState } from "@/components/list-states";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { useArticles } from "@/hooks/useArticles";
import { useMinWidth } from "@/hooks/use-min-width";
import { useMarkRead } from "@/hooks/useMarkRead";
import { cn, formatAge } from "@/lib/utils";
import type { ArticleListItem, FeedSelection, ReadFilter } from "@/lib/types";

/** How many skeleton rows to show while the first page loads. */
const SKELETON_ROW_COUNT = 6;

/** How many articles at the top of the list make up the lead group. */
const LEAD_COUNT = 3;
/** Window widths (px) from which the lead group shows and its reasoning is whole. */
const LEAD_MIN_WIDTH = 640;
const LEAD_WHOLE_MIN_WIDTH = 1024;
/** Window width (px) from which an open article sits beside the list (the Spread). */
const SPREAD_MIN_WIDTH = 768;

function ArticleRow({
  article,
  isLast,
  dense,
  lead,
  leadWhole,
  open,
  onOpen,
  onToggleRead,
}: {
  article: ArticleListItem;
  isLast: boolean;
  /** In the Spread: the row shows the read dot, the source and the title only. */
  dense: boolean;
  /** One of the first articles, shown larger across the full width. */
  lead: boolean;
  /** A lead's reasoning is shown whole rather than cut after six lines. */
  leadWhole: boolean;
  /** The article open in the Reader: its row is marked. */
  open: boolean;
  onOpen: (article: ArticleListItem) => void;
  onToggleRead: (article: ArticleListItem) => void;
}) {
  const read = article.is_read;
  const categories = article.categories ?? [];
  // An empty reasoning, or one of only whitespace, falls back to the excerpt.
  const body = article.score_reasoning?.trim() || article.summary_preview;
  return (
    <article
      data-lead={lead ? "" : undefined}
      aria-current={open ? "true" : undefined}
      onClick={() => onOpen(article)}
      className={cn(
        "px-space-md py-space-md cursor-pointer",
        lead && "py-space-lg",
        open && "bg-tint",
        read && "text-ink-soft",
        !isLast && "border-rule-soft border-b",
      )}
    >
      <div className="text-ink-soft type-meta gap-space-2xs flex items-center">
        <button
          type="button"
          aria-label={read ? "Mark as unread" : "Mark as read"}
          className="-m-space-sm relative flex size-11 shrink-0 items-center justify-center"
          onClick={(e) => {
            e.stopPropagation();
            onToggleRead(article);
          }}
        >
          <ReadDot read={read} />
        </button>
        <span className="truncate">
          {dense
            ? article.feed_title
            : `${article.feed_title} · ${formatAge(article.published_at)}`}
        </span>
        {!dense && article.composite_score !== null && (
          <>
            <span aria-hidden>·</span>
            <MatchBand score={article.composite_score} />
          </>
        )}
      </div>

      <div className="min-w-0">
        <h3
          className={cn(
            "mt-space-2xs",
            lead ? "type-heading" : "type-title",
            !read && "weight-unread",
          )}
        >
          {/* The row's one control for opening, so a row opens from the
              keyboard: Enter clicks it, and the click reaches the row. */}
          <button type="button" className="w-full cursor-pointer text-left">
            <span
              className={cn(
                // Dense: 2-line clamp at md:. Rest: single-line truncate at
                // md:. A lead's title always wraps.
                !lead && (dense ? "line-clamp-2" : "md:block md:truncate"),
              )}
            >
              {article.title}
            </span>
          </button>
        </h3>

        {body && !dense && (
          <p
            className={cn(
              "text-ink-soft mt-space-2xs",
              lead ? "type-excerpt" : "type-meta line-clamp-2",
              lead && !leadWhole && "line-clamp-6",
            )}
          >
            {body}
          </p>
        )}
      </div>

      {categories.length > 0 && !dense && (
        <div className="text-ink-soft type-meta mt-space-xs flex">
          <CategoryLabel categories={categories} />
        </div>
      )}
    </article>
  );
}

interface ArticleListProps {
  selection: FeedSelection;
  filter: ReadFilter;
  onOpen: (article: ArticleListItem) => void;
  /**
   * Whether the reader pane is open. Drives the desktop split-view row density
   * (a prop, not a media query — phone rows are unaffected). `data-density`
   * exposes the resolved value for tests.
   */
  readerOpen?: boolean;
  /** The article open in the Reader, whose row is marked. */
  openArticleId?: number | null;
  /** The section line's second line, placed first in the list. */
  secondLine?: ReactNode;
}

export function ArticleList({
  selection,
  filter,
  onOpen,
  readerOpen = false,
  openArticleId = null,
  secondLine,
}: ArticleListProps) {
  const {
    articles,
    isPending,
    isError,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useArticles(selection, filter);
  const markRead = useMarkRead();
  // One listener for the whole list, never one per row.
  const wide = useMinWidth(LEAD_MIN_WIDTH);
  const leadWhole = useMinWidth(LEAD_WHOLE_MIN_WIDTH);
  const spread = useMinWidth(SPREAD_MIN_WIDTH) && readerOpen;
  const leadCount = wide && !readerOpen ? LEAD_COUNT : 0;

  const toggleRead = (article: ArticleListItem) => {
    markRead.mutate({ id: article.id, isRead: !article.is_read });
  };

  if (isPending) {
    return (
      <div>
        {secondLine}
        <div className="p-space-md space-y-space-lg">
          {Array.from({ length: SKELETON_ROW_COUNT }, (_, i) => (
            <div key={i} className="space-y-space-xs">
              <Skeleton className="h-3 w-32" />
              <Skeleton className="h-6 w-[85%]" />
              <Skeleton className="h-4 w-24" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col">
        {secondLine}
        <div className="min-h-96 flex-1">
          <ErrorState message="Couldn't load articles. Retrying…" />
        </div>
      </div>
    );
  }

  if (articles.length === 0) {
    return (
      <div className="flex flex-col">
        {secondLine}
        <div className="p-space-xl flex min-h-96 flex-1 items-center justify-center">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Inbox />
              </EmptyMedia>
              <EmptyTitle>
                {filter === "read" ? "No read articles" : "No articles"}
              </EmptyTitle>
              <EmptyDescription>
                {filter === "read"
                  ? "Articles you've read will appear here."
                  : "Articles for this view will appear here."}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </div>
      </div>
    );
  }

  return (
    <div data-density={readerOpen ? "dense" : "rest"}>
      {secondLine}
      {articles.map((article, i) => (
        <ArticleRow
          key={article.id}
          article={article}
          isLast={i === articles.length - 1}
          dense={spread}
          open={article.id === openArticleId}
          lead={i < leadCount}
          leadWhole={leadWhole}
          onOpen={onOpen}
          onToggleRead={toggleRead}
        />
      ))}

      {hasNextPage && (
        <LoadMoreButton
          isFetchingNextPage={isFetchingNextPage}
          onClick={() => fetchNextPage()}
        />
      )}
    </div>
  );
}
