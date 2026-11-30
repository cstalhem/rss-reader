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
 * The Book reader: one chapter on one page. It only reads: opening an article
 * here marks nothing as read and rates nothing (#152 D8).
 */
export function BookReader({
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
      className="bk-leaf bk-reader"
      aria-labelledby={article ? titleId : undefined}
    >
      {/* The running head: the way back, and the source the chapter is from. */}
      <p className="bk-running-head">
        <Link href={closeHref} prefetch={false}>
          Contents
        </Link>
        {feedTitle && <span className="bk-running-source">{feedTitle}</span>}
      </p>

      {isPending && <p className="bk-status">Turning the page…</p>}
      {isError && <p className="bk-status">The chapter could not be loaded.</p>}

      {article && (
        <>
          <header className="bk-opening">
            <h1 id={titleId} className="bk-chapter-title">
              {article.title}
            </h1>
            {(article.author || date) && (
              <p className="bk-byline">
                {article.author && <span>{article.author}</span>}
                {date && <span className="bk-date">{date}</span>}
              </p>
            )}
          </header>

          {/* Curation shows as reasoning, never as a number: no score is
              printed anywhere in the reader. Here the reasoning is set as a
              book sets an epigraph, between the title and the text. */}
          {article.score_reasoning && (
            <aside className="bk-epigraph" aria-label="Why it is here">
              <p className="bk-epigraph-label">Why it is here</p>
              <p>{article.score_reasoning}</p>
            </aside>
          )}

          {bodyHtml === null ? (
            <p className="bk-status">This chapter came without its text.</p>
          ) : (
            <div
              className="bk-text"
              dangerouslySetInnerHTML={{ __html: bodyHtml }}
            />
          )}

          <p className="bk-colophon">
            <a href={article.url} target="_blank" rel="noreferrer">
              Read at the source
            </a>
          </p>
        </>
      )}
    </article>
  );
}
