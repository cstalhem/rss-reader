import { render, screen } from "@testing-library/react";
import type { ArticleCategory } from "@/lib/types";
import { describe, expect, it } from "vitest";
import {
  CategoryChip,
  CategoryLabel,
  MatchBand,
} from "@/components/article-badges";

const cat = (
  id: number,
  display_name: string,
  needs_triage: boolean,
): ArticleCategory => ({
  id,
  display_name,
  slug: display_name.toLowerCase(),
  effective_weight: "normal",
  parent_display_name: null,
  needs_triage,
});

describe("CategoryChip", () => {
  it("shows a leading dot when the category needs triage", () => {
    render(<CategoryChip label="Machine Learning" needsTriage />);
    const chip = screen.getByText("Machine Learning").closest("span");
    expect(chip?.querySelector("[aria-hidden]")).toBeInTheDocument();
  });

  it("renders no dot for an established category", () => {
    render(<CategoryChip label="Machine Learning" needsTriage={false} />);
    const chip = screen.getByText("Machine Learning").closest("span");
    expect(chip?.querySelector("[aria-hidden]")).not.toBeInTheDocument();
  });
});

describe("MatchBand", () => {
  it.each([
    [12, "Strong match"],
    [20.5, "Strong match"],
    [6, "Good match"],
    [11.9, "Good match"],
    [5.9, "Loose match"],
    [0, "Loose match"],
  ])("reads the score %s as %s", (score, words) => {
    render(<MatchBand score={score} />);
    expect(screen.getByText(words)).toBeInTheDocument();
    expect(screen.queryByText(String(score))).not.toBeInTheDocument();
  });
});

describe("CategoryLabel", () => {
  it("is one label holding every category name", () => {
    render(
      <CategoryLabel
        categories={[cat(1, "Machine Learning", false), cat(2, "Rust", false)]}
      />,
    );
    expect(screen.getByText("Machine Learning · Rust")).toBeInTheDocument();
  });

  it("puts a dot before the name of a category that needs triage only", () => {
    const { container } = render(
      <CategoryLabel
        categories={[cat(1, "Machine Learning", false), cat(2, "Rust", true)]}
      />,
    );
    const dots = container.querySelectorAll("[data-triage-dot]");
    expect(dots).toHaveLength(1);
    expect(dots[0].nextSibling?.textContent).toBe("Rust");
  });
});
