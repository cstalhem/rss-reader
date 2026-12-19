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

// #312 D5: raw opacity and alpha live in components/ui only; page code uses
// the named roles (rule-soft, tint-soft) and opacity-disabled.
describe("raw opacity and alpha lint", () => {
  it.each([
    "Zopacity-60",
    "Zopacity-0",
    "Zopacity-100",
    "Zopacity-[.45]",
    "disabled:Zopacity-50",
    "hover:Zopacity-80",
    "Zbg-tint/50",
    "Zborder-rule/60",
    "Zdivide-rule/60",
    "Zborder-b-rule/40",
    "Ztext-ink/70",
    "Zbg-danger/5",
    "hover:Zbg-tint/50",
    "Zring-accent/50",
    "Zbg-paper/[0.7]",
  ])("flags %s outside components/ui", async (c) => {
    expect(await lint(withClass(c))).toHaveLength(1);
  });

  it("flags raw opacity in a template literal", async () => {
    expect(
      await lint(
        "export const a = `flex ${1} Zopacity-60`;".replaceAll("Z", ""),
      ),
    ).toHaveLength(1);
  });

  it.each([
    "opacity-disabled",
    "disabled:opacity-disabled",
    "bg-tint-soft",
    "border-rule-soft",
    "w-1/2",
    "after:top-1/2",
    "-translate-x-1/2",
    "basis-1/3",
  ])("passes %s", async (c) => {
    expect(await lint(withClass(c))).toHaveLength(0);
  });

  it("flags a raw text size with a line height once, as a text size", async () => {
    const found = await lint(withClass("Ztext-sm/6"));
    expect(found).toHaveLength(1);
    expect(found[0].message).toMatch(/text size/);
  });

  it("passes raw opacity and alpha in components/ui", async () => {
    expect(
      await lint(
        withClass("Zopacity-50 Zbg-paper/70 hover:Zbg-ink/85"),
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
            m.ruleId === "no-restricted-syntax" &&
            /opacity|alpha/i.test(m.message),
        )
        .map((m) => `${r.filePath}:${m.line}`),
    );
    expect(found).toEqual([]);
  });
});
