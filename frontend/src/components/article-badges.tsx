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
      className="rounded-corner px-1.5 text-[11px] font-normal"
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
      className="text-ink-soft rounded-corner max-w-full items-center gap-1 truncate px-1.5 text-[11px] font-normal"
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
    <dl className="font-label flex items-stretch gap-5">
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
    <div className="flex flex-col gap-0.5">
      <dt className="text-ink-soft text-[10px] font-medium tracking-[0.14em] uppercase">
        {label}
      </dt>
      <dd
        className={cn(
          "text-2xl leading-none font-semibold tabular-nums",
          accent && "text-accent",
        )}
      >
        {value}
        {suffix && (
          <span className="text-ink-soft ml-0.5 text-sm font-normal">
            {suffix}
          </span>
        )}
      </dd>
    </div>
  );
}
