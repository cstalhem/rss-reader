"use client";

import Link from "next/link";

import { useArticles } from "@/hooks/useArticles";
import { ALL_ARTICLES_SELECTION, type ArticleListItem } from "@/lib/types";

import { formatServerDate } from "../../dates";
import { useReading } from "../../use-reading";
import { ReviewReader } from "./reader";
import { ReviewRunningHead } from "./running-head";

const FOLIO_DATE = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

const PIECE_DATE = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "long",
});

function Piece({
  article,
  href,
  open,
  annotated,
}: {
  article: ArticleListItem;
  /** The URL that opens the piece in the reader. */
  href: string;
  /** Whether the reader is showing this piece. */
  open: boolean;
  /** Whether the piece carries its margin note. Beside the reader it does not. */
  annotated: boolean;
}) {
  const date = formatServerDate(article.published_at, PIECE_DATE);
  return (
    <article className="rv-piece">
      <div className="rv-piece-text">
        <p className="rv-source">
          {article.feed_title}
          {date && <span className="rv-date"> · {date}</span>}
        </p>
        <h2 className="rv-title">
          <Link
            href={href}
            prefetch={false}
            aria-current={open ? "true" : undefined}
          >
            {article.title}
          </Link>
        </h2>
        {article.author && <p className="rv-author">{article.author}</p>}
        {article.summary_preview && (
          <p className="rv-excerpt">{article.summary_preview}</p>
        )}
      </div>
      {/* Curation shows as order and reasoning, never as a number. Here every
          piece is annotated: the reasoning stands in the margin beside it. */}
      {annotated && article.score_reasoning && (
        <p className="rv-note" role="note">
          {article.score_reasoning}
        </p>
      )}
    </article>
  );
}

// No Suspense boundary of its own: `EditorialMock` wraps every view in one,
// which is what reading the URL's query needs in a production build.
export function ReviewList() {
  const { articles, isPending, isError } = useArticles(
    ALL_ARTICLES_SELECTION,
    "unread",
  );
  const { openArticleId, articleHref, isReading, isSpread, showList } =
    useReading();

  let pageClass = "rv-page";
  if (isReading)
    pageClass += isSpread ? " rv-reading rv-spread" : " rv-reading";

  return (
    <div className={pageClass}>
      <ReviewRunningHead>
        {/* Rendered on the server and again in the browser, whose clock and
            time zone can give another day. */}
        <time suppressHydrationWarning>{FOLIO_DATE.format(new Date())}</time>
      </ReviewRunningHead>

      <main className="rv-body">
        {showList && (
          <section className="rv-contents" aria-label="Contents">
            {isPending && <p className="rv-status">Reading the post…</p>}
            {isError && (
              <p className="rv-status">The contents could not be loaded.</p>
            )}
            {!isPending && !isError && articles.length === 0 && (
              <p className="rv-status">Nothing unread.</p>
            )}
            {articles.map((article) => (
              <Piece
                key={article.id}
                article={article}
                href={articleHref(article.id)}
                open={article.id === openArticleId}
                annotated={!isSpread}
              />
            ))}
          </section>
        )}
        {openArticleId !== null && (
          <ReviewReader
            articleId={openArticleId}
            feedTitle={
              articles.find(({ id }) => id === openArticleId)?.feed_title
            }
            closeHref={articleHref(null)}
          />
        )}
      </main>
    </div>
  );
}
