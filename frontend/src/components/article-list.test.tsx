import { QueryClientProvider } from "@tanstack/react-query";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ArticleList } from "@/components/article-list";
import type { ArticleCategory } from "@/lib/types";
import { mockArticles } from "@/test/mocks/handlers/articles";
import { server } from "@/test/mocks/server";
import {
  createTestQueryClient,
  render,
  screen,
  userEvent,
  waitFor,
  within,
} from "@/test/utils";

const cat = (
  id: number,
  display_name: string,
  needs_triage: boolean,
): ArticleCategory => ({
  id,
  display_name,
  slug: display_name.toLowerCase(),
  effective_weight: "normal",
  parent_display_name: null,
  needs_triage,
});

/**
 * Render ArticleList directly, without the home shell, with its own QueryClient
 * so the tree stays small.
 */
function renderList({
  readerOpen = false,
  filter = "unread" as const,
}: { readerOpen?: boolean; filter?: "unread" | "read" } = {}) {
  const queryClient = createTestQueryClient();
  const onOpen = vi.fn();
  const { rerender } = render(
    <QueryClientProvider client={queryClient}>
      <ArticleList
        selection={{ type: "all" }}
        filter={filter}
        onOpen={onOpen}
        readerOpen={readerOpen}
      />
    </QueryClientProvider>,
  );
  const setReaderOpen = (open: boolean) =>
    rerender(
      <QueryClientProvider client={queryClient}>
        <ArticleList
          selection={{ type: "all" }}
          filter={filter}
          onOpen={onOpen}
          readerOpen={open}
        />
      </QueryClientProvider>,
    );
  return { queryClient, onOpen, setReaderOpen };
}

/** Make `matchMedia` answer `(min-width: Npx)` queries for a window `px` wide. */
function setWindowWidth(px: number) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => {
    const min = Number(/min-width:\s*(\d+)px/.exec(query)?.[1] ?? 0);
    return {
      matches: px >= min,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
  });
}

const leadRows = () =>
  Array.from(document.querySelectorAll("article")).map((row) =>
    row.hasAttribute("data-lead"),
  );

