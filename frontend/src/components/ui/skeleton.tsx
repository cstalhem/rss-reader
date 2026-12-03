import { cn } from "@/lib/utils";

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn("bg-tint rounded-corner animate-pulse", className)}
      {...props}
    />
  );
}

export { Skeleton };
