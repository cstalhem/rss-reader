import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const dir = resolve(process.cwd(), "src/components/ui");
const files = readdirSync(dir).filter((f) => f.endsWith(".tsx"));
const read = (f: string) => readFileSync(join(dir, f), "utf8");

/** Tailwind's own sizes, `text-xs` to `text-9xl`, or a bracketed `text-[…]`. */
const RAW_SIZE = /(?<![\w-])text-(?:xs|sm|base|lg|xl|[2-9]xl|\[)/g;

describe("primitive text", () => {
  it("styles text inside a primitive with a type role", () => {
    const roles: Record<string, string[]> = {
      "dialog.tsx": ["type-title", "type-meta"],
      "drawer.tsx": ["type-title", "type-meta"],
      "sheet.tsx": ["type-title", "type-meta"],
      "empty.tsx": ["type-title", "type-meta"],
      "dropdown-menu.tsx": ["type-kicker", "type-meta", "type-control"],
      "command.tsx": ["type-kicker", "type-meta", "type-control"],
      "button.tsx": ["type-control"],
      "label.tsx": ["type-control"],
    };
    for (const [file, expected] of Object.entries(roles)) {
      for (const role of expected) {
        expect(read(file), `${file} uses ${role}`).toContain(role);
      }
    }
  });

  it("holds no raw Tailwind text size in components/ui", () => {
    const found = files.flatMap((f) =>
      [...read(f).matchAll(RAW_SIZE)].map((m) => `${f}: ${m[0]}`),
    );
    expect(found).toEqual([]);
  });

  it("renders an input and a textarea at 16 px at every width", () => {
    for (const file of ["input.tsx", "textarea.tsx"]) {
      const src = read(file);
      expect(src, `${file} uses type-control`).toContain("type-control");
      expect(src, `${file} has no narrower-window size`).not.toMatch(
        /(?:sm|md|lg|xl):text-/,
      );
    }
  });
});
