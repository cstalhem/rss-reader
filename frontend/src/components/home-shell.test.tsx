import { http, HttpResponse } from "msw";
import { useSyncExternalStore } from "react";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { HomeShell } from "@/components/home-shell";
import {
  mockArticleDetail,
  mockArticles,
  mockBlockedArticles,
} from "@/test/mocks/handlers/articles";
import { server } from "@/test/mocks/server";
import {
  createTestQueryClient,
  createWrapper,
  render,
  renderWithProviders,
  screen,
  userEvent,
  waitFor,
  within,
} from "@/test/utils";

// A tiny in-memory browser history behind next/navigation, so the tests assert
// what the address and Back do rather than which router calls were made.
const nav = vi.hoisted(() => {
  const state = { entries: ["/"], index: 0 };
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());
  return {
    state,
    listeners,
    reset(url = "/") {
      state.entries = [url];
      state.index = 0;
    },
    push(url: string) {
      state.entries = [...state.entries.slice(0, state.index + 1), url];
      state.index += 1;
      state.entries = [...state.entries];
      emit();
    },
    replace(url: string) {
      state.entries = state.entries.with(state.index, url);
      emit();
    },
    back() {
      state.index -= 1;
      state.entries = [...state.entries];
      emit();
    },
  };
});

vi.mock("next/navigation", () => {
  const subscribe = (cb: () => void) => {
    nav.listeners.add(cb);
    return () => nav.listeners.delete(cb);
  };
  const snapshot = () => nav.state.entries[nav.state.index];
  return {
    useSearchParams: () => {
      const url = useSyncExternalStore(subscribe, snapshot, snapshot);
      return new URLSearchParams(url.split("?")[1] ?? "");
    },
    useRouter: () => ({ push: nav.push, replace: nav.replace }),
    usePathname: () => "/",
  };
});

vi.mock("next-themes", () => ({
  useTheme: () => ({ setTheme: vi.fn(), theme: "light" }),
}));

beforeAll(() => {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
});

beforeEach(() => {
  nav.reset();
  vi.unstubAllGlobals();
});

// The default fixtures have no folder articles, so give folder 1 its own;
// every other scope keeps a few of the default articles.
function folderHasArticles() {
  server.use(
    http.get("/api/articles", ({ request }) => {
      const params = new URL(request.url).searchParams;
      if (params.get("folder_id") !== "1")
        return HttpResponse.json({
          items: mockArticles.slice(0, 3),
          has_more: false,
        });
      const read = params.get("is_read") === "true";
      const title = read ? "Read in Tech" : "Unread in Tech";
      return HttpResponse.json({
        items: [{ ...mockArticles[0], id: 900, title, is_read: read }],
        has_more: false,
      });
    }),
  );
}

const currentUrl = () => nav.state.entries[nav.state.index];
const marked = () =>
  within(screen.getByRole("navigation", { name: "Sections" }))
    .getAllByRole("button")
    .filter((b) => b.getAttribute("aria-current") === "true");
const section = (name: RegExp | string) =>
  screen.findByRole("button", { name });

