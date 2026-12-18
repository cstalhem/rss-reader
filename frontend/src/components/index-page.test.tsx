import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { IndexPage } from "@/components/index-page";
import { server } from "@/test/mocks/server";
import { renderWithProviders, screen, waitFor, within } from "@/test/utils";
import type { Feed, FeedFolder } from "@/lib/types";

const search = vi.hoisted(() => ({ current: "" }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(search.current),
}));

const folders: FeedFolder[] = [
  {
    id: 1,
    name: "Tech",
    display_order: 1,
    created_at: "2026-02-20T00:00:00",
    unread_count: 2,
  },
  {
    id: 2,
    name: "Empty",
    display_order: 2,
    created_at: "2026-02-20T00:00:00",
    unread_count: 0,
  },
];

function feed(
  id: number,
  title: string,
  folder_id: number | null,
  unread_count: number,
  last_fetched_at: string | null,
): Feed {
  return {
    id,
    url: `https://example.com/${id}`,
    title,
    display_order: id,
    last_fetched_at,
    unread_count,
    folder_id,
    folder_name: null,
    is_aggregator: false,
  };
}

const twoHoursAgo = new Date(Date.now() - 2 * 3_600_000)
  .toISOString()
  .replace("Z", "");
const feeds: Feed[] = [
  feed(10, "Ars", 1, 2, twoHoursAgo),
  feed(13, "Solo", null, 0, twoHoursAgo),
];

beforeEach(() => {
  search.current = "";
  server.use(
    http.get("/api/feeds", () => HttpResponse.json(feeds)),
    http.get("/api/feed-folders", () => HttpResponse.json(folders)),
  );
});

const row = (name: string | RegExp) => screen.findByRole("link", { name });

describe("IndexPage", () => {
  it("lists All articles, loose feeds, each folder with its feeds, and Blocked", async () => {
    renderWithProviders(<IndexPage />);
    const order = ["All articles", "Solo", "Tech", "Ars", "Empty", "Blocked"];
    await waitFor(() => {
      const names = screen
        .getAllByRole("link")
        .map((l) => l.textContent ?? "")
        .filter((t) => !t.startsWith("←"));
      const positions = order.map((o) =>
        names.findIndex((n) => n.startsWith(o)),
      );
      expect(positions.every((p) => p >= 0)).toBe(true);
      expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    });
  });

  it("shows a feed's unread number and last fetch, and no count at zero", async () => {
    renderWithProviders(<IndexPage />);
    const ars = await row(/^Ars/);
    expect(within(ars).getByText("2")).toBeInTheDocument();
    expect(within(ars).getByText(/2h/)).toBeInTheDocument();
    const solo = await row(/^Solo/);
    expect(within(solo).queryByText("0")).not.toBeInTheDocument();
    expect(within(solo).getByText(/2h/)).toBeInTheDocument();
  });

  it("opens the list on the tapped scope", async () => {
    renderWithProviders(<IndexPage />);
    expect(await row(/^All articles/)).toHaveAttribute("href", "/");
    expect(await row(/^Ars/)).toHaveAttribute("href", "/?scope=feed-10");
    expect(await row(/^Tech/)).toHaveAttribute("href", "/?scope=folder-1");
    expect(await row(/^Blocked/)).toHaveAttribute("href", "/?scope=blocked");
  });

  it('"← Contents" returns to the scope and article it was left with', async () => {
    search.current = "scope=feed-10&article=42";
    renderWithProviders(<IndexPage />);
    expect(await row(/← Contents/)).toHaveAttribute(
      "href",
      "/?scope=feed-10&article=42",
    );
  });
});
