import * as React from "react";

import { cn } from "@/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "border-rule file:text-ink placeholder:text-ink-soft disabled:bg-rule/50 aria-invalid:border-danger dark:bg-rule/30 dark:disabled:bg-rule/80 dark:aria-invalid:border-danger/50 rounded-corner type-control file:type-control h-8 w-full min-w-0 border bg-transparent px-2.5 py-1 transition-colors file:inline-flex file:h-6 file:border-0 file:bg-transparent file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
