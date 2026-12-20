import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { useState, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, userEvent, within } from "@/test/utils";
import { SectionLine } from "@/components/section-line";
import {
  ALL_ARTICLES_SELECTION,
  type Feed,
  type FeedFolder,
  type FeedSelection,
} from "@/lib/types";

const folders: FeedFolder[] = [
  {
    id: 1,
    name: "Tech",
    display_order: 1,
    created_at: "2026-02-20T00:00:00",
    unread_count: 3,
  },
  {
    id: 2,
    name: "News",
    display_order: 2,
    created_at: "2026-02-20T00:00:00",
    unread_count: 0,
  },
];

function feed(id: number, title: string, folder_id: number | null, unread = 0) {
  return {
    id,
    url: `https://example.com/${id}`,
    title,
    display_order: id,
    last_fetched_at: null,
    unread_count: unread,
    folder_id,
    folder_name: null,
    is_aggregator: false,
  } satisfies Feed;
}

const feeds: Feed[] = [
  feed(10, "Ars", 1, 2),
  feed(11, "Wired", 1),
  feed(12, "BBC", 2),
  feed(13, "Solo", null, 4),
];

/** The list stand-in: the second line is the first thing inside it. */
const list = (secondLine: ReactNode) => <div>{secondLine}</div>;

