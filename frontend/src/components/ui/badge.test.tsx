import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/utils";
import { describe, expect, it } from "vitest";
import { Badge } from "@/components/ui/badge";
import { SettingsNavBadge } from "@/components/settings-nav-badge";
import {
  WeightControl,
  WeightIndicator,
} from "@/components/categories/weight-controls";
import { CategoryChip, ScoreChip } from "@/components/article-badges";

function classes(name: string) {
  return screen.getByText(name).className.split(/\s+/);
}

describe("Badge", () => {
  it("default: plain ink-soft text in the kicker role", () => {
    renderWithProviders(<Badge>Label</Badge>);
    const c = classes("Label");
    expect(c).toContain("text-ink-soft");
    expect(c).toContain("type-kicker");
    expect(c.filter((x) => /^bg-/.test(x))).toEqual([]);
  });

  it("secondary has a tint fill; outline has an ink-soft edge", () => {
    renderWithProviders(
      <>
        <Badge variant="secondary">Sec</Badge>
        <Badge variant="outline">Out</Badge>
      </>,
    );
    expect(classes("Sec")).toContain("bg-tint");
    expect(classes("Out")).toContain("border-ink-soft");
  });

  it("count: paper text on an ink fill with tabular figures", () => {
    renderWithProviders(<Badge variant="count">12</Badge>);
    const c = classes("12");
    expect(c).toContain("bg-ink");
    expect(c).toContain("text-paper");
    expect(c).toContain("tabular-nums");
  });

  it("count: a 20 px ink box with the 1 px corner in the kicker's letter spacing", () => {
    renderWithProviders(<Badge variant="count">12</Badge>);
    const c = classes("12");
    expect(c).toContain("h-5");
    expect(c).toContain("rounded-corner");
    expect(c).not.toContain("rounded-full");
    expect(c).toContain("type-kicker");
  });

  it("tinted and outlined labels are 1 px corner boxes in the kicker role", () => {
    renderWithProviders(
      <>
        <Badge variant="secondary">Sec</Badge>
        <Badge variant="outline">Out</Badge>
      </>,
    );
    for (const name of ["Sec", "Out"]) {
      const c = classes(name);
      expect(c).toContain("rounded-corner");
      expect(c).not.toContain("rounded-full");
      expect(c).toContain("type-kicker");
      expect(c).not.toContain("type-control");
    }
  });

  it("the settings count renders as the count look", () => {
    renderWithProviders(<SettingsNavBadge count={3} />);
    const c = classes("3");
    expect(c).toContain("bg-ink");
    expect(c).toContain("text-paper");
    expect(c).toContain("tabular-nums");
  });
});

describe("chips that set the meta role", () => {
  it("stay at 16 px, weight 500 and sentence case, not the kicker's uppercase", () => {
    renderWithProviders(
      <>
        <ScoreChip score={7.5} />
        <CategoryChip label="Tech" />
        <WeightIndicator weight="normal" />
      </>,
    );
    for (const name of ["7.5", "Tech", "Normal"]) {
      expect(classes(name)).toContain("normal-case");
      expect(classes(name)).toContain("font-medium");
      expect(classes(name)).toContain("type-control");
      expect(classes(name)).not.toContain("type-meta");
    }
  });
});

describe("WeightControl", () => {
  it("selected segment is paper text on an ink fill, for every weight", () => {
    for (const weight of ["block", "normal", "max"] as const) {
      const { unmount } = renderWithProviders(
        <WeightControl value={weight} onChange={() => {}} />,
      );
      const selected = screen.getByRole("radio", { checked: true });
      const c = selected.className.split(/\s+/);
      expect(c).toContain("bg-ink");
      expect(c).toContain("text-paper");
      unmount();
    }
  });
});
