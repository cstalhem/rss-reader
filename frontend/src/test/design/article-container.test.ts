import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { compile } from "@tailwindcss/node";
import { describe, expect, it } from "vitest";

const css = readFileSync(resolve(process.cwd(), "src/app/globals.css"), "utf8");
const SCOPE = ":where(.article-container)";

/** Raw `--type-*` token values from the stylesheet. */
const tokens: Record<string, string> = {};
for (const [, name, value] of css.matchAll(/(--type-[\w-]+)\s*:\s*([^;]+);/g)) {
  tokens[name] = value.trim().replace(/\s+/g, " ");
}
const resolveTokens = (v: string) =>
  v.replace(/var\((--type-[\w-]+)\)/g, (_, n) => tokens[n] ?? `MISSING${n}`);

type Rule = { selector: string; decls: Record<string, string> };

/** Every rule of the built stylesheet, flattened out of its `@layer` wrappers. */
async function rules(): Promise<Rule[]> {
  const built = (
    await compile(css, { base: process.cwd(), onDependency: () => {} })
  ).build([]);
  const out: Rule[] = [];
  for (const [, selector, body] of built.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const decls: Record<string, string> = {};
    for (const [, prop, value] of body.matchAll(/([\w-]+)\s*:\s*([^;]+);?/g)) {
      decls[prop] = resolveTokens(value.trim().replace(/\s+/g, " "));
    }
    out.push({ selector: selector.trim().replace(/\s+/g, " "), decls });
  }
  return out;
}

const containerRules = async () =>
  (await rules()).filter((r) => r.selector.includes("article-container"));

/** The declarations of every container rule whose selector has this tag. */
async function forTag(tag: string) {
  const re = new RegExp(`(^|[^\\w-])${tag}([^\\w-]|$)`);
  return (await containerRules()).filter((r) =>
    re.test(r.selector.replace(SCOPE, "")),
  );
}

/** Evaluate a length (px, rem, or clamp/calc of them) at a window width. */
function px(value: string, width: number): number {
  const expr = value
    .replace(/(-?\d*\.?\d+)rem/g, "($1*16)")
    .replace(/(-?\d*\.?\d+)px/g, "($1)")
    .replace(/100vw/g, `(${width})`)
    .replace(/calc\(/g, "(");
  const clamp = (lo: number, v: number, hi: number) =>
    Math.min(Math.max(lo, v), hi);
  return new Function("clamp", `return ${expr};`)(clamp);
}

describe("article container", () => {
  it("styles every kind of feed HTML by tag", async () => {
    const groups: Record<string, string[]> = {
      headings: ["h1", "h2", "h3"],
      paragraphs: ["p"],
      lists: ["ul", "ol", "li"],
      quotes: ["blockquote"],
      code: ["pre", "code"],
      tables: ["table", "th", "td"],
      captions: ["figcaption"],
      links: ["a"],
    };
    for (const [group, tags] of Object.entries(groups)) {
      for (const tag of tags) {
        const found = await forTag(tag);
        expect(found.length, `${group}: no rule for <${tag}>`).toBeGreaterThan(
          0,
        );
      }
    }
  });

  it("styles headings with the display text roles and links with the accent", async () => {
    const h2 = (await forTag("h2")).map((r) => r.decls);
    expect(
      h2.some((d) => d["font-family"]?.includes("--font-newsreader")),
    ).toBe(true);
    expect(h2.some((d) => d["font-size"]?.includes("--type-"))).toBe(false);
    const a = (await forTag("a")).map((r) => r.decls);
    expect(a.some((d) => d["color"] === "var(--accent)")).toBe(true);
  });

  it("sets body text at 18 px on a phone and 20 px from 900 px, in a column of about 66 characters", async () => {
    const own = (await containerRules()).find((r) => r.selector === SCOPE);
    expect(own, "no rule on the container itself").toBeDefined();
    const d = own!.decls;
    expect(d["font-family"]).toContain("--font-source-serif");
    expect(px(d["font-size"], 382)).toBeCloseTo(18, 1);
    expect(px(d["font-size"], 900)).toBeCloseTo(20, 1);
    expect(px(d["font-size"], 2000)).toBeCloseTo(20, 1);
    expect(d["max-width"]).toBe("var(--reading-column)");
  });

  it("gaps paragraphs by 0.75 em with no indent, and puts about twice as much space above a heading as below it", async () => {
    const all = await containerRules();
    const flow = all.find((r) => r.decls["margin-top"] === "0.75em");
    expect(flow, "no 0.75em flow gap between siblings").toBeDefined();
    expect(all.some((r) => /[1-9]/.test(r.decls["text-indent"] ?? "0"))).toBe(
      false,
    );
    const heading = (await forTag("h2")).find((r) => r.decls["margin-top"]);
    expect(heading, "no heading margins").toBeDefined();
    const em = (v: string) => parseFloat(v);
    const ratio =
      em(heading!.decls["margin-top"]) / em(heading!.decls["margin-bottom"]);
    expect(ratio).toBeCloseTo(2, 0);
  });

  it("styles a tag only inside the container, at zero specificity", async () => {
    const tagged = await containerRules();
    expect(tagged.length).toBeGreaterThan(1);
    for (const r of tagged) {
      expect(r.selector.startsWith(SCOPE), `unscoped: ${r.selector}`).toBe(
        true,
      );
      expect(r.selector.replace(/:where\([^()]*\)/g, "")).toMatch(/^[\s>]*$/);
    }
  });
});
