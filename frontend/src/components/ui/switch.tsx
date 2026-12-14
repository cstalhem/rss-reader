"use client";

import * as React from "react";
import { CheckIcon } from "lucide-react";
import { Switch as SwitchPrimitive } from "radix-ui";

import { cn } from "@/lib/utils";

const HIT_AREA =
  "relative after:absolute after:top-1/2 after:left-1/2 after:size-full after:min-h-11 after:min-w-11 after:-translate-x-1/2 after:-translate-y-1/2 after:content-['']";

function Switch({
  className,
  size = "default",
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root> & {
  size?: "sm" | "default";
}) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-size={size}
      className={cn(
        HIT_AREA,
        "peer group/switch rounded-corner border-ink-soft duration-quick data-[state=checked]:border-checked data-[state=checked]:bg-checked inline-flex shrink-0 items-center border bg-transparent transition-colors disabled:cursor-not-allowed disabled:opacity-50 data-[size=default]:h-6 data-[size=default]:w-10 data-[size=sm]:h-4 data-[size=sm]:w-7",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          "rounded-corner bg-ink-soft text-checked duration-settle ease-standard data-[state=checked]:bg-paper pointer-events-none grid place-content-center transition-transform group-data-[size=default]/switch:size-5 group-data-[size=sm]/switch:size-3 group-data-[size=default]/switch:data-[state=checked]:translate-x-[18px] group-data-[size=sm]/switch:data-[state=checked]:translate-x-3.5 data-[state=unchecked]:translate-x-0",
        )}
      >
        <CheckIcon className="hidden size-3 group-data-[size=sm]/switch:size-2.5 group-data-[state=checked]/switch:block" />
      </SwitchPrimitive.Thumb>
    </SwitchPrimitive.Root>
  );
}

export { Switch };
