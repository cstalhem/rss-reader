import { notFound } from "next/navigation";
import { InboxIcon, PlusIcon, ThumbsDown, ThumbsUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLegend,
  FieldSet,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { ToastButtons } from "./toast-buttons";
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

const BUTTON_VARIANTS = [
  "default",
  "secondary",
  "ghost",
  "destructive",
] as const;
const BUTTON_SIZES = ["default", "sm"] as const;
const ICON_SIZES = ["icon", "icon-sm"] as const;
const BADGE_VARIANTS = ["default", "secondary", "outline", "count"] as const;

function Specimen({
  name,
  title,
  children,
}: {
  name: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section data-section={name} className="gap-space-md flex flex-col">
      <h2 className="type-kicker text-ink-soft">{title}</h2>
      {children}
    </section>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return (
    <div className="gap-space-sm flex flex-wrap items-center">{children}</div>
  );
}

const TEXT_ROLES = [
  ["nameplate", "type-nameplate", "RSS Reader"],
  ["masthead", "type-masthead", "The Daily Reader"],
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
        <p
          tabIndex={0}
          className="type-control rounded-corner px-space-sm py-space-xs self-start"
        >
          Focus ring
        </p>
        <div className="gap-space-xs flex items-center self-start">
          <span
            aria-hidden
            className="bg-accent-strong rounded-corner size-space-xl"
          />
          <p className="type-control">Primary fill</p>
        </div>
        <div className="gap-space-xs flex flex-col self-start">
          <p className="type-meta border-rule-soft py-space-xs border-b">
            Soft rule
          </p>
          <p className="type-meta bg-tint-soft rounded-corner px-space-sm py-space-xs">
            Soft tint
          </p>
        </div>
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

      <Specimen name="button" title="Button">
        {BUTTON_VARIANTS.map((variant) => (
          <Row key={variant}>
            {BUTTON_SIZES.map((size) => (
              <Button key={size} variant={variant} size={size}>
                {variant} {size}
              </Button>
            ))}
            {ICON_SIZES.map((size) => (
              <Button
                key={size}
                variant={variant}
                size={size}
                aria-label={`${variant} ${size}`}
              >
                <PlusIcon />
              </Button>
            ))}
            <Button variant={variant} disabled>
              {variant} disabled
            </Button>
          </Row>
        ))}
      </Specimen>

      <Specimen name="badge" title="Badge">
        <Row>
          {BADGE_VARIANTS.map((variant) => (
            <Badge key={variant} variant={variant}>
              {variant === "count" ? "12" : variant}
            </Badge>
          ))}
        </Row>
      </Specimen>

      <Specimen name="input" title="Input">
        <Input placeholder="Default" />
        <Input defaultValue="With a value" />
        <Input placeholder="Disabled" disabled />
        <Input defaultValue="Invalid" aria-invalid />
      </Specimen>

      <Specimen name="textarea" title="Textarea">
        <Textarea placeholder="Default" />
        <Textarea placeholder="Disabled" disabled />
        <Textarea defaultValue="Invalid" aria-invalid />
      </Specimen>

      <Specimen name="select" title="Select">
        <Select defaultValue="a">
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="a">Option A</SelectItem>
            <SelectItem value="b">Option B</SelectItem>
          </SelectContent>
        </Select>
        <Select disabled>
          <SelectTrigger>
            <SelectValue placeholder="Disabled" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="a">Option A</SelectItem>
          </SelectContent>
        </Select>
        <Select>
          <SelectTrigger aria-invalid>
            <SelectValue placeholder="Invalid" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="a">Option A</SelectItem>
          </SelectContent>
        </Select>
      </Specimen>

      <Specimen name="field" title="Field with label">
        <Field>
          <FieldLabel htmlFor="specimen-feed">Feed address</FieldLabel>
          <Input id="specimen-feed" placeholder="https://example.com/feed" />
          <FieldDescription>Help text sits under the field.</FieldDescription>
        </Field>
        <Field data-invalid>
          <FieldLabel htmlFor="specimen-bad">Invalid field</FieldLabel>
          <Input id="specimen-bad" defaultValue="not a feed" aria-invalid />
          <FieldError>That is not a feed address.</FieldError>
        </Field>
        <Field data-disabled>
          <FieldLabel htmlFor="specimen-off">Disabled field</FieldLabel>
          <Input id="specimen-off" disabled />
        </Field>
        <Field orientation="horizontal">
          <FieldLabel htmlFor="specimen-wide">Horizontal field</FieldLabel>
          <Input id="specimen-wide" />
        </Field>
        {(["legend", "label"] as const).map((variant) => (
          <FieldSet key={variant}>
            <FieldLegend variant={variant}>Legend, {variant} style</FieldLegend>
            <Field orientation="horizontal">
              <Checkbox id={`specimen-${variant}`} />
              <FieldLabel htmlFor={`specimen-${variant}`}>An option</FieldLabel>
            </Field>
          </FieldSet>
        ))}
        <FieldGroup>
          <Field orientation="responsive">
            <FieldLabel htmlFor="specimen-resp">Responsive field</FieldLabel>
            <Input id="specimen-resp" />
          </Field>
        </FieldGroup>
      </Specimen>

      <Specimen name="switch" title="Switch">
        <Row>
          <Switch aria-label="Off" />
          <Switch aria-label="On" defaultChecked />
          <Switch aria-label="Small" size="sm" />
          <Switch aria-label="Disabled" disabled />
          <Switch aria-label="Disabled on" disabled defaultChecked />
        </Row>
      </Specimen>

      <Specimen name="checkbox" title="Checkbox">
        <Row>
          <Checkbox aria-label="Unchecked" />
          <Checkbox aria-label="Checked" defaultChecked />
          <Checkbox aria-label="Invalid" aria-invalid />
          <Checkbox aria-label="Disabled" disabled />
          <Checkbox aria-label="Disabled checked" disabled defaultChecked />
        </Row>
      </Specimen>

      <Specimen name="toggle-group" title="Toggle group">
        <ToggleGroup type="single" defaultValue="unread">
          <ToggleGroupItem value="all">All</ToggleGroupItem>
          <ToggleGroupItem value="unread">Unread</ToggleGroupItem>
          <ToggleGroupItem value="read">Read</ToggleGroupItem>
        </ToggleGroup>
        <ToggleGroup type="single" defaultValue="up" aria-label="Rating">
          <ToggleGroupItem value="down" aria-label="Thumbs down">
            <ThumbsDown />
          </ToggleGroupItem>
          <ToggleGroupItem value="up" aria-label="Thumbs up">
            <ThumbsUp />
          </ToggleGroupItem>
        </ToggleGroup>
        <ToggleGroup type="single" defaultValue="all" disabled>
          <ToggleGroupItem value="all">All</ToggleGroupItem>
          <ToggleGroupItem value="unread">Unread</ToggleGroupItem>
        </ToggleGroup>
      </Specimen>

      <Specimen name="dropdown-menu" title="Dropdown menu">
        <DropdownMenu open modal={false}>
          <DropdownMenuTrigger className="type-control rounded-corner px-space-sm py-space-xs self-start border">
            Menu
          </DropdownMenuTrigger>
          <DropdownMenuContent forceMount>
            <DropdownMenuItem className="bg-tint">Hovered row</DropdownMenuItem>
            <DropdownMenuItem>Plain row</DropdownMenuItem>
            <DropdownMenuItem inset>Inset row</DropdownMenuItem>
            <DropdownMenuItem disabled>Disabled row</DropdownMenuItem>
            <DropdownMenuItem variant="destructive">
              Destructive row
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <div className="h-space-3xl my-space-3xl" />
        <div className="h-space-3xl" />
      </Specimen>

      <Specimen name="command" title="Command">
        <Command className="border">
          <CommandInput placeholder="Search feeds" />
          <CommandList>
            <CommandEmpty>No results.</CommandEmpty>
            <CommandGroup heading="Feeds">
              <CommandItem>
                Example Feed <CommandShortcut>⌘1</CommandShortcut>
              </CommandItem>
              <CommandItem>Another Feed</CommandItem>
              <CommandItem disabled>Disabled feed</CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
      </Specimen>

      <Specimen name="dialog" title="Dialog">
        <Row>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="secondary">Open dialog</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Delete this feed?</DialogTitle>
                <DialogDescription>
                  Its articles stay until you clear them.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="ghost">Cancel</Button>
                <Button variant="destructive">Delete</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </Row>
      </Specimen>

      <Specimen name="drawer" title="Drawer">
        <Row>
          <Drawer>
            <DrawerTrigger asChild>
              <Button variant="secondary">Open drawer</Button>
            </DrawerTrigger>
            <DrawerContent>
              <DrawerHeader>
                <DrawerTitle>Filter articles</DrawerTitle>
                <DrawerDescription>Pick what to show.</DrawerDescription>
              </DrawerHeader>
              <DrawerFooter>
                <DrawerClose asChild>
                  <Button variant="ghost">Cancel</Button>
                </DrawerClose>
                <Button>Apply</Button>
              </DrawerFooter>
            </DrawerContent>
          </Drawer>
        </Row>
      </Specimen>

      <Specimen name="toast" title="Toast">
        <ToastButtons />
      </Specimen>

      <Specimen name="empty" title="Empty state">
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia>
              <InboxIcon />
            </EmptyMedia>
            <EmptyTitle>Plain media</EmptyTitle>
          </EmptyHeader>
        </Empty>
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <InboxIcon />
            </EmptyMedia>
            <EmptyTitle>Nothing to read</EmptyTitle>
            <EmptyDescription>New articles show up here.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button>Add a feed</Button>
          </EmptyContent>
        </Empty>
      </Specimen>

      <Specimen name="skeleton" title="Skeleton">
        <div className="gap-space-xs flex flex-col">
          <Skeleton className="h-space-md w-full" />
          <Skeleton className="h-space-md w-full" />
        </div>
      </Specimen>

      <Specimen name="separator" title="Separator">
        <Separator />
        <div className="gap-space-sm h-space-xl flex items-center">
          <span className="type-meta">Left</span>
          <Separator orientation="vertical" />
          <span className="type-meta">Right</span>
        </div>
      </Specimen>

      <Specimen name="collapsible" title="Collapsible">
        <Collapsible>
          <CollapsibleTrigger asChild>
            <Button variant="ghost">Show more</Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="type-body">
            The hidden part.
          </CollapsibleContent>
        </Collapsible>
        <Collapsible defaultOpen>
          <CollapsibleTrigger asChild>
            <Button variant="ghost">Open by default</Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="type-body">
            Already showing.
          </CollapsibleContent>
        </Collapsible>
      </Specimen>
    </main>
  );
}
