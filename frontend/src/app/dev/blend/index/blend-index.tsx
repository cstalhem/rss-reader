"use client";

import { Ellipsis, Monitor, Moon, Pencil, Sun, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useTheme } from "next-themes";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useArticleCounts } from "@/hooks/useArticleCounts";
import { useFeedFolders } from "@/hooks/useFeedFolders";
import { useFeeds } from "@/hooks/useFeeds";
import { useScoringStatus } from "@/hooks/useScoringStatus";
import type { Feed } from "@/lib/types";
import { parseServerDate, scoringPendingCount } from "@/lib/utils";

const OPTIONS = {
  manage: ["auto", "swipe", "menu", "both"],
  count: ["badge", "numeral"],
  pill: ["as-judged", "as-built"],
} as const;
type OptionKey = keyof typeof OPTIONS;

const FETCHED = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

function fetched(value: string | null): string {
  if (!value) return "Not yet fetched";
  const date = parseServerDate(value);
  return Number.isNaN(date.getTime())
    ? "Not yet fetched"
    : `Fetched ${FETCHED.format(date)}`;
}

function Count({ value, style }: { value: number; style: string }) {
  if (value <= 0) return null;
  return style === "badge" ? (
    <Badge variant="count">{value}</Badge>
  ) : (
    <span className="bx-num type-meta">{value}</span>
  );
}

function FeedRow({ feed, count }: { feed: Feed; count: string }) {
  return (
    <div className="bx-rowwrap" data-feed>
      <div className="bx-row">
        <Link href={`/dev/blend?scope=feed-${feed.id}`}>
          <span className="bx-name type-title">{feed.title}</span>
          <span className="bx-sub type-meta">
            {feed.is_aggregator ? "Aggregator · " : ""}
            {fetched(feed.last_fetched_at)}
          </span>
        </Link>
        <Count value={feed.unread_count} style={count} />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              className="bx-more"
              aria-label={`Manage ${feed.title}`}
            >
              <Ellipsis />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem>
              <Pencil className="size-4" />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem>
              <Trash2 className="size-4" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="bx-actions">
        <Button variant="ghost" size="icon" aria-label={`Edit ${feed.title}`}>
          <Pencil />
        </Button>
        <Button
          variant="destructive"
          size="icon"
          aria-label={`Delete ${feed.title}`}
        >
          <Trash2 />
        </Button>
      </div>
    </div>
  );
}

export function BlendIndex() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { theme, setTheme } = useTheme();
  const feeds = useFeeds().data ?? [];
  const folders = useFeedFolders().data ?? [];
  const counts = useArticleCounts().data;
  const pending = scoringPendingCount(useScoringStatus().data);
  const [url, setUrl] = useState("");
  const [aggregator, setAggregator] = useState(false);

  const values = Object.fromEntries(
    (Object.keys(OPTIONS) as OptionKey[]).map((key) => {
      const raw = searchParams.get(key);
      const allowed = OPTIONS[key] as readonly string[];
      return [key, raw && allowed.includes(raw) ? raw : allowed[0]];
    }),
  ) as Record<OptionKey, string>;

  const loose = feeds.filter((feed) => feed.folder_id === null);

  return (
    <div className="bx" data-manage={values.manage} data-pill={values.pill}>
      <header className="bx-top">
        <span className="bp-name">The Daily Reader</span>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/dev/blend">← Contents</Link>
        </Button>
      </header>
      {/* Shown here with a made-up number when nothing is being scored. */}
      <p className="bx-status type-meta">
        <i aria-hidden />
        Processing {pending > 0 ? pending : 12} articles
      </p>

      <div className="bx-body">
        <div>
          <div className="bx-rowwrap">
            <div className="bx-row">
              <Link href="/dev/blend">
                <span className="bx-name type-title">All articles</span>
              </Link>
              <Count value={counts?.unread ?? 0} style={values.count} />
            </div>
          </div>
          {loose.map((feed) => (
            <FeedRow key={feed.id} feed={feed} count={values.count} />
          ))}
          {folders.map((folder) => (
            <section key={folder.id}>
              <h2 className="bx-folder type-kicker">
                <Link href={`/dev/blend?scope=folder-${folder.id}`}>
                  {folder.name}
                </Link>
              </h2>
              {feeds
                .filter((feed) => feed.folder_id === folder.id)
                .map((feed) => (
                  <FeedRow key={feed.id} feed={feed} count={values.count} />
                ))}
            </section>
          ))}
          <h2 className="bx-folder type-kicker">Filtered out</h2>
          <div className="bx-rowwrap">
            <div className="bx-row">
              <Link href="/dev/blend?scope=blocked">
                <span className="bx-name type-title">Blocked</span>
              </Link>
              <span className="bx-num type-meta">{counts?.blocked ?? 0}</span>
            </div>
          </div>
        </div>

        <aside className="bx-side">
          <form className="bx-form" onSubmit={(e) => e.preventDefault()}>
            <h2 className="type-title">Add a feed</h2>
            <Field>
              <FieldLabel htmlFor="bx-url">Feed address</FieldLabel>
              <Input
                id="bx-url"
                type="url"
                placeholder="https://example.com/feed.xml"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </Field>
            <Field orientation="horizontal">
              <FieldLabel htmlFor="bx-agg">Aggregator feed</FieldLabel>
              <Switch
                id="bx-agg"
                checked={aggregator}
                onCheckedChange={setAggregator}
              />
            </Field>
            <Button type="submit">Add feed</Button>
          </form>
          <div className="bx-tools">
            <Button variant="ghost" asChild>
              <Link href="/settings">Settings</Link>
            </Button>
            <ToggleGroup
              type="single"
              value={theme ?? "system"}
              onValueChange={(next) => next && setTheme(next)}
              aria-label="Theme"
            >
              <ToggleGroupItem value="light" aria-label="Light">
                <Sun />
              </ToggleGroupItem>
              <ToggleGroupItem value="system" aria-label="System">
                <Monitor />
              </ToggleGroupItem>
              <ToggleGroupItem value="dark" aria-label="Dark">
                <Moon />
              </ToggleGroupItem>
            </ToggleGroup>
          </div>
        </aside>
      </div>

      <div className="bp-bar">
        {(Object.keys(OPTIONS) as OptionKey[]).map((key) => (
          <label key={key}>
            {key}
            <select
              value={values[key]}
              onChange={(event) => {
                const params = new URLSearchParams(searchParams);
                params.set(key, event.target.value);
                router.replace(`/dev/blend/index?${params}`);
              }}
            >
              {OPTIONS[key].map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
    </div>
  );
}
