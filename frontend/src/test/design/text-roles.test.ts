import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { compile } from "@tailwindcss/node";
import { describe, expect, it } from "vitest";

const css = readFileSync(resolve(process.cwd(), "src/app/globals.css"), "utf8");
const compiler = () =>
  compile(css, { base: process.cwd(), onDependency: () => {} });

// Phone → wide in px, as in the issue's text-role table. `lh` is a ratio, or a
// [phone, wide] pair of ratios when it changes with the size.
const ROLES: Record<
  string,
  {
    face: string;
    size: [number, number];
    lh: number | [number, number];
    weight: number;
    darkWeight?: number;
    tracking: string;
  }
> = {
  nameplate: {
    face: "--font-newsreader",
    size: [40, 64],
    lh: 1.05,
    weight: 500,
    tracking: "0",
  },
  headline: {
    face: "--font-newsreader",
    size: [31, 47],
    lh: [1.15, 1.1],
    weight: 500,
    tracking: "0",
  },
  heading: {
    face: "--font-newsreader",
    size: [26, 28],
    lh: 1.2,
    weight: 500,
    tracking: "0",
  },
  title: {
    face: "--font-newsreader",
    size: [22, 24],
    lh: 1.25,
    weight: 500,
    tracking: "0",
  },
  standfirst: {
    face: "--font-source-serif",
    size: [20, 22],
    lh: 1.4,
    weight: 400,
    darkWeight: 350,
    tracking: "0",
  },
  body: {
    face: "--font-source-serif",
    size: [18, 20],
    lh: 1.5,
    weight: 400,
    darkWeight: 350,
    tracking: "0",
  },
  excerpt: {
    face: "--font-source-serif",
    size: [16, 18],
    lh: 1.45,
    weight: 400,
    darkWeight: 350,
    tracking: "0",
  },
  control: {
    face: "--font-public-sans",
    size: [16, 16],
    lh: 1.5,
    weight: 400,
    tracking: "0",
  },
  meta: {
    face: "--font-public-sans",
    size: [14, 14],
    lh: 1.4,
    weight: 400,
    tracking: "0",
  },
  kicker: {
    face: "--font-public-sans",
    size: [12, 12],
    lh: 1.33,
    weight: 600,
    tracking: "0.08em",
  },
  code: {
    face: "ui-monospace",
    size: [0.89, 0.89], // em
    lh: 1.6,
    weight: 400,
    tracking: "0",
  },
};

/** Custom properties of every rule whose selector is exactly `selector`. */
const plain = css.replace(/\/\*[\s\S]*?\*\//g, "");
function props(selector: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [, sel, body] of plain.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (sel.replace(/\s+/g, " ").trim() !== selector) continue;
    for (const [, k, v] of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
      out[k] = v.trim().replace(/\s+/g, " ");
    }
  }
  return out;
}
/** `--type-*` token values in the light theme (`:root`) and the dark one (`.dark` over it). */
const tokens = props(":root");
const darkTokens = { ...tokens, ...props(".dark") };
const resolve_ = (v: string, t: Record<string, string> = tokens) =>
  v.replace(/var\((--type-[\w-]+)\)/g, (_, n) => t[n] ?? `MISSING${n}`);

/** The declarations of `.type-<role>`, as a property → value map, tokens unresolved. */
async function rawDeclarations(role: string) {
  const built = (await compiler()).build([`type-${role}`]);
  const rule = built.match(
    new RegExp(`\\.type-${role}\\s*\\{([^{}]*)\\}`, "m"),
  );
  if (!rule) return null;
  const out: Record<string, string> = {};
  for (const [, prop, value] of rule[1].matchAll(/([\w-]+)\s*:\s*([^;]+);?/g)) {
    out[prop] = value.trim().replace(/\s+/g, " ");
  }
  return out;
}

/** The declarations of `.type-<role>`, with tokens resolved in the light theme. */
async function declarations(role: string) {
  const raw = await rawDeclarations(role);
  if (!raw) return null;
  return Object.fromEntries(
    Object.entries(raw).map(([k, v]) => [k, resolve_(v)]),
  );
}

