import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";

import { mockArticleDetail } from "@/test/mocks/handlers/articles";
import { server } from "@/test/mocks/server";
import { renderWithProviders, screen, within } from "@/test/utils";

import EditorialPrototypePage from "./page";

/** The query string of the URL the mock is opened at. */
const url = vi.hoisted(() => ({ search: "" }));

// The mock reads its choices from the URL through the Next router, which no
// test mounts. `notFound` stays the real one.
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(url.search),
}));

const JSDOM_WIDTH = window.innerWidth;
const NARROW_WIDTH = 390;
const SPREAD_WIDTH = 700;

const REASONING = "A close match for your interest in typography.";

/** Opens the mock at a query string, in a window of the given width. */
function openMock(search: string, width: number) {
  url.search = search;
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
  renderWithProviders(<EditorialPrototypePage />);
}

afterEach(() => {
  url.search = "";
  window.innerWidth = JSDOM_WIDTH;
});

describe("editorial mock: Broadsheet reader and spread", () => {
  it("links each headline to a URL that holds the article and keeps the other choices", async () => {
    openMock("pairing=literata", NARROW_WIDTH);

    const headline = await screen.findByRole("link", { name: "Article 2" });

    expect(headline).toHaveAttribute("href", "?pairing=literata&article=2");
  });

  it("renders the opened article in the Broadsheet reader, with the reasoning as text and no score", async () => {
    openMock("article=1", NARROW_WIDTH);

    const reader = await screen.findByRole("article", { name: "Article 1" });

    expect(reader.closest("[data-direction]")).toHaveAttribute(
      "data-direction",
      "broadsheet",
    );
    expect(
      await within(reader).findByText("Full article content"),
    ).toBeInTheDocument();
    expect(within(reader).getByText(REASONING)).toBeInTheDocument();
    expect(within(reader).getByText("By Ada Lovelace")).toBeInTheDocument();
    expect(screen.queryByText(/17\.4/)).not.toBeInTheDocument();
  });

  it("shows one column in a narrow window: the reader takes the place of the list", async () => {
    openMock("article=1", NARROW_WIDTH);

    await screen.findByRole("article", { name: "Article 1" });

    expect(
      screen.queryByRole("link", { name: "Article 2" }),
    ).not.toBeInTheDocument();
    // The way back to the list drops the article from the URL.
    expect(screen.getByRole("link", { name: /the edition/i })).toHaveAttribute(
      "href",
      "?",
    );
  });

  it("sets the list beside the reader in a window wide enough for a spread", async () => {
    openMock("article=1", SPREAD_WIDTH);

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
});
