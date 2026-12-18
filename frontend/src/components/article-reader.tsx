"use client";

import DOMPurify from "dompurify";
import { X } from "lucide-react";
import { useEffect, useMemo } from "react";

import { CategoryLabel, MatchBand } from "@/components/article-badges";
import { RatingControl } from "@/components/rating-control";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useArticle } from "@/hooks/useArticle";
import { useMarkRead } from "@/hooks/useMarkRead";
import { usePreferences } from "@/hooks/usePreferences";
import { formatAge } from "@/lib/utils";
import type { ArticleListItem } from "@/lib/types";

/** Fallback dwell threshold (seconds) when the preference hasn't loaded — issue #94 default. */
const DEFAULT_DWELL_SECONDS = 5;

interface ArticleReaderProps {
  /** The list item that was opened — supplies feed/meta/score fields immediately. */
  article: ArticleListItem;
  onClose: () => void;
  /** Test-only override; production reads the dwell from preferences (prop wins if provided). */
  dwellMs?: number;
}

export function ArticleReader({
  article,
  onClose,
  dwellMs,
}: ArticleReaderProps) {
  const detailQuery = useArticle(article.id);
  const markRead = useMarkRead();
  const { data: preferences } = usePreferences();

  // The prop is a test-only override; otherwise the configurable preference
  // (seconds → ms) drives the dwell, falling back to the #94 default.
  const resolvedDwellMs =
    dwellMs ??
    (preferences?.mark_read_dwell_seconds ?? DEFAULT_DWELL_SECONDS) * 1000;

  // Live rating tracks the cached detail (the rate mutation patches it),
  // falling back to the list item until the detail query resolves.
  const rating = detailQuery.data?.rating ?? article.rating;

  // A blocked article scores 0 with reasoning that starts "Blocked"; it has no match band.
  const isBlocked =
    article.composite_score === 0 &&
    (article.score_reasoning ?? "").startsWith("Blocked");

  const categories = article.categories ?? [];
  const rawBody = detailQuery.data
    ? (detailQuery.data.content ?? detailQuery.data.summary)
    : undefined;
  const bodyHtml = useMemo(
    () => (rawBody != null ? DOMPurify.sanitize(rawBody) : null),
    [rawBody],
  );

  // Esc closes the reader (listener mounted only while the reader is open).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  // Dwell auto-mark (#94): mark read `dwellMs` after the content is readable,
  // if the article was unread when opened. Never auto-marks unread, and never
  // marks an article whose content failed to load. The opened article is frozen
  // in shell state for the reader's lifetime, so `is_read`/`id` here reflect
  // open-time state; `mutate` (not the mutation object) is a stable ref.
  const markMutate = markRead.mutate;
  const articleId = article.id;
  const wasUnreadAtOpen = !article.is_read;
  const contentLoaded = detailQuery.isSuccess;
  useEffect(() => {
    if (!wasUnreadAtOpen || !contentLoaded) return;
    const timer = setTimeout(() => {
      markMutate({ id: articleId, isRead: true });
    }, resolvedDwellMs);
    return () => clearTimeout(timer);
  }, [articleId, wasUnreadAtOpen, contentLoaded, resolvedDwellMs, markMutate]);

  return (
    <div className="bg-paper animate-in fade-in duration-settle fixed inset-0 z-40 flex flex-col md:sticky md:top-0 md:z-auto md:h-svh md:min-w-0 md:flex-1">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="px-space-md pt-space-xl pb-space-3xl">
          <div className="max-w-reading mx-auto">
            <div>
              <div className="text-ink-soft type-meta gap-space-xs flex flex-wrap items-center">
                <span>
                  {article.feed_title} · {formatAge(article.published_at)}
                </span>
                {article.composite_score !== null && !isBlocked && (
                  <>
                    <span aria-hidden>·</span>
                    <MatchBand score={article.composite_score} />
                  </>
                )}
                {/* Desktop close affordance; mobile uses the fixed bottom button below. */}
                <Button
                  variant="secondary"
                  size="icon"
                  className="ml-auto hidden rounded-full md:flex"
                  type="button"
                  onClick={onClose}
                  aria-label="Close"
                >
                  <X />
                </Button>
              </div>

              <h1 className="type-heading mt-space-sm leading-tight">
                {article.title}
              </h1>

              <div className="mt-space-md gap-space-sm flex items-center">
                {article.author && (
                  <span className="text-ink-soft type-meta">
                    {article.author}
                  </span>
                )}
                <RatingControl
                  articleId={article.id}
                  rating={rating}
                  className="ml-auto"
                />
              </div>

              {article.score_reasoning !== null && (
                <section className="border-rule mt-space-md py-space-sm border-y">
                  <h2 className="text-ink-soft type-kicker">Why it is here</h2>
                  <p className="type-meta mt-space-2xs">
                    {article.score_reasoning}
                  </p>
                </section>
              )}
            </div>

            {detailQuery.isError ? (
              <p className="text-ink-soft type-meta mt-space-xl">
                Couldn&apos;t load this article.{" "}
                <a
                  href={article.url}
                  target="_blank"
                  rel="noreferrer"
                  className="underline"
                >
                  Open the original
                </a>
              </p>
            ) : detailQuery.isPending ? (
              <div className="mt-space-xl space-y-space-sm">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-[92%]" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-[85%]" />
                <Skeleton className="h-4 w-[70%]" />
                <Skeleton className="mt-space-lg h-4 w-full" />
                <Skeleton className="h-4 w-[88%]" />
                <Skeleton className="h-4 w-[60%]" />
              </div>
            ) : bodyHtml === null ? (
              <p className="text-ink-soft type-meta mt-space-xl">
                This article has no content.{" "}
                <a
                  href={article.url}
                  target="_blank"
                  rel="noreferrer"
                  className="underline"
                >
                  Open the original
                </a>
              </p>
            ) : (
              <div
                className="article-container mt-space-lg"
                dangerouslySetInnerHTML={{ __html: bodyHtml }}
              />
            )}

            <footer className="border-rule mt-space-xl pt-space-md gap-space-sm type-meta flex flex-col border-t">
              {categories.length > 0 && (
                <div className="text-ink-soft">
                  <CategoryLabel categories={categories} />
                </div>
              )}
              <div className="gap-space-md flex items-center">
                <a
                  href={article.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-accent underline"
                >
                  Read at the source
                </a>
                <button
                  type="button"
                  onClick={onClose}
                  className="text-accent ml-auto"
                >
                  ← Contents
                </button>
              </div>
            </footer>
          </div>
        </div>
      </div>
      <Button
        onClick={onClose}
        className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full md:hidden"
      >
        <X />
        Close
      </Button>
    </div>
  );
}
