import { describe, expect, it, vi } from "vitest";
import { render, screen, userEvent } from "@/test/utils";
import { SectionLine } from "@/components/section-line";
import { ALL_ARTICLES_SELECTION, type FeedFolder } from "@/lib/types";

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

function renderLine(
  props: Partial<React.ComponentProps<typeof SectionLine>> = {},
) {
  return render(
    <SectionLine
      selection={ALL_ARTICLES_SELECTION}
      onSelect={vi.fn()}
      folders={folders}
      filter="unread"
      onFilterChange={vi.fn()}
      {...props}
    />,
  );
}

describe("SectionLine", () => {
  it("names All, each folder and Blocked, and marks the current scope", () => {
    renderLine({ selection: { type: "folder", id: 2 } });

    const names = screen
      .getAllByRole("button")
      .map((b) => b.textContent?.replace(/\d+$/, ""));
    expect(names).toEqual(["All", "Tech", "News", "Blocked"]);
    expect(screen.getByRole("button", { name: /^News/ })).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(screen.getByRole("button", { name: "All" })).not.toHaveAttribute(
      "aria-current",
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
    const { rerender } = render(<SectionLine {...props} folders={[]} />);
    spy.mockClear();

    rerender(<SectionLine {...props} folders={folders} />);

    expect(spy.mock.contexts.at(-1)).toHaveTextContent("News");
    spy.mockRestore();
  });
});
