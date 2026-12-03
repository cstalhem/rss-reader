import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { DesignSwitch } from "@/components/dev/design-switch";

// jsdom in this project doesn't expose window.localStorage; provide an
// in-memory stub per-file.
beforeAll(() => {
  const store = new Map<string, string>();
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
      clear: () => store.clear(),
    },
  });
});

afterEach(() => {
  window.localStorage.clear();
  for (const a of [
    "data-palette",
    "data-label-face",
    "data-body-weight",
    "data-headline-weight",
  ]) {
    document.documentElement.removeAttribute(a);
  }
  vi.unstubAllEnvs();
});

const read = (p: string) => readFileSync(resolve(process.cwd(), p), "utf8");
const optionCount = (label: string) =>
  screen.getByLabelText(label).querySelectorAll("option").length;

describe("design switch", () => {
  it("offers the palette (2), label face (3), dark body weight (2) and headline weight (2), on every route", () => {
    render(<DesignSwitch />);
    expect(optionCount("Palette")).toBe(2);
    expect(optionCount("Label face")).toBe(3);
    expect(optionCount("Dark body weight")).toBe(2);
    expect(optionCount("Headline weight")).toBe(2);
    // Every route renders the root layout, so the switch is mounted there.
    expect(read("src/app/layout.tsx")).toMatch(/<DesignSwitch\s*\/>/);
  });

  it("keeps a choice after the page reloads", async () => {
    const user = userEvent.setup();
    const first = render(<DesignSwitch />);
    await user.selectOptions(screen.getByLabelText("Palette"), "espresso");
    await user.selectOptions(
      screen.getByLabelText("Label face"),
      "source-sans",
    );
    first.unmount();
    document.documentElement.removeAttribute("data-palette");

    render(<DesignSwitch />);
    await waitFor(() =>
      expect(screen.getByLabelText("Palette")).toHaveValue("espresso"),
    );
    expect(screen.getByLabelText("Label face")).toHaveValue("source-sans");
    expect(document.documentElement.dataset.palette).toBe("espresso");
  });

  it("puts a choice on <html> as a data attribute at once, and the CSS restyles on it", async () => {
    const user = userEvent.setup();
    render(<DesignSwitch />);
    const html = document.documentElement;
    await user.selectOptions(screen.getByLabelText("Palette"), "espresso");
    await user.selectOptions(screen.getByLabelText("Label face"), "serif-caps");
    await user.selectOptions(screen.getByLabelText("Dark body weight"), "350");
    await user.selectOptions(screen.getByLabelText("Headline weight"), "500");
    expect(html.dataset.palette).toBe("espresso");
    expect(html.dataset.labelFace).toBe("serif-caps");
    expect(html.dataset.bodyWeight).toBe("350");
    expect(html.dataset.headlineWeight).toBe("500");

    const css = read("src/app/globals.css");
    expect(css).toContain('[data-palette="espresso"]');
    expect(css).toContain('[data-label-face="source-sans"]');
    expect(css).toContain('[data-label-face="serif-caps"]');
    expect(css).toMatch(
      /\.dark\[data-body-weight="350"\]\s*\{[^}]*--type-body-weight:\s*350/,
    );
    expect(css).toMatch(
      /\[data-headline-weight="500"\]\s*\{[^}]*--type-headline-weight:\s*500/,
    );
  });

  it("is absent in a production build", () => {
    const dev = render(<DesignSwitch />);
    expect(dev.container).not.toBeEmptyDOMElement();
    dev.unmount();

    vi.stubEnv("NODE_ENV", "production");
    const { container } = render(<DesignSwitch />);
    expect(container).toBeEmptyDOMElement();
  });
});
