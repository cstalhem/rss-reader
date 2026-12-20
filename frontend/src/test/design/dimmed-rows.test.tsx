import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { http, HttpResponse } from "msw";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { ArticleList } from "@/components/article-list";
import { BlockedView } from "@/components/blocked-view";
import { AutoGroupReview } from "@/components/categories/auto-group-review";
import { mockArticles } from "@/test/mocks/handlers/articles";
import { server } from "@/test/mocks/server";
import { renderWithProviders, screen, userEvent } from "@/test/utils";

// #312 D1: a dimmed row (a read article, a blocked article, a rejected
// auto-group) takes ink-soft for its text and no opacity, so its buttons keep
// their own colours.

const css = readFileSync(
  resolve(process.cwd(), "src/app/globals.css"),
  "utf8",
).replace(/\/\*[\s\S]*?\*\//g, "");
/** The light theme's colour roles, `#rrggbb`. */
const light: Record<string, string> = {};
for (const [, sel, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
  if (sel.trim() !== ":root") continue;
  for (const [, k, v] of body.matchAll(/--([\w-]+)\s*:\s*(#[0-9a-f]{6});/gi))
    light[k] = v.toLowerCase();
}

/** WCAG 2.x contrast ratio of two #rrggbb colours. */
function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** The plain (unprefixed) classes of an element. */
const plain = (el: Element) =>
  (el.getAttribute("class") ?? "").split(/\s+/).filter((c) => !c.includes(":"));

/** The nearest colour role that an element takes for `kind` (text or bg). */
function role(el: Element, kind: "text" | "bg", fallback: string): string {
  for (let n: Element | null = el; n; n = n.parentElement) {
    const found = plain(n)
      .map((c) => c.match(new RegExp(`^${kind}-([\\w-]+)$`))?.[1])
      .find((r) => r !== undefined && r in light);
    if (found) return found;
  }
  return fallback;
}

function expectDimmed(row: Element) {
  expect(plain(row).filter((c) => c.startsWith("opacity-"))).toEqual([]);
  expect(plain(row)).toContain("text-ink-soft");
  const labelled = [...row.querySelectorAll("button")].filter(
    (b) => (b.textContent ?? "").trim() !== "",
  );
  expect(labelled.length).toBeGreaterThan(0);
  for (const button of labelled) {
    const text = light[role(button, "text", "ink")];
    const bg = light[role(button, "bg", "paper")];
    expect(
      contrast(text, bg),
      `"${button.textContent}" on its background`,
    ).toBeGreaterThanOrEqual(4.5);
  }
}

beforeAll(() => {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
});

describe("dimmed rows", () => {
  it("a read row", async () => {
    server.use(
      http.get("/api/articles", () =>
        HttpResponse.json({
          items: [{ ...mockArticles[0], is_read: true }],
          has_more: false,
        }),
      ),
    );
    renderWithProviders(
      <ArticleList
        selection={{ type: "all" }}
        filter="read"
        onOpen={vi.fn()}
      />,
    );
    const row = (await screen.findByText(mockArticles[0].title)).closest(
      "article",
    )!;
    expectDimmed(row);
  });

  it("a blocked row", async () => {
    renderWithProviders(<BlockedView onOpen={vi.fn()} />);
    const rows = await screen.findAllByRole("article");
    for (const row of rows) expectDimmed(row);
  });

  it("a rejected group", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <AutoGroupReview
        suggestions={[{ parent: "Science", children: ["Physics", "Biology"] }]}
        isPending={false}
        onCancel={vi.fn()}
        onApply={vi.fn()}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Reject" }));
    expectDimmed(screen.getByText("Science").closest("section")!);
  });
});
