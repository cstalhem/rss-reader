import * as React from "react";

import { cn } from "@/lib/utils";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "border-rule placeholder:text-ink-soft aria-invalid:border-danger dark:bg-rule/30 rounded-corner type-control flex field-sizing-content min-h-16 w-full border bg-transparent px-3 py-2 transition-[color,box-shadow] disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
