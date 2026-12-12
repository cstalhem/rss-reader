import * as React from "react";

import { cn } from "@/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "border-rule file:text-ink placeholder:text-ink-soft focus-visible:border-accent focus-visible:ring-accent/50 disabled:bg-rule/50 aria-invalid:border-danger aria-invalid:ring-danger/20 dark:bg-rule/30 dark:disabled:bg-rule/80 dark:aria-invalid:border-danger/50 dark:aria-invalid:ring-danger/40 rounded-corner h-8 w-full min-w-0 border bg-transparent px-2.5 py-1 text-base transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium focus-visible:ring-3 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:ring-3 md:text-sm",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
