import { notFound } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// Dev only: every colour role and text role in use, on one page.
const STATUSES = [
  { tone: "success", text: "Saved", classes: "bg-success-wash text-success" },
  {
    tone: "warning",
    text: "Check this",
    classes: "bg-warning-wash text-warning",
  },
  {
    tone: "info",
    text: "For your information",
    classes: "bg-info-wash text-info",
  },
  {
    tone: "danger",
    text: "Something failed",
    classes: "bg-danger-wash text-danger",
  },
];

const TEXT_ROLES = [
  ["nameplate", "type-nameplate", "RSS Reader"],
  ["headline", "type-headline", "A headline for the lead story"],
  ["heading", "type-heading", "A section heading"],
  ["title", "type-title", "An article title in a list"],
  [
    "standfirst",
    "type-standfirst",
    "A standfirst sets up the article in a sentence or two.",
  ],
  [
    "body",
    "type-body",
    "Body text is what the reader spends most of their time on.",
  ],
  [
    "excerpt",
    "type-excerpt",
    "An excerpt under a title in the list, shorter than the body.",
  ],
  ["control", "type-control", "Control label"],
  ["meta", "type-meta", "Example Feed · 3 h ago · 4 min"],
  ["kicker", "type-kicker", "Kicker"],
  ["code", "type-code", "const role = 'code';"],
] as const;

export default function SpecimenPage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <main className="gap-space-2xl p-gutter mx-auto flex w-full flex-col">
      <section className="gap-space-md flex flex-col">
        <h2 className="type-kicker text-ink-soft">Colour roles</h2>

        <div className="gap-space-xs flex flex-col">
          <p className="type-meta text-ink-soft">Open menu</p>
          <DropdownMenu open modal={false}>
            <DropdownMenuTrigger className="type-control rounded-corner px-space-sm py-space-xs self-start border">
              Menu
            </DropdownMenuTrigger>
            <DropdownMenuContent forceMount>
              <DropdownMenuItem className="bg-tint">
                Hovered row
              </DropdownMenuItem>
              <DropdownMenuItem>Plain row</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <div className="h-space-3xl" />
        </div>

        <div className="gap-space-xs flex flex-col">
          {STATUSES.map((s) => (
            <p
              key={s.tone}
              data-status={s.tone}
              className={`type-control rounded-corner px-space-sm py-space-xs ${s.classes}`}
            >
              <span>{s.text}</span>
            </p>
          ))}
        </div>

        <p className="type-body">
          Some <span className="bg-highlight">Highlighted text</span> in a
          paragraph, and{" "}
          <a href="#specimen" className="text-accent underline">
            A link
          </a>
          .
        </p>
        <p className="type-kicker text-note">Editorial label</p>
        {/* ring-3: the one raw size left, recorded in #208 D2 */}
        <p className="type-control rounded-corner border-accent ring-accent/50 px-space-sm py-space-xs self-start border ring-3">
          Focus ring
        </p>
        <p className="type-control bg-accent-strong rounded-corner text-paper px-space-sm py-space-xs self-start">
          Primary fill
        </p>
        <p className="type-meta text-ink-soft">
          Ink, soft ink, rules and the paper and raised surfaces appear
          throughout the page.
        </p>
      </section>

      <section data-section="text-roles" className="gap-space-md flex flex-col">
        <h2 className="type-kicker text-ink-soft">Text roles</h2>
        {TEXT_ROLES.map(([role, cls, sample]) => (
          <div
            key={role}
            className="gap-space-2xs pt-space-sm flex flex-col border-t"
          >
            <span className="type-meta text-ink-soft">{role}</span>
            <p className={cls}>{sample}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
