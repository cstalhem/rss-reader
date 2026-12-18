"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

import { ReadFilterToggle } from "@/components/read-filter-toggle";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import type { ReadFilter } from "@/lib/types";

/** The parts that drifted, as judged (`?as=built` shows the branch). */
function PartsBody() {
  const [filter, setFilter] = useState<ReadFilter>("unread");
  const built = useSearchParams().get("as") === "built";
  return (
    <div className={built ? "bp-parts" : "bp bp-parts"}>
      <p className="type-kicker">{built ? "As built" : "As judged"}</p>
      <div>
        <Badge>Technology</Badge>
        <Badge>Energy policy</Badge>
        <Badge variant="count">12</Badge>
      </div>
      <div>
        <Badge>Plain label</Badge>
        <Badge variant="secondary">Tinted</Badge>
        <Badge variant="outline">Outlined</Badge>
      </div>
      <Field orientation="horizontal">
        <FieldLabel htmlFor="p-a">Aggregator feed</FieldLabel>
        <Switch id="p-a" defaultChecked />
      </Field>
      <Field orientation="horizontal">
        <FieldLabel htmlFor="p-b">Fetch full article</FieldLabel>
        <Switch id="p-b" />
      </Field>
      <div>
        <Checkbox defaultChecked />{" "}
        <span className="type-control">Technology</span>
      </div>
      <div>
        <Checkbox /> <span className="type-control">Celebrity news</span>
      </div>
      <ReadFilterToggle value={filter} onChange={setFilter} />
    </div>
  );
}

export default function Parts() {
  return (
    <Suspense>
      <PartsBody />
    </Suspense>
  );
}
