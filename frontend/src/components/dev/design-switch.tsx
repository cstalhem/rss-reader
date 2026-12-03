"use client";

import { useEffect } from "react";
import { useLocalStorage } from "@/hooks/useLocalStorage";

const OPTIONS = {
  palette: {
    label: "Palette",
    attribute: "data-palette",
    values: ["midnight", "espresso"],
  },
  labelFace: {
    label: "Label face",
    attribute: "data-label-face",
    values: ["public-sans", "source-sans", "serif-caps"],
  },
  bodyWeight: {
    label: "Dark body weight",
    attribute: "data-body-weight",
    values: ["400", "350"],
  },
  headlineWeight: {
    label: "Headline weight",
    attribute: "data-headline-weight",
    values: ["400", "500"],
  },
} as const;

type Choices = Record<keyof typeof OPTIONS, string>;

const DEFAULTS: Choices = {
  palette: "midnight",
  labelFace: "public-sans",
  bodyWeight: "400",
  headlineWeight: "400",
};

const STORAGE_KEY = "design-switch";

const KEYS = Object.keys(OPTIONS) as (keyof typeof OPTIONS)[];

function isChoices(value: unknown): value is Choices {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return KEYS.every((key) =>
    (OPTIONS[key].values as readonly unknown[]).includes(record[key]),
  );
}

/** Dev-only bar to judge the open design choices; absent in production. */
export function DesignSwitch() {
  const [choices, setChoices] = useLocalStorage<Choices>(
    STORAGE_KEY,
    DEFAULTS,
    isChoices,
  );

  // Mirror the choices onto <html>, where the CSS reads them.
  useEffect(() => {
    for (const key of KEYS) {
      document.documentElement.setAttribute(
        OPTIONS[key].attribute,
        choices[key],
      );
    }
  }, [choices]);

  if (process.env.NODE_ENV === "production") return null;

  return (
    <div className="bg-raised border-rule type-meta gap-x-md gap-y-2xs px-md py-2xs fixed inset-x-0 bottom-0 z-50 flex flex-wrap border-t">
      {KEYS.map((key) => (
        <label key={key} className="gap-2xs flex items-center">
          {OPTIONS[key].label}
          <select
            className="bg-paper border-rule rounded-corner border"
            value={choices[key]}
            onChange={(event) =>
              setChoices((prev) => ({ ...prev, [key]: event.target.value }))
            }
          >
            {OPTIONS[key].values.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
      ))}
    </div>
  );
}