describe("HomeShell section line", () => {
  it("shows the masthead's name above the section line", async () => {
    renderWithProviders(<HomeShell />);
    const sections = await screen.findByRole("navigation", {
      name: "Sections",
    });

    expect(
      screen.getByText("The Daily Reader").compareDocumentPosition(sections) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("marks All on a bare address, whatever an older visit stored, with the filter on Unread", async () => {
    // The scope used to live in local storage; the address is now the only home.
    const store = new Map([
      ["rss-reader:selection", JSON.stringify({ type: "feed", id: 1 })],
    ]);
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
    });
    renderWithProviders(<HomeShell />);
    await section(/^Tech/);

    expect(marked().map((b) => b.textContent)).toEqual(["All"]);
    expect(screen.getByRole("radio", { name: /Unread/ })).toBeChecked();
  });

  it("shows a tapped folder's articles, marks it and puts it in the address", async () => {
    folderHasArticles();
    const user = userEvent.setup();
    renderWithProviders(<HomeShell />);

    await user.click(await section(/^Tech/));

    expect(currentUrl()).toBe("/?scope=folder-1");
    expect(marked().map((b) => b.textContent)).toEqual(["Tech3"]);
    expect(await screen.findByText("Unread in Tech")).toBeInTheDocument();
  });

  it("shows a tapped feed's articles, marks it and puts it in the address", async () => {
    server.use(
      http.get("/api/articles", ({ request }) => {
        const feedId = new URL(request.url).searchParams.get("feed_id");
        return HttpResponse.json({
          items: [
            {
              ...mockArticles[0],
              id: 901,
              title: feedId === "1" ? "From the example feed" : "Elsewhere",
            },
          ],
          has_more: false,
        });
      }),
    );
    const user = userEvent.setup();
    renderWithProviders(<HomeShell />);

    await user.click(await section("Other"));
    await user.click(
      within(screen.getByRole("navigation", { name: "Feeds" })).getByRole(
        "button",
        { name: /^Example Feed/ },
      ),
    );

    expect(currentUrl()).toBe("/?scope=feed-1");
    expect(
      within(screen.getByRole("navigation", { name: "Feeds" })).getByRole(
        "button",
        { name: /^Example Feed/ },
      ),
    ).toHaveAttribute("aria-current", "true");
    expect(
      await screen.findByText("From the example feed"),
    ).toBeInTheDocument();
  });

  it("returns to the previous scope when Back is pressed", async () => {
    const user = userEvent.setup();
    renderWithProviders(<HomeShell />);

    await user.click(await section(/^Tech/));
    await waitFor(() => expect(marked()[0]).toHaveTextContent("Tech"));

    nav.back();
    await waitFor(() => expect(marked()[0]).toHaveTextContent("All"));
  });

  it("shows the blocked view with no filter when the address is the blocked scope", async () => {
    nav.reset("/?scope=blocked");
    renderWithProviders(<HomeShell />);

    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    expect(
      await screen.findByText(mockBlockedArticles[0].title),
    ).toBeInTheDocument();
  });

  it("shows the read articles of the same scope when Read is tapped", async () => {
    folderHasArticles();
    nav.reset("/?scope=folder-1");
    const user = userEvent.setup();
    renderWithProviders(<HomeShell />);
    await screen.findByText("Unread in Tech");

    await user.click(screen.getByRole("radio", { name: /Read$/ }));

    expect(await screen.findByText("Read in Tech")).toBeInTheDocument();
    expect(screen.queryByText("Unread in Tech")).not.toBeInTheDocument();
    expect(currentUrl()).toBe("/?scope=folder-1");
  });

  it("keeps an open article open when another scope or the other filter is chosen", async () => {
    folderHasArticles();
    const user = userEvent.setup();
    renderWithProviders(<HomeShell />);
    const rows = await screen.findAllByRole("article");
    await user.click(rows[0]);
    await screen.findAllByRole("button", { name: "← Contents" });

    // Another scope: the list changes, the article stays open.
    await user.click(await section(/^Tech/));
    expect(await screen.findByText("Unread in Tech")).toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: "← Contents" }).length,
    ).toBeGreaterThan(0);

    // The other filter: the list changes again, the article stays open.
    await user.click(screen.getByRole("radio", { name: /Read$/ }));
    expect(await screen.findByText("Read in Tech")).toBeInTheDocument();
    expect(screen.queryByText("Unread in Tech")).not.toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: "← Contents" }).length,
    ).toBeGreaterThan(0);
  });

  it("keeps the scope but resets the filter to Unread on a reload", async () => {
    nav.reset("/?scope=folder-1");
    const user = userEvent.setup();
    const first = renderWithProviders(<HomeShell />);

    await waitFor(() => expect(marked()[0]).toHaveTextContent("Tech"));
    await user.click(screen.getByRole("radio", { name: /Read$/ }));
    expect(screen.getByRole("radio", { name: /Read$/ })).toBeChecked();
    first.unmount();

    renderWithProviders(<HomeShell />);
    await waitFor(() => expect(marked()[0]).toHaveTextContent("Tech"));
    expect(screen.getByRole("radio", { name: /Unread/ })).toBeChecked();
  });

  it("shows All and replaces the address when it names a missing feed", async () => {
    nav.reset("/?scope=feed-999");
    renderWithProviders(<HomeShell />);

    await waitFor(() => expect(currentUrl()).toBe("/"));
    await waitFor(() => expect(marked()[0]).toHaveTextContent("All"));
    // Replaced, not pushed: no extra step in Back.
    expect(nav.state.entries).toHaveLength(1);
  });

  it("does the same for an address that does not parse", async () => {
    nav.reset("/?scope=feed-abc");
    renderWithProviders(<HomeShell />);

    await waitFor(() => expect(currentUrl()).toBe("/"));
    expect(nav.state.entries).toHaveLength(1);
  });

  it("does the same for a missing folder", async () => {
    nav.reset("/?scope=folder-999");
    renderWithProviders(<HomeShell />);

    await waitFor(() => expect(currentUrl()).toBe("/"));
    expect(nav.state.entries).toHaveLength(1);
  });
});

