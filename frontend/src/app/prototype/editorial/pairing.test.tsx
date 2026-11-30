import { afterEach, describe, expect, it, vi } from "vitest";

import { mockArticles } from "@/test/mocks/handlers/articles";
import { renderWithProviders, screen, userEvent } from "@/test/utils";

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
  window.history.replaceState(null, "", "/");
});

async function renderMock() {
  const view = renderWithProviders(<EditorialPrototypePage />);
  const lead = await screen.findByRole("heading", {
    name: mockArticles[0].title,
  });
  const mock = lead.closest<HTMLElement>("[data-direction]")!;
  return { ...view, lead, mock };
}

describe("type pairing switch", () => {
  it("changes only the typefaces and keeps the layout", async () => {
    const { lead, mock } = await renderMock();
    expect(mock).toHaveAttribute("data-pairing", "caslon");

    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Type pairing" }),
      "Newsreader",
    );

    expect(mock).toHaveAttribute("data-pairing", "newsreader");
    // Same direction, same elements: the page was restyled, not rebuilt.
    expect(mock).toHaveAttribute("data-direction", "broadsheet");
    expect(lead).toBeInTheDocument();
  });

  it("holds the choice in the URL, so a reload keeps it", async () => {
    const { unmount } = await renderMock();
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Type pairing" }),
      "Literata",
    );
    expect(window.location.search).toBe("?pairing=literata");

    // A reload: a fresh render with nothing but the URL to go on.
    unmount();
    const { mock } = await renderMock();

    expect(mock).toHaveAttribute("data-pairing", "literata");
    expect(screen.getByRole("combobox", { name: "Type pairing" })).toHaveValue(
      "literata",
    );
  });
});
