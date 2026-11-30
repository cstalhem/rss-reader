"use client";

import Link from "next/link";

import { useArticles } from "@/hooks/useArticles";
import { ALL_ARTICLES_SELECTION, type ArticleListItem } from "@/lib/types";

import { formatServerDate } from "../../dates";
import { useReading } from "../../use-reading";
import { FinancialMasthead } from "./masthead";
import { FinancialReader } from "./reader";
import { intoSections } from "./sections";

const EDITION_DATE = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
  year: "numeric",
});

const STORY_DATE = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

function Story({
  article,
  lead,
  href,
  open,
}: {
  article: ArticleListItem;
  /** The first story of the edition, set as its lead. */
  lead: boolean;
  /** The URL that opens the story in the reader. */
  href: string;
  /** Whether the reader is showing this story. */
  open: boolean;
}) {
  const date = formatServerDate(article.published_at, STORY_DATE);
  // A section's stories sit under its own heading, so they are one level down.
  const Heading = lead ? "h2" : "h3";
  return (
    <article className={lead ? "fd-story fd-lead" : "fd-story"}>
      <Heading className="fd-headline">
        <Link
          href={href}
          prefetch={false}
          aria-current={open ? "true" : undefined}
        >
          {article.title}
        </Link>
      </Heading>
      {article.summary_preview && (
        <p className="fd-summary">{article.summary_preview}</p>
      )}
      {/* Curation shows as order and reasoning, never as a number: the lead
          says why it leads. */}
      {lead && article.score_reasoning && (
        <p className="fd-why">
          <span className="fd-why-label">Why it leads</span>
          {article.score_reasoning}
        </p>
      )}
      <p className="fd-story-meta">
        {/* The section names the source for every story but the lead. */}
        {lead && <span>{article.feed_title}</span>}
        {article.author && <span>{article.author}</span>}
        {date && <span>{date}</span>}
      </p>
    </article>
  );
}

// No Suspense boundary of its own: `EditorialMock` wraps every view in one,
// which is what reading the URL's query needs in a production build.
export function FinancialList() {
  const { articles, isPending, isError } = useArticles(
    ALL_ARTICLES_SELECTION,
    "unread",
  );
  const { openArticleId, articleHref, isReading, isSpread, showList } =
    useReading();
  const [lead, ...rest] = articles;
  const sections = intoSections(rest, ({ feed_title }) => feed_title);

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

  let pageClass = "fd-page";
  if (isReading)
    pageClass += isSpread ? " fd-reading fd-spread" : " fd-reading";

  return (
    <div className={pageClass}>
      <FinancialMasthead
        edition={
          // Rendered on the server and again in the browser, whose clock and
          // time zone can give another day.
          <time suppressHydrationWarning>
            {EDITION_DATE.format(new Date())}
          </time>
        }
      >
        {showList && sections.length > 0 && (
          <nav className="fd-index" aria-label="Sections">
            {sections.map(({ name, items }, index) => (
              <a key={name} href={`#fd-section-${index}`}>
                {name} <span className="fd-count">{items.length}</span>
              </a>
            ))}
          </nav>
        )}
      </FinancialMasthead>

      <main className="fd-body">
        {showList && (
          <div className="fd-edition-body">
            {isPending && <p className="fd-status">Compiling the edition…</p>}
            {isError && (
              <p className="fd-status">The edition could not be loaded.</p>
            )}
            {!isPending && !isError && !lead && (
              <p className="fd-status">
                Nothing unread. The edition is closed.
              </p>
            )}
            {lead && (
              <section className="fd-section" aria-label="The lead">
                <p className="fd-section-head">
                  <span className="fd-section-name">The lead</span>
                </p>
                <div className="fd-stories">{story(lead, true)}</div>
              </section>
            )}
            {sections.map(({ name, items }, index) => (
              <section
                key={name}
                id={`fd-section-${index}`}
                className="fd-section"
                aria-label={name}
              >
                <div className="fd-section-head">
                  <h2 className="fd-section-name">{name}</h2>
                  <p className="fd-section-count">
                    {items.length} {items.length === 1 ? "story" : "stories"}
                  </p>
                </div>
                <div className="fd-stories">
                  {items.map((article) => story(article, false))}
                </div>
              </section>
            ))}
          </div>
        )}
        {openArticleId !== null && (
          <FinancialReader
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
