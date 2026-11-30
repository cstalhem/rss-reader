"use client";

import Link from "next/link";
import { Suspense } from "react";

import { useArticles } from "@/hooks/useArticles";
import { ALL_ARTICLES_SELECTION, type ArticleListItem } from "@/lib/types";
import { parseServerDate } from "@/lib/utils";

import { useOpenArticle } from "../../open-article";
import { useIsSpread } from "../../use-spread";
import { BroadsheetReader } from "./reader";

const FOLIO_DATE = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
  year: "numeric",
});

const DATELINE_DATE = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

/** "Nov 30" for the dateline that opens a story's excerpt. Null for a missing or invalid date. */
function dateline(publishedAt: string | null): string | null {
  if (!publishedAt) return null;
  const published = parseServerDate(publishedAt);
  return Number.isNaN(published.getTime())
    ? null
    : DATELINE_DATE.format(published);
}

function Story({
  article,
  lead,
  href,
  open,
}: {
  article: ArticleListItem;
  lead: boolean;
  /** The URL that opens the story in the reader. */
  href: string;
  /** Whether the reader is showing this story. */
  open: boolean;
}) {
  const date = dateline(article.published_at);
  return (
    <article className={lead ? "bs-story bs-lead" : "bs-story"}>
      <p className="bs-kicker">{article.feed_title}</p>
      <h2 className="bs-headline">
        <Link
          href={href}
          prefetch={false}
          aria-current={open ? "true" : undefined}
        >
          {article.title}
        </Link>
      </h2>
      {article.author && <p className="bs-byline">By {article.author}</p>}
      {(date || article.summary_preview) && (
        <p className="bs-excerpt">
          {date && <span className="bs-dateline">{date} — </span>}
          {article.summary_preview}
        </p>
      )}
      {/* Curation shows as order and reasoning, never as a number: the lead
          story says why it leads. */}
      {lead && article.score_reasoning && (
        <p className="bs-reasoning">{article.score_reasoning}</p>
      )}
    </article>
  );
}

function BroadsheetPage() {
  const { articles, isPending, isError } = useArticles(
    ALL_ARTICLES_SELECTION,
    "unread",
  );
  const { openArticleId, articleHref } = useOpenArticle();
  const isSpread = useIsSpread();
  const [lead, ...rest] = articles;

  const reading = openArticleId !== null;
  // One column in a narrow window: the reader takes the place of the list.
  // A window wide enough for a spread sets the list beside the reader.
  const showList = !reading || isSpread;

  function story(article: ArticleListItem, isLead: boolean) {
    return (
      <Story
        key={article.id}
        article={article}
        lead={isLead}
        href={articleHref(article.id)}
        open={article.id === openArticleId}
      />
    );
  }

  let pageClass = "bs-page";
  if (reading) pageClass += isSpread ? " bs-reading bs-spread" : " bs-reading";

  return (
    <div className={pageClass}>
      <header className="bs-masthead">
        <h1 className="bs-nameplate">The Daily Reader</h1>
        <p className="bs-folio">
          {/* Rendered on the server and again in the browser, whose clock and
              time zone can give another day. */}
          <time suppressHydrationWarning>{FOLIO_DATE.format(new Date())}</time>
          <span>All articles · Unread</span>
        </p>
      </header>

      <main className="bs-body">
        {showList && (
          <section className="bs-list" aria-label="The edition">
            {isPending && <p className="bs-status">Setting the edition…</p>}
            {isError && (
              <p className="bs-status">The edition could not be loaded.</p>
            )}
            {!isPending && !isError && !lead && (
              <p className="bs-status">
                Nothing unread. The presses are quiet.
              </p>
            )}
            {lead && story(lead, true)}
            {rest.length > 0 && (
              <div className="bs-columns">
                {rest.map((article) => story(article, false))}
              </div>
            )}
          </section>
        )}
        {reading && (
          <BroadsheetReader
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

export function BroadsheetList() {
  return (
    // The page reads the open article from the URL's query. A production build
    // fails on a page that does so outside a Suspense boundary.
    <Suspense>
      <BroadsheetPage />
    </Suspense>
  );
}
