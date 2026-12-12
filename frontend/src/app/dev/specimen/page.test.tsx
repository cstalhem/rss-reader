import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import SpecimenPage from "@/app/dev/specimen/page";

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

describe("specimen page", () => {
  it("shows every colour role in use on the dev server", () => {
    render(<SpecimenPage />);

    // An open menu: the raised surface with a hovered row on the tint.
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

  it("returns not found in a production build", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(() => render(<SpecimenPage />)).toThrow(
      /NEXT_HTTP_ERROR_FALLBACK;404/,
    );
  });
});
