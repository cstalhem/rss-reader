import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { compile } from "@tailwindcss/node";
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

const css = readFileSync(
  resolve(process.cwd(), "src/app/globals.css"),
  "utf8",
).replace(/\/\*[\s\S]*?\*\//g, "");

describe("corner", () => {
  it("resolves rounded-corner to 4px", async () => {
    const compiler = await compile(css, {
      base: process.cwd(),
      onDependency: () => {},
    });
    const [corner, full] = [
      compiler.build(["rounded-corner"]),
      compiler.build(["rounded-full"]),
    ];
    expect(corner).toMatch(
      /\.rounded-corner\s*\{\s*border-radius:\s*var\(--corner\);?\s*\}/,
    );
    expect(css).toMatch(/:root\s*\{[^}]*--corner:\s*4px;/);
    expect(full).toMatch(/\.rounded-full\s*\{/);
  });

  it("generates no CSS for a Tailwind radius step", async () => {
    const compiler = await compile(css, {
      base: process.cwd(),
      onDependency: () => {},
    });
    for (const step of ["sm", "md", "lg", "xl", "2xl"]) {
      expect(compiler.build([`rounded-${step}`])).not.toMatch(
        new RegExp(`\\.rounded-${step}\\b`),
      );
    }
  });
});

describe("corner lint guard", () => {
  const eslint = new ESLint();
  const lint = async (code: string) => {
    const [result] = await eslint.lintText(code, {
      filePath: resolve(process.cwd(), "src/components/x.tsx"),
    });
    return result.messages.filter((m) => m.ruleId === "no-restricted-syntax");
  };
  const withClass = (c: string) =>
    `export const a = <div className="flex ${c.replaceAll("Z", "")}" />;`;

  it.each([
    "Zrounded",
    "Zrounded-xs",
    "Zrounded-sm",
    "Zrounded-md",
    "Zrounded-lg",
    "Zrounded-xl",
    "Zrounded-2xl",
    "Zrounded-4xl",
    "Zrounded-t-lg",
    "Zrounded-bl-md",
    "Zrounded-[4px]",
    "Zrounded-[min(var(--radius-md),12px)]",
    "hover:Zrounded-md",
    "data-[spacing=0]:first:Zrounded-l-md",
    "Zshadow",
    "Zshadow-xs",
    "Zshadow-lg",
    "Zshadow-none",
    "Zshadow-[0_0_0_1px_var(--rule)]",
    "hover:Zshadow-md",
    "drop-Zshadow-lg",
  ])("flags %s", async (c) => {
    expect(await lint(withClass(c))).toHaveLength(1);
  });

  it.each([
    "Zrounded-corner",
    "Zrounded-full",
    "Zrounded-t-corner",
    "Zrounded-none",
    "transition-Zshadow",
    "transition-[color,box-Zshadow]",
    "ring-1 ring-rule",
  ])("passes %s", async (c) => {
    expect(await lint(withClass(c))).toHaveLength(0);
  });

  it("flags a radius step in a template literal", async () => {
    expect(
      await lint(
        "export const a = `flex ${1} Zrounded-lg Zshadow-sm`;".replaceAll(
          "Z",
          "",
        ),
      ),
    ).toHaveLength(2);
  });

  it("finds none in frontend/src", async () => {
    const results = await eslint.lintFiles(["src/**/*.{ts,tsx}"]);
    const found = results.flatMap((r) =>
      r.messages
        .filter(
          (m) =>
            m.ruleId === "no-restricted-syntax" &&
            /corner|shadow/.test(m.message),
        )
        .map((m) => `${r.filePath}:${m.line}`),
    );
    expect(found).toEqual([]);
  });
});
