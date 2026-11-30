/** One section of a Financial daily page: a name and the items filed under it. */
export interface Section<T> {
  name: string;
  items: T[];
}

/**
 * Files items into sections by name. Sections come in the order their first
 * item appears and items keep their order within a section, so the curated
 * order still decides what is read first: the best-placed source opens the
 * page (#152 D1).
 */
export function intoSections<T>(
  items: T[],
  nameOf: (item: T) => string,
): Section<T>[] {
  const sections = new Map<string, T[]>();
  for (const item of items) {
    const name = nameOf(item);
    const filed = sections.get(name);
    if (filed) filed.push(item);
    else sections.set(name, [item]);
  }
  return Array.from(sections, ([name, filed]) => ({ name, items: filed }));
}
