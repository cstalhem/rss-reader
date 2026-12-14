"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, ChevronLeft } from "lucide-react";

import { useIsMobile } from "@/hooks/use-mobile";
import { useCategoryUnseenCount } from "@/hooks/useCategoryUnseenCount";
import { Button } from "@/components/ui/button";
import { SettingsNavBadge } from "@/components/settings-nav-badge";
import { SETTINGS_SECTIONS } from "@/lib/settings-sections";
import { cn } from "@/lib/utils";

/**
 * Settings chrome (issue #98 "Shell B" decision, approved via
 * `app/prototype/categories/shell-b.tsx`): desktop md+ is a persistent left
 * nav rail beside a content pane; phone <md drills into a full-width section
 * page with a back affordance. Breakpoint driven, not a user toggle.
 *
 * Rendered once by `app/settings/layout.tsx`; `children` is the active
 * route segment's page content, including `/settings` itself (see
 * `SettingsHome`) — no redirect, no special-cased index content here.
 *
 * The rail's nav badge counts are keyed by section id
 * (`badgeCounts[section.id]`). The shell is a client component, so it fetches
 * the counts itself rather than threading a prop down from the server
 * `layout.tsx`.
 */
type BadgeCounts = Partial<Record<string, number>>;

export function SettingsShell({ children }: { children: React.ReactNode }) {
  const isMobile = useIsMobile();
  const { data: categoryUnseen } = useCategoryUnseenCount();
  const badgeCounts: BadgeCounts = { categories: categoryUnseen?.count };

  return isMobile ? (
    <PhoneDrillIn>{children}</PhoneDrillIn>
  ) : (
    <DesktopRail badgeCounts={badgeCounts}>{children}</DesktopRail>
  );
}

function DesktopRail({
  children,
  badgeCounts,
}: {
  children: React.ReactNode;
  badgeCounts: BadgeCounts;
}) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen w-full items-stretch justify-center">
      <nav className="bg-paper border-rule px-space-md py-space-xl w-56 shrink-0 border-r">
        <Link
          href="/"
          className="text-ink-soft hover:bg-tint/50 hover:text-ink rounded-corner type-meta mb-space-md gap-space-xs py-space-xs pr-space-xs pl-space-md flex items-center text-left transition-colors"
        >
          <ArrowLeft className="size-4 shrink-0" />
          <span>Back to reading</span>
        </Link>
        <h1 className="text-ink-soft type-kicker mb-space-sm px-space-xs">
          Settings
        </h1>
        <ul className="gap-space-2xs flex flex-col">
          {SETTINGS_SECTIONS.map((section) => {
            const isActive = pathname.startsWith(section.href);
            return (
              <li key={section.id}>
                <Link
                  href={section.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "rounded-corner type-meta gap-space-xs py-space-xs pr-space-xs pl-space-md relative flex w-full items-center text-left transition-colors",
                    isActive
                      ? "bg-tint text-ink font-medium"
                      : "text-ink-soft hover:bg-tint/50 hover:text-ink",
                  )}
                >
                  {isActive && (
                    <span
                      className="bg-accent-strong absolute top-1/2 left-0 h-4 w-0.5 -translate-y-1/2 rounded-full"
                      aria-hidden
                    />
                  )}
                  <section.icon className="size-4 shrink-0" />
                  <span className="flex-1">{section.label}</span>
                  <SettingsNavBadge count={badgeCounts[section.id]} />
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <main className="px-space-md py-space-xl max-w-3xl min-w-0 flex-1">
        {children}
      </main>
    </div>
  );
}

function PhoneDrillIn({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isIndex = pathname === "/settings";

  return (
    <div className="px-space-md py-space-lg mx-auto w-full max-w-3xl">
      {isIndex ? (
        <Link
          href="/"
          className="text-ink-soft hover:bg-tint/50 hover:text-ink rounded-corner type-meta mb-space-md -ml-space-xs gap-space-xs py-space-xs pr-space-xs pl-space-xs flex w-fit items-center text-left transition-colors"
        >
          <ArrowLeft className="size-4 shrink-0" />
          <span>Back to reading</span>
        </Link>
      ) : (
        <Button
          variant="ghost"
          size="sm"
          className="mb-space-md -ml-space-xs self-start"
          onClick={() => router.push("/settings")}
        >
          <ChevronLeft /> Back
        </Button>
      )}
      {children}
    </div>
  );
}
