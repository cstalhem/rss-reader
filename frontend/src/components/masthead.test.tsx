import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Masthead } from "@/components/masthead";
import { render, screen } from "@/test/utils";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 18, 9, 0));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("Masthead", () => {
  it("shows the name in the masthead role", () => {
    render(<Masthead />);

    const name = screen.getByText("The Daily Reader");
    expect(name).toHaveClass("type-masthead");
  });

  it("puts today's date between the name and the line, from 640 px", () => {
    render(<Masthead />);

    const name = screen.getByText("The Daily Reader");
    const date = screen.getByText(/18 December 2026/);
    expect(date).toHaveClass("max-sm:hidden");
    expect(name.compareDocumentPosition(date)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it("draws the line under the name in the rule colour", () => {
    const { container } = render(<Masthead />);

    expect(container.firstElementChild).toHaveClass("border-rule");
  });
});
