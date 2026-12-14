import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";

import { cn } from "@/lib/utils";

const HIT_AREA =
  "relative after:absolute after:top-1/2 after:left-1/2 after:size-full after:min-h-11 after:min-w-11 after:-translate-x-1/2 after:-translate-y-1/2 after:content-['']";

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-corner border border-transparent bg-clip-padding type-control font-medium whitespace-nowrap transition-colors duration-quick select-none active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-ink text-paper hover:bg-ink/85",
        secondary:
          "border-ink bg-transparent text-ink hover:bg-tint aria-expanded:bg-tint dark:border-ink-soft dark:bg-raised dark:hover:bg-tint",
        ghost: "text-ink hover:bg-tint aria-expanded:bg-tint",
        destructive:
          "border-danger bg-transparent text-danger hover:bg-danger-wash",
      },
      size: {
        default:
          "h-11 gap-space-xs px-space-md has-data-[icon=inline-end]:pr-space-sm has-data-[icon=inline-start]:pl-space-sm",
        sm: `${HIT_AREA} h-8 gap-space-2xs px-space-sm has-data-[icon=inline-end]:pr-space-xs has-data-[icon=inline-start]:pl-space-xs [&_svg:not([class*='size-'])]:size-3.5`,
        icon: "size-11",
        "icon-sm": `${HIT_AREA} h-8 w-8`,
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : "button";

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
