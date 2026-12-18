"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Ellipsis, Pencil, Trash2 } from "lucide-react";
import { useTheme } from "next-themes";
import { useState, type ReactNode } from "react";

import { ScoringStatusChip } from "@/components/scoring-status-chip";
import {
  AddFeedForm,
  FeedManagementModal,
  type ManageModal,
} from "@/components/feed-management";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Button } from "@/components/ui/button";
import { useArticleCounts } from "@/hooks/useArticleCounts";
import { useFeedFolders } from "@/hooks/useFeedFolders";
import { useFeeds } from "@/hooks/useFeeds";
import { useHasMouse } from "@/hooks/use-has-mouse";
import {
  articleFromSearch,
  selectionFromSearch,
  selectionToHref,
} from "@/lib/selection";
import type { Feed, FeedFolder } from "@/lib/types";
import { formatAge } from "@/lib/utils";

/** Display order, then id: the backend's own ordering. */
function byDisplayOrder(
  a: { display_order: number; id: number },
  b: { display_order: number; id: number },
): number {
  return a.display_order - b.display_order || a.id - b.id;
}

/** One 44 px row that opens a scope: its name, an optional note, a count at the end. */
function ScopeRow({
  href,
  name,
  note,
  count,
  indent = false,
}: {
  href: string;
  name: string;
  note?: ReactNode;
  count: number;
  indent?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`gap-space-sm px-space-md py-space-xs hover:bg-tint flex min-h-11 items-center border-b ${indent ? "pl-space-xl" : ""}`}
    >
      <span className="type-control min-w-0 flex-1 truncate">{name}</span>
      {note && <span className="type-meta text-ink-soft">{note}</span>}
      {count > 0 && <Badge variant="count">{count}</Badge>}
    </Link>
  );
}

/** Page-level state shared by every manageable row, so rows own none (hoisted per the performance rule). */
type Manage = {
  hasMouse: boolean;
  /** The id of the row whose "…" menu is open. */
  openMenu: string | null;
  setOpenMenu: (id: string | null) => void;
  setModal: (modal: ManageModal) => void;
};

/**
 * A row with edit and delete. On touch they sit beside the row in a scroll-snap
 * strip, so swiping the row from right to left uncovers them and the row keeps
 * no state. Where the device reports a mouse, a "…" menu holds the same two.
 */
