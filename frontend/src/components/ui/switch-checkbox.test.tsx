import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { renderWithProviders } from "@/test/utils";

function classes(el: HTMLElement) {
  return el.className.split(/\s+/);
}

function expectHitArea(c: string[]) {
  expect(c).toContain("relative");
  expect(c).toContain("after:absolute");
  expect(c).toContain("after:min-h-11");
  expect(c).toContain("after:min-w-11");
}

describe("Switch", () => {
  it("renders a square slot with an ink-soft edge and a square block, hit in a 44 px area", () => {
    renderWithProviders(<Switch aria-label="Mute" />);
    const root = screen.getByRole("switch", { name: "Mute" });
    const c = classes(root);
    expect(c).toContain("border-ink-soft");
    expect(c).not.toContain("rounded-full");
    expectHitArea(c);
    const thumb = root.querySelector("[data-slot=switch-thumb]")!;
    expect(classes(thumb as HTMLElement)).not.toContain("rounded-full");
  });

  it("on: block slides over settle, shows a tick, fill is the checked colour", () => {
    renderWithProviders(<Switch aria-label="Mute" defaultChecked />);
    const root = screen.getByRole("switch", { name: "Mute" });
    const thumb = root.querySelector("[data-slot=switch-thumb]")!;
    expect(classes(root)).toContain("data-[state=checked]:bg-checked");
    expect(classes(root)).not.toContain(
      "data-[state=checked]:bg-accent-strong",
    );
    expect(classes(thumb as HTMLElement)).toContain("duration-settle");
    const tick = thumb.querySelector("svg")!;
    expect((tick.getAttribute("class") ?? "").split(/\s+/)).toContain("hidden");
    expect((tick.getAttribute("class") ?? "").split(/\s+/)).toContain(
      "group-data-[state=checked]/switch:block",
    );
    expect(classes(thumb as HTMLElement)).toContain(
      "group-data-[size=default]/switch:data-[state=checked]:translate-x-[22px]",
    );
  });
});

describe("Switch size", () => {
  it("default is 48 × 26 px with an 18 px block", () => {
    renderWithProviders(<Switch aria-label="Mute" />);
    const root = screen.getByRole("switch", { name: "Mute" });
    const c = classes(root);
    expect(c).toContain("data-[size=default]:w-12");
    expect(c).toContain("data-[size=default]:h-[26px]");
    const thumb = classes(
      root.querySelector("[data-slot=switch-thumb]") as HTMLElement,
    );
    expect(thumb).toContain("group-data-[size=default]/switch:size-[18px]");
  });

  it("on: the block rests as far from the right edge as it did from the left", () => {
    renderWithProviders(<Switch aria-label="Mute" defaultChecked />);
    const root = screen.getByRole("switch", { name: "Mute" });
    const thumb = classes(
      root.querySelector("[data-slot=switch-thumb]") as HTMLElement,
    );
    // inside the 1 px border the slot is 46 px wide; 3 px + 18 px block + 3 px
    // leaves a 22 px slide.
    expect(thumb).toContain("group-data-[size=default]/switch:ml-[3px]");
    expect(thumb).toContain(
      "group-data-[size=default]/switch:data-[state=checked]:translate-x-[22px]",
    );
  });
});

describe("Checkbox", () => {
  it("is 18 px", () => {
    renderWithProviders(<Checkbox aria-label="Pick" />);
    const c = classes(screen.getByRole("checkbox", { name: "Pick" }));
    expect(c).toContain("size-[18px]");
    expect(c).not.toContain("size-4");
  });

  it("checked: fill is the checked colour and it shows a tick", () => {
    renderWithProviders(<Checkbox aria-label="Pick" defaultChecked />);
    const root = screen.getByRole("checkbox", { name: "Pick" });
    const c = classes(root);
    expect(c).toContain("data-[state=checked]:bg-checked");
    expect(c).not.toContain("data-[state=checked]:bg-accent-strong");
    expect(root.querySelector("svg")).not.toBeNull();
  });

  it("renders hit in a 44 px area", () => {
    renderWithProviders(<Checkbox aria-label="Pick" />);
    expectHitArea(classes(screen.getByRole("checkbox", { name: "Pick" })));
  });
});
