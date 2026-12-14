import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const dir = resolve(process.cwd(), "src/components/ui");
const files = readdirSync(dir).filter((f) => f.endsWith(".tsx"));
const read = (f: string) => readFileSync(join(dir, f), "utf8");
const css = readFileSync(resolve(process.cwd(), "src/app/globals.css"), "utf8");

describe("focus outline", () => {
  it("is one 2 px accent outline, 2 px out, written once in globals.css", () => {
    const rules = [...css.matchAll(/:focus-visible\s*\{([^}]*)\}/g)];
    expect(rules).toHaveLength(1);
    const body = rules[0][1];
    expect(body).toMatch(/outline:\s*2px solid var\(--accent\)/);
    expect(body).toMatch(/outline-offset:\s*2px/);
    expect(css).not.toMatch(/outline-accent\/50/);
  });

  it("leaves no focus ring, focus border or outline-none in components/ui", () => {
    const BAD =
      /focus(?:-visible|-within)?:(?:ring|border|outline-none)|(?<![\w-])ring-(?:accent|danger)|outline-none|ring-offset/g;
    const found = files.flatMap((f) =>
      [...read(f).matchAll(BAD)].map((m) => `${f}: ${m[0]}`),
    );
    expect(found).toEqual([]);
  });

  it("keeps the tint highlight and no outline on menu, search and select rows", () => {
    const rows: Record<string, RegExp> = {
      "dropdown-menu.tsx": /outline-hidden[^"]*|focus:bg-tint/,
      "select.tsx": /outline-hidden/,
      "command.tsx": /outline-hidden/,
    };
    for (const [file, re] of Object.entries(rows)) {
      expect(read(file), file).toMatch(re);
    }
    expect(read("dropdown-menu.tsx")).toContain("focus:bg-tint");
    expect(read("select.tsx")).toContain("focus:bg-tint");
    expect(read("command.tsx")).toContain("data-[selected=true]:bg-tint");
  });

  it("hides the outline on the panel of a dialog, a drawer and a sheet", () => {
    for (const file of ["dialog.tsx", "drawer.tsx", "sheet.tsx"]) {
      expect(read(file), file).toMatch(/outline-hidden/);
    }
  });

  it("has no half-strength danger ring on an invalid control", () => {
    for (const f of files) {
      expect(read(f), f).not.toMatch(/ring-danger|aria-invalid:ring/);
    }
  });
});
