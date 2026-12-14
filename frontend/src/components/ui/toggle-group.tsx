"use client";

import * as React from "react";
import { ToggleGroup as ToggleGroupPrimitive } from "radix-ui";

import { cn } from "@/lib/utils";
import { toggleVariants } from "@/components/ui/toggle";

/** A row of text options. One underline element slides to the selected item. */
function ToggleGroup({
  className,
  children,
  ...props
}: React.ComponentProps<typeof ToggleGroupPrimitive.Root>) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const underlineRef = React.useRef<HTMLSpanElement>(null);

  React.useLayoutEffect(() => {
    const root = rootRef.current;
    const underline = underlineRef.current;
    if (!root || !underline) return;

    // The selection lives inside Radix when the group is uncontrolled, so
    // read it from the DOM and follow its changes.
    const place = () => {
      const on = root.querySelector<HTMLElement>(
        "[data-slot=toggle-group-item][data-state=on]",
      );
      underline.style.opacity = on ? "1" : "0";
      if (!on) return;
      underline.style.width = `${on.offsetWidth}px`;
      underline.style.transform = `translateX(${on.offsetLeft}px)`;
    };
    place();
    const observer = new MutationObserver(place);
    observer.observe(root, {
      attributes: true,
      attributeFilter: ["data-state"],
      subtree: true,
    });
    const resize = new ResizeObserver(place);
    resize.observe(root);
    return () => {
      observer.disconnect();
      resize.disconnect();
    };
  }, []);

  return (
    <ToggleGroupPrimitive.Root
      ref={rootRef}
      data-slot="toggle-group"
      className={cn("relative flex w-fit items-center", className)}
      {...props}
    >
      {children}
      <span
        ref={underlineRef}
        aria-hidden
        data-slot="toggle-group-underline"
        className="bg-accent duration-settle ease-standard pointer-events-none absolute bottom-0 left-0 h-0.5 opacity-0 transition-[transform,width,opacity]"
      />
    </ToggleGroupPrimitive.Root>
  );
}

function ToggleGroupItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof ToggleGroupPrimitive.Item>) {
  return (
    <ToggleGroupPrimitive.Item
      data-slot="toggle-group-item"
      className={cn(toggleVariants(), "shrink-0", className)}
      {...props}
    >
      {children}
    </ToggleGroupPrimitive.Item>
  );
}

export { ToggleGroup, ToggleGroupItem };
