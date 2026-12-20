import * as React from "react";

import { cn } from "@/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "file:text-ink placeholder:text-ink-soft aria-invalid:border-danger border-ink-soft bg-tint-soft type-control file:type-control px-space-sm py-space-xs duration-quick disabled:opacity-disabled min-h-11 w-full min-w-0 rounded-none border-0 border-b transition-colors file:inline-flex file:h-6 file:border-0 file:bg-transparent file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
