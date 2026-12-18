"use client";

import DOMPurify from "dompurify";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState, useSyncExternalStore } from "react";

import { ReadDot } from "@/components/article-badges";
import { Button } from "@/components/ui/button";
import { RatingControl } from "@/components/rating-control";
import { useArticle } from "@/hooks/useArticle";
import { useArticles } from "@/hooks/useArticles";
import { useFeedFolders } from "@/hooks/useFeedFolders";
import { useFeeds } from "@/hooks/useFeeds";
import { useMarkRead } from "@/hooks/useMarkRead";
import { selectionFromSearch } from "@/lib/selection";
import type {
  ArticleCategory,
  ArticleListItem,
  FeedSelection,
  ReadFilter,
} from "@/lib/types";
import { parseServerDate } from "@/lib/utils";

import { BlendSectionLine } from "./section-line";

const OPTIONS = {
  name: ["caslon", "newsreader"],
  lead: ["six-below-1024", "full", "clamp", "none"],
  rate: ["reader", "row"],
  spread: ["240", "380", "across", "oneline"],
} as const;
type OptionKey = keyof typeof OPTIONS;

const DATE_LINE = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});
const ROW_DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
});

function matchBand(score: number | null): string | null {
  if (score === null) return null;
  if (score >= 12) return "Strong match";
  if (score >= 6) return "Good match";
  return "Loose match";
}

function rowDate(value: string | null): string | null {
  if (!value) return null;
  const date = parseServerDate(value);
  return Number.isNaN(date.getTime()) ? null : ROW_DATE.format(date);
}

function useIsWide() {
  return useSyncExternalStore(
    (notify) => {
      const query = window.matchMedia("(min-width: 640px)");
      query.addEventListener("change", notify);
      return () => query.removeEventListener("change", notify);
    },
    () => window.matchMedia("(min-width: 640px)").matches,
    () => false,
  );
}

function Categories({ categories }: { categories: ArticleCategory[] | null }) {
  if (!categories || categories.length === 0) return null;
  return (
    <p className="bp-cats type-kicker">
      {categories.map((category, i) => (
        <span key={category.id}>
          {i > 0 && " · "}
          {category.needs_triage && <span className="bp-triage" aria-hidden />}
          {category.display_name}
        </span>
      ))}
    </p>
  );
}

function Row({
  article,
  lead,
  first = false,
  href,
  open,
  showRating,
  onToggleRead,
}: {
  article: ArticleListItem;
  lead: boolean;
  first?: boolean;
  href: string;
  open: boolean;
  showRating: boolean;
  onToggleRead: () => void;
}) {
  const band = matchBand(article.composite_score);
  const date = rowDate(article.published_at);
  const why = article.score_reasoning || article.summary_preview;
  return (
    <article
      className={lead ? "bp-entry bp-lead" : "bp-entry bp-row"}
      data-read={article.is_read ? "true" : undefined}
    >
      <p className="bp-meta type-kicker">
        <button
          type="button"
          className="bp-dot"
          aria-label={article.is_read ? "Mark as unread" : "Mark as read"}
          onClick={onToggleRead}
        >
          <ReadDot read={article.is_read} />
        </button>
        <span className="bp-source">{article.feed_title}</span>
        {date && <span className="bp-date">{date}</span>}
        {band && <span className="bp-band">{band}</span>}
      </p>
      <div className="bp-entry-text">
        <h2
          className={
            lead
              ? first
                ? "bp-title type-heading"
                : "bp-title type-title"
              : "bp-title type-title"
          }
        >
          <Link
            href={href}
            prefetch={false}
            aria-current={open ? "true" : undefined}
          >
            {article.title}
          </Link>
        </h2>
        {why && <p className="bp-why type-excerpt">{why}</p>}
        <div className="bp-foot">
          <Categories categories={article.categories} />
          {showRating && (
            <RatingControl
              articleId={article.id}
              rating={article.rating}
              className="bp-rating"
            />
          )}
        </div>
      </div>
    </article>
  );
}

function Reader({
  articleId,
  listItem,
  contentsHref,
}: {
  articleId: number;
  contentsHref: string;
  listItem: ArticleListItem | undefined;
}) {
  const { data: article, isPending, isError } = useArticle(articleId);
  const raw = article ? (article.content ?? article.summary) : null;
  const html = useMemo(
    () => (raw != null ? DOMPurify.sanitize(raw) : null),
    [raw],
  );
  const band = article ? matchBand(article.composite_score) : null;
  return (
    <article
      key={articleId}
      className="bp-reader animate-in fade-in duration-settle ease-standard"
    >
      {isPending && <p className="bp-status type-excerpt">Loading…</p>}
      {isError && (
        <p className="bp-status type-excerpt">Couldn&apos;t load this.</p>
      )}
      {article && (
        <div className="bp-reader-col">
          <p className="bp-meta type-kicker">
            {listItem && (
              <span className="bp-source">{listItem.feed_title}</span>
            )}
            {rowDate(article.published_at) && (
              <span>{rowDate(article.published_at)}</span>
            )}
            {band && <span className="bp-band">{band}</span>}
          </p>
          <h1 className="bp-reader-title type-headline">{article.title}</h1>
          <div className="bp-byline">
            {article.author && (
              <span className="type-excerpt">by {article.author}</span>
            )}
            <RatingControl
              articleId={article.id}
              rating={article.rating}
              className="bp-rating"
            />
          </div>
          {article.score_reasoning && (
            <aside className="bp-reader-why">
              <p className="type-kicker">Why it is here</p>
              <p className="type-excerpt">{article.score_reasoning}</p>
            </aside>
          )}
          {html !== null && (
            <div
              className="article-container bp-reader-body"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          )}
          <footer className="bp-reader-foot">
            <Categories categories={article.categories} />
            <Button variant="ghost" size="sm" asChild>
              <a href={article.url} target="_blank" rel="noreferrer">
                Read at the source
              </a>
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <Link href={contentsHref}>← Contents</Link>
            </Button>
          </footer>
        </div>
      )}
    </article>
  );
}

