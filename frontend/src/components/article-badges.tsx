import { Circle, CircleCheckBig } from "lucide-react";
import { Fragment } from "react";

import { matchBandWords } from "@/lib/utils";
import type { ArticleCategory } from "@/lib/types";

/**
 * Small read-state / score / category tokens shared by the article list
 * rows and the reader so the two surfaces can never drift apart.
 */

/** Filled accent (orange) circle = unread, check-circle = read (project visual rule). */
export function ReadDot({ read }: { read: boolean }) {
  return read ? (
    <CircleCheckBig className="text-ink-soft size-3" aria-hidden />
  ) : (
    <Circle className="fill-accent text-accent size-2" aria-hidden />
  );
}

export function MatchBand({ score }: { score: number }) {
  return <span>{matchBandWords(score)}</span>;
}

/** The categories of a list row as one label, a dot before each one that needs triage. */
export function CategoryLabel({
  categories,
}: {
  categories: ArticleCategory[];
}) {
  return (
    <span className="truncate">
      {categories.map((category, i) => (
        <Fragment key={category.id}>
          {i > 0 && " · "}
          {category.needs_triage && (
            <span
              data-triage-dot
              className="bg-accent-strong mr-space-2xs inline-block size-1.5 rounded-full align-middle"
              aria-hidden
            />
          )}
          {category.display_name}
        </Fragment>
      ))}
    </span>
  );
}
