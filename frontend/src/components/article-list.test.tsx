import { QueryClientProvider } from "@tanstack/react-query";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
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

describe("ArticleList", () => {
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
    expect(firstRow).not.toHaveClass("opacity-60");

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
    ).toHaveClass("opacity-60");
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
});
