import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { compile } from "@tailwindcss/node";
import { describe, expect, it } from "vitest";

const css = readFileSync(resolve(process.cwd(), "src/app/globals.css"), "utf8");
const bare = css.replace(/\/\*[\s\S]*?\*\//g, "");
const build = async (candidates: string[]) =>
  (await compile(css, { base: process.cwd(), onDependency: () => {} })).build(
    candidates,
  );

// Step name → px, as in the issue's spacing table. Tokens are stored in rem.
const STEPS: Record<string, number> = {
  "2xs": 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
  "2xl": 48,
  "3xl": 64,
};

const rem = (px: number) => `${px / 16}rem`;

describe("spacing", () => {
  for (const [step, px] of Object.entries(STEPS)) {
    it(`resolves p-space-${step} to ${px}px`, async () => {
      const out = await build([`p-space-${step}`]);
      expect(out).toMatch(
        new RegExp(
          `\\.p-space-${step}\\s*\\{\\s*padding:\\s*var\\(--space-${step}\\)`,
        ),
      );
      expect(bare).toMatch(
        new RegExp(`:root\\s*\\{[^}]*--space-${step}:\\s*${rem(px)};`),
      );
    });
  }

  it("resolves gap-gutter to the gutter token", async () => {
    const out = await build(["gap-gutter"]);
    expect(out).toMatch(/\.gap-gutter\s*\{\s*gap:\s*var\(--gutter\)/);
  });

  it("makes gutter space-md below 640px and space-xl from 640px", () => {
    expect(bare).toMatch(/:root\s*\{[^}]*--gutter:\s*var\(--space-md\);/);
    expect(bare).toMatch(
      /@media\s*\(min-width:\s*640px\)\s*\{\s*:root\s*\{\s*--gutter:\s*var\(--space-xl\);/,
    );
  });

  it("keeps Tailwind's width for max-w-md", async () => {
    const out = await build(["max-w-md"]);
    expect(out).toMatch(/\.max-w-md\s*\{\s*max-width:\s*var\(--container-md\)/);
    expect(out).toMatch(/--container-md:\s*28rem/);
  });
});

describe("motion", () => {
  it("resolves duration-quick and duration-settle to 100ms and 200ms", async () => {
    const out = await build(["duration-quick", "duration-settle"]);
    expect(out).toMatch(/\.duration-quick\s*\{[^}]*var\(--motion-quick\)/);
    expect(out).toMatch(/\.duration-settle\s*\{[^}]*var\(--motion-settle\)/);
    expect(bare).toMatch(/--motion-quick:\s*100ms;/);
    expect(bare).toMatch(/--motion-settle:\s*200ms;/);
  });

  it("resolves ease-standard to the one easing curve", async () => {
    const out = await build(["ease-standard"]);
    expect(out).toMatch(/\.ease-standard\s*\{[^}]*var\(--motion-standard\)/);
    expect(bare).toMatch(/--motion-standard:\s*cubic-bezier\(/);
  });

  it("stops every transition and animation when reduced motion is asked for", () => {
    const block = bare.match(
      /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{([\s\S]*?)\n\}/,
    );
    expect(block).not.toBeNull();
    expect(block![1]).toMatch(/transition:\s*none\s*!important/);
    expect(block![1]).toMatch(/animation:\s*none\s*!important/);
  });
});
