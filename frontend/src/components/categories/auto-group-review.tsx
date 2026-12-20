"use client";

import { useState } from "react";
import { Check, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { GroupSuggestionItem } from "@/lib/types";
import { cn } from "@/lib/utils";

/** A dropped child is keyed by `"<parentName>::<childName>"` so identically named children in different groups stay independent. */
function childKey(parent: string, child: string) {
  return `${parent}::${child}`;
}

/**
 * The auto-group review step: reject a whole proposed group, or drop individual
 * children. Apply submits the surviving desired state (each accepted group with
 * its kept children) to `useAutoGroupApply`. Nothing persists until Apply.
 */
export function AutoGroupReview({
  suggestions,
  isPending,
  onCancel,
  onApply,
}: {
  suggestions: GroupSuggestionItem[];
  isPending: boolean;
  onCancel: () => void;
  onApply: (groups: GroupSuggestionItem[]) => void;
}) {
  const [rejected, setRejected] = useState<Set<string>>(new Set());
  const [droppedChildren, setDroppedChildren] = useState<Set<string>>(
    new Set(),
  );

  const toggle = (set: Set<string>, key: string) => {
    const next = new Set(set);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    return next;
  };

  const surviving: GroupSuggestionItem[] = suggestions
    .filter((group) => !rejected.has(group.parent))
    .map((group) => ({
      parent: group.parent,
      children: group.children.filter(
        (child) => !droppedChildren.has(childKey(group.parent, child)),
      ),
    }))
    .filter((group) => group.children.length > 0);

  return (
    <div className="gap-space-md flex flex-col">
      <div className="gap-space-2xs flex flex-col">
        <span className="bg-tint text-ink-soft rounded-corner type-kicker px-space-2xs py-space-2xs w-fit">
          Step 2 of 2 · Review
        </span>
        <h3 className="type-control">Review proposed groups</h3>
        <p className="text-ink-soft type-meta">
          Accept or reject each proposed shelf, and drop any child that
          doesn&apos;t fit. Nothing is applied until you confirm.
        </p>
      </div>

      <div className="gap-space-md flex flex-col">
        {suggestions.map((group) => {
          const isRejected = rejected.has(group.parent);
          return (
            <section
              key={group.parent}
              className={cn(
                "border-rule rounded-corner border transition-colors",
                isRejected && "text-ink-soft",
              )}
            >
              <header className="border-rule-soft gap-space-xs px-space-sm py-space-xs flex items-center justify-between border-b">
                <h4 className="type-meta">{group.parent}</h4>
                <Button
                  size="sm"
                  variant={isRejected ? "secondary" : "ghost"}
                  onClick={() =>
                    setRejected((prev) => toggle(prev, group.parent))
                  }
                >
                  {isRejected ? "Rejected — restore" : "Reject"}
                </Button>
              </header>
              <ul className="divide-rule-soft px-space-sm divide-y">
                {group.children.map((child) => {
                  const key = childKey(group.parent, child);
                  const dropped = droppedChildren.has(key);
                  return (
                    <li
                      key={child}
                      className="type-meta gap-space-xs py-space-xs flex items-center"
                    >
                      <span
                        className={cn(
                          "min-w-0 flex-1 truncate",
                          dropped && "text-ink-soft line-through",
                        )}
                      >
                        {child}
                      </span>
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label={
                          dropped ? `Restore ${child}` : `Drop ${child}`
                        }
                        disabled={isRejected}
                        onClick={() =>
                          setDroppedChildren((prev) => toggle(prev, key))
                        }
                      >
                        {dropped ? <Check /> : <X />}
                      </Button>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>

      <div className="gap-space-xs flex items-center justify-end">
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          disabled={isPending || surviving.length === 0}
          onClick={() => onApply(surviving)}
        >
          Apply {surviving.length} group{surviving.length === 1 ? "" : "s"}
        </Button>
      </div>
    </div>
  );
}
