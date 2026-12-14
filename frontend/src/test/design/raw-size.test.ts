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
