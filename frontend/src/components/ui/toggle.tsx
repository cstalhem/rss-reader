"use client";

import * as React from "react";
import { cva } from "class-variance-authority";
import { Toggle as TogglePrimitive } from "radix-ui";

import { HIT_AREA } from "@/lib/constants";
import { cn } from "@/lib/utils";

const toggleVariants = cva(
  `${HIT_AREA} inline-flex h-8 min-w-11 items-center justify-center gap-space-2xs px-space-sm type-control font-medium whitespace-nowrap text-ink-soft transition-colors duration-quick hover:text-ink disabled:pointer-events-none disabled:opacity-disabled data-[state=on]:text-ink [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4`,
);

function Toggle({
  className,
  ...props
}: React.ComponentProps<typeof TogglePrimitive.Root>) {
  return (
    <TogglePrimitive.Root
      data-slot="toggle"
      className={cn(toggleVariants(), className)}
      {...props}
    />
  );
}

export { Toggle, toggleVariants };
