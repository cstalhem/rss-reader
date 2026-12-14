import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const files = ["button", "fields", "badge", "raised"].map(
  (name) => `src/components/ui/${name}.test.tsx`,
);

describe("primitive tests", () => {
  it.each(files)("%s renders with renderWithProviders", (file) => {
    const source = readFileSync(resolve(process.cwd(), file), "utf8");
    expect(source).toMatch(
      /import \{[^}]*\brenderWithProviders\b[^}]*\} from "@\/test\/utils"/,
    );
    expect(source).not.toMatch(
      /import \{[^}]*\brender\b[^}]*\} from "@testing-library\/react"/,
    );
  });
});
