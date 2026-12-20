"use client";

import { useMemo, useState } from "react";
import { Folder, FolderPlus, Info, Sparkles, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useAutoGroupApply } from "@/hooks/useAutoGroupApply";
import { useAutoGroupSuggest } from "@/hooks/useAutoGroupSuggest";
import { useBulkUpdateCategories } from "@/hooks/useBulkUpdateCategories";
import { useCategories } from "@/hooks/useCategories";
import { useGroupCategories } from "@/hooks/useGroupCategories";
import { useUpdateCategory } from "@/hooks/useUpdateCategory";
import { CATEGORY_WEIGHT_LABEL, CATEGORY_WEIGHTS } from "@/lib/constants";
import type {
  Category,
  CategoryWeight,
  GroupSuggestionItem,
} from "@/lib/types";

import { AutoGroupReview } from "./auto-group-review";
import { GroupModal, type GroupTarget } from "./group-modal";
import { WeightControl } from "./weight-controls";

/** One category row (shelves layout). Selection checkbox on every row (batch
 * weight works on any selection); grouped rows also get a remove-from-group X.
 * Weight control is inline right-aligned at md+, own full-width row on mobile. */
function CategoryRow({
  category,
  selected,
  onToggle,
  onSetWeight,
  onRemoveFromGroup,
}: {
  category: Category;
  selected: boolean;
  onToggle: () => void;
  onSetWeight: (weight: CategoryWeight) => void;
  onRemoveFromGroup?: () => void;
}) {
  return (
    <div className="gap-space-sm py-space-xs flex flex-col md:flex-row md:items-center">
      <div className="gap-space-xs flex min-w-0 flex-1 items-center">
        <Checkbox
          checked={selected}
          onCheckedChange={onToggle}
          aria-label={`Select ${category.display_name}`}
        />
        <span className="type-meta min-w-0 flex-1 truncate">
          {category.display_name}
        </span>
        <span className="text-ink-soft type-meta tabular-nums">
          {category.article_count} articles
        </span>
        {onRemoveFromGroup && (
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label={`Remove ${category.display_name} from group`}
            onClick={onRemoveFromGroup}
          >
            <X />
          </Button>
        )}
      </div>
      <WeightControl
        value={category.weight}
        onChange={onSetWeight}
        fullWidth
        className="md:shrink-0"
      />
    </div>
  );
}

type AutoPhase = "idle" | "review";

