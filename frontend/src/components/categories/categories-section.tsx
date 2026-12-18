"use client";

import { useState } from "react";

import { useCategoryUnseenCount } from "@/hooks/useCategoryUnseenCount";
import { SettingsNavBadge } from "@/components/settings-nav-badge";
import { cn } from "@/lib/utils";

import { ManageTab } from "./manage-tab";
import { TriageTab } from "./triage-tab";

type Tab = "triage" | "manage";

const TABS: { key: Tab; label: string }[] = [
  { key: "triage", label: "Triage" },
  { key: "manage", label: "Manage" },
];

/** The Categories settings section — a lightweight button tab bar hosting the
 * Triage and Manage views (no shadcn Tabs dep). Defaults to Triage. */
export function CategoriesSection() {
  const [tab, setTab] = useState<Tab>("triage");
  const { data: unseen } = useCategoryUnseenCount();
  const triageCount = unseen?.count ?? 0;

  return (
    <div className="gap-space-md flex flex-col">
      <h2 className="type-title">Categories</h2>

      <div
        role="tablist"
        aria-label="Categories views"
        className="border-rule gap-space-2xs flex border-b"
      >
        {TABS.map((t) => {
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.key)}
              className={cn(
                "type-meta gap-space-2xs px-space-sm py-space-xs -mb-px flex items-center border-b-2 transition-colors",
                active
                  ? "border-accent text-ink weight-active"
                  : "text-ink-soft hover:text-ink border-transparent",
              )}
            >
              {t.label}
              {t.key === "triage" && <SettingsNavBadge count={triageCount} />}
            </button>
          );
        })}
      </div>

      {tab === "triage" ? <TriageTab /> : <ManageTab />}
    </div>
  );
}
