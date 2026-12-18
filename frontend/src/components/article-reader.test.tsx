import { readFileSync } from "node:fs";
import { join } from "node:path";
import { QueryClientProvider } from "@tanstack/react-query";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { ArticleReader } from "@/components/article-reader";
import { mockArticleDetail } from "@/test/mocks/handlers/articles";
import { server } from "@/test/mocks/server";
import type { ArticleListItem } from "@/lib/types";
import {
  createTestQueryClient,
  render,
  screen,
  userEvent,
  waitFor,
  within,
} from "@/test/utils";

/** A list item carrying the meta/score fields the reader renders from props. */
function listItem(overrides: Partial<ArticleListItem> = {}): ArticleListItem {
  return {
    id: 1,
    feed_id: 2,
    feed_title: "Feed B",
    title: "Article 1",
    url: "https://example.com/articles/1",
    author: null,
    published_at: "2026-07-01T00:00:00",
    is_read: false,
    categories: [
      {
        id: 5,
        display_name: "Machine Learning",
        slug: "ml",
        effective_weight: "normal",
        parent_display_name: null,
        needs_triage: false,
      },
    ],
    interest_score: null,
    quality_score: 8,
    composite_score: 17.4,
    score_reasoning: "Directly relevant to your interests.",
    summary_preview: null,
    scoring_state: "scored",
    scored_at: null,
    re_evaluating: false,
    rating: null,
    ...overrides,
  };
}

function renderReader(
  article: ArticleListItem,
  { dwellMs }: { dwellMs?: number } = {},
) {
  const queryClient = createTestQueryClient();
  const onClose = vi.fn();
  render(
    <QueryClientProvider client={queryClient}>
      <ArticleReader article={article} onClose={onClose} dwellMs={dwellMs} />
    </QueryClientProvider>,
  );
  return { queryClient, onClose };
}