function OptionBar({
  values,
  hrefWith,
}: {
  values: Record<OptionKey, string>;
  hrefWith: (changes: Record<string, string | null>) => string;
}) {
  const router = useRouter();
  return (
    <div className="bp-bar">
      {(Object.keys(OPTIONS) as OptionKey[]).map((key) => (
        <label key={key}>
          {key}
          <select
            value={values[key]}
            onChange={(event) =>
              router.replace(hrefWith({ [key]: event.target.value }))
            }
          >
            {OPTIONS[key].map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </label>
      ))}
    </div>
  );
}

export function BlendHome() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isWide = useIsWide();
  const [filter, setFilter] = useState<ReadFilter>("unread");

  const values = Object.fromEntries(
    (Object.keys(OPTIONS) as OptionKey[]).map((key) => {
      const raw = searchParams.get(key);
      const allowed = OPTIONS[key] as readonly string[];
      return [key, raw && allowed.includes(raw) ? raw : allowed[0]];
    }),
  ) as Record<OptionKey, string>;

  const hrefWith = (changes: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) params.delete(key);
      else params.set(key, value);
    }
    const query = params.toString();
    return query ? `/dev/blend?${query}` : "/dev/blend";
  };

  const selection = selectionFromSearch(searchParams);
  const select = (next: FeedSelection) =>
    router.push(
      hrefWith({
        scope:
          next.type === "feed" || next.type === "folder"
            ? `${next.type}-${next.id}`
            : next.type === "blocked"
              ? "blocked"
              : null,
      }),
    );

  const feeds = useFeeds().data ?? [];
  const folders = useFeedFolders().data ?? [];
  const { articles, isPending } = useArticles(selection, filter);
  const markRead = useMarkRead();

  const rawArticle = searchParams.get("article");
  const openId =
    rawArticle && /^\d+$/.test(rawArticle) ? Number(rawArticle) : null;
  const reading = openId !== null;
  const spread = reading && isWide;

  const leads =
    isWide && !reading && values.lead !== "none"
      ? articles.filter((article) => !article.is_read).slice(0, 3)
      : [];
  const rows = articles.filter((article) => !leads.includes(article));

  const row = (article: ArticleListItem, lead: boolean, first = false) => (
    <Row
      key={article.id}
      first={first}
      article={article}
      lead={lead}
      href={hrefWith({ article: String(article.id) })}
      open={article.id === openId}
      showRating={values.rate === "row" && !spread}
      onToggleRead={() =>
        markRead.mutate({ id: article.id, isRead: !article.is_read })
      }
    />
  );

  const list = (
    <BlendSectionLine
      selection={selection}
      onSelect={select}
      folders={folders}
      feeds={feeds}
      filter={filter}
      onFilterChange={setFilter}
    >
      {(secondLine) => (
        <section className="bp-contents">
          {secondLine}
          {isPending && <p className="bp-status type-excerpt">Loading…</p>}
          {!isPending && articles.length === 0 && (
            <p className="bp-status type-excerpt">Nothing unread.</p>
          )}
          {leads.length > 0 && (
            <div className="bp-leads">
              {leads.map((article, i) => row(article, true, i === 0))}
            </div>
          )}
          {rows.map((article) => row(article, false))}
        </section>
      )}
    </BlendSectionLine>
  );

  return (
    <div
      className="bp"
      data-name={values.name}
      data-lead={values.lead}
      data-spread={spread ? values.spread : undefined}
      data-reading={reading ? "true" : undefined}
    >
      {reading ? (
        <header className="bp-mast-line">
          <span className="bp-name">The Daily Reader</span>
          <Button variant="ghost" size="sm" asChild>
            <Link href={hrefWith({ article: null })}>← Contents</Link>
          </Button>
        </header>
      ) : (
        <header className="bp-mast">
          <h1 className="bp-name type-nameplate">The Daily Reader</h1>
          <p className="bp-dateline type-kicker">
            <time suppressHydrationWarning>{DATE_LINE.format(new Date())}</time>
          </p>
        </header>
      )}

      {!reading && <div className="bp-list">{list}</div>}
      {reading && !spread && (
        <Reader
          contentsHref={hrefWith({ article: null })}
          articleId={openId}
          listItem={articles.find((article) => article.id === openId)}
        />
      )}
      {spread && (
        <div className="bp-spread">
          <div className="bp-list">{list}</div>
          <Reader
            contentsHref={hrefWith({ article: null })}
            articleId={openId}
            listItem={articles.find((article) => article.id === openId)}
          />
        </div>
      )}

      <OptionBar values={values} hrefWith={hrefWith} />
    </div>
  );
}
