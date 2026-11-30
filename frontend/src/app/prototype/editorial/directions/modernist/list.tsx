"use client";

import Link from "next/link";

import { useArticles } from "@/hooks/useArticles";
import { ALL_ARTICLES_SELECTION, type ArticleListItem } from "@/lib/types";

import { formatServerDate } from "../../dates";
import { useReading } from "../../use-reading";
import { ModernistMasthead } from "./masthead";
import { ModernistReader } from "./reader";

const HEAD_DATE = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

const ROW_DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
});

function Row({
  article,
  first,
  href,
  open,
}: {
  article: ArticleListItem;
  /** The first row of the index, which says why it is first. */
  first: boolean;
  /** The URL that opens the article in the reader. */
  href: string;
  /** Whether the reader is showing this article. */
  open: boolean;
}) {
  const date = formatServerDate(article.published_at, ROW_DATE);
  return (
    // The row's position number is drawn by a CSS counter: it shows the
    // order and is no score.
    <li className="mo-row mo-grid">
      <p className="mo-meta">
        <span className="mo-source">{article.feed_title}</span>
        {date && <span className="mo-date">{date}</span>}
      </p>
      <div className="mo-row-text">
        <h3 className="mo-title">
          <Link
            href={href}
            prefetch={false}
            aria-current={open ? "true" : undefined}
          >
            {article.title}
          </Link>
        </h3>
        {article.author && <p className="mo-author">{article.author}</p>}
        {article.summary_preview && (
          <p className="mo-standfirst">{article.summary_preview}</p>
        )}
        {/* Curation shows as order and reasoning, never as a score: the
            first row says why it is first. */}
        {first && article.score_reasoning && (
          <p className="mo-why">
            <span className="mo-why-label">Why it is first</span>
            {article.score_reasoning}
          </p>
        )}
      </div>
    </li>
  );
}

// No Suspense boundary of its own: `EditorialMock` wraps every view in one,
// which is what reading the URL's query needs in a production build.
export function ModernistList() {
  const { articles, isPending, isError } = useArticles(
    ALL_ARTICLES_SELECTION,
    "unread",
  );
  const { openArticleId, articleHref, isReading, isSpread, showList } =
    useReading();

  let pageClass = "mo-page";
  if (isReading)
    pageClass += isSpread ? " mo-reading mo-spread" : " mo-reading";

  return (
    <div className={pageClass}>
      <ModernistMasthead>
        {/* Rendered on the server and again in the browser, whose clock and
            time zone can give another day. */}
        <time suppressHydrationWarning>{HEAD_DATE.format(new Date())}</time>
      </ModernistMasthead>

      <main className="mo-body">
        {showList && (
          <section className="mo-index" aria-label="Index">
            <div className="mo-grid">
              <h2 className="mo-page-title">Unread</h2>
            </div>
            {isPending && <p className="mo-status">Loading the index.</p>}
            {isError && (
              <p className="mo-status">The index could not be loaded.</p>
            )}
            {!isPending && !isError && articles.length === 0 && (
              <p className="mo-status">Nothing unread.</p>
            )}
            {articles.length > 0 && (
              <ol className="mo-rows">
                {articles.map((article, position) => (
                  <Row
                    key={article.id}
                    article={article}
                    first={position === 0}
                    href={articleHref(article.id)}
                    open={article.id === openArticleId}
                  />
                ))}
              </ol>
            )}
          </section>
        )}
        {openArticleId !== null && (
          <ModernistReader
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
