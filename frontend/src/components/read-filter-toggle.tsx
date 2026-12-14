"use client";

import { Circle, CircleCheckBig } from "lucide-react";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { ReadFilter } from "@/lib/types";

interface ReadFilterToggleProps {
  value: ReadFilter;
  onChange: (value: ReadFilter) => void;
  className?: string;
}

/** Two-segment "Unread | Read" filter control with a sliding underline. Presentational only — the parent owns placement. */
export function ReadFilterToggle({
  value,
  onChange,
  className,
}: ReadFilterToggleProps) {
  return (
    <ToggleGroup
      type="single"
      value={value}
      onValueChange={(next) => {
        // Radix fires "" on re-clicking the active item (deselect) — ignore it
        // so the filter can never become unset.
        if (next === "unread" || next === "read") {
          onChange(next);
        }
      }}
      aria-label="Filter articles by read state"
      className={className}
    >
      <ToggleGroupItem value="unread">
        <Circle className="fill-accent text-accent size-3.5" />
        Unread
      </ToggleGroupItem>
      <ToggleGroupItem value="read">
        <CircleCheckBig className="size-3.5" />
        Read
      </ToggleGroupItem>
    </ToggleGroup>
  );
}
