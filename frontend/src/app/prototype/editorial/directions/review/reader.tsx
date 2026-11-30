"use client";

import Link from "next/link";
import { useId } from "react";

import { useArticle } from "@/hooks/useArticle";

import { formatServerDate } from "../../dates";
import { useArticleBody } from "../../use-article-body";

const PUBLISHED_DATE = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

/**
 * The Review reader. It only reads: opening an article here marks nothing as
 * read and rates nothing (#152 D8).
 */
export function ReviewReader({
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
      className="rv-reader"
      aria-labelledby={article ? titleId : undefined}
    >
      <p className="rv-reader-back">
        <Link href={closeHref} prefetch={false}>
          ← Contents
        </Link>
      </p>

      {isPending && <p className="rv-status">Finding the piece…</p>}
      {isError && <p className="rv-status">The piece could not be loaded.</p>}

      {article && (
        <div className="rv-reader-sheet">
          <header className="rv-reader-head">
            {(feedTitle || date) && (
              <p className="rv-source">
                {feedTitle}
                {feedTitle && date && " · "}
                {date && <span className="rv-date">{date}</span>}
              </p>
            )}
            <h1 id={titleId} className="rv-reader-title">
              {article.title}
            </h1>
            {article.author && <p className="rv-author">{article.author}</p>}
          </header>

          {/* Curation shows as reasoning, never as a number: no score is
              printed anywhere in the reader. The reasoning is a margin note
              beside the opening of the text, where the sheet has a margin. */}
          {article.score_reasoning && (
            <aside
              className="rv-note rv-reader-note"
              role="note"
              aria-label="Why it is here"
            >
              <p className="rv-note-label">Why it is here</p>
              <p>{article.score_reasoning}</p>
            </aside>
          )}

          {bodyHtml === null ? (
            <p className="rv-status rv-reader-body">
              This piece came without its text.
            </p>
          ) : (
            <div
              className="rv-reader-body"
              dangerouslySetInnerHTML={{ __html: bodyHtml }}
            />
          )}

          <p className="rv-reader-source">
            <a href={article.url} target="_blank" rel="noreferrer">
              Read at the source
            </a>
          </p>
        </div>
      )}
    </article>
  );
}
