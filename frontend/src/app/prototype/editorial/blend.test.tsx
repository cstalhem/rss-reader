import { http, HttpResponse } from "msw";
import { act } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  mockArticleDetail,
  mockArticles,
} from "@/test/mocks/handlers/articles";
import { mockFeeds } from "@/test/mocks/handlers/feeds";
import { server } from "@/test/mocks/server";
import type { ArticleCategory, ArticleListItem, Feed } from "@/lib/types";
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

function category(id: number, name: string): ArticleCategory {
  return {
    id,
    display_name: name,
    slug: name.toLowerCase(),
    effective_weight: "normal",
    parent_display_name: null,
    needs_triage: false,
  };
}

const CATEGORIES = [category(1, "Typography"), category(2, "Design")];

// What the first four articles carry beyond the fixture: a score on each side
// of both band thresholds, and reasoning and categories on the first only.
const SCORED: Record<number, Partial<ArticleListItem>> = {
  1: {
    author: "Ada Lovelace",
    composite_score: 17.4,
    score_reasoning: REASONING,
    categories: CATEGORIES,
  },
  2: { composite_score: 12 },
  3: { composite_score: 6 },
  4: { composite_score: 5.9 },
};

const FIRST_PAGE = mockArticles
  .slice(0, 25)
  .map((article) => ({ ...article, ...SCORED[article.id] }));

/** Opens the mock at a query string, in a window of the given width. */
function openMock(search: string, width = JSDOM_WIDTH) {
  window.history.replaceState(null, "", `/?${search}`);
  window.innerWidth = width;
  server.use(
    http.get("/api/articles", () =>
      HttpResponse.json({ items: FIRST_PAGE, has_more: false }),
    ),
    http.get("/api/articles/1", () =>
      HttpResponse.json({ ...mockArticleDetail, ...SCORED[1] }),
    ),
  );
  return renderWithProviders(<EditorialPrototypePage />);
}

/** What following a link of the mock does: the URL's query changes. */
function follow(link: HTMLElement) {
  act(() => {
    window.history.replaceState(null, "", link.getAttribute("href"));
    urlListeners.forEach((notify) => notify());
  });
}

function mockRoot() {
  return document.querySelector<HTMLElement>("[data-direction]")!;
}

/** The list row, or the lead group entry, of the article with that title. */
async function entryOf(title: string) {
  const heading = await screen.findByRole("heading", { name: title });
  return heading.closest<HTMLElement>("article")!;
}

function leadGroup() {
  return screen.queryByRole("group", { name: "Lead articles" });
}

function leadTitles() {
  return within(leadGroup()!)
    .getAllByRole("heading")
    .map((heading) => heading.textContent);
}

afterEach(() => {
  window.history.replaceState(null, "", "/");
  window.innerWidth = JSDOM_WIDTH;
});

