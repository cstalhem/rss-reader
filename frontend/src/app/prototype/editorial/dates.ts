import { parseServerDate } from "@/lib/utils";

/** A backend date in the given format. Null for a missing or invalid date. */
export function formatServerDate(
  value: string | null,
  format: Intl.DateTimeFormat,
): string | null {
  if (!value) return null;
  const date = parseServerDate(value);
  return Number.isNaN(date.getTime()) ? null : format.format(date);
}