export function ManageTab() {
  const { data: categories, isLoading } = useCategories();
  const updateCategory = useUpdateCategory();
  const bulkUpdate = useBulkUpdateCategories();
  const groupCategories = useGroupCategories();
  const autoGroupSuggest = useAutoGroupSuggest();
  const autoGroupApply = useAutoGroupApply();

  // Selection held once here as a hoisted Set<number> — never per-row state.
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [groupModalOpen, setGroupModalOpen] = useState(false);

  const [autoPhase, setAutoPhase] = useState<AutoPhase>("idle");
  const [suggestions, setSuggestions] = useState<GroupSuggestionItem[]>([]);

  const all = useMemo(() => categories ?? [], [categories]);
  const byId = useMemo(() => new Map(all.map((c) => [c.id, c])), [all]);

  // A shelf is a category referenced as a parent by at least one other category.
  const { shelves, ungrouped } = useMemo(() => {
    const childrenByParent = new Map<number, Category[]>();
    for (const category of all) {
      if (category.parent_id !== null) {
        const list = childrenByParent.get(category.parent_id) ?? [];
        list.push(category);
        childrenByParent.set(category.parent_id, list);
      }
    }
    const parentIds = new Set(childrenByParent.keys());
    const shelves = [...childrenByParent.entries()]
      .map(([parentId, children]) => ({
        parent: byId.get(parentId),
        children,
      }))
      .filter(
        (shelf): shelf is { parent: Category; children: Category[] } =>
          shelf.parent !== undefined,
      );
    // Ungrouped: no parent AND not itself a shelf parent.
    const ungrouped = all.filter(
      (c) => c.parent_id === null && !parentIds.has(c.id),
    );
    return { shelves, ungrouped };
  }, [all, byId]);

  const selectionAllUngrouped = useMemo(
    () => [...selected].every((id) => byId.get(id)?.parent_id === null),
    [selected, byId],
  );

  function toggle(id: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function setWeight(id: number, weight: CategoryWeight) {
    updateCategory.mutate({ id, data: { weight } });
  }

  function applyBatchWeight(weight: CategoryWeight) {
    if (selected.size === 0) return;
    bulkUpdate.mutate({ category_ids: [...selected], weight });
    setSelected(new Set());
  }

  function handleGroupConfirm(target: GroupTarget) {
    const category_ids = [...selected];
    const payload =
      target.kind === "new"
        ? { category_ids, new_parent_name: target.name }
        : { category_ids, target_parent_id: target.id };
    groupCategories.mutate(payload, {
      onSuccess: () => {
        setGroupModalOpen(false);
        setSelected(new Set());
        toast.success("Grouped");
      },
    });
  }

  function ungroupChildren(childIds: number[]) {
    if (childIds.length === 0) return;
    groupCategories.mutate({ category_ids: childIds, ungroup: true });
  }

  function startAutoGroup() {
    autoGroupSuggest.mutate(undefined, {
      onSuccess: (response) => {
        setSuggestions(response.groups);
        setAutoPhase("review");
      },
    });
  }

  function applyAutoGroups(groups: GroupSuggestionItem[]) {
    autoGroupApply.mutate(
      { groups },
      {
        onSuccess: () => {
          setAutoPhase("idle");
          toast.success("Applied auto-groups");
        },
      },
    );
  }

  if (autoPhase === "review") {
    return (
      <AutoGroupReview
        suggestions={suggestions}
        isPending={autoGroupApply.isPending}
        onCancel={() => setAutoPhase("idle")}
        onApply={applyAutoGroups}
      />
    );
  }

  // Existing shelf parents, for the "add to existing group" list.
  const parents = shelves.map((shelf) => shelf.parent);

  return (
    <div className="gap-space-md flex flex-col">
      <div className="gap-space-sm flex flex-wrap items-start justify-between">
        <div className="gap-space-2xs flex flex-col">
          <h3 className="type-control">Manage categories</h3>
          <p className="text-ink-soft type-meta">
            Set each category&apos;s weight and organize them into groups.
            Weight is an ordinal scale: Block &lt; Reduce &lt; Normal &lt; Boost
            &lt; Max.
          </p>
        </div>
        <Button
          size="sm"
          variant="secondary"
          disabled={autoGroupSuggest.isPending}
          onClick={startAutoGroup}
        >
          <Sparkles /> Auto-group
        </Button>
      </div>

      <div className="border-rule-soft bg-tint-soft text-ink-soft rounded-corner type-meta gap-space-xs px-space-sm py-space-xs flex items-start border">
        <Info className="mt-space-2xs size-3.5 shrink-0" />
        <span>
          Groups are for display only. They organize this list into shelves and{" "}
          <span className="font-medium">never affect weights or filtering</span>
          .
        </span>
      </div>

      {/* Batch toolbar — always present. Group is enabled only when the whole
          selection is ungrouped; batch weight works on any selection. Sticks
          to the top of the scroll area at all breakpoints (the category list
          can be long enough to scroll past it on desktop too), with an opaque
          background so rows scroll underneath it. */}
      <div className="bg-paper border-rule rounded-corner gap-space-sm px-space-sm py-space-xs sticky top-0 z-10 flex flex-wrap items-center border">
        <span className="text-ink-soft type-meta tabular-nums">
          {selected.size > 0
            ? `${selected.size} selected`
            : "Select categories to edit"}
        </span>
        <div className="flex-1" />
        {selected.size > 0 && (
          <div
            role="group"
            aria-label="Set weight for selected"
            className="border-rule rounded-corner flex overflow-hidden border"
          >
            {CATEGORY_WEIGHTS.map((weight) => (
              <button
                key={weight}
                type="button"
                disabled={bulkUpdate.isPending}
                onClick={() => applyBatchWeight(weight)}
                className="border-rule text-ink-soft hover:bg-tint type-meta px-space-xs py-space-2xs disabled:opacity-disabled border-r transition-colors last:border-r-0"
              >
                {CATEGORY_WEIGHT_LABEL[weight]}
              </button>
            ))}
          </div>
        )}
        <Button
          size="sm"
          variant="secondary"
          disabled={
            selected.size === 0 ||
            !selectionAllUngrouped ||
            groupCategories.isPending
          }
          title={
            selected.size > 0 && !selectionAllUngrouped
              ? "Only ungrouped categories can be grouped"
              : undefined
          }
          onClick={() => setGroupModalOpen(true)}
        >
          <FolderPlus /> Group categories
        </Button>
        {selected.size > 0 && (
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label="Clear selection"
            onClick={() => setSelected(new Set())}
          >
            <X />
          </Button>
        )}
      </div>

      {isLoading ? (
        <p className="text-ink-soft type-meta">Loading…</p>
      ) : (
        <div className="gap-space-md flex flex-col">
          {shelves.map((shelf) => (
            <section
              key={shelf.parent.id}
              className="border-rule rounded-corner overflow-hidden border"
            >
              <header className="bg-tint border-rule-soft gap-space-xs px-space-sm py-space-xs flex items-center justify-between border-b">
                <div className="gap-space-xs flex min-w-0 items-center">
                  <Folder className="text-ink-soft size-4 shrink-0" />
                  <h4 className="type-meta truncate">
                    {shelf.parent.display_name}
                  </h4>
                  <span className="text-ink-soft type-meta tabular-nums">
                    {shelf.children.length}
                  </span>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-ink-soft shrink-0"
                  disabled={groupCategories.isPending}
                  onClick={() =>
                    ungroupChildren(shelf.children.map((c) => c.id))
                  }
                >
                  Ungroup all
                </Button>
              </header>
              <div className="divide-rule-soft px-space-sm divide-y">
                {shelf.children.map((category) => (
                  <CategoryRow
                    key={category.id}
                    category={category}
                    selected={selected.has(category.id)}
                    onToggle={() => toggle(category.id)}
                    onSetWeight={(weight) => setWeight(category.id, weight)}
                    onRemoveFromGroup={() => ungroupChildren([category.id])}
                  />
                ))}
              </div>
            </section>
          ))}

          <section className="gap-space-2xs flex flex-col">
            <h4 className="text-ink-soft type-kicker">Ungrouped</h4>
            {ungrouped.length === 0 ? (
              <p className="text-ink-soft type-meta py-space-xs">
                Everything is grouped.
              </p>
            ) : (
              <div className="divide-rule-soft divide-y">
                {ungrouped.map((category) => (
                  <CategoryRow
                    key={category.id}
                    category={category}
                    selected={selected.has(category.id)}
                    onToggle={() => toggle(category.id)}
                    onSetWeight={(weight) => setWeight(category.id, weight)}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      <GroupModal
        open={groupModalOpen}
        count={selected.size}
        parents={parents}
        isPending={groupCategories.isPending}
        onOpenChange={setGroupModalOpen}
        onConfirm={handleGroupConfirm}
      />
    </div>
  );
}
