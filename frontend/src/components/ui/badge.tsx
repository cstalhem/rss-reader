import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full border border-transparent px-2 py-0.5 type-control font-medium whitespace-nowrap transition-[color,box-shadow] aria-invalid:border-danger [&>svg]:pointer-events-none [&>svg]:size-3",
  {
    variants: {
      variant: {
        default: "bg-accent-strong text-paper [a&]:hover:bg-accent-strong/90",
        secondary: "bg-tint text-ink [a&]:hover:bg-tint/90",
        destructive:
          "bg-danger text-paper dark:bg-danger/60 [a&]:hover:bg-danger/90",
        outline: "border-rule text-ink [a&]:hover:bg-tint [a&]:hover:text-ink",
        ghost: "[a&]:hover:bg-tint [a&]:hover:text-ink",
        link: "text-accent underline-offset-4 [a&]:hover:underline",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

function Badge({
  className,
  variant = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span";

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
