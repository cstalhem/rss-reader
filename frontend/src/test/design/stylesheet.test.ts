import { resolve } from "node:path";
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

const eslint = new ESLint();
const lint = async (code: string, file: string) => {
  const [result] = await eslint.lintText(code, {
    filePath: resolve(process.cwd(), file),
  });
  return result.messages.filter((m) => m.ruleId === "no-restricted-syntax");
};
// "Z" keeps the banned strings out of this file's own source.
const clean = (s: string) => s.replaceAll("Z", "");

describe("one stylesheet", () => {
  it.each(["./other.css", "./globals.scss", "@/styles/extra.css"])(
    "flags importing %s from the root layout",
    async (source) => {
      expect(
        await lint(
          `import "${source}";\nexport const a = 1;`,
          "src/app/layout.tsx",
        ),
      ).toHaveLength(1);
    },
  );

  it("passes the root layout importing ./globals.css", async () => {
    expect(
      await lint(
        'import "./globals.css";\nexport const a = 1;',
        "src/app/layout.tsx",
      ),
    ).toHaveLength(0);
  });

  it("flags globals.css imported from any other file", async () => {
    expect(
      await lint(
        'import "./globals.css";\nexport const a = 1;',
        "src/app/page.tsx",
      ),
    ).toHaveLength(1);
  });
});

describe("no raw styles in page code", () => {
  const page = "src/components/x.tsx";

  it("flags an inline style attribute", async () => {
    const code = clean("export const a = <div Zstyle={{ top: 1 }} />;");
    expect(await lint(code, page)).toHaveLength(1);
  });

  it("flags a style element", async () => {
    const code = clean("export const a = <Zstyle>{`a{}`}</Zstyle>;");
    expect(await lint(code, page)).toHaveLength(1);
  });

  it.each([
    "Zbg-[#fff]",
    "Ztext-[#a1b2c3]",
    "Zborder-[rgb(0,0,0)]",
    "Zfill-[oklch(0.5_0.1_20)]",
    "md:Zbg-[hsl(10,20%,30%)]",
  ])("flags a colour in brackets: %s", async (c) => {
    const code = clean(`export const a = <div className="flex ${c}" />;`);
    expect(await lint(code, page)).toHaveLength(1);
  });

  it("passes a bracket value that is not a colour", async () => {
    const code = 'export const a = <div className="w-[10px] bg-[var(--x)]" />;';
    expect(await lint(code, page)).toHaveLength(0);
  });

  it("passes an inline style attribute in components/ui", async () => {
    const code = clean("export const a = <div Zstyle={{ top: 1 }} />;");
    expect(await lint(code, "src/components/ui/x.tsx")).toHaveLength(0);
  });
});
