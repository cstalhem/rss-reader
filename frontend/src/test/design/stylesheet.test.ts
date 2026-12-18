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
    "Zbg-[#Zfff]",
    "Ztext-[#Za1b2c3]",
    "Zborder-[rgZb(0,0,0)]",
    "Zfill-[oklZch(0.5_0.1_20)]",
    "md:Zbg-[hsZl(10,20%,30%)]",
    "Z[color:#Zfff]",
    "Zbg-[color:#Zfff]",
    "Z[background:rgZb(0,0,0)]",
    "Zbg-[Zred]",
    "Ztext-[Ztransparent]",
    "Zborder-[ZcurrentColor]",
    "Zbg-[Zcrimson]",
    "Zstroke-[Znavy]",
    "Zoutline-[Zcyan]",
    "Ztext-[ZRed]",
    "Zbg-[linear-gradient(Zred,Zblue)]",
    "Zbg-[linear-gradient(to_right,Zred,Zblue)]",
    "Zring-[#Z000]",
    "Zborder-[1px_solid_Zred]",
    "Zoutline-[2px_solid_Zred]",
    "Z[border:1px_solid_Zred]",
    "Zdecoration-[wavy_Zred]",
    "Z[-webkit-text-stroke:1px_Zred]",
    "Z[box-shadow:0_0_0_1px_Zred]",
    "Zbg-[var(--x,Zred)]",
    "Zbg-[linear-gradient(to_right,Zred_0%,Zblue_100%)]",
    "Zmask-[linear-gradient(Zblack,Ztransparent)]",
    "Zbg-[url(/a.png),Zred]",
  ])("flags a colour in brackets: %s", async (c) => {
    const code = clean(`export const a = <div className="flex ${c}" />;`);
    expect(await lint(code, page)).toHaveLength(1);
  });

  it("passes a bracket value that is not a colour", async () => {
    const code =
      'export const a = <div className="w-[10px] bg-[var(--x)] bg-[url(#a)] [&>svg]:size-4" />;';
    expect(await lint(code, page)).toHaveLength(0);
  });

  it.each([
    "bg-[url(/img#abc)]",
    "bg-[url(#abc)]",
    "[&>#fade]:flex",
    "[&:has(#abc)]:flex",
    "data-[state=open]:flex",
    "grid-cols-[1fr_2fr]",
    "bg-[length:auto]",
    "bg-[url(/img.svg#red)]",
    "bg-[url(/icons/white/logo.svg)]",
    "bg-[url(/img/white_logo.svg)]",
    "bg-[url(/img/red.png)]",
    "fill-[url(#grad)]",
    "has-[#fade]:flex",
    "group-has-[#fade]:flex",
    "data-[color=red]:flex",
    "aria-[label=red]:flex",
    "content-['red']",
    "w-[calc(100%-2rem)]",
  ])("passes %s, which has no colour", async (c) => {
    const code = `export const a = <div className="flex ${c}" />;`;
    expect(await lint(code, page)).toHaveLength(0);
  });

  it("passes an inline style attribute in components/ui", async () => {
    const code = clean("export const a = <div Zstyle={{ top: 1 }} />;");
    expect(await lint(code, "src/components/ui/x.tsx")).toHaveLength(0);
  });
});
