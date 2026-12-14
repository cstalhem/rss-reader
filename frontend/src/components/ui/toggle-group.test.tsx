import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { renderWithProviders } from "@/test/utils";

function classes(el: Element) {
  return (el.getAttribute("class") ?? "").split(/\s+/);
}

function renderGroup() {
  return renderWithProviders(
    <ToggleGroup type="single" defaultValue="all" aria-label="Filter">
      <ToggleGroupItem value="all">All</ToggleGroupItem>
      <ToggleGroupItem value="unread">Unread</ToggleGroupItem>
    </ToggleGroup>,
  );
}

// jsdom has no layout: item i is 100 px wide and starts at i * 100.
const originals = {
  left: Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetLeft"),
  width: Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetWidth"),
};

beforeEach(() => {
  Object.defineProperty(HTMLElement.prototype, "offsetLeft", {
    configurable: true,
    get() {
      const items = Array.from(
        this.parentElement?.querySelectorAll("[data-slot=toggle-group-item]") ??
          [],
      );
      return Math.max(items.indexOf(this), 0) * 100;
    },
  });
  Object.defineProperty(HTMLElement.prototype, "offsetWidth", {
    configurable: true,
    get: () => 100,
  });
});

afterEach(() => {
  for (const [key, d] of [
    ["offsetLeft", originals.left],
    ["offsetWidth", originals.width],
  ] as const) {
    if (d) Object.defineProperty(HTMLElement.prototype, key, d);
    else
      delete (HTMLElement.prototype as unknown as Record<string, unknown>)[key];
  }
});

describe("ToggleGroup", () => {
  it("selecting an item slides one accent underline to it over settle", async () => {
    const user = userEvent.setup();
    const { container } = renderGroup();
    const underlines = container.querySelectorAll(
      "[data-slot=toggle-group-underline]",
    );
    expect(underlines).toHaveLength(1);
    const underline = underlines[0] as HTMLElement;
    const c = classes(underline);
    expect(c).toContain("bg-accent");
    expect(c).toContain("duration-settle");
    expect(underline.style.transform).toBe("translateX(0px)");

    await user.click(screen.getByRole("radio", { name: "Unread" }));

    expect(underline.style.transform).toBe("translateX(100px)");
    expect(underline.style.width).toBe("100px");
  });

  it("unselected labels are ink-soft and the selected label is ink", () => {
    renderGroup();
    const item = screen.getByRole("radio", { name: "All" });
    const c = classes(item);
    expect(c).toContain("text-ink-soft");
    expect(c).toContain("data-[state=on]:text-ink");
  });

  it("items are hit in a 44 px area and set no height", () => {
    renderGroup();
    const c = classes(screen.getByRole("radio", { name: "All" }));
    expect(c).toContain("relative");
    expect(c).toContain("after:min-h-11");
    expect(c).toContain("after:min-w-11");
  });
});
