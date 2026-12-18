import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const src = resolve(process.cwd(), "src");
const sources = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory())
      return name === "test" ? [] : sources(path);
    return /\.(tsx?|css)$/.test(name) && !/\.test\./.test(name) ? [path] : [];
  });
const all = sources(src).map((path) => [path, readFileSync(path, "utf8")]);
const count = (needle: RegExp) =>
  all.reduce((n, [, text]) => n + (text.match(needle)?.length ?? 0), 0);

describe("the Spread's widths", () => {
  it("states the list column's width once, as a name", () => {
    expect(count(/--list-column:\s*240px/g)).toBe(1);
    expect(count(/\b240px\b/g)).toBe(1);
    expect(count(/\b380px\b/g)).toBe(0);
  });

  it("states the reading column's width once, as a name", () => {
    expect(count(/--reading-column:\s*66ch/g)).toBe(1);
    expect(count(/\b66ch\b/g)).toBe(1);
  });
});
