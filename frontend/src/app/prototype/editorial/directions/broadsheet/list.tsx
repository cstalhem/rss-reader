"use client";

import { useArticles } from "@/hooks/useArticles";
import { ALL_ARTICLES_SELECTION, type ArticleListItem } from "@/lib/types";
import { parseServerDate } from "@/lib/utils";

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

function Story({ article, lead }: { article: ArticleListItem; lead: boolean }) {
  const date = dateline(article.published_at);
  return (
    <article className={lead ? "bs-story bs-lead" : "bs-story"}>
      <p className="bs-kicker">{article.feed_title}</p>
      <h2 className="bs-headline">{article.title}</h2>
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

export function BroadsheetList() {
  const { articles, isPending, isError } = useArticles(
    ALL_ARTICLES_SELECTION,
    "unread",
  );
  const [lead, ...rest] = articles;

  return (
    <div className="bs-page">
      <header className="bs-masthead">
        <h1 className="bs-nameplate">The Daily Reader</h1>
        <p className="bs-folio">
          {/* Rendered on the server and again in the browser, whose clock and
              time zone can give another day. */}
          <time suppressHydrationWarning>{FOLIO_DATE.format(new Date())}</time>
          <span>All articles · Unread</span>
        </p>
      </header>

      <main>
        {isPending && <p className="bs-status">Setting the edition…</p>}
        {isError && (
          <p className="bs-status">The edition could not be loaded.</p>
        )}
        {!isPending && !isError && !lead && (
          <p className="bs-status">Nothing unread. The presses are quiet.</p>
        )}
        {lead && <Story article={lead} lead />}
        {rest.length > 0 && (
          <div className="bs-columns">
            {rest.map((article) => (
              <Story key={article.id} article={article} lead={false} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
