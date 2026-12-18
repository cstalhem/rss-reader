import { QueryClientProvider } from "@tanstack/react-query";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { BlockedView } from "@/components/blocked-view";
import { mockBlockedArticles } from "@/test/mocks/handlers/articles";
import { server } from "@/test/mocks/server";
import {
  createTestQueryClient,
  render,
  screen,
  userEvent,
  waitFor,
} from "@/test/utils";

function renderBlockedView() {
  const queryClient = createTestQueryClient();
  const onOpen = vi.fn();
  const { container } = render(
    <QueryClientProvider client={queryClient}>
      <BlockedView onOpen={onOpen} />
    </QueryClientProvider>,
  );
  return { onOpen, container };
}

describe("BlockedView", () => {
  it("groups blocked articles by blocking category, showing counts and a shared article under both groups", async () => {
    renderBlockedView();

    const cryptoHeading = await screen.findByText("Crypto");
    expect(cryptoHeading.closest("h2")).toHaveTextContent("2 articles");

    const gossipHeading = screen.getByText("Celebrity Gossip");
    expect(gossipHeading.closest("h2")).toHaveTextContent("1 article");

    // The fallback group for a reweighted category.
    const fallbackHeading = screen.getByText("No longer blocked");
    expect(fallbackHeading.closest("h2")).toHaveTextContent("1 article");

    // The double-blocked article appears under both of its groups.
    const occurrences = screen.getAllByText(
      "Celebrity-backed NFT project collapses amid lawsuits",
    );
    expect(occurrences).toHaveLength(2);

    // ...and each occurrence notes the OTHER blocking category (not itself).
    expect(
      screen.getByText(/also blocked by Celebrity Gossip/),
    ).toBeInTheDocument();
    expect(screen.getByText(/also blocked by Crypto/)).toBeInTheDocument();
  });

  it("opens the article on row tap", async () => {
    const user = userEvent.setup();
    const { onOpen } = renderBlockedView();

    const title = await screen.findByText(
      "Bitcoin ETF inflows hit record highs",
    );
    await user.click(title);

    expect(onOpen).toHaveBeenCalledWith(
      expect.objectContaining({ id: mockBlockedArticles[0].id }),
    );
  });

  it("rescues an article via the rescue button and removes it from the view", async () => {
    const user = userEvent.setup();
    let rescuedId: number | null = null;
    let rescued = false;
    server.use(
      http.post("/api/articles/:id/rescue", ({ params }) => {
        rescuedId = Number(params.id);
        rescued = true;
        return HttpResponse.json({ ok: true });
      }),
      http.get("/api/articles", ({ request }) => {
        const url = new URL(request.url);
        if (url.searchParams.get("scoring_state") !== "blocked") {
          return HttpResponse.json({ items: [], has_more: false });
        }
        const items = rescued
          ? mockBlockedArticles.filter(
              (a) => a.id !== mockBlockedArticles[0].id,
            )
          : mockBlockedArticles;
        return HttpResponse.json({ items, has_more: false });
      }),
    );

    renderBlockedView();

    const rescueButton = await screen.findByRole("button", {
      name: `Rescue "${mockBlockedArticles[0].title}"`,
    });
    await user.click(rescueButton);

    await waitFor(() => expect(rescuedId).toBe(mockBlockedArticles[0].id));
    await waitFor(() =>
      expect(
        screen.queryByText(mockBlockedArticles[0].title),
      ).not.toBeInTheDocument(),
    );
  });

  it("labels each group with its category name as plain text, with no status colour", async () => {
    const { container } = renderBlockedView();

    const label = await screen.findByText("Crypto");
    expect(label.className).not.toMatch(/danger/);
    expect(
      screen.getByText(/also blocked by Celebrity Gossip/).className,
    ).not.toMatch(/danger/);
    expect(container.querySelector("[class*='danger']")).toBeNull();
  });

  it("shows a blocked row with no match band, no reasoning and no read dot", async () => {
    const { container } = renderBlockedView();

    await screen.findByText("Bitcoin ETF inflows hit record highs");

    expect(screen.queryByText(/match/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/^Blocked:/)).not.toBeInTheDocument();
    expect(
      container.querySelector(".lucide-circle, .lucide-circle-check-big"),
    ).toBeNull();
  });

  it("does not open the article when its Rescue button is pressed", async () => {
    const user = userEvent.setup();
    const { onOpen } = renderBlockedView();

    await user.click(
      await screen.findByRole("button", {
        name: `Rescue "${mockBlockedArticles[0].title}"`,
      }),
    );

    expect(onOpen).not.toHaveBeenCalled();
  });

  it('lists the "No longer blocked" group last even when its article is the newest', async () => {
    const reweighted = {
      ...mockBlockedArticles[2],
      published_at: "2026-07-09T09:00:00",
    };
    server.use(
      http.get("/api/articles", () =>
        HttpResponse.json({
          items: [reweighted, mockBlockedArticles[0], mockBlockedArticles[1]],
          has_more: false,
        }),
      ),
    );
    renderBlockedView();

    await screen.findByText("No longer blocked");
    const headings = screen
      .getAllByRole("heading", { level: 2 })
      .map((h) => h.textContent ?? "");

    expect(headings[headings.length - 1]).toMatch(/^No longer blocked/);
  });
});
