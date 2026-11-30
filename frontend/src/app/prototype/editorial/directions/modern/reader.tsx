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
 * The Modern editorial reader. It only reads: opening an article here marks
 * nothing as read and rates nothing (#152 D8).
 *
 * The headline runs the full width of the reader. Under it the page is uneven:
 * a narrow rail holds the source, the date, the author and the reasoning, and
 * the text sits to its right. The rail folds above the text when the reader
 * itself is narrow.
 */
export function ModernReader({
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
      className="me-reader"
      aria-labelledby={article ? titleId : undefined}
    >
      <p className="me-reader-back">
        <Link href={closeHref} prefetch={false}>
          ← Back to the index
        </Link>
      </p>

      {isPending && <p className="me-status">Loading the story…</p>}
      {isError && <p className="me-status">The story could not be loaded.</p>}

      {article && (
        <>
          <h1 id={titleId} className="me-reader-title">
            {article.title}
          </h1>

          <div className="me-reader-grid">
            <div className="me-rail">
              <p className="me-meta">
                {feedTitle && <span className="me-source">{feedTitle}</span>}
                {article.author && <span>{article.author}</span>}
                {date && <span>{date}</span>}
              </p>

              {/* Curation shows as reasoning, never as a number: no score is
                  printed anywhere in the reader. */}
              {article.score_reasoning && (
                <aside className="me-reader-why" aria-label="Why it is here">
                  <p className="me-label">Why it is here</p>
                  <p>{article.score_reasoning}</p>
                </aside>
              )}
            </div>

            <div className="me-reader-main">
              {bodyHtml === null ? (
                <p className="me-status">This story came without its text.</p>
              ) : (
                <div
                  className="me-reader-body"
                  dangerouslySetInnerHTML={{ __html: bodyHtml }}
                />
              )}

              <p className="me-reader-source">
                <a href={article.url} target="_blank" rel="noreferrer">
                  Read at the source →
                </a>
              </p>
            </div>
          </div>
        </>
      )}
    </article>
  );
}
