import { Circle, CircleCheckBig } from "lucide-react";

import { cn } from "@/lib/utils";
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

export function ScoreChip({ score }: { score: number }) {
  return (
    <Badge
      variant="secondary"
      className="rounded-corner type-control px-space-2xs font-medium normal-case"
    >
      {score.toFixed(1)}
    </Badge>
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
