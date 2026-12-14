import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/utils";
import { describe, expect, it } from "vitest";
import { Button } from "@/components/ui/button";

function classes(name: string) {
  return screen.getByRole("button", { name }).className.split(/\s+/);
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(path) ? [path] : [];
  });
}

describe("Button", () => {
  it("default: ink fill, paper label in the control role at weight 500, 44 px tall", () => {
    renderWithProviders(<Button>Save</Button>);
    const c = classes("Save");
    expect(c).toContain("bg-ink");
    expect(c).toContain("text-paper");
    expect(c).toContain("type-control");
    expect(c).toContain("font-medium");
    expect(c).toContain("h-11");
    expect(c).not.toContain("uppercase");
  });

  it("secondary: no fill and an ink outline in light; raised fill and ink-soft outline in dark", () => {
    renderWithProviders(<Button variant="secondary">Edit</Button>);
    const c = classes("Edit");
    expect(c).toContain("bg-transparent");
    expect(c).toContain("border-ink");
    expect(c).toContain("dark:bg-raised");
    expect(c).toContain("dark:border-ink-soft");
  });

  it("ghost: hover background is tint", () => {
    renderWithProviders(<Button variant="ghost">Cancel</Button>);
    const c = classes("Cancel");
    expect(c).toContain("hover:bg-tint");
    // no theme-specific hover background that would replace tint
    expect(c.filter((x) => /^dark:hover:bg-/.test(x))).toEqual([]);
  });

  it("destructive: label and outline are danger", () => {
    renderWithProviders(<Button variant="destructive">Delete</Button>);
    const c = classes("Delete");
    expect(c).toContain("text-danger");
    expect(c).toContain("border-danger");
  });

  it.each([
    ["sm", "Small"],
    ["icon-sm", "Small icon"],
  ] as const)(
    "%s: 32 px tall with a 44 px hit area centred on it",
    (size, name) => {
      renderWithProviders(
        <Button size={size} aria-label={name}>
          {size === "sm" ? name : "+"}
        </Button>,
      );
      const c = classes(name);
      expect(c).toContain("h-8");
      expect(c).toContain("relative");
      expect(c).toContain("after:absolute");
      expect(c).toContain("after:min-h-11");
      expect(c).toContain("after:min-w-11");
    },
  );

  it("icon is 44 px square", () => {
    renderWithProviders(<Button size="icon" aria-label="Add" />);
    expect(classes("Add")).toContain("size-11");
  });

  it("no page file sets a height on a Button", () => {
    const offenders = sourceFiles(join(process.cwd(), "src"))
      .filter(
        (f) =>
          !f.includes(join("components", "ui")) &&
          !f.endsWith(".test.tsx") &&
          !f.endsWith(".test.ts"),
      )
      .filter((f) =>
        /<Button\b[^>]*?className=(?:"[^"]*|\{`[^`]*)\b(?:[a-z]+:)?(?:h|size|min-h)-(?:\d|\[)/.test(
          readFileSync(f, "utf8"),
        ),
      );
    expect(offenders).toEqual([]);
  });
});
