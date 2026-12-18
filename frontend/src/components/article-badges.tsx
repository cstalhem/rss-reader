import { Circle, CircleCheckBig } from "lucide-react";
import { Fragment } from "react";

import { cn, matchBandWords } from "@/lib/utils";
import type { ArticleCategory } from "@/lib/types";
import { Badge } from "@/components/ui/badge";

/**
 * Small read-state / score / category tokens shared by the article list
 * rows and the reader's overline so the two surfaces can never drift apart.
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

export function CategoryChip({
  label,
  needsTriage = false,
}: {
  label: string;
  needsTriage?: boolean;
}) {
  return (
    <Badge
      variant="outline"
      className="text-ink-soft rounded-corner type-control gap-space-2xs px-space-2xs max-w-full items-center truncate font-medium normal-case"
    >
      {needsTriage && (
        <span
          className="bg-accent-strong size-1.5 shrink-0 rounded-full"
          aria-hidden
        />
      )}
      {label}
    </Badge>
  );
}

/**
 * Editorial score readout for the reader header. A refined by-line-style stat
 * pair: the relevance figure leads in the theme orange with a tabular numeral,
 * quality sits beside it, each under a small uppercase label. Renders
 * nothing when both scores are absent. The label face (`font-label`) keeps the UI
 * micro-text distinct from the serif reading measure.
 */
export function ReaderScores({
  relevance,
  quality,
}: {
  relevance: number | null;
  quality: number | null;
}) {
  if (relevance === null && quality === null) return null;
  return (
    <dl className="font-label gap-space-md flex items-stretch">
      {relevance !== null && (
        <ScoreStat label="Relevance" value={relevance.toFixed(1)} accent />
      )}
      {relevance !== null && quality !== null && (
        <div className="border-rule/60 border-l" aria-hidden />
      )}
      {quality !== null && (
        <ScoreStat label="Quality" value={`${quality}`} suffix="/10" />
      )}
    </dl>
  );
}

function ScoreStat({
  label,
  value,
  suffix,
  accent = false,
}: {
  label: string;
  value: string;
  suffix?: string;
  accent?: boolean;
}) {
  return (
    <div className="gap-space-2xs flex flex-col">
      <dt className="text-ink-soft type-kicker">{label}</dt>
      <dd
        className={cn(
          "type-title leading-none tabular-nums",
          accent && "text-accent",
        )}
      >
        {value}
        {suffix && (
          <span className="text-ink-soft type-meta ml-space-2xs">{suffix}</span>
        )}
      </dd>
    </div>
  );
}
