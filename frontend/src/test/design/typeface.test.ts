import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { compile } from "@tailwindcss/node";
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

const read = (p: string) => readFileSync(resolve(process.cwd(), p), "utf8");
const css = read("src/app/globals.css").replace(/\/\*[\s\S]*?\*\//g, "");
const compiler = () =>
  compile(css, { base: process.cwd(), onDependency: () => {} });

describe("typefaces", () => {
  it("loads Newsreader, Source Serif 4 and Public Sans, Libre Caslon Display for the masthead name alone, and not Source Sans 3, Inter or Lora", () => {
    const layout = read("src/app/layout.tsx");
    const loaded = [
      ...layout.matchAll(/import\s*\{([^}]*)\}\s*from\s*"next\/font\/google"/g),
    ]
      .flatMap((m) => m[1].split(","))
      .map((s) => s.trim())
      .filter(Boolean);
    expect(loaded.sort()).toEqual(
      [
        "Libre_Caslon_Display",
        "Newsreader",
        "Public_Sans",
        "Source_Serif_4",
      ].sort(),
    );
  });

  it("names the four typefaces font-display, font-text, font-label and font-code", async () => {
    const c = await compiler();
    const built = c.build([
      "font-display",
      "font-text",
      "font-label",
      "font-code",
    ]);
    for (const [name, v] of [
      ["font-display", "--font-newsreader"],
      ["font-text", "--font-source-serif"],
      ["font-label", "--font-public-sans"],
    ]) {
      expect(built).toMatch(
        new RegExp(`\\.${name}\\s*\\{\\s*font-family:\\s*var\\(${v}\\)`),
      );
    }
    expect(built).toMatch(/\.font-code\s*\{\s*font-family:\s*ui-monospace/);
  });

  it("sets the masthead's name in Libre Caslon Display", async () => {
    const built = (await compiler()).build(["type-masthead"]);
    expect(built).toMatch(
      /\.type-masthead\s*\{[^}]*font-family:\s*var\(--font-libre-caslon\)/,
    );
  });

  it("uses Public Sans when no typeface class is set", async () => {
    const built = (await compiler()).build([]);
    expect(built).toMatch(
      /body\s*\{[^}]*font-family:\s*var\(--font-public-sans\)/,
    );
    expect(built).toMatch(
      /html\s*\{[^}]*font-family:\s*var\(--font-public-sans\)/,
    );
  });
});

describe("typeface lint guard", () => {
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
    "Zfont-sans",
    "Zfont-serif",
    "Zfont-mono",
    "Zfont-heading",
    "md:Zfont-serif",
  ])("flags %s", async (c) => {
    expect(await lint(withClass(c))).toHaveLength(1);
  });

  it.each([
    "font-display",
    "font-text",
    "font-label",
    "font-code",
    "font-bold",
    "font-semibold",
  ])("passes %s", async (c) => {
    expect(await lint(withClass(c))).toHaveLength(0);
  });

  it("finds none in frontend/src", async () => {
    const results = await eslint.lintFiles(["src/**/*.{ts,tsx}"]);
    const found = results.flatMap((r) =>
      r.messages
        .filter(
          (m) =>
            m.ruleId === "no-restricted-syntax" && /typeface/.test(m.message),
        )
        .map((m) => `${r.filePath}:${m.line}`),
    );
    expect(found).toEqual([]);
  });
});
