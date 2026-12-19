import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { compile } from "@tailwindcss/node";
import { describe, expect, it } from "vitest";

const css = readFileSync(
  resolve(process.cwd(), "src/app/globals.css"),
  "utf8",
).replace(/\/\*[\s\S]*?\*\//g, "");

/** Declarations of every rule whose selector (whitespace-collapsed) equals `selector`. */
function declarations(selector: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [, sel, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (sel.replace(/\s+/g, " ").trim() !== selector) continue;
    for (const [, k, v] of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
      out[k] = v.trim().replace(/\s+/g, " ").toLowerCase();
    }
  }
  return out;
}

const uiDir = resolve(process.cwd(), "src/components/ui");
const ui = readdirSync(uiDir)
  .filter((f) => f.endsWith(".tsx") && !f.includes(".test."))
  .map((f) => [f, readFileSync(join(uiDir, f), "utf8")] as const);

describe("soft colour roles and the disabled opacity (#312 D2, D3)", () => {
  it.each([
    [":root", "light"],
    [".dark", "dark"],
  ])("mixes rule-soft and tint-soft from their base role in %s", (sel) => {
    const d = declarations(sel);
    expect(d["--rule-soft"]).toBe(
      "color-mix(in srgb, var(--rule) 60%, transparent)",
    );
    expect(d["--tint-soft"]).toBe(
      "color-mix(in srgb, var(--tint) 50%, transparent)",
    );
  });

  it("names the disabled opacity 0.5 and makes utilities of the three names", async () => {
    expect(declarations(":root")["--disabled-opacity"]).toBe("0.5");
    const compiler = await compile(css, {
      base: process.cwd(),
      onDependency: () => {},
    });
    const out = compiler.build([
      "border-rule-soft",
      "bg-tint-soft",
      "disabled:opacity-disabled",
    ]);
    expect(out).toContain("var(--rule-soft)");
    expect(out).toContain("var(--tint-soft)");
    expect(out).toMatch(/opacity:\s*var\(--disabled-opacity\)/);
  });

  it("gives the text fields the tint-soft strip", () => {
    for (const file of ["input.tsx", "textarea.tsx", "select.tsx"]) {
      const src = ui.find(([f]) => f === file)![1];
      expect(src, file).toContain("bg-tint-soft");
      expect(src, file).not.toMatch(/bg-tint\/\d/);
    }
  });

  it("dims every disabled control in components/ui with opacity-disabled", () => {
    // A disabled state: `disabled:`, `data-disabled:`, `data-[disabled]:`,
    // `group-data-[disabled=true]…:`, `peer-disabled:` and the like.
    const disabledOpacity =
      /[\w-]*disabled[\w=\]/-]*:(?:[\w-]+:)*opacity-[\w[\].]+/g;
    const found = ui.flatMap(([f, src]) =>
      [...src.matchAll(disabledOpacity)].map((m) => `${f}: ${m[0]}`),
    );
    expect(found.length).toBeGreaterThan(10);
    expect(found.filter((c) => !c.endsWith(":opacity-disabled"))).toEqual([]);
  });
});