function ManagedRow({
  id,
  name,
  manage,
  edit,
  remove,
  children,
}: {
  id: string;
  name: string;
  manage: Manage;
  edit: ManageModal;
  remove: ManageModal;
  children: ReactNode;
}) {
  if (manage.hasMouse) {
    // Opening a form closes the menu first, so no menu stays open behind it.
    const choose = (modal: ManageModal) => {
      manage.setOpenMenu(null);
      manage.setModal(modal);
    };
    return (
      <div className="flex items-stretch">
        <div className="min-w-0 flex-1">{children}</div>
        <DropdownMenu
          open={manage.openMenu === id}
          onOpenChange={(open) => manage.setOpenMenu(open ? id : null)}
        >
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-auto rounded-none border-b"
              aria-label={`Manage ${name}`}
            >
              <Ellipsis />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-auto">
            <DropdownMenuItem
              onSelect={(event) => {
                event.preventDefault();
                choose(edit);
              }}
            >
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={(event) => {
                event.preventDefault();
                choose(remove);
              }}
            >
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  }
  return (
    <div className="flex snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto [&::-webkit-scrollbar]:hidden">
      <div className="w-full shrink-0 snap-start">{children}</div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="bg-tint h-auto shrink-0 snap-end rounded-none border-b"
        aria-label={`Edit ${name}`}
        onClick={() => manage.setModal(edit)}
      >
        <Pencil />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="bg-danger-wash text-danger h-auto shrink-0 snap-end rounded-none border-b"
        aria-label={`Delete ${name}`}
        onClick={() => manage.setModal(remove)}
      >
        <Trash2 />
      </Button>
    </div>
  );
}

function FeedRow({
  feed,
  manage,
  indent,
}: {
  feed: Feed;
  manage: Manage;
  indent?: boolean;
}) {
  const age = formatAge(feed.last_fetched_at);
  return (
    <ManagedRow
      id={`feed-${feed.id}`}
      name={feed.title}
      manage={manage}
      edit={{ kind: "edit-feed", feed }}
      remove={{ kind: "delete-feed", feed }}
    >
      <ScopeRow
        href={selectionToHref({ type: "feed", id: feed.id })}
        name={feed.title}
        note={age && `${age} ago`}
        count={feed.unread_count}
        indent={indent}
      />
    </ManagedRow>
  );
}

function FolderRow({
  folder,
  feedCount,
  manage,
}: {
  folder: FeedFolder;
  feedCount: number;
  manage: Manage;
}) {
  return (
    <ManagedRow
      id={`folder-${folder.id}`}
      name={folder.name}
      manage={manage}
      edit={{ kind: "rename-folder", folder }}
      remove={{ kind: "delete-folder", folder, feedCount }}
    >
      <ScopeRow
        href={selectionToHref({ type: "folder", id: folder.id })}
        name={folder.name}
        count={folder.unread_count}
      />
    </ManagedRow>
  );
}

/** Light, System or Dark. Radix fires "" when the active item is pressed again, so that is ignored. */
function ThemeSwitch() {
  const { theme, setTheme } = useTheme();
  return (
    <div className="gap-space-sm px-space-md py-space-xs flex min-h-11 items-center border-b">
      <span className="type-control flex-1">Theme</span>
      <ToggleGroup
        type="single"
        value={theme ?? "system"}
        onValueChange={(next) => next && setTheme(next)}
        aria-label="Theme"
      >
        <ToggleGroupItem value="light">Light</ToggleGroupItem>
        <ToggleGroupItem value="system">System</ToggleGroupItem>
        <ToggleGroupItem value="dark">Dark</ToggleGroupItem>
      </ToggleGroup>
    </div>
  );
}

/**
 * The index page: every scope the list can open on, each with its count, then the
 * theme switch, the way to settings and the scoring status.
 * "← Contents" returns to the scope and article the page was opened from,
 * which the address carries.
 */
export function IndexPage() {
  const params = useSearchParams();
  const back = selectionToHref(
    selectionFromSearch(params),
    articleFromSearch(params),
  );
  const feeds = [...(useFeeds().data ?? [])].sort(byDisplayOrder);
  const folders = [...(useFeedFolders().data ?? [])].sort(byDisplayOrder);
  const counts = useArticleCounts().data;
  const [modal, setModal] = useState<ManageModal | null>(null);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const manage: Manage = {
    hasMouse: useHasMouse(),
    openMenu,
    setOpenMenu,
    setModal,
  };
  // Bumped after each added feed so the form remounts empty.
  const [formKey, setFormKey] = useState(0);

  return (
    <main className="bg-paper min-h-svh">
      <Link
        href={back}
        className="type-control px-space-md py-space-xs text-accent flex min-h-11 items-center border-b"
      >
        ← Contents
      </Link>
      <div className="sm:flex sm:items-start">
        <div className="min-w-0 sm:flex-1">
          <ScopeRow
            href={selectionToHref({ type: "all" })}
            name="All articles"
            count={counts?.unread ?? 0}
          />
          {feeds
            .filter((feed) => feed.folder_id === null)
            .map((feed) => (
              <FeedRow key={feed.id} feed={feed} manage={manage} />
            ))}
          {folders.map((folder) => (
            <section key={folder.id}>
              <FolderRow
                folder={folder}
                feedCount={
                  feeds.filter((feed) => feed.folder_id === folder.id).length
                }
                manage={manage}
              />
              {feeds
                .filter((feed) => feed.folder_id === folder.id)
                .map((feed) => (
                  <FeedRow key={feed.id} feed={feed} manage={manage} indent />
                ))}
            </section>
          ))}
          <ScopeRow
            href={selectionToHref({ type: "blocked" })}
            name="Blocked"
            count={counts?.blocked ?? 0}
          />
        </div>
        <aside className="gap-space-md p-space-md flex flex-col sm:w-80 sm:border-l">
          <AddFeedForm key={formKey} onClose={() => setFormKey((k) => k + 1)} />
          <Button
            type="button"
            variant="secondary"
            onClick={() => setModal({ kind: "new-folder" })}
          >
            New folder
          </Button>
        </aside>
      </div>
      <FeedManagementModal
        modal={modal}
        folders={folders}
        onClose={() => setModal(null)}
      />
      <ThemeSwitch />
      <Link
        href="/settings"
        className="type-control px-space-md py-space-xs hover:bg-tint flex min-h-11 items-center border-b"
      >
        Settings
      </Link>
      <ScoringStatusChip />
    </main>
  );
}
