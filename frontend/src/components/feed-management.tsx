"use client";

import { Fragment, useState, type ReactNode } from "react";

import { useAddFeed } from "@/hooks/useAddFeed";
import { useCreateFolder } from "@/hooks/useCreateFolder";
import { useDeleteFeed } from "@/hooks/useDeleteFeed";
import { useDeleteFolder } from "@/hooks/useDeleteFolder";
import { useUpdateFeed } from "@/hooks/useUpdateFeed";
import { useUpdateFolder } from "@/hooks/useUpdateFolder";
import type { Feed, FeedFolder } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ResponsiveModal } from "@/components/responsive-modal";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

/**
 * The single hoisted modal state for feed/folder management. Rows fire
 * callbacks that set this at the list level — no per-row modal
 * instances (see the performance rule in `.claude/rules/frontend.md`).
 */
export type ManageModal =
  | { kind: "add-feed" }
  | { kind: "new-folder" }
  | { kind: "edit-feed"; feed: Feed }
  | { kind: "delete-feed"; feed: Feed }
  | { kind: "rename-folder"; folder: FeedFolder }
  | { kind: "delete-folder"; folder: FeedFolder; feedCount: number };

const AGGREGATOR_HINT = "Entries link out to external articles.";

/** Radix Select items can't have an empty-string value; sentinel for "no folder". */
const ROOT_SENTINEL = "root";

/** Mutation errors surface via the centralized MutationCache toast — no per-form error UI. */

function FormFooter({
  submitLabel,
  isPending,
  onCancel,
  destructive = false,
}: {
  submitLabel: string;
  isPending: boolean;
  onCancel?: () => void;
  destructive?: boolean;
}) {
  return (
    <div className="gap-space-xs pt-space-xs flex flex-col-reverse sm:flex-row sm:justify-end">
      {onCancel && (
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
      )}
      <Button
        type="submit"
        variant={destructive ? "destructive" : "default"}
        disabled={isPending}
      >
        {submitLabel}
      </Button>
    </div>
  );
}

function AggregatorField({
  checked,
  onCheckedChange,
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <Field orientation="horizontal">
      <FieldContent>
        <FieldLabel htmlFor="feed-aggregator">Aggregator feed</FieldLabel>
        <FieldDescription>{AGGREGATOR_HINT}</FieldDescription>
      </FieldContent>
      <Switch
        id="feed-aggregator"
        checked={checked}
        onCheckedChange={onCheckedChange}
      />
    </Field>
  );
}

/** `onClose` runs after the feed is added; without `onCancel` the form has no Cancel button (the inline form on the index page). */
export function AddFeedForm({
  onClose,
  onCancel,
  autoFocus = false,
}: {
  onClose: () => void;
  onCancel?: () => void;
  autoFocus?: boolean;
}) {
  const addFeed = useAddFeed();
  const [url, setUrl] = useState("");
  const [isAggregator, setIsAggregator] = useState(false);

  return (
    <form
      className="gap-space-md flex flex-col"
      onSubmit={(e) => {
        e.preventDefault();
        addFeed.mutate(
          { url: url.trim(), is_aggregator: isAggregator },
          { onSuccess: onClose },
        );
      }}
    >
      <Field>
        <FieldLabel htmlFor="add-feed-url">Feed URL</FieldLabel>
        <Input
          id="add-feed-url"
          type="url"
          required
          inputMode="url"
          placeholder="https://example.com/feed.xml"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          autoFocus={autoFocus}
        />
      </Field>
      <AggregatorField
        checked={isAggregator}
        onCheckedChange={setIsAggregator}
      />
      <FormFooter
        submitLabel="Add feed"
        isPending={addFeed.isPending}
        onCancel={onCancel}
      />
    </form>
  );
}

