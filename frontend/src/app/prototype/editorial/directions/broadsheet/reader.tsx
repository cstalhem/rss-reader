"use client";

import DOMPurify from "dompurify";
import Link from "next/link";
import { useId, useMemo } from "react";

import { useArticle } from "@/hooks/useArticle";
import { parseServerDate } from "@/lib/utils";

const PUBLISHED_DATE = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
});

/** "July 1, 2026". Null for a missing or invalid date. */
function publishedDate(publishedAt: string | null): string | null {
  if (!publishedAt) return null;
  const published = parseServerDate(publishedAt);
  return Number.isNaN(published.getTime())
    ? null
    : PUBLISHED_DATE.format(published);
}

/**
 * The Broadsheet reader. It only reads: opening an article here marks nothing
 * as read and rates nothing (#152 D8).
 */
export function BroadsheetReader({
  articleId,
  feedTitle,
  closeHref,
}: {
  articleId: number;
  /** The article's source, when the list has it; the article itself carries only the feed's id. */
  feedTitle: string | undefined;
  closeHref: string;
}) {
  const { data: article, isPending, isError } = useArticle(articleId);
  const headlineId = useId();

  const rawBody = article ? (article.content ?? article.summary) : null;
  const bodyHtml = useMemo(
    () => (rawBody !== null ? DOMPurify.sanitize(rawBody) : null),
    [rawBody],
  );
  const date = article ? publishedDate(article.published_at) : null;

  return (
    <article
      className="bs-reader"
      aria-labelledby={article ? headlineId : undefined}
    >
      <p className="bs-reader-back">
        <Link href={closeHref} prefetch={false}>
          ← The edition
        </Link>
      </p>

      {isPending && <p className="bs-status">Fetching the story…</p>}
      {isError && <p className="bs-status">The story could not be loaded.</p>}

      {article && (
        <div className="bs-reader-column">
          <header className="bs-reader-head">
            {feedTitle && <p className="bs-kicker">{feedTitle}</p>}
            <h1 id={headlineId} className="bs-reader-headline">
              {article.title}
            </h1>
            {(article.author || date) && (
              <p className="bs-byline">
                {article.author && <span>By {article.author}</span>}
                {article.author && date && " · "}
                {date}
              </p>
            )}
          </header>

          {/* Curation shows as reasoning, never as a number: no score is
              printed anywhere in the reader. */}
          {article.score_reasoning && (
            <aside className="bs-reader-reasoning" aria-label="Why it is here">
              <p className="bs-reader-reasoning-label">Why it is here</p>
              <p>{article.score_reasoning}</p>
            </aside>
          )}

          {bodyHtml === null ? (
            <p className="bs-status">This story came without its text.</p>
          ) : (
            <div
              className="bs-reader-body"
              dangerouslySetInnerHTML={{ __html: bodyHtml }}
            />
          )}

          <p className="bs-reader-source">
            <a href={article.url} target="_blank" rel="noreferrer">
              Read at the source
            </a>
          </p>
        </div>
      )}
    </article>
  );
}
