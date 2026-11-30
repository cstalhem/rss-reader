"use client";

import Link from "next/link";

import { useArticles } from "@/hooks/useArticles";
import { ALL_ARTICLES_SELECTION, type ArticleListItem } from "@/lib/types";

import { formatServerDate } from "../../dates";
import { useReading } from "../../use-reading";
import { ModernMasthead } from "./masthead";
import { ModernReader } from "./reader";

const EDITION_DATE = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
});

const STORY_DATE = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

/** How many stories follow the lead at the second scale, before the ruled rows. */
const SECOND_COUNT = 2;

/**
 * The scale a story is set at. The page steps down through three of them, so
 * the order of the stories reads from their size.
 */
type Tier = "lead" | "second" | "row";

function Story({
  article,
  rank,
  tier,
  href,
  open,
}: {
  article: ArticleListItem;
  /** The story's place in the order, from 1. */
  rank: number;
  tier: Tier;
  /** The URL that opens the story in the reader. */
  href: string;
  /** Whether the reader is showing this story. */
  open: boolean;
}) {
  const date = formatServerDate(article.published_at, STORY_DATE);
  return (
    <article className={`me-story me-${tier}`}>
      {/* Curation shows as order: the numeral is the story's place in it, not
          a score. The headline's link already names the story. */}
      <span className="me-ordinal" aria-hidden="true">
        {String(rank).padStart(2, "0")}
      </span>
      <div className="me-story-text">
        <h2 className="me-headline">
          <Link
            href={href}
            prefetch={false}
            aria-current={open ? "true" : undefined}
          >
            {article.title}
          </Link>
        </h2>
        {article.summary_preview && (
          <p className="me-deck">{article.summary_preview}</p>
        )}
        {/* Reasoning, never a number: the lead says why it leads. */}
        {tier === "lead" && article.score_reasoning && (
          <p className="me-why">
            <span className="me-label">Why it leads</span>
            {article.score_reasoning}
          </p>
        )}
        <p className="me-meta">
          <span className="me-source">{article.feed_title}</span>
          {article.author && <span>{article.author}</span>}
          {date && <span>{date}</span>}
        </p>
      </div>
    </article>
  );
}

// No Suspense boundary of its own: `EditorialMock` wraps every view in one,
// which is what reading the URL's query needs in a production build.
export function ModernList() {
  const { articles, isPending, isError } = useArticles(
    ALL_ARTICLES_SELECTION,
    "unread",
  );
  const { openArticleId, articleHref, isReading, isSpread, showList } =
    useReading();
  const lead = articles[0];
  const seconds = articles.slice(1, 1 + SECOND_COUNT);
  const rows = articles.slice(1 + SECOND_COUNT);

  function story(article: ArticleListItem, tier: Tier) {
    return (
      <Story
        key={article.id}
        article={article}
        rank={articles.indexOf(article) + 1}
        tier={tier}
        href={articleHref(article.id)}
        open={article.id === openArticleId}
      />
    );
  }

  let pageClass = "me-page";
  if (isReading)
    pageClass += isSpread ? " me-reading me-spread" : " me-reading";

  return (
    <div className={pageClass}>
      <ModernMasthead>
        {/* Rendered on the server and again in the browser, whose clock and
            time zone can give another day. */}
        <time suppressHydrationWarning>{EDITION_DATE.format(new Date())}</time>
      </ModernMasthead>

      <main className="me-body">
        {showList && (
          <section className="me-index" aria-label="The index">
            {isPending && <p className="me-status">Loading the index…</p>}
            {isError && (
              <p className="me-status">The index could not be loaded.</p>
            )}
            {!isPending && !isError && !lead && (
              <p className="me-status">Nothing unread.</p>
            )}
            {lead && story(lead, "lead")}
            {seconds.length > 0 && (
              <div className="me-seconds">
                {seconds.map((article) => story(article, "second"))}
              </div>
            )}
            {rows.length > 0 && (
              <div className="me-rest">
                <p className="me-label me-rest-label">The rest, in order</p>
                <div className="me-rows">
                  {rows.map((article) => story(article, "row"))}
                </div>
              </div>
            )}
          </section>
        )}
        {openArticleId !== null && (
          <ModernReader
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
