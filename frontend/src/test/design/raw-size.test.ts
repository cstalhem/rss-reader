import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

const eslint = new ESLint();
const lint = async (code: string, file = "src/components/x.tsx") => {
  const [result] = await eslint.lintText(code, {
    filePath: resolve(process.cwd(), file),
  });
  return result.messages.filter((m) => m.ruleId === "no-restricted-syntax");
};
// "Z" keeps the banned strings out of this file's own source.
const withClass = (c: string) =>
  `export const a = <div className="flex ${c.replaceAll("Z", "")}" />;`;

describe("raw text size lint", () => {
  it.each([
    "Ztext-xs",
    "Ztext-sm",
    "Ztext-base",
    "Ztext-lg",
    "Ztext-xl",
    "Ztext-2xl",
    "Ztext-9xl",
    "md:Ztext-lg",
    "Ztext-sm/6",
    "Ztext-[11px]",
    "Ztext-[0.7rem]",
    "Ztext-[length:var(--x)]",
    "Ztext-[clamp(1rem,2vw,2rem)]",
  ])("flags %s outside components/ui", async (c) => {
    expect(await lint(withClass(c))).toHaveLength(1);
  });

  it("flags a raw size in a template literal", async () => {
    expect(
      await lint("export const a = `flex ${1} Ztext-sm`;".replaceAll("Z", "")),
    ).toHaveLength(1);
  });

  it.each([
    "type-meta",
    "type-control",
    "type-kicker",
    "text-ink-soft",
    "text-accent",
    "text-[var(--x)]",
    "text-balance",
    "text-left",
    "text-wrap",
  ])("passes %s", async (c) => {
    expect(await lint(withClass(c))).toHaveLength(0);
  });

  it("still flags a shadcn colour, radius, typeface and elevation in page code", async () => {
    const code = withClass(
      "Ztext-muted-foreground Zrounded-lg Zfont-sans Zshadow-sm",
    );
    expect(await lint(code)).toHaveLength(4);
  });

  it("still flags those in components/ui", async () => {
    const code = withClass("Zbg-card Zrounded-lg");
    expect(await lint(code, "src/components/ui/x.tsx")).toHaveLength(2);
  });

  it("passes a raw size and spacing in components/ui", async () => {
    expect(
      await lint(
        withClass("Ztext-sm Ztext-[11px] Zp-3 Zgap-1.5"),
        "src/components/ui/x.tsx",
      ),
    ).toHaveLength(0);
  });

  it("finds none in page code", async () => {
    const results = await eslint.lintFiles(["src/**/*.{ts,tsx}"]);
    const found = results.flatMap((r) =>
      r.messages
        .filter(
          (m) =>
            m.ruleId === "no-restricted-syntax" && /text size/.test(m.message),
        )
        .map((m) => `${r.filePath}:${m.line}`),
    );
    expect(found).toEqual([]);
  });
});

// Settings files (#224 D1): no numeric or bracketed padding, margin or gap.
const SETTINGS_FILES = [
  ...readdirSync(resolve(process.cwd(), "src/components/categories"))
    .filter((f) => /\.tsx?$/.test(f) && !/\.test\./.test(f))
    .map((f) => `src/components/categories/${f}`),
  ...[
    "general-settings",
    "interests-settings",
    "feed-management",
    "settings-home",
    "settings-nav-badge",
    "settings-placeholder",
    "settings-shell",
  ].map((f) => `src/components/${f}.tsx`),
];
const RAW_SPACING =
  /(?<![\w-])-?(?:p|px|py|pt|pr|pb|pl|ps|pe|m|mx|my|mt|mr|mb|ml|ms|me|gap|gap-x|gap-y)-(?:(?!0(?![\w.]))\d+(?:\.\d+)?|\[[^\]\s]+\])(?![\w-])/g;

describe("settings code has no raw spacing", () => {
  it("finds none in the settings files", () => {
    const found = SETTINGS_FILES.flatMap((file) =>
      readFileSync(resolve(process.cwd(), file), "utf8")
        .split("\n")
        .flatMap((line, i) =>
          [...line.matchAll(RAW_SPACING)].map(
            (m) => `${file}:${i + 1} ${m[0]}`,
          ),
        ),
    );
    expect(found).toEqual([]);
  });
});

// Scenario 2: a raw spacing value becomes the nearest named step; half-way goes
// to the smaller step. Steps are read from the project's own scale.
describe("nearest spacing step", () => {
  const css = readFileSync(
    resolve(process.cwd(), "src/app/globals.css"),
    "utf8",
  );
  const steps = [...css.matchAll(/--space-(\w+):\s*([\d.]+)rem;/g)].map(
    ([, name, rem]) => ({ name, px: Number(rem) * 16 }),
  );
  const nearest = (units: number) =>
    steps.reduce((best, s) =>
      Math.abs(s.px - units * 4) < Math.abs(best.px - units * 4) ? s : best,
    ).name;

  it.each([
    [0.5, "2xs"], // 2 px
    [1, "2xs"],
    [1.5, "2xs"], // 6 px: half-way between 4 and 8
    [2, "xs"],
    [2.5, "xs"], // 10 px: half-way between 8 and 12
    [3, "sm"],
    [3.5, "sm"], // 14 px: half-way between 12 and 16
    [4, "md"],
    [5, "md"], // 20 px: half-way between 16 and 24
    [6, "lg"],
    [8, "xl"],
    [16, "3xl"],
  ])("maps %s to space-%s", (units, name) => {
    expect(nearest(units)).toBe(name);
  });
});

// #225: the lint rejects raw spacing in page code.
describe("raw spacing lint", () => {
  it.each([
    "Zp-4",
    "Zpx-2.5",
    "Zpy-0.5",
    "Zm-3",
    "Z-mt-2",
    "Zmx-1.5",
    "Zgap-3",
    "Zgap-x-2",
    "Zgap-y-4",
    "Zp-[10px]",
    "Zgap-[0.5rem]",
    "md:Zp-6",
    "Zps-4",
    "Zspace-y-2",
    "Zspace-x-[10px]",
  ])("flags %s outside components/ui", async (c) => {
    expect(await lint(withClass(c))).toHaveLength(1);
  });

  it("flags raw spacing in a template literal", async () => {
    expect(
      await lint("export const a = `flex ${1} Zp-4`;".replaceAll("Z", "")),
    ).toHaveLength(1);
  });

  it.each([
    "Zp-0",
    "Zpx-px",
    "Zmx-auto",
    "Zm-0",
    "Zgap-0",
    "Zp-space-md",
    "Zgap-gutter",
    "Zw-4",
    "Zh-10",
    "Zsize-4",
    "Zmin-w-0",
    "Zmax-w-[640px]",
    "Zw-[10px]",
    "Zh-[calc(100%-2rem)]",
    "Ztop-2",
    "Zp-px",
  ])("passes %s", async (c) => {
    expect(await lint(withClass(c))).toHaveLength(0);
  });

  it("passes raw spacing in components/ui", async () => {
    expect(
      await lint(
        withClass("Zp-3 Zgap-1.5 Zpx-[10px]"),
        "src/components/ui/x.tsx",
      ),
    ).toHaveLength(0);
  });

  it("finds none in page code", async () => {
    const results = await eslint.lintFiles(["src/**/*.{ts,tsx}"]);
    const found = results.flatMap((r) =>
      r.messages
        .filter(
          (m) =>
            m.ruleId === "no-restricted-syntax" && /spacing/.test(m.message),
        )
        .map((m) => `${r.filePath}:${m.line}`),
    );
    expect(found).toEqual([]);
  });
});
