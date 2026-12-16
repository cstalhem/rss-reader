import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen, userEvent, within } from "@/test/utils";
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
    />,
  );
}

describe("SectionLine", () => {
  it("names All, each folder, Other and Blocked, and marks the current scope", () => {
    renderLine({ selection: { type: "folder", id: 2 } });

    const names = within(screen.getByRole("navigation", { name: "Sections" }))
      .getAllByRole("button")
      .map((b) => b.textContent?.replace(/\d+$/, ""));
    expect(names).toEqual(["All", "Tech", "News", "Other", "Blocked"]);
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
  });

  it("selects the folder that is tapped", async () => {
    const onSelect = vi.fn();
    renderLine({ onSelect });

    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: /^Tech/ }));

    expect(onSelect).toHaveBeenCalledExactlyOnceWith({ type: "folder", id: 1 });
  });

  it("shows no filter in the blocked scope", () => {
    renderLine({ selection: { type: "blocked" } });

    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Blocked" })).toHaveAttribute(
      "aria-current",
      "true",
    );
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
      <SectionLine {...props} folders={[]} feeds={[]} />,
    );
    spy.mockClear();

    rerender(<SectionLine {...props} folders={folders} feeds={feeds} />);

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
          />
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
        />,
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
});
