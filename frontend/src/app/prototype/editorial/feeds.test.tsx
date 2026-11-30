import { afterEach, describe, expect, it, vi } from "vitest";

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

afterEach(() => {
  server.events.removeAllListeners();
  window.history.replaceState(null, "", "/");
});

/** Opens the mock and chooses the feeds view in the mock bar. */
async function openFeedsView() {
  renderWithProviders(<EditorialPrototypePage />);
  await userEvent.selectOptions(
    screen.getByRole("combobox", { name: "View" }),
    "Feeds",
  );
  const feed = await screen.findByRole("heading", {
    name: mockFeeds[0].title,
  });
  return { feed };
}

describe("Broadsheet feeds view", () => {
  it("renders the feed list and the add-feed form in the Broadsheet direction", async () => {
    const { feed } = await openFeedsView();

    expect(feed.closest("[data-direction]")).toHaveAttribute(
      "data-direction",
      "broadsheet",
    );

    const form = screen.getByRole("form", { name: "Add a feed" });
    expect(
      within(form).getByRole("button", { name: "Add feed" }),
    ).toBeInTheDocument();
    expect(
      within(form).getByRole("textbox", { name: "Feed address" }),
    ).toBeInTheDocument();
    expect(
      within(form).getByRole("combobox", { name: "Folder" }),
    ).toBeInTheDocument();
    expect(
      await within(form).findByRole("option", {
        name: mockFeedFolders[0].name,
      }),
    ).toBeInTheDocument();
    expect(
      within(form).getByRole("switch", { name: "Aggregator feed" }),
    ).toBeInTheDocument();
  });

  it("holds the view in the URL, so a reload keeps it", async () => {
    await openFeedsView();

    expect(window.location.search).toBe("?view=feeds");
  });

  it("saves and changes nothing in the backend when its controls are used", async () => {
    const requests: string[] = [];
    server.events.on("request:start", ({ request }) => {
      requests.push(request.method);
    });
    await openFeedsView();
    const form = screen.getByRole("form", { name: "Add a feed" });
    await within(form).findByRole("option", { name: mockFeedFolders[0].name });

    await userEvent.type(
      within(form).getByRole("textbox", { name: "Feed address" }),
      "https://example.org/rss.xml",
    );
    await userEvent.selectOptions(
      within(form).getByRole("combobox", { name: "Folder" }),
      mockFeedFolders[0].name,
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
    expect(
      within(screen.getByRole("region", { name: "Feed list" })).getAllByRole(
        "listitem",
      ),
    ).toHaveLength(mockFeeds.length);
  });
});
