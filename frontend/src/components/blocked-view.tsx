"use client";

import { LifeBuoy, ShieldOff } from "lucide-react";
import { useMemo, type ReactNode } from "react";

import { LoadMoreButton } from "@/components/load-more-button";
import { ErrorState } from "@/components/list-states";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { useBlockedArticles } from "@/hooks/useBlockedArticles";
import { useRescueArticle } from "@/hooks/useRescueArticle";
import { groupBlockedArticles, otherBlockingCategories } from "@/lib/blocked";
import { cn, formatAge } from "@/lib/utils";
import type { ArticleListItem } from "@/lib/types";

/** How many skeleton rows to show while the first page loads. */
const SKELETON_ROW_COUNT = 6;

function BlockedRow({
  article,
  groupName,
  isLast,
  onOpen,
  onRescue,
}: {
  article: ArticleListItem;
  groupName: string;
  isLast: boolean;
  onOpen: (article: ArticleListItem) => void;
  onRescue: (id: number) => void;
}) {
  const also = otherBlockingCategories(article, groupName);
  const meta = `${article.feed_title} · ${formatAge(article.published_at)}`;
  return (
    <article
      onClick={() => onOpen(article)}
      className={cn(
        "gap-space-xs px-space-md py-space-xs flex cursor-pointer items-center opacity-60",
        !isLast && "border-rule/50 border-b",
      )}
    >
      <div className="min-w-0 flex-1">
        <h3 className="type-control truncate leading-snug">{article.title}</h3>
        <p className="text-ink-soft type-meta truncate">
          {meta}
          {also.length > 0 && (
            <span className="text-danger/70">
              {" "}
              · also blocked by {also.join(", ")}
            </span>
          )}
        </p>
      </div>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Rescue "${article.title}"`}
        className="md:rounded-corner md:gap-space-2xs md:px-space-sm shrink-0 rounded-full md:w-auto"
        onClick={(e) => {
          e.stopPropagation();
          onRescue(article.id);
        }}
      >
        <LifeBuoy className="size-5 md:size-4" />
        <span className="hidden md:inline">Rescue</span>
      </Button>
    </article>
  );
}

interface BlockedViewProps {
  onOpen: (article: ArticleListItem) => void;
  /** The section line's second line, placed first inside the scrolling box. */
  secondLine?: ReactNode;
}

export function BlockedView({ onOpen, secondLine }: BlockedViewProps) {
  const {
    articles,
    isPending,
    isError,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useBlockedArticles();
  const rescue = useRescueArticle();

  const groups = useMemo(() => groupBlockedArticles(articles), [articles]);

  if (isPending) {
    return (
      <div className="h-full overflow-y-auto">
        {secondLine}
        <div className="p-space-md space-y-space-lg">
          {Array.from({ length: SKELETON_ROW_COUNT }, (_, i) => (
            <div key={i} className="space-y-space-xs">
              <Skeleton className="h-3 w-32" />
              <Skeleton className="h-5 w-[85%]" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex h-full flex-col overflow-y-auto">
        {secondLine}
        <div className="min-h-0 flex-1">
          <ErrorState message="Couldn't load blocked articles. Retrying…" />
        </div>
      </div>
    );
  }

  if (articles.length === 0) {
    return (
      <div className="flex h-full flex-col overflow-y-auto">
        {secondLine}
        <div className="p-space-xl flex min-h-0 flex-1 items-center justify-center">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ShieldOff />
              </EmptyMedia>
              <EmptyTitle>No blocked articles</EmptyTitle>
              <EmptyDescription>
                Articles from categories you&apos;ve blocked will appear here.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto">
      {secondLine}
      {groups.map((group) => (
        <section key={group.name}>
          <h2 className="bg-paper gap-space-xs px-space-md pt-space-md pb-space-2xs sticky top-0 z-[1] flex items-baseline">
            <span className="text-danger/80 type-kicker">{group.name}</span>
            <span className="text-ink-soft type-meta">
              {group.articles.length} article
              {group.articles.length === 1 ? "" : "s"}
            </span>
          </h2>
          {group.articles.map((article, i) => (
            <BlockedRow
              key={article.id}
              article={article}
              groupName={group.name}
              isLast={i === group.articles.length - 1}
              onOpen={onOpen}
              onRescue={rescue.mutate}
            />
          ))}
        </section>
      ))}

      {hasNextPage && (
        <LoadMoreButton
          isFetchingNextPage={isFetchingNextPage}
          onClick={() => fetchNextPage()}
        />
      )}
    </div>
  );
}