describe("ArticleList", () => {
  beforeEach(() => setWindowWidth(500));

  it("renders article rows from the API as one stream with no day headings", async () => {
    renderList();

    expect(await screen.findByText("Article 2")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 2 })).not.toBeInTheDocument();
    // First page is 25 items — Article 25 is present, Article 26 is not yet.
    expect(screen.getByText("Article 25")).toBeInTheDocument();
    expect(screen.queryByText("Article 26")).not.toBeInTheDocument();
  });

  it("appends the next page when Load more is clicked", async () => {
    const user = userEvent.setup();
    renderList();

    await screen.findByText("Article 2");
    const loadMore = screen.getByRole("button", { name: "Load more" });
    await user.click(loadMore);

    // Page 2 brings in the remaining 7 fixtures (26–32).
    await waitFor(() =>
      expect(screen.getByText("Article 32")).toBeInTheDocument(),
    );
    // Page 1 rows are still mounted (appended, not replaced).
    expect(screen.getByText("Article 2")).toBeInTheDocument();
    // No more pages — the button is gone.
    expect(
      screen.queryByRole("button", { name: /load more/i }),
    ).not.toBeInTheDocument();
  });

  it("switches row density when the reader opens and reverts on close", async () => {
    const { setReaderOpen } = renderList();

    // Rest density by default.
    const list = (await screen.findByText("Article 2")).closest(
      "[data-density]",
    );
    expect(list).toHaveAttribute("data-density", "rest");

    // Opening the reader signals the list into dense mode...
    setReaderOpen(true);
    await waitFor(() =>
      expect(
        screen.getByText("Article 2").closest("[data-density]"),
      ).toHaveAttribute("data-density", "dense"),
    );

    // ...and closing reverts it.
    setReaderOpen(false);
    await waitFor(() =>
      expect(
        screen.getByText("Article 2").closest("[data-density]"),
      ).toHaveAttribute("data-density", "rest"),
    );
  });

  it("has no rating control in its rows", async () => {
    renderList();
    await screen.findByText("Article 2");
    expect(screen.queryByRole("radio", { name: "Thumbs up" })).toBeNull();
  });

  it("shows the source, date, match band, title, reasoning and one category label in a row", async () => {
    server.use(
      http.get("/api/articles", () =>
        HttpResponse.json({
          items: [
            {
              ...mockArticles[0],
              composite_score: 13.2,
              score_reasoning: "Directly relevant to your interests.",
              categories: [cat(1, "Rust", false), cat(2, "Compilers", true)],
            },
          ],
          has_more: false,
        }),
      ),
    );
    renderList();

    const row = (await screen.findByText("Article 1")).closest("article")!;
    expect(row).toHaveTextContent("Feed B");
    expect(row).toHaveTextContent("Strong match");
    expect(row).not.toHaveTextContent("13.2");
    expect(row).toHaveTextContent("Directly relevant to your interests.");
    expect(row).not.toHaveTextContent("Preview of article 1");
    expect(row).toHaveTextContent("Rust · Compilers");
    expect(
      within(row).getByRole("button", { name: "Mark as read" }),
    ).toBeTruthy();
    expect(row.querySelectorAll("[data-triage-dot]")).toHaveLength(1);
  });

  it("shows the excerpt when an article has no reasoning, and no band when it has no score", async () => {
    renderList();

    const row = (await screen.findByText("Article 1")).closest("article")!;
    const excerpt = within(row).getByText("Preview of article 1");
    expect(excerpt).not.toHaveClass("hidden");
    expect(row).not.toHaveTextContent(/match/i);
  });

  it.each([
    ["empty", ""],
    ["only whitespace", "  \n "],
  ])("shows the excerpt when the reasoning is %s", async (_, reasoning) => {
    server.use(
      http.get("/api/articles", () =>
        HttpResponse.json({
          items: [{ ...mockArticles[0], score_reasoning: reasoning }],
          has_more: false,
        }),
      ),
    );
    renderList();

    const row = (await screen.findByText("Article 1")).closest("article")!;
    expect(within(row).getByText("Preview of article 1")).toBeInTheDocument();
  });

  it("opens the article when a row is tapped, but a read-dot tap only changes the read state", async () => {
    const user = userEvent.setup();
    let patchedRead: boolean | null = null;
    server.use(
      http.patch("/api/articles/:id", async ({ params, request }) => {
        const body = (await request.json()) as { is_read: boolean };
        patchedRead = body.is_read;
        return HttpResponse.json({
          ...mockArticles[0],
          id: Number(params.id),
          is_read: body.is_read,
          summary: null,
          content: null,
        });
      }),
    );
    const { onOpen } = renderList();

    await user.click(await screen.findByText("Article 1"));
    expect(onOpen).toHaveBeenCalledTimes(1);

    onOpen.mockClear();
    const [dot] = await screen.findAllByRole("button", {
      name: "Mark as read",
    });
    await user.click(dot);
    await waitFor(() => expect(patchedRead).toBe(true));
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("opens the article from the keyboard through its title, and the read dot is its own tab stop", async () => {
    const user = userEvent.setup();
    const { onOpen } = renderList();
    await screen.findByText("Article 1");

    await user.tab();
    expect(document.activeElement).toHaveAccessibleName("Mark as read");
    await user.tab();
    expect(document.activeElement).toHaveTextContent("Article 1");
    await user.keyboard("{Enter}");

    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onOpen).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Article 1" }),
    );
  });

  it("makes the read dot a 44 px target", async () => {
    renderList();

    const [dot] = await screen.findAllByRole("button", {
      name: "Mark as read",
    });
    // jsdom has no layout: the size class is the 44 px (2.75rem) target.
    expect(dot).toHaveClass("size-11");
    // Positioned, so it paints over the source text and title that its
    // negative margin overlaps and takes the taps there.
    expect(dot).toHaveClass("relative");
  });

  it("marks a row read via the dot toggle and dims the row", async () => {
    const user = userEvent.setup();
    let patchedRead: boolean | null = null;
    server.use(
      http.patch("/api/articles/:id", async ({ params, request }) => {
        const body = (await request.json()) as { is_read: boolean };
        patchedRead = body.is_read;
        return HttpResponse.json({
          ...mockArticles[0],
          id: Number(params.id),
          is_read: body.is_read,
          summary: null,
          content: null,
        });
      }),
    );

    renderList();

    // All fixtures are unread — each row's dot button offers "Mark as read".
    const markButtons = await screen.findAllByRole("button", {
      name: "Mark as read",
    });
    const firstRow = markButtons[0].closest("article");
    expect(firstRow).not.toHaveClass("text-ink-soft");

    await user.click(markButtons[0]);

    // The PATCH fired with is_read: true...
    await waitFor(() => expect(patchedRead).toBe(true));
    // ...and exactly one row now offers "Mark as unread" and is dimmed.
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Mark as unread" }),
      ).toBeInTheDocument(),
    );
    expect(
      screen.getByRole("button", { name: "Mark as unread" }).closest("article"),
    ).toHaveClass("text-ink-soft");
  });

  it("requests is_read=true and renders read articles when filter is 'read'", async () => {
    let requestedUrl: URL | null = null;
    server.use(
      http.get("/api/articles", ({ request }) => {
        requestedUrl = new URL(request.url);
        return HttpResponse.json({
          items: [{ ...mockArticles[0], is_read: true }],
          has_more: false,
        });
      }),
    );

    renderList({ filter: "read" });

    expect(await screen.findByText("Article 1")).toBeInTheDocument();
    await waitFor(() =>
      expect(requestedUrl?.searchParams.get("is_read")).toBe("true"),
    );
  });

  it("shows read-specific empty-state copy when filter is 'read' with no results", async () => {
    server.use(
      http.get("/api/articles", () =>
        HttpResponse.json({ items: [], has_more: false }),
      ),
    );

    renderList({ filter: "read" });

    expect(await screen.findByText("No read articles")).toBeInTheDocument();
    expect(
      screen.getByText("Articles you've read will appear here."),
    ).toBeInTheDocument();
  });

  it("shows unread-specific empty-state copy when filter is 'unread' with no results", async () => {
    server.use(
      http.get("/api/articles", () =>
        HttpResponse.json({ items: [], has_more: false }),
      ),
    );

    renderList({ filter: "unread" });

    expect(await screen.findByText("No articles")).toBeInTheDocument();
    expect(
      screen.getByText("Articles for this view will appear here."),
    ).toBeInTheDocument();
  });

  describe("lead group", () => {
    const withReasoning = () =>
      server.use(
        http.get("/api/articles", () =>
          HttpResponse.json({
            items: mockArticles.slice(0, 5).map((a) => ({
              ...a,
              score_reasoning: `Reasoning for ${a.title}`,
            })),
            has_more: false,
          }),
        ),
      );

    it("makes the first three rows the lead group from 640 px with no article open", async () => {
      setWindowWidth(640);
      renderList();
      await screen.findByText("Article 1");
      expect(leadRows().slice(0, 5)).toEqual([true, true, true, false, false]);
    });

    it("has no lead group under 640 px, or while an article is open", async () => {
      setWindowWidth(639);
      const { setReaderOpen } = renderList();
      await screen.findByText("Article 1");
      expect(leadRows().some(Boolean)).toBe(false);

      setWindowWidth(1280);
      setReaderOpen(true);
      await waitFor(() =>
        expect(
          screen.getByText("Article 1").closest("[data-density]"),
        ).toHaveAttribute("data-density", "dense"),
      );
      expect(leadRows().some(Boolean)).toBe(false);
    });

    it("cuts a lead's reasoning after six lines under 1024 px and shows it whole from 1024 px", async () => {
      withReasoning();
      setWindowWidth(1023);
      renderList();
      const reasoning = await screen.findByText("Reasoning for Article 1");
      expect(reasoning).toHaveClass("line-clamp-6");
    });

    it("shows a lead's reasoning whole from 1024 px", async () => {
      withReasoning();
      setWindowWidth(1024);
      renderList();
      const reasoning = await screen.findByText("Reasoning for Article 1");
      expect(reasoning).not.toHaveClass("line-clamp-6");
      expect(reasoning).not.toHaveClass("line-clamp-2");
    });

    it("keeps a lead in place, dimmed, when it is marked read", async () => {
      const user = userEvent.setup();
      server.use(
        http.patch("/api/articles/:id", async ({ params }) =>
          HttpResponse.json({
            ...mockArticles[0],
            id: Number(params.id),
            is_read: true,
            summary: null,
            content: null,
          }),
        ),
      );
      setWindowWidth(800);
      renderList();
      const [dot] = await screen.findAllByRole("button", {
        name: "Mark as read",
      });
      const row = dot.closest("article")!;
      await user.click(dot);
      await waitFor(() => expect(row).toHaveClass("text-ink-soft"));
      expect(row).toHaveAttribute("data-lead");
      expect(leadRows().slice(0, 4)).toEqual([true, true, true, false]);
    });
  });
});

describe("ArticleList in the Spread", () => {
  function renderSpread(openArticleId: number | null) {
    setWindowWidth(768);
    render(
      <QueryClientProvider client={createTestQueryClient()}>
        <ArticleList
          selection={{ type: "all" }}
          filter="unread"
          onOpen={vi.fn()}
          readerOpen
          openArticleId={openArticleId}
        />
      </QueryClientProvider>,
    );
  }
  const rowOf = async (title: string) =>
    (await screen.findByText(title)).closest("article")!;

  it("shows only the read dot, the source and the title in a row", async () => {
    renderSpread(null);
    const row = await rowOf("Article 2");

    expect(
      within(row).getByRole("button", { name: "Mark as read" }),
    ).toBeTruthy();
    expect(row).toHaveTextContent("Feed A");
    expect(row).not.toHaveTextContent("Preview of article 2");
    expect(row.textContent).not.toMatch(/\d+[mhd]\b/);
  });

  it("marks the open article's row and no other", async () => {
    renderSpread(2);

    expect(await rowOf("Article 2")).toHaveAttribute("aria-current", "true");
    expect(await rowOf("Article 3")).not.toHaveAttribute("aria-current");
  });
});
