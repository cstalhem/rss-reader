"use client";

import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function ToastButtons() {
  return (
    <div className="gap-space-xs flex flex-wrap">
      <Button variant="secondary" onClick={() => toast("A plain message")}>
        Plain
      </Button>
      <Button
        variant="secondary"
        onClick={() => toast.success("Feed added", { description: "12 new" })}
      >
        Success
      </Button>
      <Button variant="secondary" onClick={() => toast.warning("Check this")}>
        Warning
      </Button>
      <Button
        variant="secondary"
        onClick={() => toast.info("For your information")}
      >
        Info
      </Button>
      <Button
        variant="secondary"
        onClick={() => toast.error("Something failed")}
      >
        Error
      </Button>
      <Button
        variant="secondary"
        onClick={() => toast.loading("Fetching feeds")}
      >
        Loading
      </Button>
    </div>
  );
}