describe("HomeShell open article in the address", () => {
  const closeButtons = () =>
    screen.queryAllByRole("button", { name: "← Contents" });

  async function openFirst(user: ReturnType<typeof userEvent.setup>) {
    const rows = await screen.findAllByRole("article");
    await user.click(rows[0]);
    await screen.findAllByRole("button", { name: "← Contents" });
  }

  it("puts the opened article beside the scope, and a reload shows it", async () => {
    folderHasArticles();
    nav.reset("/?scope=folder-1");
    const user = userEvent.setup();
    const first = renderWithProviders(<HomeShell />);
    await openFirst(user);

    expect(currentUrl()).toMatch(/^\/\?scope=folder-1&article=\d+$/);
    first.unmount();

    renderWithProviders(<HomeShell />);
    expect(
      (await screen.findAllByRole("button", { name: "← Contents" })).length,
    ).toBeGreaterThan(0);
  });

  it("closes the article and keeps the scope when Back is pressed", async () => {
    folderHasArticles();
    nav.reset("/?scope=folder-1");
    const user = userEvent.setup();
    renderWithProviders(<HomeShell />);
    await openFirst(user);

    nav.back();

    await waitFor(() => expect(closeButtons()).toHaveLength(0));
    expect(currentUrl()).toBe("/?scope=folder-1");
  });

  it("closes the article from the top line's '← Contents', keeps the scope, and Back does not reopen it", async () => {
    folderHasArticles();
    nav.reset("/?scope=folder-1");
    const user = userEvent.setup();
    renderWithProviders(<HomeShell />);
    await openFirst(user);
    const stepsBefore = nav.state.entries.length;

    // The masthead is a header too; the reader's line is the one that hides
    // from 768 px.
    const line = screen
      .getAllByText("The Daily Reader")
      .map((name) => name.closest("header")!)
      .find((header) => header.classList.contains("md:hidden"))!;
    await user.click(within(line).getByRole("button", { name: "← Contents" }));

    await waitFor(() => expect(closeButtons()).toHaveLength(0));
    expect(currentUrl()).toBe("/?scope=folder-1");
    expect(nav.state.entries).toHaveLength(stepsBefore);

    nav.back();
    expect(closeButtons()).toHaveLength(0);
  });

  it("replaces the article in the address when another is chosen beside it", async () => {
    const user = userEvent.setup();
    renderWithProviders(<HomeShell />);
    await openFirst(user);
    const before = currentUrl();
    const stepsBefore = nav.state.entries.length;

    await user.click((await screen.findAllByRole("article"))[1]);

    await waitFor(() => expect(currentUrl()).not.toBe(before));
    expect(currentUrl()).toMatch(/^\/\?article=\d+$/);
    expect(nav.state.entries).toHaveLength(stepsBefore);
  });

  it("keeps the article open and in the address when the scope or the filter changes", async () => {
    folderHasArticles();
    const user = userEvent.setup();
    renderWithProviders(<HomeShell />);
    await openFirst(user);
    const id = currentUrl().split("article=")[1];

    await user.click(await section(/^Tech/));

    expect(await screen.findByText("Unread in Tech")).toBeInTheDocument();
    expect(currentUrl()).toBe(`/?scope=folder-1&article=${id}`);
    expect(closeButtons().length).toBeGreaterThan(0);

    await user.click(screen.getByRole("radio", { name: /Read$/ }));

    expect(await screen.findByText("Read in Tech")).toBeInTheDocument();
    expect(currentUrl()).toBe(`/?scope=folder-1&article=${id}`);
    expect(closeButtons().length).toBeGreaterThan(0);
  });

  it("shows the list with no article and replaces the address when the article does not load", async () => {
    const asked: string[] = [];
    server.use(
      http.get("/api/articles/:id", ({ params }) => {
        asked.push(String(params.id));
        return HttpResponse.json({ detail: "Not found" }, { status: 404 });
      }),
    );
    nav.reset("/?scope=folder-1&article=999");
    renderWithProviders(<HomeShell />);

    // The address is honoured (the article is requested) before it is dropped.
    await waitFor(() => expect(currentUrl()).toBe("/?scope=folder-1"));
    expect(asked).toEqual(["999"]);
    expect(closeButtons()).toHaveLength(0);
    expect(nav.state.entries).toHaveLength(1);
  });

  it("keeps the article in the address and shows the error when it fails for another reason", async () => {
    server.use(
      http.get("/api/articles/:id", () =>
        HttpResponse.json({ detail: "Server error" }, { status: 500 }),
      ),
    );
    // The hook retries other errors; no wait between the retries here.
    const client = createTestQueryClient();
    client.setDefaultOptions({ queries: { retryDelay: 0 } });
    nav.reset("/?scope=folder-1&article=999");
    render(<HomeShell />, { wrapper: createWrapper(client) });

    expect(
      (await screen.findAllByText(/Couldn.t load this article/)).length,
    ).toBeGreaterThan(0);
    expect(currentUrl()).toBe("/?scope=folder-1&article=999");
  });

  it("keeps the article when the address is corrected for a missing scope", async () => {
    nav.reset("/?scope=feed-999&article=1");
    renderWithProviders(<HomeShell />);

    await waitFor(() => expect(currentUrl()).toBe("/?article=1"));
    expect(
      (await screen.findAllByRole("button", { name: "← Contents" })).length,
    ).toBeGreaterThan(0);
    expect(nav.state.entries).toHaveLength(1);
  });

  it("does not mark an article read again after the reader was told it is unread", async () => {
    const patches: boolean[] = [];
    server.use(
      http.get("/api/preferences", () =>
        HttpResponse.json({ mark_read_dwell_seconds: 0 }),
      ),
      http.patch("/api/articles/:id", async ({ params, request }) => {
        const body = (await request.json()) as { is_read: boolean };
        patches.push(body.is_read);
        return HttpResponse.json({
          ...mockArticleDetail,
          id: Number(params.id),
          is_read: body.is_read,
        });
      }),
    );
    const user = userEvent.setup();
    renderWithProviders(<HomeShell />);
    await openFirst(user);

    // The dwell marks the open article read ...
    await waitFor(() => expect(patches).toEqual([true]));
    // ... and the reader's own list row marks it unread again.
    await user.click(
      (await screen.findAllByRole("button", { name: "Mark as unread" }))[0],
    );
    await waitFor(() => expect(patches).toEqual([true, false]));

    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(patches).toEqual([true, false]);
  });

  it("keeps the list column full width until the article has loaded", async () => {
    server.use(
      http.get("/api/articles/:id", () => new Promise<never>(() => {})),
    );
    nav.reset("/?article=1");
    renderWithProviders(<HomeShell />);

    await screen.findAllByRole("article");
    expect(document.querySelector("[data-density]")).toHaveAttribute(
      "data-density",
      "rest",
    );
  });
});

