import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { compile } from "@tailwindcss/node";
import { toast } from "sonner";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { Toaster } from "@/components/ui/sonner";
import { renderWithProviders, waitFor } from "@/test/utils";

// Sonner's own stylesheet sets a typeface on the toaster, 13 px on a toast
// and 12 px on its buttons, with selectors that outrank one utility class.
// A text role marked important (`type-control!`) wins over all of them.

beforeAll(() => {
  // sonner reads the colour scheme through matchMedia.
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  }));
});

async function showToast() {
  renderWithProviders(<Toaster />);
  toast("Category merged", {
    description: "Its articles moved to Science.",
    action: { label: "Undo", onClick: () => {} },
  });
  await waitFor(() =>
    expect(document.querySelector("[data-sonner-toast]")).not.toBeNull(),
  );
  const part = (selector: string) => {
    const el = document.querySelector(`[data-sonner-toast] ${selector}`);
    if (!el) throw new Error(`no ${selector}`);
    return (el.getAttribute("class") ?? "").split(/\s+/);
  };
  return part;
}

describe("toast text", () => {
  it("sets the title in the control role and the description in the meta role, over Sonner's sizes and typeface", async () => {
    const part = await showToast();
    expect(part("[data-title]")).toContain("type-control!");
    expect(part("[data-description]")).toContain("type-meta!");
    expect(part("[data-button]")).toContain("type-control!");

    const compiler = await compile(
      readFileSync(resolve(process.cwd(), "src/app/globals.css"), "utf8"),
      { base: process.cwd(), onDependency: () => {} },
    );
    const out = compiler.build(["type-control!", "type-meta!"]);
    for (const role of ["control", "meta"]) {
      const rule = out.match(
        new RegExp(`\\.type-${role}\\\\!\\s*\\{([^}]*)\\}`),
      )?.[1];
      expect(rule, role).toMatch(/font-family:[^;]*!important/);
      expect(rule, role).toMatch(/font-size:[^;]*!important/);
    }
  });
});
