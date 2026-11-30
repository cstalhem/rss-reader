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
 * The Magazine reader. It only reads: opening an article here marks nothing
 * as read and rates nothing (#152 D8).
 */
export function MagazineReader({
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
  const titleId = useId();
  const bodyHtml = useArticleBody(article);
  const date = article
    ? formatServerDate(article.published_at, PUBLISHED_DATE)
    : null;

  return (
    <article
      className="mg-reader"
      aria-labelledby={article ? titleId : undefined}
    >
      <p className="mg-reader-back">
        <Link href={closeHref} prefetch={false}>
          ← Contents
        </Link>
      </p>

      {isPending && <p className="mg-status">Turning to the piece…</p>}
      {isError && <p className="mg-status">The piece could not be loaded.</p>}

      {article && (
        <div className="mg-reader-column">
          <header className="mg-reader-head">
            {(feedTitle || date) && (
              <p className="mg-meta">
                {feedTitle && <span className="mg-source">{feedTitle}</span>}
                {date && <span className="mg-date">{date}</span>}
              </p>
            )}
            <h1 id={titleId} className="mg-reader-title">
              {article.title}
            </h1>
            {article.author && <p className="mg-author">by {article.author}</p>}
          </header>

          {/* Curation shows as reasoning, never as a number: no score is
              printed anywhere in the reader. Here the reasoning stands where
              a magazine sets its standfirst. */}
          {article.score_reasoning && (
            <aside className="mg-reader-why" aria-label="Why it is here">
              <p className="mg-why-label">Why it is here</p>
              <p>{article.score_reasoning}</p>
            </aside>
          )}

          {bodyHtml === null ? (
            <p className="mg-status">This piece came without its text.</p>
          ) : (
            <div
              className="mg-reader-body"
              dangerouslySetInnerHTML={{ __html: bodyHtml }}
            />
          )}

          <p className="mg-reader-source">
            <a href={article.url} target="_blank" rel="noreferrer">
              Read at the source
            </a>
          </p>
        </div>
      )}
    </article>
  );
}
