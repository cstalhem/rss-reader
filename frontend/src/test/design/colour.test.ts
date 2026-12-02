import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { compile } from "@tailwindcss/node";
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

const CSS_PATH = resolve(process.cwd(), "src/app/globals.css");
const css = readFileSync(CSS_PATH, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

/** Role → [light, dark] for each palette (issue #184, Design table). */
const PALETTES = {
  midnight: {
    paper: ["#fbf9f0", "#0c1a34"],
    raised: ["#fffef9", "#162644"],
    tint: ["#f1efe4", "#1f3050"],
    ink: ["#0e2043", "#efebdd"],
    "ink-soft": ["#4e5e7a", "#a6b6cb"],
    rule: ["#d7d4c9", "#2c3d5d"],
    accent: ["#9d4616", "#eec55e"],
    "accent-strong": ["#c0571e", "#e9ab2b"],
    note: ["#f0c551", "#eb8656"],
    highlight: ["#f8e8ab", "#533f0d"],
    success: ["#0b7643", "#71df9c"],
    "success-wash": ["#e0f5e6", "#143320"],
    warning: ["#7e5e01", "#ebbd57"],
    "warning-wash": ["#f8edd8", "#37290a"],
    info: ["#026a9d", "#86cdff"],
    "info-wash": ["#e0f1ff", "#112e42"],
    danger: ["#b71532", "#feaaa9"],
    "danger-wash": ["#fee9e8", "#412121"],
  },
  espresso: {
    paper: ["#fcf8f3", "#1f1610"],
    raised: ["#fffefc", "#2c221b"],
    tint: ["#f3ede6", "#382b22"],
    ink: ["#291c14", "#efeae2"],
    "ink-soft": ["#66574e", "#bbaea5"],
    rule: ["#d9d3cc", "#443830"],
    accent: ["#b25200", "#ff9138"],
    "accent-strong": ["#e06d00", "#f37513"],
    note: ["#3e6084", "#9cc2ea"],
    highlight: ["#ffdec0", "#683b18"],
    success: ["#21763c", "#7cdd93"],
    "success-wash": ["#e1f5e4", "#15301b"],
    warning: ["#736304", "#dac559"],
    "warning-wash": ["#f3efd9", "#2f2907"],
    info: ["#0065b0", "#96c9fe"],
    "info-wash": ["#e3f0fe", "#142a41"],
    danger: ["#b61537", "#feaaac"],
    "danger-wash": ["#fee8e8", "#3e1e1f"],
  },
} as const;

const ROLES = Object.keys(PALETTES.midnight);

/** Declarations of the first rule whose selector (whitespace-collapsed) equals `selector`. */
function declarations(selector: string): Record<string, string> {
  for (const [, sel, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (sel.replace(/\s+/g, " ").trim() !== selector) continue;
    return Object.fromEntries(
      [...body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map(([, k, v]) => [
        k,
        v.trim().toLowerCase(),
      ]),
    );
  }
  throw new Error(`no rule for ${selector}`);
}

const SELECTORS = {
  midnight: { light: ":root", dark: ".dark" },
  espresso: {
    light: ':root[data-palette="espresso"]',
    dark: '.dark[data-palette="espresso"]',
  },
};

describe("colour roles", () => {
  it("defines the 18 roles for both themes of both palettes, Midnight & Gold at :root", () => {
    expect(ROLES).toHaveLength(18);
    for (const [palette, roles] of Object.entries(PALETTES)) {
      const sel = SELECTORS[palette as keyof typeof SELECTORS];
      const light = declarations(sel.light);
      const dark = declarations(sel.dark);
      for (const [role, [l, d]] of Object.entries(roles)) {
        expect(light[`--${role}`], `${palette} light ${role}`).toBe(l);
        expect(dark[`--${role}`], `${palette} dark ${role}`).toBe(d);
      }
    }
  });

  it("maps exactly the 18 roles to colour utilities", () => {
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
      expect(
        await lint(`export const a = <div className="flex ${written}" />;`),
      ).toHaveLength(1);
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
        `export const a = <div className="bg-paper text-ink-soft border-rule ring-accent/50 bg-accent-strong text-danger bg-raised" />;`,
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
