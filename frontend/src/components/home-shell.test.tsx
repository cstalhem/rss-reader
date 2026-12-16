import { useSyncExternalStore } from "react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { HomeShell } from "@/components/home-shell";
import { renderWithProviders, screen, userEvent, waitFor } from "@/test/utils";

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

const heading = () => screen.getByRole("heading", { level: 1 });
const currentUrl = () => nav.state.entries[nav.state.index];

describe("HomeShell scope in the address", () => {
  it("shows All articles on Unread for a bare address, whatever an older visit stored", async () => {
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
    await screen.findByText("Example Feed");

    expect(heading()).toHaveTextContent("All articles");
    expect(screen.getByRole("radio", { name: /Unread/ })).toBeChecked();
  });

  it("returns to the previous scope when Back is pressed", async () => {
    const user = userEvent.setup();
    renderWithProviders(<HomeShell />);

    await user.click(await screen.findByText("Example Feed"));
    await waitFor(() => expect(heading()).toHaveTextContent("Example Feed"));

    nav.back();
    await waitFor(() => expect(heading()).toHaveTextContent("All articles"));
  });

  it("keeps the scope but resets the filter to Unread on a reload", async () => {
    nav.reset("/?scope=feed-1");
    const user = userEvent.setup();
    const first = renderWithProviders(<HomeShell />);

    await waitFor(() => expect(heading()).toHaveTextContent("Example Feed"));
    await user.click(screen.getByRole("radio", { name: /Read$/ }));
    expect(screen.getByRole("radio", { name: /Read$/ })).toBeChecked();
    first.unmount();

    renderWithProviders(<HomeShell />);
    await waitFor(() => expect(heading()).toHaveTextContent("Example Feed"));
    expect(screen.getByRole("radio", { name: /Unread/ })).toBeChecked();
  });

  it("shows All articles and replaces the address when it names a missing feed", async () => {
    nav.reset("/?scope=feed-999");
    renderWithProviders(<HomeShell />);

    await waitFor(() => expect(currentUrl()).toBe("/"));
    expect(heading()).toHaveTextContent("All articles");
    // Replaced, not pushed: no extra step in Back.
    expect(nav.state.entries).toHaveLength(1);
  });

  it("does the same for an address that does not parse", async () => {
    nav.reset("/?scope=feed-abc");
    renderWithProviders(<HomeShell />);

    await waitFor(() => expect(currentUrl()).toBe("/"));
    expect(heading()).toHaveTextContent("All articles");
    expect(nav.state.entries).toHaveLength(1);
  });

  it("does the same for a missing folder", async () => {
    nav.reset("/?scope=folder-999");
    renderWithProviders(<HomeShell />);

    await waitFor(() => expect(currentUrl()).toBe("/"));
    expect(heading()).toHaveTextContent("All articles");
    expect(nav.state.entries).toHaveLength(1);
  });
});
