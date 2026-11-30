import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  mockArticleDetail,
  mockArticles,
} from "@/test/mocks/handlers/articles";
import { mockFeedFolders, mockFeeds } from "@/test/mocks/handlers/feeds";
import { server } from "@/test/mocks/server";
import { renderWithProviders, screen, userEvent, within } from "@/test/utils";

import EditorialPrototypePage from "./page";

// The Next router, reduced to what the mock uses: the URL's query string, and
// `replace`, which rewrites it and re-renders whatever reads it.
const urlListeners = vi.hoisted(() => new Set<() => void>());

vi.mock("next/navigation", async (importOriginal) => {
  const { useSyncExternalStore } = await import("react");
  const subscribe = (onChange: () => void) => {
    urlListeners.add(onChange);
    return () => urlListeners.delete(onChange);
  };
  return {
    ...(await importOriginal<typeof import("next/navigation")>()),
    useRouter: () => ({
      replace: (href: string) => {
        window.history.replaceState(null, "", href);
        urlListeners.forEach((notify) => notify());
      },
    }),
    useSearchParams: () =>
      new URLSearchParams(
        useSyncExternalStore(subscribe, () => window.location.search),
      ),
  };
});

const JSDOM_WIDTH = window.innerWidth;
const NARROW_WIDTH = 390;
const SPREAD_WIDTH = 700;

const REASONING = "A close match for your interest in typography.";

/** Opens the mock at a query string, in a window of the given width. */
function openMock(search: string, width = JSDOM_WIDTH) {
  window.history.replaceState(null, "", `/?${search}`);
  window.innerWidth = width;
  // The scores are present, so their absence on the page is the mock's choice.
  server.use(
    http.get("/api/articles/1", () =>
      HttpResponse.json({
        ...mockArticleDetail,
        author: "Ada Lovelace",
        composite_score: 17.4,
        quality_score: 8,
        score_reasoning: REASONING,
      }),
    ),
  );
  return renderWithProviders(<EditorialPrototypePage />);
}

function mockRoot() {
  return document.querySelector<HTMLElement>("[data-direction]")!;
}

afterEach(() => {
  window.history.replaceState(null, "", "/");
  window.innerWidth = JSDOM_WIDTH;
});

describe("direction switch", () => {
  it("renders the page in Financial daily, with its own type pairing", async () => {
    // A pairing chosen for Broadsheet does not follow into the next direction.
    openMock("pairing=literata&view=feeds");
    expect(mockRoot()).toHaveAttribute("data-direction", "broadsheet");

    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Direction" }),
      "Financial daily",
    );

    expect(mockRoot()).toHaveAttribute("data-direction", "financial");
    expect(mockRoot()).toHaveAttribute("data-pairing", "source-serif");
    expect(screen.getByRole("combobox", { name: "Type pairing" })).toHaveValue(
      "source-serif",
    );
    // The view is kept, so the same page can be compared across directions.
    expect(window.location.search).toBe("?view=feeds&direction=financial");
  });
});

describe("Financial daily direction", () => {
  it("renders the article list with articles from the backend", async () => {
    openMock("direction=financial", NARROW_WIDTH);

    const lead = await screen.findByRole("heading", {
      name: mockArticles[0].title,
    });

    expect(lead.closest("[data-direction]")).toHaveAttribute(
      "data-direction",
      "financial",
    );
    expect(
      screen.getByRole("heading", { name: mockArticles[24].title }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Article 2" })).toHaveAttribute(
      "href",
      "?direction=financial&article=2",
    );
  });

  it("sections the page by source, in the order the sources first appear", async () => {
    openMock("direction=financial", NARROW_WIDTH);
    await screen.findByRole("heading", { name: mockArticles[0].title });

    // Article 1 is lifted out as the lead, so Article 2's source opens the
    // sections.
    const sections = screen
      .getAllByRole("region")
      .map((section) => section.getAttribute("aria-label"));
    expect(sections).toEqual(["The lead", "Feed A", "Feed B"]);

    const feedA = screen.getByRole("region", { name: "Feed A" });
    expect(
      within(feedA).getByRole("link", { name: "Article 2" }),
    ).toBeInTheDocument();
    expect(
      within(feedA).queryByRole("link", { name: "Article 3" }),
    ).not.toBeInTheDocument();
  });

  it("renders the opened article in its reader, with the reasoning as text and no score", async () => {
    openMock("direction=financial&article=1", NARROW_WIDTH);

    const reader = await screen.findByRole("article", { name: "Article 1" });

    expect(reader.closest("[data-direction]")).toHaveAttribute(
      "data-direction",
      "financial",
    );
    expect(
      await within(reader).findByText("Full article content"),
    ).toBeInTheDocument();
    expect(within(reader).getByText(REASONING)).toBeInTheDocument();
    expect(within(reader).getByText(/Ada Lovelace/)).toBeInTheDocument();
    expect(screen.queryByText(/17\.4/)).not.toBeInTheDocument();
  });

  it("shows one column in a narrow window: the reader takes the place of the list", async () => {
    openMock("direction=financial&article=1", NARROW_WIDTH);

    await screen.findByRole("article", { name: "Article 1" });

    expect(
      screen.queryByRole("link", { name: "Article 2" }),
    ).not.toBeInTheDocument();
    // The way back to the list drops the article and keeps the direction.
    expect(screen.getByRole("link", { name: /front page/i })).toHaveAttribute(
      "href",
      "?direction=financial",
    );
  });

  it("sets the list beside the reader in a window wide enough for a spread", async () => {
    openMock("direction=financial&article=1", SPREAD_WIDTH);

    expect(
      await screen.findByRole("article", { name: "Article 1" }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("link", { name: "Article 2" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Article 1" })).toHaveAttribute(
      "aria-current",
      "true",
    );
  });

  it("renders the read-only feeds view with a button, a text input, a select and a switch", async () => {
    const requests: string[] = [];
    server.events.on("request:start", ({ request }) => {
      requests.push(request.method);
    });
    openMock("direction=financial&view=feeds");

    const feed = await screen.findByRole("heading", {
      name: mockFeeds[0].title,
    });
    expect(feed.closest("[data-direction]")).toHaveAttribute(
      "data-direction",
      "financial",
    );

    const form = screen.getByRole("form", { name: "Add a feed" });
    await userEvent.type(
      within(form).getByRole("textbox", { name: "Feed address" }),
      "https://example.org/rss.xml",
    );
    await userEvent.selectOptions(
      within(form).getByRole("combobox", { name: "Folder" }),
      await within(form).findByRole("option", {
        name: mockFeedFolders[0].name,
      }),
    );
    const aggregator = within(form).getByRole("switch", {
      name: "Aggregator feed",
    });
    await userEvent.click(aggregator);
    await userEvent.click(
      within(form).getByRole("button", { name: "Add feed" }),
    );

    // The controls respond, so they can be judged in use…
    expect(aggregator).toBeChecked();
    // …but the backend was only ever read from.
    expect(requests.length).toBeGreaterThan(0);
    expect(requests.filter((method) => method !== "GET")).toEqual([]);
    server.events.removeAllListeners();
  });
});
