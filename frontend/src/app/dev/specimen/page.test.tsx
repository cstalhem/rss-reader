import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import SpecimenPage from "@/app/dev/specimen/page";

// cmdk measures its list with a ResizeObserver, which jsdom lacks.
beforeAll(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  vi.unstubAllEnvs();
});

const TEXT_ROLES = [
  "nameplate",
  "headline",
  "heading",
  "title",
  "standfirst",
  "body",
  "excerpt",
  "control",
  "meta",
  "kicker",
  "code",
];

const PRIMITIVES = [
  "button",
  "badge",
  "input",
  "textarea",
  "select",
  "field",
  "switch",
  "checkbox",
  "toggle-group",
  "dropdown-menu",
  "command",
  "dialog",
  "drawer",
  "toast",
  "empty",
  "skeleton",
  "separator",
  "collapsible",
];

function section(name: string) {
  const el = document.querySelector<HTMLElement>(`[data-section=${name}]`);
  if (!el) throw new Error(`no section for ${name}`);
  return el;
}

describe("specimen page", () => {
  it("shows every colour role in use on the dev server", () => {
    render(<SpecimenPage />);

    // An open menu (in the dropdown menu section): the raised surface with a
    // hovered row on the tint.
    const menu = screen.getByRole("menu");
    expect(menu).toBeVisible();
    expect(
      within(menu).getByText("Hovered row").closest("[role=menuitem]"),
    ).toHaveClass("bg-tint");

    // The four status messages, each on its wash.
    for (const [text, tone] of [
      ["Saved", "success"],
      ["Check this", "warning"],
      ["For your information", "info"],
      ["Something failed", "danger"],
    ] as const) {
      const message = screen.getByText(text).closest("[data-status]");
      expect(message).toHaveClass(`bg-${tone}-wash`, `text-${tone}`);
    }

    // Highlighted text, the note colour on a label, the accent on a link,
    // and a focus ring.
    expect(screen.getByText("Highlighted text")).toHaveClass("bg-highlight");
    expect(screen.getByText("Editorial label")).toHaveClass("text-note");
    expect(screen.getByRole("link", { name: "A link" })).toHaveClass(
      "text-accent",
    );
    expect(screen.getByText("Focus ring")).toHaveClass("ring-accent/50");

    // The accent-strong fill with paper text on it.
    expect(screen.getByText("Primary fill")).toHaveClass(
      "bg-accent-strong",
      "text-paper",
    );
  });

  it("uses only the project's spacing and text names", () => {
    const source = readFileSync(
      join(process.cwd(), "src/app/dev/specimen/page.tsx"),
      "utf8",
    );
    const classes =
      source.match(/(?<=["'`\s])[\w.:/[\]-]*[\w\]-]+(?=[\s"'`])/g) ?? [];
    const spacing =
      /^(?:-?(?:p|px|py|pt|pr|pb|pl|m|mx|my|mt|mr|mb|ml|gap|gap-x|gap-y|space-x|space-y))-(.+)$/;
    const sizes = /^text-(?:xs|sm|base|lg|xl|[2-9]xl)$/;
    const ok = /^(?:space-(?:2xs|xs|sm|md|lg|xl|2xl|3xl)|gutter|px|auto|0)$/;
    // Widths and heights: only keywords and the spacing names. The page has
    // no maximum width (#208 D1).
    const extent = /^(?:w|h|size|min-w|min-h|max-w|max-h)-(.+)$/;
    const extentOk =
      /^(?:space-(?:2xs|xs|sm|md|lg|xl|2xl|3xl)|gutter|full|auto|fit|min|max|screen|px)$/;
    // Ring widths: `ring-3` on the focus-ring sample is the one recorded
    // exception (#208 D2).
    const ringWidth = /^ring-(?:\d+|\[.+\])$/;
    const raw = classes.filter(
      (c) =>
        sizes.test(c) ||
        (spacing.test(c) && !ok.test(c.match(spacing)![1])) ||
        (extent.test(c) && !extentOk.test(c.match(extent)![1])) ||
        (ringWidth.test(c) && c !== "ring-3"),
    );
    expect(raw).toEqual([]);
  });

  it("shows one sample of each of the 11 text roles", () => {
    render(<SpecimenPage />);
    const section = document.querySelector("[data-section=text-roles]")!;
    for (const role of TEXT_ROLES) {
      const samples = section.querySelectorAll(`p.type-${role}`);
      expect(samples, `type-${role}`).toHaveLength(1);
    }
  });

  it("shows a section for each primitive", () => {
    render(<SpecimenPage />);
    for (const name of PRIMITIVES) {
      expect(section(name), name).toBeInTheDocument();
    }
  });

  it("shows each variant, size and state of a primitive", () => {
    render(<SpecimenPage />);
    const attrs = (el: HTMLElement, attr: string) =>
      [...el.querySelectorAll(`[${attr}]`)].map((n) => n.getAttribute(attr));

    const button = section("button");
    for (const v of [
      "default",
      "outline",
      "secondary",
      "ghost",
      "destructive",
      "link",
    ]) {
      expect(attrs(button, "data-variant"), v).toContain(v);
    }
    for (const s of [
      "default",
      "xs",
      "sm",
      "lg",
      "icon",
      "icon-xs",
      "icon-sm",
      "icon-lg",
    ]) {
      expect(attrs(button, "data-size"), s).toContain(s);
    }
    expect(button.querySelector("button:disabled")).not.toBeNull();

    const badge = section("badge");
    for (const v of [
      "default",
      "secondary",
      "destructive",
      "outline",
      "ghost",
      "link",
    ]) {
      expect(attrs(badge, "data-variant"), v).toContain(v);
    }

    for (const name of ["input", "textarea", "select", "field"]) {
      const el = section(name);
      expect(
        el.querySelector("[aria-invalid=true]"),
        `${name} invalid`,
      ).not.toBeNull();
      expect(
        el.querySelector(":disabled, [data-disabled]"),
        `${name} disabled`,
      ).not.toBeNull();
    }
    expect(attrs(section("select"), "data-size")).toEqual(
      expect.arrayContaining(["default", "sm"]),
    );

    for (const name of ["switch", "checkbox"]) {
      const el = section(name);
      expect(el.querySelector(":disabled"), `${name} disabled`).not.toBeNull();
      expect(
        el.querySelector("[data-state=checked]"),
        `${name} on`,
      ).not.toBeNull();
      expect(
        el.querySelector("[data-state=unchecked]"),
        `${name} off`,
      ).not.toBeNull();
    }
    expect(attrs(section("switch"), "data-size")).toEqual(
      expect.arrayContaining(["default", "sm"]),
    );

    const group = section("toggle-group");
    for (const v of ["default", "outline"]) {
      expect(attrs(group, "data-variant"), v).toContain(v);
    }
    for (const s of ["default", "sm", "lg"]) {
      expect(attrs(group, "data-size"), s).toContain(s);
    }
    expect(group.querySelector("[data-state=on]")).not.toBeNull();

    const menu = section("dropdown-menu");
    expect(menu.ownerDocument.querySelector("[role=menu]")).not.toBeNull();
    for (const row of ["Inset row", "Disabled row", "Destructive row"]) {
      expect(
        screen.getByText(row).closest("[role=menuitem]"),
        row,
      ).not.toBeNull();
    }
    expect(
      screen.getByText("Destructive row").closest("[role=menuitem]"),
    ).toHaveAttribute("data-variant", "destructive");
    expect(group.querySelector(":disabled")).not.toBeNull();

    expect(attrs(section("separator"), "data-orientation")).toEqual(
      expect.arrayContaining(["horizontal", "vertical"]),
    );
    expect(attrs(section("field"), "data-variant")).toEqual(
      expect.arrayContaining(["legend", "label"]),
    );
    expect(attrs(section("field"), "data-orientation")).toEqual(
      expect.arrayContaining(["vertical", "horizontal", "responsive"]),
    );
    expect(attrs(section("empty"), "data-variant")).toEqual(
      expect.arrayContaining(["default", "icon"]),
    );
    for (const kind of [
      "Plain",
      "Success",
      "Warning",
      "Info",
      "Error",
      "Loading",
    ]) {
      expect(
        within(section("toast")).getByRole("button", { name: kind }),
      ).toBeInTheDocument();
    }
  });

  it("returns not found in a production build", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(() => render(<SpecimenPage />)).toThrow(
      /NEXT_HTTP_ERROR_FALLBACK;404/,
    );
  });
});
