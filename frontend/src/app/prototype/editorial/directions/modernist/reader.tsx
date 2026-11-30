"use client";

import Link from "next/link";
import { useId } from "react";

import { useArticle } from "@/hooks/useArticle";

import { formatServerDate } from "../../dates";
import { useArticleBody } from "../../use-article-body";

const PUBLISHED_DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

/**
 * The Modernist reader. It only reads: opening an article here marks nothing
 * as read and rates nothing (#152 D8).
 */
export function ModernistReader({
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
      className="mo-reader"
      aria-labelledby={article ? titleId : undefined}
    >
      <p className="mo-reader-back">
        <Link href={closeHref} prefetch={false}>
          ← Index
        </Link>
      </p>

      {isPending && <p className="mo-status">Loading the article.</p>}
      {isError && <p className="mo-status">The article could not be loaded.</p>}

      {article && (
        <>
          <div className="mo-grid">
            <h1 id={titleId} className="mo-reader-title">
              {article.title}
            </h1>
          </div>

          {/* The article's facts, set as a ruled table: a label on the first
              column line, its value on the second. Curation shows as
              reasoning, never as a number, so the reasoning is one of the
              facts and no score is printed anywhere in the reader. */}
          <dl className="mo-facts-table">
            {feedTitle && (
              <div className="mo-fact mo-grid">
                <dt>Source</dt>
                <dd>{feedTitle}</dd>
              </div>
            )}
            {article.author && (
              <div className="mo-fact mo-grid">
                <dt>Author</dt>
                <dd>{article.author}</dd>
              </div>
            )}
            {date && (
              <div className="mo-fact mo-grid">
                <dt>Published</dt>
                <dd>{date}</dd>
              </div>
            )}
            {article.score_reasoning && (
              <div className="mo-fact mo-fact-why mo-grid">
                <dt>Why it is here</dt>
                <dd>{article.score_reasoning}</dd>
              </div>
            )}
          </dl>

          <div className="mo-grid">
            {bodyHtml === null ? (
              <p className="mo-status mo-reader-column">
                This article came without its text.
              </p>
            ) : (
              <div
                className="mo-reader-body mo-reader-column"
                dangerouslySetInnerHTML={{ __html: bodyHtml }}
              />
            )}
            <p className="mo-reader-source mo-reader-column">
              <a href={article.url} target="_blank" rel="noreferrer">
                Read at the source ↗
              </a>
            </p>
          </div>
        </>
      )}
    </article>
  );
}