function EditFeedForm({
  feed,
  folders,
  onClose,
}: {
  feed: Feed;
  folders: FeedFolder[];
  onClose: () => void;
}) {
  const updateFeed = useUpdateFeed();
  const [title, setTitle] = useState(feed.title);
  const [isAggregator, setIsAggregator] = useState(feed.is_aggregator);
  const [folderValue, setFolderValue] = useState(
    feed.folder_id === null ? ROOT_SENTINEL : String(feed.folder_id),
  );

  return (
    <form
      className="gap-space-md flex flex-col"
      onSubmit={(e) => {
        e.preventDefault();
        updateFeed.mutate(
          {
            id: feed.id,
            data: {
              title: title.trim(),
              folder_id:
                folderValue === ROOT_SENTINEL ? null : Number(folderValue),
              is_aggregator: isAggregator,
            },
          },
          { onSuccess: onClose },
        );
      }}
    >
      <Field>
        <FieldLabel htmlFor="edit-feed-title">Title</FieldLabel>
        <Input
          id="edit-feed-title"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="edit-feed-folder">Folder</FieldLabel>
        <Select value={folderValue} onValueChange={setFolderValue}>
          <SelectTrigger id="edit-feed-folder" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ROOT_SENTINEL}>No folder</SelectItem>
            {folders.map((folder) => (
              <SelectItem key={folder.id} value={String(folder.id)}>
                {folder.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <AggregatorField
        checked={isAggregator}
        onCheckedChange={setIsAggregator}
      />
      <FormFooter
        submitLabel="Save"
        isPending={updateFeed.isPending}
        onCancel={onClose}
      />
    </form>
  );
}

function DeleteFeedConfirm({
  feed,
  onClose,
}: {
  feed: Feed;
  onClose: () => void;
}) {
  const deleteFeed = useDeleteFeed();

  return (
    <form
      className="gap-space-md flex flex-col"
      onSubmit={(e) => {
        e.preventDefault();
        deleteFeed.mutate(feed.id, { onSuccess: onClose });
      }}
    >
      <p className="type-meta">
        Delete <span className="font-medium">{feed.title}</span> and its
        articles? This can&apos;t be undone.
      </p>
      <FormFooter
        submitLabel="Delete feed"
        isPending={deleteFeed.isPending}
        onCancel={onClose}
        destructive
      />
    </form>
  );
}

/** Shared by "new folder" and "rename folder" — same single-field form. */
function FolderNameForm({
  initialName = "",
  submitLabel,
  isPending,
  onSubmit,
  onCancel,
}: {
  initialName?: string;
  submitLabel: string;
  isPending: boolean;
  onSubmit: (name: string) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initialName);

  return (
    <form
      className="gap-space-md flex flex-col"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(name.trim());
      }}
    >
      <Field>
        <FieldLabel htmlFor="folder-name">Folder name</FieldLabel>
        <Input
          id="folder-name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
        />
      </Field>
      <FormFooter
        submitLabel={submitLabel}
        isPending={isPending}
        onCancel={onCancel}
      />
    </form>
  );
}

function NewFolderForm({ onClose }: { onClose: () => void }) {
  const createFolder = useCreateFolder();
  return (
    <FolderNameForm
      submitLabel="Create folder"
      isPending={createFolder.isPending}
      onSubmit={(name) => createFolder.mutate({ name }, { onSuccess: onClose })}
      onCancel={onClose}
    />
  );
}

function RenameFolderForm({
  folder,
  onClose,
}: {
  folder: FeedFolder;
  onClose: () => void;
}) {
  const updateFolder = useUpdateFolder();
  return (
    <FolderNameForm
      initialName={folder.name}
      submitLabel="Rename"
      isPending={updateFolder.isPending}
      onSubmit={(name) =>
        updateFolder.mutate(
          { id: folder.id, data: { name } },
          { onSuccess: onClose },
        )
      }
      onCancel={onClose}
    />
  );
}

function DeleteFolderConfirm({
  folder,
  feedCount,
  onClose,
}: {
  folder: FeedFolder;
  feedCount: number;
  onClose: () => void;
}) {
  const deleteFolder = useDeleteFolder();
  const confirm = (deleteFeeds: boolean) =>
    deleteFolder.mutate({ id: folder.id, deleteFeeds }, { onSuccess: onClose });

  return (
    <div className="gap-space-md flex flex-col">
      <p className="type-meta">
        Delete <span className="font-medium">{folder.name}</span>?
        {feedCount > 0 && (
          <>
            {" "}
            It contains {feedCount} {feedCount === 1 ? "feed" : "feeds"}.
          </>
        )}
      </p>
      <div className="gap-space-xs flex flex-col">
        {feedCount > 0 ? (
          <>
            <Button
              type="button"
              className="justify-start"
              disabled={deleteFolder.isPending}
              onClick={() => confirm(false)}
            >
              Ungroup feeds to root
            </Button>
            <Button
              type="button"
              variant="destructive"
              className="justify-start"
              disabled={deleteFolder.isPending}
              onClick={() => confirm(true)}
            >
              Also delete {feedCount} {feedCount === 1 ? "feed" : "feeds"}
            </Button>
          </>
        ) : (
          <Button
            type="button"
            variant="destructive"
            disabled={deleteFolder.isPending}
            onClick={() => confirm(false)}
          >
            Delete folder
          </Button>
        )}
        <Button type="button" variant="secondary" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

/**
 * Renders the currently-open management modal (or nothing). The ResponsiveModal
 * stays mounted through close (`open={modal !== null}`) so Radix/Vaul exit
 * animations can run — the last non-null modal is retained for content. Each
 * form still mounts fresh per open (its `useState` initializers capture the
 * target feed/folder): the body is keyed by a generation counter that bumps on
 * every null→non-null transition.
 */
export function FeedManagementModal({
  modal,
  folders,
  onClose,
}: {
  modal: ManageModal | null;
  folders: FeedFolder[];
  onClose: () => void;
}) {
  // Adjust-state-during-render (not useEffect): retain the last non-null
  // modal so content stays rendered while closing, and bump the open
  // generation on each null→non-null transition so reopening never reuses
  // stale form state.
  const [generation, setGeneration] = useState(0);
  const [prevModal, setPrevModal] = useState(modal);
  const [lastModal, setLastModal] = useState(modal);
  if (modal !== prevModal) {
    setPrevModal(modal);
    if (modal !== null) {
      setLastModal(modal);
      if (prevModal === null) setGeneration(generation + 1);
    }
  }

  const active = modal ?? lastModal;
  if (!active) return null;

  let title: string;
  let body: ReactNode;
  switch (active.kind) {
    case "add-feed":
      title = "Add feed";
      body = <AddFeedForm onClose={onClose} onCancel={onClose} autoFocus />;
      break;
    case "new-folder":
      title = "New folder";
      body = <NewFolderForm onClose={onClose} />;
      break;
    case "edit-feed":
      title = "Edit feed";
      body = (
        <EditFeedForm feed={active.feed} folders={folders} onClose={onClose} />
      );
      break;
    case "delete-feed":
      title = "Delete feed";
      body = <DeleteFeedConfirm feed={active.feed} onClose={onClose} />;
      break;
    case "rename-folder":
      title = "Rename folder";
      body = <RenameFolderForm folder={active.folder} onClose={onClose} />;
      break;
    case "delete-folder":
      title = "Delete folder";
      body = (
        <DeleteFolderConfirm
          folder={active.folder}
          feedCount={active.feedCount}
          onClose={onClose}
        />
      );
      break;
  }

  return (
    <ResponsiveModal
      open={modal !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={title}
    >
      <Fragment key={generation}>{body}</Fragment>
    </ResponsiveModal>
  );
}
