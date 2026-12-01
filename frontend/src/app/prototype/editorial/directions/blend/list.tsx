"use client";

import Link from "next/link";
import { useState } from "react";

import { useArticles } from "@/hooks/useArticles";
import { ALL_ARTICLES_SELECTION, type ArticleListItem } from "@/lib/types";

import { formatServerDate } from "../../dates";
import { useReading } from "../../use-reading";
import { useIsSpread } from "../../use-spread";
import { BlendMasthead } from "./masthead";
import { BlendReader, categoryLabel, matchBand } from "./reader";

const FOLIO_DATE = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
  year: "numeric",
});

const ENTRY_DATE = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

/** How many unread articles the lead group holds. */
const LEAD_COUNT = 3;

function Entry({
  article,
  lead,
  href,
  open,
  read,
  onOpen,
}: {
  article: ArticleListItem;
  /** Set in the lead group, not as a row. */
  lead: boolean;
  /** The URL that opens the article in the reader. */
  href: string;
  /** Whether the reader is showing this article. */
  open: boolean;
  /** Whether the article has been opened since the page loaded. */
  read: boolean;
  onOpen: () => void;
}) {
  const date = formatServerDate(article.published_at, ENTRY_DATE);
  const band = matchBand(article.composite_score);
  const categories = categoryLabel(article.categories);
  // The reasoning says more about why to read it than the feed's excerpt,
  // which for an aggregator is often just a link.
  const why = article.score_reasoning || article.summary_preview;
  return (
    <article
      className={lead ? "bl-entry bl-lead" : "bl-entry bl-row"}
      data-read={read ? "true" : undefined}
    >
      <p className="bl-meta">
        <span className="bl-source">{article.feed_title}</span>
        {!lead && date && <span className="bl-date">{date}</span>}
        {band && <span className="bl-band">{band}</span>}
        {read && <span>Read</span>}
      </p>
      <div className="bl-entry-text">
        <h2 className="bl-title">
          <Link
            href={href}
            prefetch={false}
            aria-current={open ? "true" : undefined}
            onClick={onOpen}
          >
            {article.title}
          </Link>
        </h2>
        {why && <p className="bl-why">{why}</p>}
        {categories && <p className="bl-categories">{categories}</p>}
      </div>
    </article>
  );
}

// No Suspense boundary of its own: `EditorialMock` wraps every view in one,
// which is what reading the URL's query needs in a production build.
export function BlendList() {
  const { articles, isPending, isError } = useArticles(
    ALL_ARTICLES_SELECTION,
    "unread",
  );
  const { openArticleId, articleHref, isReading, isSpread, showList } =
    useReading();
  const isWide = useIsSpread();
  // The articles opened since the page loaded. It lives in the page's memory
  // only, so a reload forgets it and the backend never hears of it (#173 D3).
  const [openedIds, setOpenedIds] = useState<ReadonlySet<number>>(new Set());

  // The lead group is the first unread articles, so an opened one leaves it
  // and the next unread one moves up. Beside the reader the list is plain.
  const leads =
    isWide && !isReading
      ? articles.filter(({ id }) => !openedIds.has(id)).slice(0, LEAD_COUNT)
      : [];
  const rows = articles.filter((article) => !leads.includes(article));

  function entry(article: ArticleListItem, lead: boolean) {
    return (
      <Entry
        key={article.id}
        article={article}
        lead={lead}
        href={articleHref(article.id)}
        open={article.id === openArticleId}
        read={openedIds.has(article.id)}
        onOpen={() => setOpenedIds((ids) => new Set(ids).add(article.id))}
      />
    );
  }

  let pageClass = "bl-page";
  if (isWide) pageClass += " bl-wide";
  if (isReading)
    pageClass += isSpread ? " bl-reading bl-spread" : " bl-reading";

  return (
    <div className={pageClass}>
      {isReading ? (
        <BlendMasthead closeHref={articleHref(null)} />
      ) : (
        <BlendMasthead>
          {/* Rendered on the server and again in the browser, whose clock and
              time zone can give another day. */}
          <time suppressHydrationWarning>{FOLIO_DATE.format(new Date())}</time>
          <span>All articles · Unread</span>
        </BlendMasthead>
      )}

      <main className="bl-body">
        {showList && (
          <section className="bl-contents" aria-label="Contents">
            {isPending && <p className="bl-status">Gathering the issue…</p>}
            {isError && (
              <p className="bl-status">The issue could not be loaded.</p>
            )}
            {!isPending && !isError && articles.length === 0 && (
              <p className="bl-status">Nothing unread.</p>
            )}
            {leads.length > 0 && (
              <div className="bl-leads" role="group" aria-label="Lead articles">
                {leads.map((article) => entry(article, true))}
              </div>
            )}
            {rows.map((article) => entry(article, false))}
          </section>
        )}
        {openArticleId !== null && (
          <BlendReader
            articleId={openArticleId}
            feedTitle={
              articles.find(({ id }) => id === openArticleId)?.feed_title
            }
          />
        )}
      </main>
    </div>
  );
}
