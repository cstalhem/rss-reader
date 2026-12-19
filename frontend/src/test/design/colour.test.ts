import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { compile } from "@tailwindcss/node";
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

const CSS_PATH = resolve(process.cwd(), "src/app/globals.css");
const css = readFileSync(CSS_PATH, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

/** Role → [light, dark], Espresso & Orange (issue #181, Design table). */
const PALETTE = {
  paper: ["#f9f8f7", "#1b1715"],
  raised: ["#fefefe", "#282320"],
  tint: ["#efeeec", "#332d29"],
  ink: ["#291c14", "#efeae2"],
  "ink-soft": ["#66574e", "#bbaea5"],
  rule: ["#d5d4d2", "#3f3a36"],
  accent: ["#ae5000", "#ff9138"],
  "accent-strong": ["#e06d00", "#f37513"],
  note: ["#3e6084", "#89c3ff"],
  highlight: ["#ffdec0", "#683b18"],
  success: ["#21763c", "#7cdd93"],
  "success-wash": ["#e1f5e4", "#1a3821"],
  warning: ["#736304", "#dac559"],
  "warning-wash": ["#f3efd9", "#37300a"],
  info: ["#0065b0", "#96c9fe"],
  "info-wash": ["#e3f0fe", "#19324c"],
  danger: ["#b61537", "#feaaac"],
  "danger-wash": ["#fee8e8", "#482425"],
} as const;

/** `checked` resolves to another role in each theme (#177 D10: accent-strong light, ink dark). */
const CHECKED = { light: "accent-strong", dark: "ink" } as const;

/** Mixed from a base role in each theme (#312 D2). */
const SOFT = ["rule-soft", "tint-soft"];

const ROLES = [...Object.keys(PALETTE), "checked", ...SOFT];

/** WCAG 2.x relative luminance and contrast ratio of two #rrggbb colours. */
function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Declarations of every rule whose selector (whitespace-collapsed) equals `selector`. */
function declarations(selector: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [, sel, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (sel.replace(/\s+/g, " ").trim() !== selector) continue;
    for (const [, k, v] of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
      out[k] = v.trim().toLowerCase();
    }
  }
  return out;
}

describe("colour roles", () => {
  it("defines the 21 roles at :root and .dark with the Espresso & Orange values", () => {
    expect(ROLES).toHaveLength(21);
    const light = declarations(":root");
    const dark = declarations(".dark");
    for (const [role, [l, d]] of Object.entries(PALETTE)) {
      expect(light[`--${role}`], `light ${role}`).toBe(l);
      expect(dark[`--${role}`], `dark ${role}`).toBe(d);
    }
  });

  it("points checked at accent-strong in the light theme and ink in the dark", () => {
    expect(declarations(":root")["--checked"]).toBe(`var(--${CHECKED.light})`);
    expect(declarations(".dark")["--checked"]).toBe(`var(--${CHECKED.dark})`);
  });

  it("measures accent text on tint at 4.5:1 or more in the light theme", () => {
    const light = declarations(":root");
    expect(contrast(light["--accent"], light["--tint"])).toBeGreaterThanOrEqual(
      4.5,
    );
  });

  it("maps exactly the 21 roles to colour utilities", () => {
    const theme = css.match(/@theme inline\s*\{([^}]*)\}/)![1];
    const mapped = [...theme.matchAll(/--color-([\w-]+)\s*:\s*([^;]+);/g)].map(
      ([, name, v]) => [name, v.trim()],
    );
    const roleMaps = mapped.filter(
      ([name]) => name !== "transparent" && name !== "current",
    );
    expect(roleMaps.map(([n]) => n).sort()).toEqual([...ROLES].sort());
    for (const [name, value] of roleMaps) expect(value).toBe(`var(--${name})`);
  });

  it("holds no shadcn colour variable", () => {
    expect(css).not.toMatch(
      /--(background|foreground|card|popover|primary|secondary|muted|destructive|border|input|ring|chart-\d|sidebar-(?!width))/,
    );
  });
});

describe("lint guard", () => {
  const eslint = new ESLint();
  const lint = async (code: string) => {
    const [result] = await eslint.lintText(code, {
      filePath: resolve(process.cwd(), "src/components/x.tsx"),
    });
    return result.messages.filter((m) => m.ruleId === "no-restricted-syntax");
  };

  // Built from parts so that this file holds no shadcn name itself.
  const shadcn = (prefix: string, name: string) => `${prefix}-${name}`;
  it.each([
    ["bg", "background"],
    ["text", "foreground"],
    ["bg", "card"],
    ["text", "card-foreground"],
    ["bg", "popover"],
    ["bg", "primary"],
    ["text", "primary-foreground"],
    ["bg", "secondary"],
    ["bg", "muted"],
    ["text", "muted-foreground"],
    ["text", "accent-foreground"],
    ["bg", "destructive"],
    ["border", "border"],
    ["bg", "input"],
    ["ring", "ring"],
    ["bg", "chart-1"],
    ["bg", "sidebar"],
    ["text", "sidebar-accent-foreground"],
    ["ring-offset", "background"],
  ])("flags %s-%s", async (prefix, name) => {
    const utility = shadcn(prefix, name);
    for (const written of [
      utility,
      `${utility}/40`,
      `hover:${utility}`,
      `[&_a]:${utility}`,
    ]) {
      // A written alpha is also flagged in page code, by its own rule.
      const found = await lint(
        `export const a = <div className="flex ${written}" />;`,
      );
      expect(found.filter((m) => /shadcn/.test(m.message))).toHaveLength(1);
    }
  });

  it("flags a shadcn variable in a string", async () => {
    expect(
      await lint(`export const a = "var(--${"muted"}-foreground)";`),
    ).toHaveLength(1);
  });

  it("passes the project's names", async () => {
    expect(
      await lint(
        `export const a = <div className="bg-paper text-ink-soft border-rule bg-accent-strong text-danger bg-raised" />;`,
      ),
    ).toHaveLength(0);
    expect(await lint(`export const a = "var(--sidebar-width)";`)).toHaveLength(
      0,
    );
  });
});

describe("Tailwind colours", () => {
  it("generates CSS for a role but none for a default colour", async () => {
    const compiler = await compile(css, {
      base: process.cwd(),
      onDependency: () => {},
    });
    const [role, red, white] = [
      compiler.build(["bg-paper"]),
      compiler.build(["bg-red-500"]),
      compiler.build(["text-white"]),
    ];
    expect(role).toContain("var(--paper)");

    expect(red).not.toMatch(/\.bg-red-500/);
    expect(white).not.toMatch(/\.text-white/);
  });
});

describe("selected text", () => {
  it("takes the highlight colour anywhere in the app", async () => {
    const compiler = await compile(css, {
      base: process.cwd(),
      onDependency: () => {},
    });
    const out = compiler.build([]);
    const rule = out.match(/(?:^|\})\s*::selection\s*\{([^}]*)\}/)?.[1];
    expect(rule).toMatch(/background-color:\s*var\(--highlight\)/);
  });
});
