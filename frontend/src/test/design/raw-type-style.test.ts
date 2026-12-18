import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { compile } from "@tailwindcss/node";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const read = (file: string) => readFileSync(resolve(root, file), "utf8");

/** Page code: every source file under `src/` outside `components/ui/`, tests and the specimen. */
function pageFiles(dir = "src"): string[] {
  return readdirSync(resolve(root, dir), { withFileTypes: true }).flatMap(
    (e) => {
      const path = join(dir, e.name);
      if (e.isDirectory()) {
        return /^(ui|test|dev)$/.test(e.name) ? [] : pageFiles(path);
      }
      return /\.tsx$/.test(e.name) && !/\.test\./.test(e.name) ? [path] : [];
    },
  );
}

/** The source text of each `className=` value, braces balanced. */
function classNames(source: string): { text: string; line: number }[] {
  const out: { text: string; line: number }[] = [];
  for (const m of source.matchAll(/className=/g)) {
    const start = m.index! + m[0].length;
    let end = start;
    if (source[start] === "{") {
      let depth = 0;
      do {
        if (source[end] === "{") depth++;
        if (source[end] === "}") depth--;
        end++;
      } while (depth > 0 && end < source.length);
    } else {
      end = source.indexOf(source[start], start + 1) + 1;
    }
    out.push({
      text: source.slice(start, end),
      line: source.slice(0, start).split("\n").length,
    });
  }
  return out;
}

const RAW_LEADING = /(?<![\w-])leading-/;
const RAW_WEIGHT =
  /(?<![\w-])font-(?:thin|extralight|light|normal|medium|semibold|bold|extrabold|black|\[)/;
const ROLE = /(?<![\w-])type-[a-z]+/;

describe("page code states no raw line height or weight next to a text role", () => {
  it.each([
    "src/components/article-list.tsx",
    "src/components/article-reader.tsx",
    "src/components/categories/triage-tab.tsx",
  ])("%s has no raw leading class", (file) => {
    expect(read(file)).not.toMatch(RAW_LEADING);
  });

  it("the weight chip has no raw weight and renders at 500 from a named utility", async () => {
    const source = read("src/components/categories/weight-controls.tsx");
    expect(source).not.toMatch(RAW_WEIGHT);
    expect(source).toContain("weight-chip");
    const built = (
      await compile(read("src/app/globals.css"), {
        base: root,
        onDependency: () => {},
      })
    ).build(["weight-chip"]);
    const chip = built.match(/\.weight-chip\s*\{([^{}]*)\}/)![1];
    const value = chip.match(/font-weight:\s*([^;]+);/)![1].trim();
    const token = value.match(/var\((--[\w-]+)\)/);
    const resolved = token
      ? read("src/app/globals.css").match(
          new RegExp(`${token[1]}:\\s*(\\d+);`),
        )![1]
      : value;
    expect(Number(resolved)).toBe(500);
  });

  it("the swipe strip hides its scrollbar with scrollbar-line", () => {
    const source = read("src/components/index-page.tsx");
    expect(source).toContain("scrollbar-line");
    expect(source).not.toContain("[scrollbar-width:none]");
    expect(source).not.toContain("::-webkit-scrollbar");
  });

  it("no element pairs a type-* role with a raw leading-* or font-* weight", () => {
    const found = pageFiles().flatMap((file) =>
      classNames(read(file))
        .filter(
          (c) =>
            ROLE.test(c.text) &&
            (RAW_LEADING.test(c.text) || RAW_WEIGHT.test(c.text)),
        )
        .map((c) => `${file}:${c.line}`),
    );
    expect(found).toEqual([]);
  });
});
