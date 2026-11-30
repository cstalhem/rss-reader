"use client";

import Link from "next/link";

import { useArticles } from "@/hooks/useArticles";
import { ALL_ARTICLES_SELECTION, type ArticleListItem } from "@/lib/types";

import { formatServerDate } from "../../dates";
import { useReading } from "../../use-reading";
import { BookReader } from "./reader";

const EDITION_DATE = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
});

const CHAPTER_DATE = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
});

function Chapter({
  article,
  href,
  open,
}: {
  article: ArticleListItem;
  /** The URL that opens the piece in the reader. */
  href: string;
  /** Whether the reader is showing this piece. */
  open: boolean;
}) {
  const date = formatServerDate(article.published_at, CHAPTER_DATE);
  return (
    // The stylesheet numbers the chapters. Curation shows as that order,
    // never as a score, and every chapter is set alike: none is a feature.
    <li className="bk-chapter">
      <h2 className="bk-title">
        <Link
          href={href}
          prefetch={false}
          aria-current={open ? "true" : undefined}
        >
          {article.title}
        </Link>
      </h2>
      <p className="bk-byline">
        <span>{article.feed_title}</span>
        {article.author && <span className="bk-author">{article.author}</span>}
        {date && <span className="bk-date">{date}</span>}
      </p>
    </li>
  );
}

// No Suspense boundary of its own: `EditorialMock` wraps every view in one,
// which is what reading the URL's query needs in a production build.
export function BookList() {
  const { articles, isPending, isError } = useArticles(
    ALL_ARTICLES_SELECTION,
    "unread",
  );
  const { openArticleId, articleHref, isReading, isSpread, showList } =
    useReading();

  let pageClass = "bk-page";
  if (isReading)
    pageClass += isSpread ? " bk-reading bk-spread" : " bk-reading";

  return (
    <main className={pageClass}>
      {showList && (
        // The contents page. Beside an open chapter it is the left-hand page
        // of the spread.
        <section className="bk-leaf bk-contents" aria-label="Contents">
          <header className="bk-half-title">
            <h1 className="bk-book-title">The Daily Reader</h1>
            <p className="bk-edition">
              {/* Rendered on the server and again in the browser, whose clock
                  and time zone can give another day. */}
              <time suppressHydrationWarning>
                {EDITION_DATE.format(new Date())}
              </time>
            </p>
          </header>

          {isPending && <p className="bk-status">Setting the pages…</p>}
          {isError && (
            <p className="bk-status">The contents could not be loaded.</p>
          )}
          {!isPending && !isError && articles.length === 0 && (
            <p className="bk-status">Nothing unread. The book is closed.</p>
          )}
          {articles.length > 0 && (
            <ol className="bk-chapters">
              {articles.map((article) => (
                <Chapter
                  key={article.id}
                  article={article}
                  href={articleHref(article.id)}
                  open={article.id === openArticleId}
                />
              ))}
            </ol>
          )}
        </section>
      )}
      {openArticleId !== null && (
        <BookReader
          articleId={openArticleId}
          feedTitle={
            articles.find(({ id }) => id === openArticleId)?.feed_title
          }
          closeHref={articleHref(null)}
        />
      )}
    </main>
  );
}
