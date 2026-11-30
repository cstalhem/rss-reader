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
 * The Financial daily reader. It only reads: opening an article here marks
 * nothing as read and rates nothing (#152 D8).
 */
export function FinancialReader({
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
      className="fd-reader"
      aria-labelledby={article ? titleId : undefined}
    >
      <p className="fd-reader-back">
        <Link href={closeHref} prefetch={false}>
          ← Front page
        </Link>
      </p>

      {isPending && <p className="fd-status">Fetching the story…</p>}
      {isError && <p className="fd-status">The story could not be loaded.</p>}

      {article && (
        <div className="fd-reader-column">
          <header className="fd-reader-head">
            {feedTitle && <p className="fd-section-name">{feedTitle}</p>}
            <h1 id={titleId} className="fd-reader-title">
              {article.title}
            </h1>
          </header>

          {/* The story's particulars, set as a ruled register. Curation shows
              as reasoning, never as a number: no score is printed anywhere in
              the reader, and the reasoning is one more line of the register. */}
          <dl className="fd-facts">
            {article.author && (
              <div className="fd-fact">
                <dt>By</dt>
                <dd>{article.author}</dd>
              </div>
            )}
            {date && (
              <div className="fd-fact">
                <dt>Published</dt>
                <dd>{date}</dd>
              </div>
            )}
            {article.score_reasoning && (
              <div className="fd-fact fd-fact-why">
                <dt>Why it is here</dt>
                <dd>{article.score_reasoning}</dd>
              </div>
            )}
          </dl>

          {bodyHtml === null ? (
            <p className="fd-status">This story came without its text.</p>
          ) : (
            <div
              className="fd-reader-body"
              dangerouslySetInnerHTML={{ __html: bodyHtml }}
            />
          )}

          <p className="fd-reader-source">
            <a href={article.url} target="_blank" rel="noreferrer">
              Read at the source
            </a>
          </p>
        </div>
      )}
    </article>
  );
}
