import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { http, HttpResponse } from "msw";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { IndexPage } from "@/components/index-page";
import { SettingsShell } from "@/components/settings-shell";
import { ThemeProvider } from "@/components/theme-provider";
import { server } from "@/test/mocks/server";
import {
  renderWithProviders,
  screen,
  userEvent,
  waitFor,
  within,
} from "@/test/utils";
import type { Feed, FeedFolder, ScoringStatus } from "@/lib/types";

const search = vi.hoisted(() => ({ current: "" }));
const view = vi.hoisted(() => ({
  pathname: "/settings",
  mobile: false,
  mouse: false,
}));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(search.current),
  usePathname: () => view.pathname,
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => view.mobile }));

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

beforeAll(() => {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: view.mouse && query.includes("hover: hover"),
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
  search.current = "";
  view.pathname = "/settings";
  view.mobile = false;
  view.mouse = false;
  document.documentElement.className = "";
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

  it("offers Light, System and Dark, and choosing one changes the theme", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
        <IndexPage />
      </ThemeProvider>,
    );
    const choice = (name: string) => screen.findByRole("radio", { name });
    expect(await choice("Light")).toBeInTheDocument();
    expect(await choice("System")).toBeInTheDocument();
    await user.click(await choice("Dark"));
    await waitFor(() => expect(document.documentElement).toHaveClass("dark"));
    await user.click(await choice("Light"));
    await waitFor(() =>
      expect(document.documentElement).not.toHaveClass("dark"),
    );
  });

  it('opens the settings pages from "Settings" and returns to the index page from them', async () => {
    renderWithProviders(<IndexPage />);
    expect(await row("Settings")).toHaveAttribute("href", "/settings");

    for (const mobile of [false, true]) {
      view.mobile = mobile;
      const { unmount } = renderWithProviders(
        <SettingsShell>settings</SettingsShell>,
      );
      expect(
        await screen.findByRole("link", { name: /Index/ }),
      ).toHaveAttribute("href", "/index");
      unmount();
    }
  });

  it("shows how many articles are being scored, and nothing when none are", async () => {
    const status = (queued: number): ScoringStatus => ({
      unscored: 0,
      queued,
      scoring: 0,
      scored: 50,
      failed: 0,
      blocked: 0,
      phase: queued ? "scoring" : "idle",
    });
    server.use(
      http.get("/api/scoring/status", () => HttpResponse.json(status(3))),
    );
    const busy = renderWithProviders(<IndexPage />);
    await waitFor(() =>
      expect(screen.getByText(/Processing/)).toHaveTextContent(
        "Processing 3 articles",
      ),
    );
    busy.unmount();

    server.use(
      http.get("/api/scoring/status", () => HttpResponse.json(status(0))),
    );
    renderWithProviders(<IndexPage />);
    await row(/^All articles/);
    await waitFor(() =>
      expect(screen.queryByRole("status")).not.toBeInTheDocument(),
    );
  });

  it("has no theme-toggle.tsx, and the scoring chip is called from the page", () => {
    expect(
      existsSync(resolve(process.cwd(), "src/components/theme-toggle.tsx")),
    ).toBe(false);
    expect(
      readFileSync(
        resolve(process.cwd(), "src/components/index-page.tsx"),
        "utf8",
      ),
    ).toContain("<ScoringStatusChip />");
  });

  it("adds a submitted feed address and lists the new feed", async () => {
    const list = [...feeds];
    let posted: { url: string; is_aggregator?: boolean } | undefined;
    server.use(
      http.get("/api/feeds", () => HttpResponse.json(list)),
      http.post("/api/feeds", async ({ request }) => {
        posted = (await request.json()) as typeof posted;
        list.push(feed(20, "Fresh Feed", null, 0, null));
        return HttpResponse.json(list[list.length - 1], { status: 201 });
      }),
    );
    const user = userEvent.setup();
    renderWithProviders(<IndexPage />);
    await user.type(
      await screen.findByLabelText("Feed URL"),
      "https://fresh.example/feed.xml",
    );
    await user.click(screen.getByRole("button", { name: "Add feed" }));
    expect(await row(/^Fresh Feed/)).toBeInTheDocument();
    expect(posted).toEqual({
      url: "https://fresh.example/feed.xml",
      is_aggregator: false,
    });
  });

  it("adds the feed as an aggregator feed when the switch is on", async () => {
    let posted: { is_aggregator?: boolean } | undefined;
    server.use(
      http.post("/api/feeds", async ({ request }) => {
        posted = (await request.json()) as typeof posted;
        return HttpResponse.json(feed(21, "Agg", null, 0, null), {
          status: 201,
        });
      }),
    );
    const user = userEvent.setup();
    renderWithProviders(<IndexPage />);
    await user.type(
      await screen.findByLabelText("Feed URL"),
      "https://agg.example/rss",
    );
    await user.click(screen.getByRole("switch", { name: "Aggregator feed" }));
    await user.click(screen.getByRole("button", { name: "Add feed" }));
    await waitFor(() => expect(posted?.is_aggregator).toBe(true));
  });

  it("creates a folder from New folder and lists it", async () => {
    const list = [...folders];
    server.use(
      http.get("/api/feed-folders", () => HttpResponse.json(list)),
      http.post("/api/feed-folders", async ({ request }) => {
        const body = (await request.json()) as { name: string };
        list.push({
          id: 3,
          name: body.name,
          display_order: 3,
          created_at: "2026-02-20T00:00:00",
          unread_count: 0,
        });
        return HttpResponse.json(list[list.length - 1], { status: 201 });
      }),
    );
    const user = userEvent.setup();
    renderWithProviders(<IndexPage />);
    await user.click(await screen.findByRole("button", { name: "New folder" }));
    await user.type(await screen.findByLabelText("Folder name"), "Reading");
    await user.click(screen.getByRole("button", { name: "Create folder" }));
    expect(await row(/^Reading/)).toBeInTheDocument();
  });

  describe("managing a feed or a folder from its row", () => {
    const calls: string[] = [];
    beforeEach(() => {
      calls.length = 0;
      server.use(
        http.patch("/api/feeds/:id", async ({ request, params }) => {
          calls.push(`PATCH feed ${params.id}`);
          const body = (await request.json()) as Partial<Feed>;
          const i = feeds.findIndex((f) => f.id === Number(params.id));
          feeds[i] = { ...feeds[i], ...body };
          return HttpResponse.json(feeds[i]);
        }),
        http.delete("/api/feeds/:id", ({ params }) => {
          calls.push(`DELETE feed ${params.id}`);
          return new HttpResponse(null, { status: 204 });
        }),
        http.patch("/api/feed-folders/:id", async ({ request, params }) => {
          calls.push(`PATCH folder ${params.id}`);
          const body = (await request.json()) as { name: string };
          folders[0] = { ...folders[0], ...body };
          return HttpResponse.json(folders[0]);
        }),
        http.delete("/api/feed-folders/:id", ({ params }) => {
          calls.push(`DELETE folder ${params.id}`);
          return new HttpResponse(null, { status: 204 });
        }),
      );
    });
    const originalFeeds = structuredClone(feeds);
    const originalFolders = structuredClone(folders);
    afterEach(() => {
      feeds.splice(0, feeds.length, ...structuredClone(originalFeeds));
      folders.splice(0, folders.length, ...structuredClone(originalFolders));
    });

    it("puts edit and delete beside a feed's and a folder's row on a touch screen, with no menu button", async () => {
      renderWithProviders(<IndexPage />);
      await row(/^Ars/);
      for (const name of ["Ars", "Tech"]) {
        expect(
          screen.getByRole("button", { name: `Edit ${name}` }),
        ).toBeInTheDocument();
        expect(
          screen.getByRole("button", { name: `Delete ${name}` }),
        ).toBeInTheDocument();
        expect(
          screen.queryByRole("button", { name: `Manage ${name}` }),
        ).not.toBeInTheDocument();
      }
      expect(
        screen.queryByRole("button", { name: /Manage All articles/ }),
      ).not.toBeInTheDocument();
    });

    it('shows a "…" menu with edit and delete when the device reports a mouse', async () => {
      view.mouse = true;
      const user = userEvent.setup();
      renderWithProviders(<IndexPage />);
      await row(/^Ars/);
      expect(
        screen.queryByRole("button", { name: "Edit Ars" }),
      ).not.toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Manage Ars" }));
      expect(
        await screen.findByRole("menuitem", { name: "Edit" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("menuitem", { name: "Delete" }),
      ).toBeInTheDocument();
    });

    it("saves an edited feed's name and folder, and the menu is closed behind the form", async () => {
      view.mouse = true;
      const user = userEvent.setup();
      renderWithProviders(<IndexPage />);
      await row(/^Ars/);
      await user.click(screen.getByRole("button", { name: "Manage Ars" }));
      await user.click(await screen.findByRole("menuitem", { name: "Edit" }));
      const title = await screen.findByLabelText("Title");
      expect(
        screen.queryByRole("menu", { hidden: true }),
      ).not.toBeInTheDocument();
      await user.clear(title);
      await user.type(title, "Ars Technica");
      await user.click(screen.getByRole("button", { name: "Save" }));
      expect(await row(/^Ars Technica/)).toBeInTheDocument();
      expect(calls).toEqual(["PATCH feed 10"]);
    });

    it("changes a folder's name", async () => {
      const user = userEvent.setup();
      renderWithProviders(<IndexPage />);
      await row(/^Tech/);
      await user.click(screen.getByRole("button", { name: "Edit Tech" }));
      const name = await screen.findByLabelText("Folder name");
      await user.clear(name);
      await user.type(name, "Science");
      await user.click(screen.getByRole("button", { name: "Rename" }));
      expect(await row(/^Science/)).toBeInTheDocument();
    });

    it("asks before deleting a feed or a folder, and deletes nothing until confirmed", async () => {
      const user = userEvent.setup();
      renderWithProviders(<IndexPage />);
      await row(/^Solo/);
      await user.click(screen.getByRole("button", { name: "Delete Solo" }));
      await screen.findByRole("button", { name: "Delete feed" });
      expect(calls).toEqual([]);
      await user.click(screen.getByRole("button", { name: "Cancel" }));
      expect(calls).toEqual([]);

      await user.click(screen.getByRole("button", { name: "Delete Empty" }));
      await user.click(
        await screen.findByRole("button", { name: "Delete folder" }),
      );
      await waitFor(() => expect(calls).toEqual(["DELETE folder 2"]));
    });
  });
});