function renderLine(
  props: Partial<React.ComponentProps<typeof SectionLine>> = {},
) {
  return render(
    <SectionLine
      selection={ALL_ARTICLES_SELECTION}
      onSelect={vi.fn()}
      folders={folders}
      feeds={feeds}
      filter="unread"
      onFilterChange={vi.fn()}
      {...props}
    >
      {list}
    </SectionLine>,
  );
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("SectionLine", () => {
  it("names All, each folder and Other, then the filter, then Index, and no Blocked", () => {
    renderLine({ selection: { type: "folder", id: 2 } });

    const names = within(screen.getByRole("navigation", { name: "Sections" }))
      .getAllByRole("button")
      .map((b) => b.textContent?.replace(/\d+$/, ""));
    expect(names).toEqual(["All", "Tech", "News", "Other"]);
    expect(screen.queryByText("Blocked")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^News/ })).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(
      within(screen.getByRole("navigation", { name: "Sections" })).getByRole(
        "button",
        { name: "All" },
      ),
    ).not.toHaveAttribute("aria-current");

    const filter = screen.getByLabelText("Filter articles by read state");
    const index = screen.getByRole("link", { name: "Index" });
    expect(
      filter.compareDocumentPosition(index) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(index.nextElementSibling).toBeNull();
  });

  it("ends with '← Contents' after Index when it is given a way back, and calls it", async () => {
    const onClose = vi.fn();
    renderLine({ onClose });
    const bar = screen.getByRole("navigation", {
      name: "Sections",
    }).parentElement!;
    const names = within(bar)
      .getAllByRole("button")
      .map((b) => b.textContent);

    expect(names.at(-1)).toBe("← Contents");
    expect(
      within(bar)
        .getByRole("link", { name: "Index" })
        .compareDocumentPosition(
          within(bar).getByRole("button", { name: "← Contents" }),
        ) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    await userEvent
      .setup()
      .click(within(bar).getByRole("button", { name: "← Contents" }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("has no '← Contents' without a way back", () => {
    renderLine();
    expect(
      screen.queryByRole("button", { name: "← Contents" }),
    ).not.toBeInTheDocument();
  });

  it("opens the index page, carrying the scope, when Index is pressed", () => {
    renderLine({ selection: { type: "folder", id: 1 } });

    expect(screen.getByRole("link", { name: "Index" })).toHaveAttribute(
      "href",
      "/index?scope=folder-1",
    );
  });

  it("carries the open article in the index page's address", () => {
    renderLine({ selection: { type: "folder", id: 1 }, articleId: 7 });

    expect(screen.getByRole("link", { name: "Index" })).toHaveAttribute(
      "href",
      "/index?scope=folder-1&article=7",
    );
  });

  it("carries the open article from All too", () => {
    renderLine({ articleId: 7 });

    expect(screen.getByRole("link", { name: "Index" })).toHaveAttribute(
      "href",
      "/index?article=7",
    );
  });

  it("opens the bare index page from All", () => {
    renderLine();

    expect(screen.getByRole("link", { name: "Index" })).toHaveAttribute(
      "href",
      "/index",
    );
  });

  it("selects the folder that is tapped", async () => {
    const onSelect = vi.fn();
    renderLine({ onSelect });

    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: /^Tech/ }));

    expect(onSelect).toHaveBeenCalledExactlyOnceWith({ type: "folder", id: 1 });
  });

  it("shows Blocked and a × in the blocked scope, with no filter, and the × returns to All", async () => {
    const onSelect = vi.fn();
    renderLine({ selection: { type: "blocked" }, onSelect });

    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: "Sections" }),
    ).not.toBeInTheDocument();
    const clear = screen.getByRole("button", { name: "Clear blocked" });
    expect(clear.previousElementSibling).toHaveTextContent("Blocked");
    expect(screen.getByRole("link", { name: "Index" })).toHaveAttribute(
      "href",
      "/index?scope=blocked",
    );

    await userEvent.setup().click(clear);

    expect(onSelect).toHaveBeenCalledExactlyOnceWith(ALL_ARTICLES_SELECTION);
  });

  it("carries a folder's unread count as a count badge, and none at zero", () => {
    renderLine();

    const tech = screen.getByRole("button", { name: /^Tech/ });
    expect(tech.querySelector("[data-variant=count]")).toHaveTextContent("3");
    const news = screen.getByRole("button", { name: /^News/ });
    expect(news.querySelector("[data-variant=count]")).toBeNull();
  });

  it("scrolls the marked section into view", () => {
    const spy = vi.spyOn(Element.prototype, "scrollIntoView");
    renderLine({ selection: { type: "folder", id: 2 } });

    expect(spy).toHaveBeenCalled();
    expect(spy.mock.contexts.at(-1)).toHaveTextContent("News");
    spy.mockRestore();
  });

  it("scrolls the marked folder into view once the folders have loaded", () => {
    const spy = vi.spyOn(Element.prototype, "scrollIntoView");
    const selection = { type: "folder", id: 2 } as const;
    const props = {
      selection,
      onSelect: vi.fn(),
      filter: "unread",
      onFilterChange: vi.fn(),
    } as const;
    const { rerender } = render(
      <SectionLine {...props} folders={[]} feeds={[]}>
        {list}
      </SectionLine>,
    );
    spy.mockClear();

    rerender(
      <SectionLine {...props} folders={folders} feeds={feeds}>
        {list}
      </SectionLine>,
    );

    expect(spy.mock.contexts.at(-1)).toHaveTextContent("News");
    spy.mockRestore();
  });

  describe("second line", () => {
    const secondLine = () => screen.getByRole("navigation", { name: "Feeds" });
    const secondNames = () =>
      within(secondLine())
        .getAllByRole("button")
        .map((b) => b.textContent?.replace(/\d+$/, ""));

    it("lists All and the folder's feeds when a folder is tapped", async () => {
      function Harness() {
        const [selection, setSelection] = useState<FeedSelection>(
          ALL_ARTICLES_SELECTION,
        );
        return (
          <SectionLine
            selection={selection}
            onSelect={setSelection}
            folders={folders}
            feeds={feeds}
            filter="unread"
            onFilterChange={vi.fn()}
          >
            {list}
          </SectionLine>
        );
      }
      render(<Harness />);

      await userEvent
        .setup()
        .click(screen.getByRole("button", { name: /^Tech/ }));

      expect(secondNames()).toEqual(["All", "Ars", "Wired"]);
    });

    it("selects the feed that is tapped, marks it and keeps its folder marked", async () => {
      const onSelect = vi.fn();
      const { rerender } = renderLine({
        selection: { type: "folder", id: 1 },
        onSelect,
      });

      await userEvent
        .setup()
        .click(within(secondLine()).getByRole("button", { name: /^Ars/ }));
      expect(onSelect).toHaveBeenCalledExactlyOnceWith({
        type: "feed",
        id: 10,
      });

      rerender(
        <SectionLine
          selection={{ type: "feed", id: 10 }}
          onSelect={onSelect}
          folders={folders}
          feeds={feeds}
          filter="unread"
          onFilterChange={vi.fn()}
        >
          {list}
        </SectionLine>,
      );
      expect(
        within(secondLine()).getByRole("button", { name: /^Ars/ }),
      ).toHaveAttribute("aria-current", "true");
      expect(screen.getByRole("button", { name: /^Tech/ })).toHaveAttribute(
        "aria-current",
        "true",
      );
    });

    it("lists the feeds outside folders when Other is tapped, and changes nothing else", async () => {
      const onSelect = vi.fn();
      renderLine({ selection: { type: "folder", id: 1 }, onSelect });

      await userEvent
        .setup()
        .click(screen.getByRole("button", { name: "Other" }));

      expect(secondNames()).toEqual(["Solo"]);
      expect(onSelect).not.toHaveBeenCalled();
      expect(screen.getByRole("button", { name: "Other" })).not.toHaveAttribute(
        "aria-current",
      );
      expect(screen.getByRole("button", { name: /^Tech/ })).toHaveAttribute(
        "aria-current",
        "true",
      );
    });

    it("carries a feed's unread count as a count badge, and none at zero", () => {
      renderLine({ selection: { type: "folder", id: 1 } });

      const ars = within(secondLine()).getByRole("button", { name: /^Ars/ });
      expect(ars.querySelector("[data-variant=count]")).toHaveTextContent("2");
      const wired = within(secondLine()).getByRole("button", {
        name: /^Wired/,
      });
      expect(wired.querySelector("[data-variant=count]")).toBeNull();
    });
  });

  describe("when the second line scrolls out of view", () => {
    /** Reports the second line as in view or not, as the browser would. */
    let setSecondLineInView: (inView: boolean) => void;

    beforeEach(() => {
      vi.stubGlobal(
        "IntersectionObserver",
        class {
          constructor(
            callback: IntersectionObserverCallback,
            options?: IntersectionObserverInit,
          ) {
            // Only the second line's observer: its rootMargin is negative. The
            // Index link's own (Next's prefetch) uses +200px.
            if (!options?.rootMargin?.startsWith("-")) return;
            setSecondLineInView = (inView) =>
              act(() =>
                callback(
                  [{ isIntersecting: inView } as IntersectionObserverEntry],
                  this as unknown as IntersectionObserver,
                ),
              );
          }
          observe() {}
          unobserve() {}
          disconnect() {}
        },
      );
    });

    it("shows the feed's name and a × in place of the sections", () => {
      renderLine({ selection: { type: "feed", id: 10 } });
      expect(
        screen.getByRole("navigation", { name: "Sections" }),
      ).toBeInTheDocument();

      setSecondLineInView(false);

      expect(
        screen.queryByRole("navigation", { name: "Sections" }),
      ).not.toBeInTheDocument();
      const clear = screen.getByRole("button", { name: "Clear feed" });
      expect(clear.previousElementSibling).toHaveTextContent("Ars");

      setSecondLineInView(true);

      expect(
        screen.getByRole("navigation", { name: "Sections" }),
      ).toBeInTheDocument();
    });

    it("leaves room for the ×'s 44 px hit area before the next control when the name is cut short", () => {
      renderLine({ selection: { type: "feed", id: 10 } });
      setSecondLineInView(false);

      // jsdom has no layout, so the room is read from the spacing steps. A
      // cut-short name fills the space, so the × sits at the end of its part
      // of the line, and only that part's end padding and the line's gap lie
      // between its box and the next control.
      const css = readFileSync(
        resolve(process.cwd(), "src/app/globals.css"),
        "utf8",
      );
      const stepPx = (el: Element, prefix: string) => {
        const name = [...el.classList]
          .map((c) => c.match(new RegExp(`^${prefix}-space-([\\w-]+)$`))?.[1])
          .find(Boolean);
        if (!name) return 0;
        const rem = css.match(new RegExp(`--space-${name}:\\s*([\\d.]+)rem`))!;
        return Number(rem[1]) * 16;
      };
      const clear = screen.getByRole("button", { name: "Clear feed" });
      const part = clear.parentElement!;
      const line = part.parentElement!;
      expect(part.lastElementChild).toBe(clear);
      expect(part.nextElementSibling).not.toBeNull();
      // The × is 32 px wide with a centred 44 px hit area.
      expect(clear).toHaveClass("w-8", "after:min-w-11");
      const overhang = (44 - 32) / 2;
      expect(stepPx(part, "pr") + stepPx(line, "gap")).toBeGreaterThanOrEqual(
        overhang,
      );
    });

    it("returns to the feed's folder when the × is tapped", async () => {
      const onSelect = vi.fn();
      renderLine({ selection: { type: "feed", id: 10 }, onSelect });
      setSecondLineInView(false);

      await userEvent
        .setup()
        .click(screen.getByRole("button", { name: "Clear feed" }));

      expect(onSelect).toHaveBeenCalledExactlyOnceWith({
        type: "folder",
        id: 1,
      });
    });

    it("returns to All when the feed is outside folders", async () => {
      const onSelect = vi.fn();
      renderLine({ selection: { type: "feed", id: 13 }, onSelect });
      setSecondLineInView(false);

      await userEvent
        .setup()
        .click(screen.getByRole("button", { name: "Clear feed" }));

      expect(onSelect).toHaveBeenCalledExactlyOnceWith(ALL_ARTICLES_SELECTION);
    });

    it("keeps the sections when the scope is a folder", () => {
      renderLine({ selection: { type: "folder", id: 1 } });

      setSecondLineInView(false);

      expect(
        screen.getByRole("navigation", { name: "Sections" }),
      ).toBeInTheDocument();
    });
  });

  it("scrolls the marked section into view again when the line's width changes", () => {
    let resized: () => void = () => {};
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: () => void) {
          resized = callback;
        }
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    const spy = vi.spyOn(Element.prototype, "scrollIntoView");
    renderLine({ selection: { type: "folder", id: 2 } });
    spy.mockClear();

    resized();

    expect(spy).toHaveBeenCalledOnce();
    expect(spy.mock.contexts[0]).toHaveTextContent("News");
  });
});
