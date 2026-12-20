import * as React from "react";

import { cn } from "@/lib/utils";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "placeholder:text-ink-soft aria-invalid:border-danger border-ink-soft bg-tint-soft type-control px-space-sm py-space-xs duration-quick disabled:opacity-disabled flex field-sizing-content min-h-11 w-full rounded-none border-0 border-b transition-colors disabled:cursor-not-allowed",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
