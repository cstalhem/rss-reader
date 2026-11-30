import { afterEach, describe, expect, it, vi } from "vitest";

import { mockArticles } from "@/test/mocks/handlers/articles";
import { act, renderWithProviders, screen } from "@/test/utils";

import EditorialPrototypePage from "./page";

// The mock reads its choices from the URL through the Next router, which no
// test mounts. `notFound` stays the real one.
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const JSDOM_WIDTH = window.innerWidth;
const JSDOM_HEIGHT = window.innerHeight;

function setWindowSize(width: number, height: number) {
  window.innerWidth = width;
  window.innerHeight = height;
}

afterEach(() => {
  vi.unstubAllEnvs();
  setWindowSize(JSDOM_WIDTH, JSDOM_HEIGHT);
});

describe("editorial mock route", () => {
  it("renders the article list in the Broadsheet direction with articles from the backend", async () => {
    renderWithProviders(<EditorialPrototypePage />);

    const lead = await screen.findByRole("heading", {
      name: mockArticles[0].title,
    });
    expect(lead.closest("[data-direction]")).toHaveAttribute(
      "data-direction",
      "broadsheet",
    );
    // The whole first page from the backend is on the page, not only the lead.
    expect(
      screen.getByRole("heading", { name: mockArticles[24].title }),
    ).toBeInTheDocument();
  });

  it("shows the live window width and height in the mock bar", () => {
    setWindowSize(700, 900);
    renderWithProviders(<EditorialPrototypePage />);

    expect(screen.getByText("700 × 900")).toBeInTheDocument();

    act(() => {
      setWindowSize(1280, 720);
      window.dispatchEvent(new Event("resize"));
    });

    expect(screen.getByText("1280 × 720")).toBeInTheDocument();
  });

  it("returns not found when the app is built for production", () => {
    vi.stubEnv("NODE_ENV", "production");

    // The digest that Next's `notFound()` throws to render the 404 page.
    expect(() => EditorialPrototypePage()).toThrow(
      "NEXT_HTTP_ERROR_FALLBACK;404",
    );
  });
});
