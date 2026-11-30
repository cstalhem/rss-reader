"use client";

import Link from "next/link";

import { useArticles } from "@/hooks/useArticles";
import { ALL_ARTICLES_SELECTION, type ArticleListItem } from "@/lib/types";

import { formatServerDate } from "../../dates";
import { useReading } from "../../use-reading";
import { MagazineMasthead } from "./masthead";
import { MagazineReader } from "./reader";

const ISSUE_DATE = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
});

const ENTRY_DATE = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
});

function Entry({
  article,
  feature,
  href,
  open,
}: {
  article: ArticleListItem;
  /** The first piece of the issue, set as its feature. */
  feature: boolean;
  /** The URL that opens the piece in the reader. */
  href: string;
  /** Whether the reader is showing this piece. */
  open: boolean;
}) {
  const date = formatServerDate(article.published_at, ENTRY_DATE);
  return (
    <article className={feature ? "mg-entry mg-feature" : "mg-entry"}>
      {/* Beside the text, in the margin, once the window has room for one. */}
      <p className="mg-meta">
        <span className="mg-source">{article.feed_title}</span>
        {date && <span className="mg-date">{date}</span>}
      </p>
      <div className="mg-entry-text">
        <h2 className="mg-title">
          <Link
            href={href}
            prefetch={false}
            aria-current={open ? "true" : undefined}
          >
            {article.title}
          </Link>
        </h2>
        {article.author && <p className="mg-author">by {article.author}</p>}
        {article.summary_preview && (
          <p className="mg-standfirst">{article.summary_preview}</p>
        )}
        {/* Curation shows as order and reasoning, never as a number: the
            feature says why it comes first. */}
        {feature && article.score_reasoning && (
          <p className="mg-why">
            <span className="mg-why-label">Why it comes first</span>{" "}
            {article.score_reasoning}
          </p>
        )}
      </div>
    </article>
  );
}

// No Suspense boundary of its own: `EditorialMock` wraps every view in one,
// which is what reading the URL's query needs in a production build.
export function MagazineList() {
  const { articles, isPending, isError } = useArticles(
    ALL_ARTICLES_SELECTION,
    "unread",
  );
  const { openArticleId, articleHref, isReading, isSpread, showList } =
    useReading();
  const [feature, ...rest] = articles;

  function entry(article: ArticleListItem, isFeature: boolean) {
    return (
      <Entry
        key={article.id}
        article={article}
        feature={isFeature}
        href={articleHref(article.id)}
        open={article.id === openArticleId}
      />
    );
  }

  let pageClass = "mg-page";
  if (isReading)
    pageClass += isSpread ? " mg-reading mg-spread" : " mg-reading";

  return (
    <div className={pageClass}>
      <MagazineMasthead>
        {/* Rendered on the server and again in the browser, whose clock and
            time zone can give another day. */}
        <time suppressHydrationWarning>{ISSUE_DATE.format(new Date())}</time>
      </MagazineMasthead>

      <main className="mg-body">
        {showList && (
          <section className="mg-contents" aria-label="Contents">
            {isPending && <p className="mg-status">Gathering the issue…</p>}
            {isError && (
              <p className="mg-status">The issue could not be loaded.</p>
            )}
            {!isPending && !isError && !feature && (
              <p className="mg-status">Nothing unread. The issue is closed.</p>
            )}
            {feature && entry(feature, true)}
            {rest.length > 0 && (
              <>
                <p className="mg-section">Also in this issue</p>
                {rest.map((article) => entry(article, false))}
              </>
            )}
          </section>
        )}
        {openArticleId !== null && (
          <MagazineReader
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
