"use client";

import Link from "next/link";
import { useId } from "react";

import { useArticle } from "@/hooks/useArticle";

import { formatServerDate } from "../../dates";
import { useArticleBody } from "../../use-article-body";

const PUBLISHED_DATE = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
});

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

  const bodyHtml = useArticleBody(article);
  // "July 1, 2026".
  const date = article
    ? formatServerDate(article.published_at, PUBLISHED_DATE)
    : null;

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