describe("Blend direction", () => {
  it("renders the list under Broadsheet's masthead when chosen in the mock bar", async () => {
    openMock("", NARROW_WIDTH);

    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Direction" }),
      "Blend",
    );

    expect(mockRoot()).toHaveAttribute("data-direction", "blend");
    const masthead = screen.getByRole("banner");
    expect(
      within(masthead).getByRole("heading", { name: "The Daily Reader" }),
    ).toBeInTheDocument();
    // The folio line under the nameplate: the date and the selection.
    expect(masthead.querySelector("time")).toBeInTheDocument();
    expect(
      within(masthead).getByText("All articles · Unread"),
    ).toBeInTheDocument();
    expect(await entryOf("Article 1")).toBeInTheDocument();
  });

  it("sets every article as a row in a narrow window", async () => {
    openMock("direction=blend", NARROW_WIDTH);

    await entryOf("Article 1");

    expect(mockRoot()).toHaveAttribute("data-direction", "blend");
    expect(leadGroup()).not.toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "Contents" })).getAllByRole(
        "article",
      ),
    ).toHaveLength(FIRST_PAGE.length);
  });

  it("sets the first three unread articles as a lead group above the rows in a window wide enough for a spread", async () => {
    openMock("direction=blend", SPREAD_WIDTH);

    const fourth = await entryOf("Article 4");

    expect(leadTitles()).toEqual(["Article 1", "Article 2", "Article 3"]);
    expect(leadGroup()).not.toContainElement(fourth);
    // The rows come after the group, not before it.
    expect(
      leadGroup()!.compareDocumentPosition(fourth) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("shows the reasoning in place of the excerpt, and the excerpt where there is no reasoning", async () => {
    openMock("direction=blend", NARROW_WIDTH);

    const reasoned = await entryOf("Article 1");
    const plain = await entryOf("Article 2");

    expect(within(reasoned).getByText(REASONING)).toBeInTheDocument();
    expect(
      within(reasoned).queryByText("Preview of article 1"),
    ).not.toBeInTheDocument();
    expect(within(plain).getByText("Preview of article 2")).toBeInTheDocument();
  });

  it("shows an article's categories and its score as a match band on its row, never as a number", async () => {
    openMock("direction=blend", NARROW_WIDTH);

    const first = await entryOf("Article 1");

    expect(within(first).getByText("Typography · Design")).toBeInTheDocument();
    expect(within(first).getByText("Strong match")).toBeInTheDocument();
    // 12 and 6 are the first scores of their bands.
    expect(
      within(await entryOf("Article 2")).getByText("Strong match"),
    ).toBeInTheDocument();
    expect(
      within(await entryOf("Article 3")).getByText("Good match"),
    ).toBeInTheDocument();
    expect(
      within(await entryOf("Article 4")).getByText("Loose match"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/17\.4|5\.9/)).not.toBeInTheDocument();
  });

  it("shows the score of the open article as a match band, never as a number", async () => {
    openMock("direction=blend&article=1", NARROW_WIDTH);

    const reader = await screen.findByRole("article", { name: "Article 1" });

    expect(within(reader).getByText("Strong match")).toBeInTheDocument();
    expect(screen.queryByText(/17\.4/)).not.toBeInTheDocument();
  });

  it("dims an opened article, marks it read and gives its place in the lead group to the next unread one", async () => {
    openMock("direction=blend", SPREAD_WIDTH);
    await entryOf("Article 4");

    const link = screen.getByRole("link", { name: "Article 1" });
    // The click is what opens the article; this test's router has no
    // navigation, so the URL change is made by hand.
    link.addEventListener("click", (event) => event.preventDefault());
    await userEvent.click(link);
    follow(link);
    await screen.findByRole("article", { name: "Article 1" });
    follow(screen.getByRole("link", { name: /contents/i }));

    expect(leadTitles()).toEqual(["Article 2", "Article 3", "Article 4"]);
    const opened = await entryOf("Article 1");
    expect(opened).toHaveAttribute("data-read", "true");
    expect(within(opened).getByText("Read")).toBeInTheDocument();
    expect(await entryOf("Article 2")).not.toHaveAttribute("data-read");
  });

  it("dims nothing after a reload, and only ever reads from the backend", async () => {
    const requests: string[] = [];
    server.events.on("request:start", ({ request }) => {
      requests.push(request.method);
    });
    const { unmount } = openMock("direction=blend", SPREAD_WIDTH);
    await entryOf("Article 4");
    const link = screen.getByRole("link", { name: "Article 1" });
    link.addEventListener("click", (event) => event.preventDefault());
    await userEvent.click(link);
    follow(link);
    await screen.findByRole("article", { name: "Article 1" });
    follow(screen.getByRole("link", { name: /contents/i }));
    expect(await entryOf("Article 1")).toHaveAttribute("data-read", "true");

    // A reload: a fresh render with nothing but the URL to go on.
    unmount();
    renderWithProviders(<EditorialPrototypePage />);
    await entryOf("Article 4");

    expect(document.querySelector("[data-read]")).not.toBeInTheDocument();
    expect(leadTitles()).toEqual(["Article 1", "Article 2", "Article 3"]);
    expect(requests.length).toBeGreaterThan(0);
    expect(requests.filter((method) => method !== "GET")).toEqual([]);
    server.events.removeAllListeners();
  });

  it("reduces the masthead to one line with the name while an article is open", async () => {
    openMock("direction=blend&article=1", NARROW_WIDTH);

    await screen.findByRole("article", { name: "Article 1" });

    expect(mockRoot()).toHaveAttribute("data-direction", "blend");
    const masthead = screen.getByRole("banner");
    expect(
      within(masthead).getByRole("heading", { name: "The Daily Reader" }),
    ).toBeInTheDocument();
    expect(masthead.querySelector("time")).not.toBeInTheDocument();
    expect(
      within(masthead).queryByText("All articles · Unread"),
    ).not.toBeInTheDocument();
  });

  it("opens the reader on a label line, the title and the byline, with no table and the reasoning in its own block", async () => {
    openMock("direction=blend&article=1", NARROW_WIDTH);

    const reader = await screen.findByRole("article", { name: "Article 1" });
    const labelLine = within(reader).getByText("Feed B").parentElement!;
    const title = within(reader).getByRole("heading", { name: "Article 1" });
    const byline = within(reader).getByText(/Ada Lovelace/);

    // Source, date and match band share the one label line.
    expect(labelLine).toHaveTextContent(/Feed B.*2026.*Strong match/);
    const follows = Node.DOCUMENT_POSITION_FOLLOWING;
    expect(labelLine.compareDocumentPosition(title) & follows).toBeTruthy();
    expect(title.compareDocumentPosition(byline) & follows).toBeTruthy();
    expect(reader.querySelector("table, dl")).not.toBeInTheDocument();

    const reasoning = within(reader).getByRole("complementary", {
      name: "Why it is here",
    });
    expect(within(reasoning).getByText(REASONING)).toBeInTheDocument();
    const content = await within(reader).findByText("Full article content");
    expect(reasoning).not.toContainElement(content);
    expect(content.parentElement).not.toContainElement(reasoning);
  });

  it("shows the open article's categories at its foot, beside the link to the source", async () => {
    openMock("direction=blend&article=1", NARROW_WIDTH);

    const reader = await screen.findByRole("article", { name: "Article 1" });
    const source = within(reader).getByRole("link", {
      name: "Read at the source",
    });
    const foot = source.closest("footer")!;

    expect(within(foot).getByText("Typography · Design")).toBeInTheDocument();
    // After the content, not in the header.
    expect(
      within(reader)
        .getByText("Full article content")
        .compareDocumentPosition(foot) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("sets the plain list beside the open article in a window wide enough for a spread, without the lead group", async () => {
    openMock("direction=blend&article=1", SPREAD_WIDTH);

    const reader = await screen.findByRole("article", { name: "Article 1" });
    expect(
      await screen.findByRole("link", { name: "Article 2" }),
    ).toBeInTheDocument();
    // The list comes first, so the grid sets it on the left of the reader.
    expect(
      screen
        .getByRole("region", { name: "Contents" })
        .compareDocumentPosition(reader) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.getByRole("link", { name: "Article 1" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(mockRoot()).toHaveAttribute("data-direction", "blend");
    expect(leadGroup()).not.toBeInTheDocument();
  });

  it("groups feeds under their folder, each with its unread count and last fetch, with the add-feed form", async () => {
    const feeds: Feed[] = [
      { ...mockFeeds[0], id: 1, title: "Feed A", folder_name: "Tech" },
      {
        ...mockFeeds[0],
        id: 2,
        title: "Feed B",
        unread_count: 2,
        last_fetched_at: "2026-11-30T08:32:00",
      },
      { ...mockFeeds[0], id: 3, title: "Feed C", folder_name: "Tech" },
    ];
    server.use(http.get("/api/feeds", () => HttpResponse.json(feeds)));
    openMock("direction=blend&view=feeds", SPREAD_WIDTH);

    const tech = await screen.findByRole("region", { name: "Tech" });
    const unfiled = screen.getByRole("region", { name: "Unfiled" });

    expect(mockRoot()).toHaveAttribute("data-direction", "blend");
    expect(
      within(tech)
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual(["Feed A", "Feed C"]);
    const feedA = within(tech).getByRole("heading", { name: "Feed A" });
    expect(feedA.closest("li")).toHaveTextContent(/5 unread.*Not yet fetched/);
    const feedB = within(unfiled).getByRole("heading", { name: "Feed B" });
    expect(feedB.closest("li")).toHaveTextContent(/2 unread.*Fetched Nov 30/);

    const form = screen.getByRole("form", { name: "Add a feed" });
    expect(
      within(form).getByRole("textbox", { name: "Feed address" }),
    ).toBeInTheDocument();
    expect(
      within(form).getByRole("button", { name: "Add feed" }),
    ).toBeInTheDocument();
  });

  it("opens in Newsreader headings over Source Serif 4 text when the URL names no pairing", async () => {
    openMock("direction=blend");

    await entryOf("Article 1");

    expect(mockRoot()).toHaveAttribute("data-direction", "blend");
    expect(mockRoot()).toHaveAttribute(
      "data-pairing",
      "newsreader-source-serif",
    );
  });
});

describe("type pairing switch", () => {
  it.each(["broadsheet", "magazine", "blend"])(
    "offers Newsreader over Source Serif 4 and over Literata on %s",
    async (direction) => {
      openMock(`direction=${direction}`);
      const pairing = screen.getByRole("combobox", { name: "Type pairing" });

      expect(
        within(pairing).getByRole("option", {
          name: "Newsreader / Source Serif 4",
        }),
      ).toBeInTheDocument();
      await userEvent.selectOptions(pairing, "Newsreader / Literata");

      expect(mockRoot()).toHaveAttribute("data-pairing", "newsreader-literata");
    },
  );
});