describe("HomeShell Spread", () => {
  /** Answer `(min-width: Npx)` queries for a window `px` wide. */
  const setWindowWidth = (px: number) => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: px >= Number(/min-width:\s*(\d+)px/.exec(query)?.[1] ?? 0),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
  };
  const masthead = () =>
    screen.getByRole("heading", { level: 1, name: "The Daily Reader" });
  const closeButtons = () =>
    screen.queryAllByRole("button", { name: "← Contents" });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("puts a 240 px list column, scrolling by itself, beside the Reader when an article is open", async () => {
    setWindowWidth(768);
    nav.reset("/?article=1");
    renderWithProviders(<HomeShell />);

    const rows = await screen.findAllByRole("article");
    const column = rows[0].closest("[data-density]")!.parentElement!;
    expect(column).toHaveClass("md:w-list", "md:overflow-y-auto");
    expect(
      (await screen.findAllByRole("button", { name: "← Contents" })).length,
    ).toBeGreaterThan(0);
    expect(column.parentElement).toContainElement(
      screen.getAllByText("Full article content")[0],
    );
  });

  it("holds the sections, the filter, Index and '← Contents' in one line across both columns, with no name", async () => {
    setWindowWidth(768);
    nav.reset("/?article=1");
    renderWithProviders(<HomeShell />);
    const sections = await screen.findByRole("navigation", {
      name: "Sections",
    });
    const bar = sections.parentElement!.parentElement!;
    const main = bar.parentElement!;

    await waitFor(() =>
      expect(main).toContainElement(screen.getByText("Full article content")),
    );
    expect(within(bar).getByRole("radio", { name: /Read$/ })).toBeTruthy();
    expect(within(bar).getByRole("link", { name: "Index" })).toBeTruthy();
    expect(
      within(bar).getByRole("button", { name: "← Contents" }),
    ).toBeTruthy();
    expect(masthead().closest(".md\\:hidden")).not.toBeNull();
  });

  it("keeps the name when no article is open", async () => {
    setWindowWidth(768);
    renderWithProviders(<HomeShell />);
    await screen.findByRole("navigation", { name: "Sections" });

    expect(masthead().closest(".md\\:hidden")).toBeNull();
  });

  it("shows the list at the place it was left when '← Contents' is pressed", async () => {
    // jsdom has no layout, so the window's scroll is a plain number here.
    let scrollY = 0;
    vi.spyOn(window, "scrollY", "get").mockImplementation(() => scrollY);
    vi.spyOn(window, "scrollTo").mockImplementation(((x: number, y: number) => {
      scrollY = y;
    }) as typeof window.scrollTo);
    setWindowWidth(768);
    const user = userEvent.setup();
    renderWithProviders(<HomeShell />);
    const rows = await screen.findAllByRole("article");

    scrollY = 1200;
    await user.click(rows[2]);
    const bar = (await screen.findByRole("navigation", { name: "Sections" }))
      .parentElement!.parentElement!;
    await within(bar).findByRole("button", { name: "← Contents" });
    // The Spread is one screen tall, so the browser drops the window's scroll.
    scrollY = 0;

    await user.click(within(bar).getByRole("button", { name: "← Contents" }));

    await waitFor(() => expect(closeButtons()).toHaveLength(0));
    expect(scrollY).toBe(1200);
  });

  it("puts a folder's feeds on a second line inside the narrow list", async () => {
    setWindowWidth(768);
    nav.reset("/?scope=folder-1&article=1");
    renderWithProviders(<HomeShell />);

    const feeds = await screen.findByRole("navigation", { name: "Feeds" });
    await waitFor(() => expect(feeds.closest(".md\\:w-list")).not.toBeNull());
  });
});
