"use client";

import { useId } from "react";

import { useArticle } from "@/hooks/useArticle";
import type { ArticleCategory } from "@/lib/types";

import { formatServerDate } from "../../dates";
import { useArticleBody } from "../../use-article-body";

const PUBLISHED_DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

// The first score of each band, on the 0 to 20 composite score. Placeholders
// (#173 D4): the bands are here to judge the wording, not the cut.
const STRONG_MATCH_FROM = 12;
const GOOD_MATCH_FROM = 6;

/** An article's score in words. The number itself is never shown. Null for an unscored article. */
export function matchBand(score: number | null): string | null {
  if (score === null) return null;
  if (score >= STRONG_MATCH_FROM) return "Strong match";
  if (score >= GOOD_MATCH_FROM) return "Good match";
  return "Loose match";
}

/** An article's categories as one label. Null when it has none. */
export function categoryLabel(
  categories: ArticleCategory[] | null,
): string | null {
  if (!categories || categories.length === 0) return null;
  return categories.map(({ display_name }) => display_name).join(" · ");
}

/**
 * The Blend reader: Magazine's header, the reasoning in a block of its own,
 * and the categories at the foot. It reads from the backend only (#152 D8);
 * the way back to the list is in the masthead.
 */
export function BlendReader({
  articleId,
  feedTitle,
}: {
  articleId: number;
  /** The article's source, when the list has it; the article itself carries only the feed's id. */
  feedTitle: string | undefined;
}) {
  const { data: article, isPending, isError } = useArticle(articleId);
  const titleId = useId();
  const bodyHtml = useArticleBody(article);
  const date = article
    ? formatServerDate(article.published_at, PUBLISHED_DATE)
    : null;
  const band = article ? matchBand(article.composite_score) : null;
  const categories = article ? categoryLabel(article.categories) : null;

  return (
    <article
      className="bl-reader"
      aria-labelledby={article ? titleId : undefined}
    >
      {isPending && <p className="bl-status">Turning to the piece…</p>}
      {isError && <p className="bl-status">The piece could not be loaded.</p>}

      {article && (
        <div className="bl-reader-column">
          <div className="bl-reader-head">
            {(feedTitle || date || band) && (
              <p className="bl-meta">
                {feedTitle && <span className="bl-source">{feedTitle}</span>}
                {date && <span>{date}</span>}
                {band && <span className="bl-band">{band}</span>}
              </p>
            )}
            <h1 id={titleId} className="bl-reader-title">
              {article.title}
            </h1>
            {article.author && <p className="bl-author">by {article.author}</p>}
          </div>

          {/* Set upright and apart from the content, to tell whether the
              italic or the face was the discomfort (#152 inputs). */}
          {article.score_reasoning && (
            <aside className="bl-reader-why" aria-label="Why it is here">
              <p className="bl-label">Why it is here</p>
              <p>{article.score_reasoning}</p>
            </aside>
          )}

          {bodyHtml === null ? (
            <p className="bl-status">This piece came without its text.</p>
          ) : (
            <div
              className="bl-reader-body"
              dangerouslySetInnerHTML={{ __html: bodyHtml }}
            />
          )}

          <footer className="bl-reader-foot">
            {categories && <span className="bl-categories">{categories}</span>}
            <a href={article.url} target="_blank" rel="noreferrer">
              Read at the source
            </a>
          </footer>
        </div>
      )}
    </article>
  );
}
