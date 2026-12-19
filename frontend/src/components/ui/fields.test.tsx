import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/utils";
import { describe, expect, it } from "vitest";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field, FieldLabel } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";

function renderFields() {
  renderWithProviders(
    <>
      <Input aria-label="input" />
      <Textarea aria-label="textarea" />
      <Select>
        <SelectTrigger aria-label="select">
          <SelectValue />
        </SelectTrigger>
      </Select>
    </>,
  );
  return {
    input: screen.getByLabelText("input").className.split(/\s+/),
    textarea: screen.getByLabelText("textarea").className.split(/\s+/),
    select: screen.getByLabelText("select").className.split(/\s+/),
  };
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx$/.test(path) && !/\.test\./.test(path) ? [path] : [];
  });
}

describe("text fields", () => {
  it("have no box: a half-strength tint strip with an ink-soft line under it", () => {
    const fields = renderFields();
    for (const c of Object.values(fields)) {
      expect(c).toContain("bg-tint-soft");
      expect(c).toContain("border-b");
      expect(c).toContain("border-ink-soft");
      expect(c).not.toContain("border");
      expect(c).not.toContain("rounded-corner");
    }
  });

  it("share one padding and a height of at least 44 px", () => {
    const { input, textarea, select } = renderFields();
    for (const c of [input, textarea, select]) {
      expect(c).toContain("px-space-sm");
      expect(c).toContain("py-space-xs");
    }
    for (const c of [input, select]) expect(c).toContain("min-h-11");
    expect(textarea).toContain("min-h-11");
  });

  it("invalid: the line is danger at full strength", () => {
    const fields = renderFields();
    for (const c of Object.values(fields)) {
      expect(c).toContain("aria-invalid:border-danger");
      expect(c.filter((x) => /danger\/\d+/.test(x))).toEqual([]);
    }
  });

  it("disabled: half strength and not editable", () => {
    renderWithProviders(<Input aria-label="off" disabled />);
    const el = screen.getByLabelText("off");
    expect(el).toBeDisabled();
    const c = el.className.split(/\s+/);
    expect(c).toContain("disabled:opacity-disabled");
    expect(c.filter((x) => /^(dark:)?disabled:bg-/.test(x))).toEqual([]);
  });

  it("label is kicker in ink-soft", () => {
    renderWithProviders(
      <Field>
        <FieldLabel htmlFor="x">Name</FieldLabel>
      </Field>,
    );
    const c = screen.getByText("Name").className.split(/\s+/);
    expect(c).toContain("type-kicker");
    expect(c).toContain("text-ink-soft");
  });

  it("a label beside a switch in a horizontal field is sentence case in the control role", () => {
    renderWithProviders(
      <Field orientation="horizontal">
        <FieldLabel htmlFor="x">Mute feed</FieldLabel>
        <Switch id="x" />
      </Field>,
    );
    const c = screen.getByText("Mute feed").className.split(/\s+/);
    expect(c).toContain(
      "group-data-[orientation=horizontal]/field:type-control",
    );
    // type-kicker uppercases through CSS, so sentence case is the class that undoes it
    expect(c).toContain(
      "group-data-[orientation=horizontal]/field:normal-case",
    );
    expect(c).toContain("text-ink-soft");
    expect(c.filter((x) => /(^|:)text-ink$/.test(x))).toEqual([]);
  });

  it("no page file sets a height on a field", () => {
    const root = join(__dirname, "../..");
    const offenders = sourceFiles(root)
      .filter((p) => !p.includes("/components/ui/"))
      .filter((p) =>
        /<(Input|Textarea|SelectTrigger)\b(?:[^>]|=>)*?className="([^"]*\s)?h-/.test(
          readFileSync(p, "utf8"),
        ),
      );
    expect(offenders).toEqual([]);
  });
});