/** Evaluate a length (px, rem, or clamp/calc of them) at a window width. */
function px(value: string, width: number): number {
  const expr = value
    .replace(/(-?\d*\.?\d+)rem/g, "($1*16)")
    .replace(/(-?\d*\.?\d+)px/g, "($1)")
    .replace(/100vw/g, `(${width})`)
    .replace(/clamp\(/g, "clamp(")
    .replace(/calc\(/g, "(");
  const clamp = (lo: number, v: number, hi: number) =>
    Math.min(Math.max(lo, v), hi);
  return new Function("clamp", `return ${expr};`)(clamp);
}

describe("text roles", () => {
  it.each(Object.keys(ROLES))(
    "type-%s sets typeface, size, line height, weight and letter spacing",
    async (role) => {
      const want = ROLES[role];
      const d = await declarations(role);
      expect(d, `.type-${role} is not generated`).not.toBeNull();
      if (!d) return;

      expect(d["font-family"]).toContain(want.face);
      expect(Number(d["font-weight"])).toBe(want.weight);
      expect(d["letter-spacing"]).toBe(want.tracking);

      if (role === "code") {
        expect(d["font-size"]).toBe("0.89em");
      } else {
        expect(px(d["font-size"], 382)).toBeCloseTo(want.size[0], 1);
      }

      const [lhPhone, lhWide] = Array.isArray(want.lh)
        ? want.lh
        : [want.lh, want.lh];
      if (/^[\d.]+$/.test(d["line-height"])) {
        expect(Number(d["line-height"])).toBeCloseTo(lhPhone, 3);
      } else {
        expect(px(d["line-height"], 382)).toBeCloseTo(
          want.size[0] * lhPhone,
          1,
        );
        expect(px(d["line-height"], 900)).toBeCloseTo(want.size[1] * lhWide, 1);
      }
    },
  );

  it.each(Object.keys(ROLES).filter((r) => r !== "code"))(
    "type-%s scales from 382 px to 900 px of window width and holds outside",
    async (role) => {
      const want = ROLES[role];
      const d = await declarations(role);
      expect(d, `.type-${role} is not generated`).not.toBeNull();
      if (!d) return;
      const at = (w: number) => px(d["font-size"], w);
      expect(at(382)).toBeCloseTo(want.size[0], 1);
      expect(at(900)).toBeCloseTo(want.size[1], 1);
      expect(at(200)).toBeCloseTo(want.size[0], 1);
      expect(at(2000)).toBeCloseTo(want.size[1], 1);
      expect(at(641)).toBeCloseTo((want.size[0] + want.size[1]) / 2, 1);
    },
  );

  it.each(["nameplate", "headline", "heading", "title"])(
    "type-%s balances its lines when it wraps",
    async (role) => {
      const d = await declarations(role);
      expect(d?.["text-wrap"]).toBe("balance");
    },
  );

  it.each(["meta", "kicker"])(
    "type-%s uses tabular figures for counts",
    async (role) => {
      const d = await declarations(role);
      expect(d?.["font-variant-numeric"]).toBe("tabular-nums");
    },
  );

  it.each(Object.keys(ROLES))(
    "type-%s has its weight in the dark theme",
    async (role) => {
      const want = ROLES[role];
      const raw = await rawDeclarations(role);
      expect(raw, `.type-${role} is not generated`).not.toBeNull();
      if (!raw) return;
      expect(Number(resolve_(raw["font-weight"], darkTokens))).toBe(
        want.darkWeight ?? want.weight,
      );
    },
  );

  it("sets body text in the article container at 400 in the light theme and 350 in the dark theme", () => {
    const rule = plain.match(
      /:where\(\.article-container\)\s*\{([^{}]*)\}/,
    )![1];
    const value = rule.match(/font-weight:\s*([^;]+);/)![1].trim();
    expect(Number(resolve_(value))).toBe(400);
    expect(Number(resolve_(value, darkTokens))).toBe(350);
  });

  it("sets kicker in uppercase", async () => {
    const d = await declarations("kicker");
    expect(d?.["text-transform"]).toBe("uppercase");
  });
});
