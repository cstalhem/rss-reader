"use client";

import { useState } from "react";

import { ResponsiveModal } from "@/components/responsive-modal";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import type { Category } from "@/lib/types";

export type GroupTarget =
  { kind: "new"; name: string } | { kind: "existing"; id: number };

/** Modal to name a new group or pick an existing one for the selected categories. */
export function GroupModal({
  open,
  count,
  parents,
  isPending,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  count: number;
  parents: Category[];
  isPending: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (target: GroupTarget) => void;
}) {
  const [name, setName] = useState("");
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setName("");
  }

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      title={`Group ${count} categor${count === 1 ? "y" : "ies"}`}
    >
      <div className="gap-space-md flex flex-col">
        <form
          className="gap-space-xs flex flex-col"
          onSubmit={(event) => {
            event.preventDefault();
            if (name.trim().length > 0) {
              onConfirm({ kind: "new", name: name.trim() });
            }
          }}
        >
          <Field>
            <FieldLabel htmlFor="group-name">New group name</FieldLabel>
            <div className="gap-space-xs flex">
              <Input
                id="group-name"
                autoFocus
                placeholder="e.g. Hardware & Devices"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
              <Button
                type="submit"
                disabled={isPending || name.trim().length === 0}
              >
                Create
              </Button>
            </div>
          </Field>
        </form>
        {parents.length > 0 && (
          <>
            <Separator />
            <div className="gap-space-xs flex flex-col">
              <span className="text-ink-soft type-meta">
                Or add to an existing group
              </span>
              <ul className="flex flex-col">
                {parents.map((parent) => (
                  <li key={parent.id}>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() =>
                        onConfirm({ kind: "existing", id: parent.id })
                      }
                      className="hover:bg-tint rounded-corner type-meta px-space-xs py-space-xs disabled:opacity-disabled flex w-full items-center text-left"
                    >
                      {parent.display_name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
      </div>
    </ResponsiveModal>
  );
}