describe("ArticleReader", () => {
  it("animates in over one of the project's motion names", () => {
    renderReader(listItem());

    const container = screen
      .getByRole("heading", { name: "Article 1" })
      .closest(".animate-in")!;
    expect(container.className).toMatch(/\bduration-(quick|settle)\b/);

    const source = readFileSync(
      join(process.cwd(), "src/components/article-reader.tsx"),
      "utf8",
    );
    expect(source).not.toMatch(/duration-\d/);
  });

  it("renders the source, date and match band, then the headline, then the author and rating control", async () => {
    renderReader(listItem({ author: "Ada Lovelace" }));

    const heading = screen.getByRole("heading", { level: 1 });
    const meta = screen.getByText(/Feed B/);
    const band = screen.getByText("Strong match");
    const author = screen.getByText("Ada Lovelace");
    const rating = screen.getByRole("radio", { name: "Thumbs up" });
    const before = Node.DOCUMENT_POSITION_FOLLOWING;
    expect(meta.compareDocumentPosition(band) & before).toBeTruthy();
    expect(band.compareDocumentPosition(heading) & before).toBeTruthy();
    expect(heading.compareDocumentPosition(author) & before).toBeTruthy();
    expect(author.compareDocumentPosition(rating) & before).toBeTruthy();
    expect(await screen.findByText("Full article content")).toBeInTheDocument();
  });

  it("sets the reasoning apart under 'Why it is here', upright", () => {
    renderReader(listItem());

    const reasoning = screen.getByText("Directly relevant to your interests.");
    expect(screen.getByText("Why it is here")).toBeInTheDocument();
    expect(reasoning.closest("[class*='italic']")).toBeNull();
    expect(reasoning.closest("blockquote")).toBeNull();
  });

  it("shows no match band for a blocked article", () => {
    renderReader(
      listItem({
        composite_score: 0,
        scoring_state: "blocked",
        score_reasoning: "Directly relevant to your interests.",
      }),
    );

    expect(screen.queryByText(/match/)).not.toBeInTheDocument();
  });

  it("shows no match band and no reasoning for a blocked article", () => {
    renderReader(
      listItem({
        composite_score: 0,
        scoring_state: "blocked",
        score_reasoning: 'Blocked: category "Crypto" is blocked',
      }),
    );

    expect(screen.queryByText(/match/)).not.toBeInTheDocument();
    expect(screen.queryByText("Why it is here")).not.toBeInTheDocument();
    expect(screen.queryByText(/^Blocked:/)).not.toBeInTheDocument();
  });

  it("shows no 'Why it is here' for an article without reasoning", () => {
    renderReader(listItem({ score_reasoning: null }));

    expect(screen.queryByText("Why it is here")).not.toBeInTheDocument();
  });

  it("shows the categories and 'Read at the source' in the foot", async () => {
    renderReader(listItem());

    expect(await screen.findByText("Machine Learning")).toBeInTheDocument();
    const link = screen.getByRole("link", { name: "Read at the source" });
    expect(link).toHaveAttribute("href", "https://example.com/articles/1");
    expect(
      within(screen.getByRole("contentinfo")).getByRole("button", {
        name: "← Contents",
      }),
    ).toBeInTheDocument();
  });

  it("fades in over settle with no slide, in one reading column of 66ch", () => {
    renderReader(listItem({ composite_score: 17.4, quality_score: 8 }));

    expect(screen.getByText("Strong match")).toBeInTheDocument();
    expect(screen.queryByText(/17\.4/)).not.toBeInTheDocument();
    expect(screen.queryByText("Relevance")).not.toBeInTheDocument();
    expect(screen.queryByText("Quality")).not.toBeInTheDocument();

    const container = screen
      .getByRole("heading", { name: "Article 1" })
      .closest(".animate-in")!;
    expect(container.className).toContain("fade-in");
    expect(container.className).toContain("duration-settle");
    expect(container.className).not.toContain("slide-in");

    const read = (path: string) =>
      readFileSync(join(process.cwd(), path), "utf8");
    const reader = read("src/components/article-reader.tsx");
    const badges = read("src/components/article-badges.tsx");
    const css = read("src/app/globals.css");
    expect(reader + badges).not.toMatch(/ReaderScores|68ch|66ch/);
    expect(css).not.toContain("68ch");
    expect(css.match(/66ch/g)).toHaveLength(1);
  });

  it("styles the feed HTML through the article container, with no per-element class", async () => {
    server.use(
      http.get("/api/articles/:id", ({ params }) =>
        HttpResponse.json({
          ...mockArticleDetail,
          id: Number(params.id),
          content: "<h2>Section</h2><p>Body</p><ul><li>One</li></ul>",
        }),
      ),
    );

    renderReader(listItem());

    const body = (await screen.findByText("Body")).parentElement!;
    expect(body).toHaveClass("article-container");
    expect(body.className).not.toContain("[&_");
    for (const el of body.querySelectorAll("*")) {
      expect(el.hasAttribute("class")).toBe(false);
    }
  });

  it("strips dangerous markup from the body before rendering", async () => {
    server.use(
      http.get("/api/articles/:id", ({ params }) =>
        HttpResponse.json({
          ...mockArticleDetail,
          id: Number(params.id),
          content: '<p>Safe text</p><img src=x onerror="alert(1)">',
        }),
      ),
    );

    renderReader(listItem());

    expect(await screen.findByText("Safe text")).toBeInTheDocument();
    // DOMPurify keeps the img but drops the onerror handler.
    const img = document.querySelector("img");
    expect(img).not.toBeNull();
    expect(img?.getAttribute("onerror")).toBeNull();
  });

  it("takes the whole window on a narrow one, under one line with the name and '← Contents'", async () => {
    const user = userEvent.setup();
    const { onClose } = renderReader(listItem());

    const line = screen.getByText("The Daily Reader").closest("header")!;
    expect(line).toHaveClass("md:hidden");
    await user.click(within(line).getByRole("button", { name: "← Contents" }));
    expect(onClose).toHaveBeenCalledTimes(1);

    const reader = line.parentElement!;
    expect(reader).toHaveClass("fixed", "inset-0");
    expect(reader).toHaveClass("md:static");
  });

  it("gives the foot's link and button a 44 px hit area", () => {
    renderReader(listItem());

    const foot = within(screen.getByRole("contentinfo"));
    for (const el of [
      foot.getByRole("link", { name: "Read at the source" }),
      foot.getByRole("button", { name: "← Contents" }),
    ]) {
      expect(el).toHaveClass("after:min-h-11", "after:min-w-11");
    }
  });

  it("closes on '← Contents' in the foot and on Escape", async () => {
    const user = userEvent.setup();
    const { onClose } = renderReader(listItem());

    const foot = screen.getByRole("contentinfo");
    await user.click(within(foot).getByRole("button", { name: "← Contents" }));
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("holds no fixed Close button and no rounded-full on a button", () => {
    const source = readFileSync(
      join(process.cwd(), "src/components/article-reader.tsx"),
      "utf8",
    );
    expect(source).not.toMatch(/rounded-full/);
    expect(source).not.toMatch(/aria-label="Close"/);
    expect(source).not.toMatch(/fixed bottom/);
  });

  it("auto-marks the article read after the dwell window", async () => {
    let patchedRead: boolean | null = null;
    server.use(
      http.patch("/api/articles/:id", async ({ params, request }) => {
        const body = (await request.json()) as { is_read: boolean };
        patchedRead = body.is_read;
        return HttpResponse.json({
          ...mockArticleDetail,
          id: Number(params.id),
          is_read: body.is_read,
        });
      }),
    );

    // Short real dwell to stay reliable alongside MSW/TanStack async.
    renderReader(listItem({ is_read: false }), { dwellMs: 20 });

    await waitFor(() => expect(patchedRead).toBe(true));
  });

  it("does not auto-mark an already-read article", async () => {
    let patched = false;
    server.use(
      http.patch("/api/articles/:id", async ({ params, request }) => {
        patched = true;
        const body = (await request.json()) as { is_read: boolean };
        return HttpResponse.json({
          ...mockArticleDetail,
          id: Number(params.id),
          is_read: body.is_read,
        });
      }),
    );

    renderReader(listItem({ is_read: true }), { dwellMs: 20 });

    // Wait past the dwell window; no PATCH should have fired.
    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(patched).toBe(false);
  });
});
